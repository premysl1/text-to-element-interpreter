import createElementWithText from "./createElementWithText";

export function createElementFrom(query: string): Element | InterpreterErrorMessage | (Element | InterpreterErrorMessage)[] {
  if (query === ``
  || /^[\s]+$/.test(query)) {
    return document.createElement(`p`);
  }

  query = query.trim();

  const tokens = tokenize(query);

  if (`error` in tokens) {
    return tokens;
  }

  const result = validate(tokens, query);

  if (`error` in result) {
    return result;
  }

  const branches = createBranches(tokens);
  const tree = constructTreeFrom(branches, tokens, query);

  if (`error` in tree) {
    return tree;
  }

  if (tree.branches.length === 1) {
    return transformTreeToDOM(tree.branches[0], query);
  } else {
    return tree.branches.map(branch => transformTreeToDOM(branch, query))
  }
}

interface InterpreterError {
  isNativeException?: boolean
  code: string
  start: number
  end: number
  query: string
}

interface InterpreterErrorMessage {
  error: string
  at: string
}

function createInterpreterError(
  {
    isNativeException,
    code,
    start,
    end,
    query
  }: InterpreterError
): InterpreterErrorMessage {
  const type = isNativeException ? `Native Exception` : `Interpreter Error`;
  const error = query.slice(start, end);
  const highlighted = createElementWithText(`code`, error).outerHTML;

  return {
    error: `${type}: ${code}`,
    at: query.slice(0, start) + highlighted + query.slice(end),
  };
}

interface Token {
  string: string
  start: number
  end: number
}

export function tokenize(query: string): Token[] | InterpreterErrorMessage {
  const tokens: Token[] = [];
  let i = 0;
  
  while (i < query.length) {
    if (/\s/.test(query[i])) {
      i++;
      continue;
    }

    const tokenStart = i;
    let inQuotes = false;
    let quoteStart: number | null = null;
    let quoteCompletions = 0;

    while (i < query.length) {
      const char = query[i];

      if (!inQuotes && /\s/.test(char)) {
        break;
      }

      if (tokenStart === i) {
        if (char === `/`
        || char === `\\`
        || char === `.`) {
          const match = /\s/.exec(query.slice(i));
  
          i = match !== null ? i + match.index : query.length;
          break;
        } else if (char === `"`) {
          const valueEnd = query.indexOf(`"`, i + 1);

          if (valueEnd !== -1) {
            return createInterpreterError({
              code: `Unnamed Attribute Token`,
              start: i,
              end: valueEnd + 1,
              query
            });
          } else {
            return createInterpreterError({
              code: `Unnamed And Unclosed Attribute Token`,
              start: i,
              end: query.length,
              query
            });
          }
        }
      }

      if (char === `"`) {
        if (quoteCompletions === 1) {
          return createInterpreterError({
            code: `Duplicate Attribute Token Value`,
            start: i,
            end: query.length,
            query
          });
        }

        inQuotes = !inQuotes;
        
        if (inQuotes) {
          quoteStart = i;
        }

        quoteCompletions = quoteCompletions + 0.5;
      } else if (inQuotes && char === `\\`) {
        const nextChar = query[i + 1];

        if (nextChar === `\\`
        || nextChar === `"`) {
          i += 2;
          continue;
        }
      }

      i++;
    }

    if (inQuotes) {
      return createInterpreterError({
        code: `Unclosed Or Unescaped Quote In Attribute Token Value`,
        start: typeof quoteStart === `number` ? quoteStart : 0,
        end: query.length,
        query,
      });
    }

    tokens.push({
      string: query.slice(tokenStart, i),
      start: tokenStart,
      end: i,
    });
  }

  return tokens;
}

