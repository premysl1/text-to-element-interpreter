import createElementWithText from "./createElementWithText";

interface InterpreterError {
  isNativeException?: boolean;
  code: string;
  start: number;
  end: number;
  query: string;
}

interface InterpreterErrorMessage {
  error: string;
  at: string;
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
  const type =
    isNativeException === true ? `Native Exception` : `Interpreter Error`;
  const error = query.slice(start, end);
  const highlighted = createElementWithText(`code`, error).outerHTML;

  return {
    error: `${type}: ${code}`,
    at: query.slice(0, start) + highlighted + query.slice(end),
  };
}

interface Token {
  string: string;
  start: number;
  end: number;
}

type Tokens = Token[];

export function tokenize(query: string): Tokens | InterpreterErrorMessage {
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
          const match = /\s/.exec(query.slice(i));
          const lastWhitespace = match !== null
            ? i + match.index
            : query.length; 

          if (query.slice(i + 1).indexOf(`"`) !== -1) {
            return createInterpreterError({
              code: `Unnamed Attribute Token`,
              start: i,
              end: lastWhitespace + 1,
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
        code: `Unclosed Or Unescaped Quote Attribute Token Value`,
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

export function validate(tokens: Token[], query: string) {
  debugger;
  let tagTokenHasClassToken = true;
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
      
      const indexOfDoubleDot = query.indexOf(`..`, start);

      if (indexOfDoubleDot !== -1) {
        return createInterpreterError({
          code: `Double Dot Sequence Class Token`,
          start: indexOfDoubleDot,
          end: indexOfDoubleDot + `..`.length - 1,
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
        const firstIndexOf = token.indexOf(`"`);
        const lastIndexOf = token.lastIndexOf(`"`);

        if (lastIndexOf !== token.length - 1) {
          return createInterpreterError({
            code: `Trailing Characters After Attribute Value`,
            start: lastIndexOf,
            end: token.length,
            query,
          });
        } else if (firstIndexOf - lastIndexOf === 1) {
          return createInterpreterError({
            code: `Empty Attribute Value`,
            start: firstIndexOf,
            end: lastIndexOf + 1,
            query
          });
        }

        const validIs = isValid(token.slice(0, firstIndexOf), token.slice(0, firstIndexOf));

        if (validIs) {
          return validIs;
        }
      } else {
        const validIs = isValid(token, token);

        if (validIs) {
          return validIs;
        }
      }

      function isValid(name: string, attribute: string) {
        if (name === `class`) {
          return createDefaultInterpreterError(`Class Attribute In Attribute Token`);
        }

        if (attributesSet.has(attribute)) {
          return createDefaultInterpreterError(`Duplicate Attribute Name In Attribute token`);
        }
      }

      attributesSet.add(token);
    }
  }

  return `Success`;
}

/*

/div .box model /p .text

<div class="box" model>
  <p class="text"></p>
</div>

/div .box model \p .text

<div class="box" model>
</div>
<p> class="text"</p>

\div .box model \p .text

<div class="box" model>
</div>
<p class="text"></p>

.box model \p .text

<p class="box" model>
</p>
<p class="text"></p>

1. tokenize
2. validate
3. create branches
4. build tree
5. append tree to the DOM

*/

export function createElementFrom(query: string): Element | InterpreterErrorMessage | (Element | InterpreterErrorMessage)[] {
  query = query.trim();

  let tokens = tokenize(query);

  if (`error` in tokens) {
    return tokens;
  }

  const result = validate(tokens, query);

  if (result !== `Success`) {
    return result;
  }

  const clearedTokens = tokens.map(token => token.string);
  const branches = createBranches(clearedTokens);
  const tagPath = clearedTokens.filter(token => /^[/\\]/.test(token)).join(``);
  const tree = constructTreeFrom(branches, tagPath, query);

  if (`error` in tree) {
    return tree;
  }

  if (tree.branches.length === 1) {
    return transformTreeToDOM(tree.branches[0], query);
  } else {
    return tree.branches.map(branch => transformTreeToDOM(branch, query))
  }
}

// tag names = branches

interface Branch {
  tag: string,
  classes: string,
  attributes: string[],
  branches: Branch[]
}

function createBranches(clearedTokens: string[]) {
  function createBranch(tag = `p`): Branch {
    return {
      tag,
      classes: ``,
      attributes: [],
      branches: []
    }
  }

  const branches: Branch[] = [];
  let currentBranch!: Branch;

  if (!/^[/\\]/.test(clearedTokens[0])) {
    const branch = createBranch();

    branches.push(branch);
    currentBranch = branch;
  }

  for (let i = 0; i < clearedTokens.length; i++) {
    const token = clearedTokens[i];

    if (/^[/\\]/.test(token)) {
      const tagNames = token.split(/[/\\]/).filter(Boolean);
      const tokenBranches = tagNames.map(tag => {
        const branch = createBranch(tag);

        branches.push(branch)
        return branch;
      });

      currentBranch = tokenBranches[0];
    } else if (token.startsWith(`.`)) {
      currentBranch.classes = token;
    } else {
      currentBranch.attributes.push(token);
    }
  }

  return branches;
}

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

interface Root {
  tag: null,
  classes: null,
  attributes: null,
  branches: Branch[]
}

export function constructTreeFrom(branches: 
  Branch[],
  tagPath: string,
  query: string
) {
  const directives = tagPath.split(/[^/\\]/).filter(element => element.length);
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
  directives.shift();

  for (let i = 0; i < directives.length; i++) {
    const branch = branches[i + 1];

    if (directives[i] === `/`) {
      currentBranch.branches.push(branch);
    } else {
      const ascensions = directives[i].length;

      if (ascensions >= branchPath.length) {
        return createInterpreterError({
          code: `Invalid Ascension`,
          start: 0,
          end: query.length,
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

//console.log(
//  buildTreeFrom(
//    constructTreeFrom(`/div/div/div/a\\\\\\div/div/b\\c\\\\d\\\\div/e`)
//  )
//);

// / nest the following as a child of the previous element
// \ add the following as a sibling after the previous element
// \\+ add the following as a sibling after
// the parent of a preceeding element found at n level
// potentially |+ last tag element repetion

//export function buildTreeFrom(branch: Branch) {
//	const element = document.createElement(branch.tag);

//	for (const child of branch.branches) {
//		element.append(buildTreeFrom(child));
//	}

//	return element;
//}

export function transformTreeToDOM(tree: Branch, query: string): Element | InterpreterErrorMessage {
  let element: Element;

  try {
    element = document.createElement(tree.tag);
  } catch (error) {
    if (!(error instanceof DOMException)) {
      throw error;
    }

    return createInterpreterError({
      isNativeException: true,
      code: `Invalid Tag Name`,
      start: 0,
      end: query.length,
      query,
    });
  }

  const classes = tree.classes.split(`.`).filter(Boolean);

  element.classList.add(...classes);

  for (const attribute of tree.attributes) {
    const firstIndexOf = attribute.indexOf(`"`);
    const lastIndexOf = attribute.lastIndexOf(`"`);
    let attributeName = attribute; 
    let attributeValue = ``;

    if (firstIndexOf !== -1) {
      attributeName = attribute.slice(0, firstIndexOf + 1)
      attributeValue = escapeAttribute(attribute.slice(firstIndexOf, lastIndexOf + 1));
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
        start: 0,
        end: query.length,
        query,
      });
    }
  }

  for (const branch of tree.branches) {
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