import createElementWithText from './createElementWithText';

interface InterpreterError {
  isNativeException?: boolean,
  code: string,
  start: number,
  end: number,
  query: string
}

interface InterpreterErrorMessage {
  info: string,
  at: string
}

function createInterpreterError(obj: InterpreterError): InterpreterErrorMessage {
  const {isNativeException, code, start, end, query} = obj;
  const type = isNativeException === true
    ? `Native Exception`
    : `Interpreter Error`;
  const error = query.slice(start, end);
  const highlighted = createElementWithText(`code`, error).outerHTML;

	return {
		info: `${type}: ${code}`,
    at: query.slice(0, start) + highlighted + query.slice(end)
	};
}

interface Token {
	str: string,
	start: number,
	end: number
};

type Tokens = Token[];

function tokenize(query: string): Tokens | InterpreterErrorMessage {
	const tokens: Token[] = [];
	let i = 0;

	while (i < query.length) {
		if (/\s/.test(query[i])) {
			i++;
			continue;
		}

		const start = i;
    let quoteStart: number | null = null;
		let inQuotes = false;

		while (i < query.length) {
			const char = query[i];

      if (char === `"`) {
        inQuotes = !inQuotes;

        if (inQuotes) {
          quoteStart = i;
        }

        if (!inQuotes && quoteStart !== null && quoteStart + 1 === i) {
          return createInterpreterError({
            code: `Empty Attribute Value`,
            start: quoteStart,
            end: i,
            query: query
          });
        }

        i++;

        if (!inQuotes && query[i] !== undefined && /\S/.test(query[i])) {
          const idx = query.indexOf(' ', i);
          const lastCharacter = idx !== - 1 ? idx : query.length;

          return createInterpreterError({
            code: `Trailing Characters After Attribute Value`,
            start: i,
            end: lastCharacter,
            query: query
          });
        }

        continue;
      } else if (inQuotes && char === `\\`) {
				const nextChar = query[i + 1];

				if (nextChar === `\\` || nextChar === `"`) {
					i += 2;
					continue;
				}
			} else if (!inQuotes && /\s/.test(char)) {
				break;
			}

			i++;
		}

		if (inQuotes) {
      return createInterpreterError({
        code: `Unclosed Quote Attribute Value`,
        start: typeof quoteStart === `number` ? quoteStart : 0,
        end: query.length,
        query: query
      });
		}

    tokens.push({
        str: query.slice(start, i),
        start,
        end: i
    });
	}

	return tokens;
}

function decodeAttribute(value: string): string {
	let decodedValue = ``;

	for (let i = 0; i < value.length; i++) {
		const char = value[i];

		if (char === `\\`) {
			const nextChar = value[i + 1];

			if (nextChar === `\\` || nextChar === `"`) {
				decodedValue += nextChar;
				i++;
				continue;
			}

			decodedValue += char;
			continue;
		}

		decodedValue += char;
	}

	return decodedValue;
}

interface Attribute {
  name: string,
  value: string,
  token: Token
}

interface Spec {
  tag: string,
  classes: string[],
  attributes: Attribute[]
}

function parse(query: string, tokens: Tokens): Spec | InterpreterErrorMessage {
	const spec: Spec = {
		tag: `p`,
		classes: [],
		attributes: []
	};

  const attributeNames = new Set<string>();
	let hasTagToken = false;
  let hasClassToken = false;

	for (const token of tokens) {
		const { str, start, end } = token;

    function shorthandCreateInterpreterError(code: string) {
      return createInterpreterError({
        code,
        start,
        end,
        query
      });
    }

		if (str.startsWith(`/`)) {
			if (!hasTagToken) {
        hasTagToken = true;
			} else {
				return shorthandCreateInterpreterError(
          `Multiple Tags`
				);
      }

			if (str.length === 1) {
				return shorthandCreateInterpreterError(
          `Empty Tag Token`
				);
			}

			spec.tag = str.replace(`/`, ``);
			continue;
		} else if (str.startsWith(`.`)) {
      if (!hasClassToken) {
        hasClassToken = true;
      } else {
        return shorthandCreateInterpreterError(
          `Multiple Class Tokens`
				);
      }

      if (str.length === 1) {
				return shorthandCreateInterpreterError(
          `Empty Class Token`
				);
			} else if (str.includes(`..`)) {
        return shorthandCreateInterpreterError(
          `Double Dot Class Sequence`
				);
			} else if (str.endsWith(`.`)) {
        return shorthandCreateInterpreterError(
          `Trailing Dot Class Token`
				);
      }

      const classes = str.replace(`.`, ``).split(`.`).filter(className => !!className.length);

      if (classes.length === [...new Set(classes)].length) {
        spec.classes.push(...classes);
        continue;
      } else {
        return shorthandCreateInterpreterError(
          `Duplicate Classes`
				);
      }
		} else {
      type UniqueAttributeName =
        | { ok: true; normalizedName: string }
        | { ok: false; error: InterpreterErrorMessage };

      function isNameUnique(name: string): UniqueAttributeName {
        const normalizedName = name.toLowerCase();

        if (!attributeNames.has(normalizedName)) {
          attributeNames.add(normalizedName);
          return {ok: true, normalizedName};
        } else {
          return {ok: false, error: shorthandCreateInterpreterError(`Duplicate Attribute Name`)};
        }
      }

      if (!str.includes(`"`)) {
        const uniqueness = isNameUnique(str);

        if (!uniqueness.ok) {
          return uniqueness.error;
        } else if (uniqueness.normalizedName === `class`) {
          return shorthandCreateInterpreterError(
            `Class Attribute`
          );
        }

        spec.attributes.push({name: str, value: ``, token});
      } else if (str.startsWith(`"`) && str.endsWith(`"`)) {
        return shorthandCreateInterpreterError(
          `Unnamed Attribute`
        );
      } else {
        const quoteIdx = str.indexOf(`"`);
        const name = str.slice(0, quoteIdx);
        const uniqueness = isNameUnique(name);

        if (!uniqueness.ok) {
          return uniqueness.error;
        } else if (uniqueness.normalizedName === `class`) {
          return shorthandCreateInterpreterError(
            `Class Attribute`
          );
        }

        const value = str.slice(quoteIdx + 1, -1);

        spec.attributes.push({name, value: decodeAttribute(value), token});
      }
    }
  }

	return spec;
}

export default function makeElementFrom(query: string): Element | InterpreterErrorMessage {
	const tokens = tokenize(query);

	if (!Array.isArray(tokens)) {
    return tokens;
  }

	const spec = parse(query, tokens);

  if (`info` in spec) {
    return spec;
  }

	let element: Element;

	try {
		element = document.createElement(spec.tag);
	} catch (error) {
			if (!(error instanceof DOMException)) throw error;

		const token = tokens.find(token =>
			token.str === `/${spec.tag}`
		);

		return createInterpreterError({
      isNativeException: true,
      code: `Invalid Tag Name`,
			start: token?.start ?? 0,
			end: token?.end ?? query.length,
			query: query
		});
	}

  if (!!spec.classes.length) {
    element.classList.add(...spec.classes);
  }

  for (const { name, value, token } of spec.attributes) {
    try {
      element.setAttribute(name, value);
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;

      return createInterpreterError({
        isNativeException: true,
        code: `Invalid Attribute Name`,
        start: token.start,
        end: token.end,
        query
      });
    }
  }

	return element;
}