export function validate(tokens: Token[], query: string): {} | InterpreterErrorMessage {
  let tagTokenHasClassToken = false;
  const attributesSet = new Set();

  for (const {string: token, start, end} of tokens) {
    function createDefaultInterpreterError(code: string) {
      return createInterpreterError({
        code,
        start,
        end,
        query
      });
    }

    if (/^[/\\]/.test(token)) {
      tagTokenHasClassToken = false;
      attributesSet.clear();

      if (token === `/`) {
        return createDefaultInterpreterError(`Empty Tag Token`);
      } else if (token.endsWith(`/`)
             || token.endsWith(`\\`)) {
        return createInterpreterError({
          code: `Trailing Forward Slash In Tag Token`,
          start: end - 1,
          end,
          query
        });
      }
    } else if (token.startsWith(`.`)) {
      if (token === `.`) {
        return createDefaultInterpreterError(`Empty Class Token`);
      }
      
      const indexOfDoubleDot = token.indexOf(`..`);

      if (indexOfDoubleDot !== -1) {
        return createInterpreterError({
          code: `Double Dot Sequence Class Token`,
          start: start + indexOfDoubleDot,
          end: start + indexOfDoubleDot + `..`.length,
          query
        });
      } else if (token.endsWith(`.`)) {
        return createInterpreterError({
          code: `Trailing Dot In Class Token`,
          start: end - 1,
          end,
          query
        });
      } else if (tagTokenHasClassToken) {
        return createDefaultInterpreterError(`Multiple Class Tokens For One Tag Token`);
      }

      const classes = token.split(`.`).filter(Boolean);
      const seen = new Set();
      let nameStart = start + 1;

      for (const className of classes) {
        if (seen.has(className)) {
          return createInterpreterError({
            code: `Duplicate Class Names In Class Token`,
            start: nameStart,
            end: nameStart + className.length,
            query
          });
        }

        seen.add(className);
        nameStart += className.length + 1;
      }

      tagTokenHasClassToken = true;
    } else {
      if (token.includes(`"`)) {
        const firstQuote = token.indexOf(`"`);
        const lastQuote = token.lastIndexOf(`"`);

        if (lastQuote !== token.length - 1) {
          return createInterpreterError({
            code: `Trailing Characters After Attribute Value`,
            start: start + lastQuote,
            end: start + token.length,
            query,
          });
        } else if (lastQuote - firstQuote === 1) {
          return createInterpreterError({
            code: `Empty Attribute Value`,
            start: start + firstQuote,
            end: start + lastQuote + 1,
            query
          });
        }
      }

      const valueStart = token.indexOf(`"`);
      let attributeName = valueStart === -1
        ? token
        : token.slice(0, valueStart);
      attributeName = attributeName.toLowerCase();

      if (attributeName === `class`) {
        return createDefaultInterpreterError(`Class Attribute In Attribute Token`);
      }

      if (attributesSet.has(attributeName)) {
        return createDefaultInterpreterError(`Duplicate Attribute Name In Attribute token`);
      }

      attributesSet.add(attributeName);
    }
  }

  return {};
}

interface Branch {
  tag: {
	  name: string,
	  start: number,
	  end: number
  },
  classes: {
    token: string,
    start: number,
    end: number
  },
  attributes: {
    token: string,
    start: number,
    end: number
  }[],
  branches: Branch[]
}

function createBranches(tokens: Token[]): Branch[] {
  function createBranch({name = `p`, start = -1, end = -1} = {}): Branch {
    return {
      tag: {
        name,
        start,
        end,
      },
      classes: {
        token: ``,
        start: -1,
        end: -1
      },
      attributes: [],
      branches: []
    }
  }

  const branches: Branch[] = [];
  let currentBranch!: Branch;

  if (!/^[/\\]/.test(tokens[0].string)) {
    const branch = createBranch();

    branches.push(branch);
    currentBranch = branch;
  }

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (/^[/\\]/.test(token.string)) {
      const tagNames = [...token.string.matchAll(/[^/\\]+/g)].map(match => ({
        name: match[0],
        start: token.start + match.index,
        end: token.start + match.index + match[0].length
      }));
      const tokenBranches = tagNames.map(tag => {
        const branch = createBranch(tag);

        branches.push(branch)
        return branch;
      });

      currentBranch = tokenBranches[0];
    } else if (token.string.startsWith(`.`)) {
      currentBranch.classes.token = token.string;
      currentBranch.classes.start = token.start;
      currentBranch.classes.end = token.end;
    } else {
      currentBranch.attributes.push({token: token.string, ...token});
    }
  }

  return branches;
}

interface Root {
  tag: null,
  classes: null,
  attributes: null,
  branches: Branch[]
}

export function constructTreeFrom(branches: 
  Branch[],
  tokens: Token[],
  query: string
): Root | InterpreterErrorMessage {
  const tagTokens = tokens.filter(token => /^[/\\]/.test(token.string));
  const directives = [];

  for (const {string, start} of tagTokens) {
    directives.push(
      ...[...string.matchAll(/[/\\]+/g)].map(match => ({
        directive: match[0],
        start: start + match.index,
        end: start + match.index + match[0].length
      }))
    );
  }

  const root: Root = {
    tag: null,
    classes: null,
    attributes: null,
    branches: []
  }
  let currentBranch = branches[0];
  type BranchPath = [Root, Branch, ...Branch[]];
  let branchPath: BranchPath = [root, branches[0]];

  root.branches.push(branches[0]);
  // An implicit default <p> has no leading tag directive to consume. Only
  // discard the first directive when the first branch came from a tag token.
  if (branches[0].tag.start !== -1) {
    directives.shift();
  }

// if first tag is explicit, don't skip the first directive and push children to root
// if first tag is implicit, don't skip the first directive and push children to root

  for (let i = 0; i < directives.length; i++) {
    const branch = branches[i + 1];

    if (directives[i].directive === `/`) {
      currentBranch.branches.push(branch);
    } else {
      const ascensions = directives[i].directive.length;

      if (ascensions >= branchPath.length) {
        return createInterpreterError({
          code: `Tree Ascension Directive Went Below Root`,
          start: directives[i].start,
          end: directives[i].end,
          query
        });
      }

      branchPath.splice(-ascensions, ascensions);

      let previousBranch = branchPath[branchPath.length - 1];

      previousBranch.branches.push(branch);
    }

    currentBranch = branch;
    branchPath.push(branch);
  }

  return root;
}

export function transformTreeToDOM(
  {
    tag,
    classes,
    attributes,
    branches
  }: Branch,
  query: string
): Element | InterpreterErrorMessage {
  let element: Element;

  try {
    element = document.createElement(tag.name);
  } catch (error) {
    if (!(error instanceof DOMException)) {
      throw error;
    }

    return createInterpreterError({
      isNativeException: true,
      code: `Invalid Tag Name`,
      start: tag.start,
      end: tag.end,
      query
    });
  }

  if (classes.token.length) {
    const classNames = classes.token.split(`.`).filter(Boolean);
  
    element.classList.add(...classNames);
  }

  for (const {token, start, end} of attributes) {
    const valueStart = token.indexOf(`"`);
    let attributeName = token; 
    let attributeValue = ``;

    if (valueStart !== -1) {
      attributeName = token.slice(0, valueStart)
      attributeValue = escapeAttribute(token.slice(valueStart + 1, token.length));
    }

    try {
      element.setAttribute(attributeName, attributeValue);
    } catch (error) {
      if (!(error instanceof DOMException)) {
        throw error;
      }

      return createInterpreterError({
        isNativeException: true,
        code: `Invalid Attribute Name`,
        start,
        end: valueStart === -1 ? end : start + valueStart,
        query
      });
    }
  }

  for (const branch of branches) {
    const DOMBranch = transformTreeToDOM(branch, query);

    if (`error` in DOMBranch) {
      return DOMBranch;
    }

    element.append(DOMBranch)
  }

  return element;
}

function escapeAttribute(value: string): string {
  let escapedValue = ``;

  for (let i = 0; i < value.length; i++) {
    const char = value[i];

    if (char === `\\`) {
      const nextChar = value[i + 1];

      if (nextChar === `\\`
      || nextChar === `"`) {
        escapedValue += nextChar;
        i++;
        continue;
      }

      escapedValue += char;
      continue;
    }

    escapedValue += char;
  }

  return escapedValue;
}



/*

tag names = branches
/ nest the following as a child of the previous element.
\ add the following as a sibling after the previous element.
\\+ add the following as a sibling after the parent of a preceeding element found at n level.

*/

/*

/div/header/h1\p\\main/section/h2\p\ul/li\li\\\aside/h2\p\\\footer/p\nav/a\a

/div/header/h1\\p\\\\main/section/h2\\p\\ul/li\\li\\\\\\aside/h2\\p\\\\\\footer/p\\nav/a\\a

<div>
	<header>
		<h1></h1>
		<p></p>
	</header>

	<main>
		<section>
			<h2></h2>
			<p></p>
			<ul>
				<li></li>
				<li></li>
			</ul>
		</section>

		<aside>
			<h2></h2>
			<p></p>
		</aside>
	</main>

	<footer>
		<p></p>
		<nav>
			<a></a>
			<a></a>
		</nav>
	</footer>
</div>

*/

/*

/div .box model /p .text

<div class="box" model>
  <p class="text"></p>
</div>

/div .box model \\p .text

<div class="box" model></div>
<p> class="text"</p>

\\div .box model \\p .text

<div class="box" model></div>
<p class="text"></p>

.box model \\p .text

<p class="box" model></p>
<p class="text"></p>

*/

/*

Tokenizer returns tokens or non-native errors.

If tokenizer returned an error, it has returned one of these exclusive error types:
  1. Unnamed Token Attribute
  2. Unnamed And Unclosed Token Attribute
  4. Duplicate Token Attribute Value
  3. Unclosed Or Unescaped Quote Token Attribute Value

1/ Attribute token is unnamed iff it includes double quotes ("") and it doesn't contain a character before their first occurence.
E. g.
  a. "value"
  b. ""

3/ Attribute token is "unclosed or unescaped" iff it is not unnamed and the count of double quotes ("") which aren't preceded by a backward slash (\) is odd.

Attribute value is valid iff it contains a count of unescaped double quote (") character two times.

*/
