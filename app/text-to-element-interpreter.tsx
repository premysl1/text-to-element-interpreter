function createInterpreterError(error: string, code: string, start: number, end: number, query: string) {
	return {
		error: `Interpreter Error: ${error}`,
		code,
		start,
		end,
		query
	};
}

function tokenizeQuery(query: string) {
	const tokens = [];
	let i = 0;

	while (i < query.length) {
		if (/\s/.test(query[i])) {
			i++;
			continue;
		}

		const start = i;
		let inQuotes = false;

		while (i < query.length) {
			const char = query[i];

			if (inQuotes && char === `\\`) {
				const nextChar = query[i + 1];

				if (nextChar === `\\` || nextChar === `"`) {
					i += 2;
					continue;
				}
			}

			if (char === `"`) {
				inQuotes = !inQuotes;
				i++;
				continue;
			}

			if (!inQuotes && /\s/.test(char)) {
				break;
			}

			i++;
		}

		if (inQuotes) {
			return createInterpreterError(
        `UNCLOSED QUOTE`,
				`Unclosed quoted value.`,
				start,
				query.length,
				query
			);
		}

		tokens.push({
			raw: query.slice(start, i),
			start,
			end: i
		});
	}

	return tokens;
}

function decodeAttribute(value: string) {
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

interface Token {
	raw: string,
	start: number,
	end: number
};

type Tokens = Token[];

function parse(query: string, tokens: Tokens) {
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

	const spec: Spec = {
		tag: `p`,
		classes: [],
		attributes: []
	};

  const attributeNames = new Set<string>();
	let hasTagToken = false;
  let hasClassToken = false;

	for (const token of tokens) {
		const { raw, start, end } = token;

		if (raw.startsWith(`/`)) {
			if (hasTagToken) {
				return createInterpreterError(
          `MULTIPLE TAGS`,
					`Only one element name is allowed.`,
					start,
					end,
					query
				);
			}

			const tag = raw.slice(1);

			if (!tag || tag.includes(`"`)) {
				return createInterpreterError(
          `INVALID TAG`,
					`Invalid or empty element name.`,
					start,
					end,
					query
				);
			}

			spec.tag = tag;
			hasTagToken = true;
			continue;
		}

		if (raw.startsWith(`.`)) {
			const classes = raw.slice(1).split(`.`);

			if (classes.some(className => !className)) {
				return createInterpreterError(
          `Invalid Class Token`,
					`Double dot sequence "..", inside a class token is invalid.`,
					start,
					end,
					query
				);
			} else if (classes.some(className => /\s/.test(className))) {
				return createInterpreterError(
          `Invalid Class Token`,
					`Whitespace inside a class token is invalid.`,
					start,
					end,
					query
				);
			}

			spec.classes.push(...classes);
			continue;
		}

		const quoteIndex = raw.indexOf(`"`);

		let name: string;
		let value = ``;

		if (quoteIndex === -1) {
			name = raw;
		} else {
			name = raw.slice(0, quoteIndex);

			if (!name || !raw.endsWith(`"`)) {
				return createInterpreterError(
          `INVALID ATTRIBUTE`,
					`Invalid attribute syntax.`,
					start,
					end,
					query
				);
			}

			const rawValue = raw.slice(quoteIndex + 1, -1);

			if (!rawValue) {
				return createInterpreterError(
          `EMPTY VALUE`,
					`Attribute values cannot be empty.`,
					start,
					end,
					query
				);
			}

			value = decodeAttribute(rawValue);
		}

		if (name.includes(`"`)) {
			return createInterpreterError(
        `INVALID ATTRIBUTE`,
				`Unexpected quote in attribute name.`,
				start,
				end,
				query
			);
		}

		const normalizedName = name.toLowerCase();

		if (attributeNames.has(normalizedName)) {
			return createInterpreterError(
        `DUPLICATE ATTRIBUTE`,
				`Duplicate attribute "${name}".`,
				start,
				end,
				query
			);
		}

		attributeNames.add(normalizedName);

		if (normalizedName === `class`) {
      return createInterpreterError(
        `ATTRIBUTE CLASS`,
        `Attribute classes are invalid.`,
        token.start,
        token.end,
        query
      );
		}

		spec.attributes.push({name, value, token});
	}

	return spec;
}

export default function makeElementFrom(query: string) {
	const tokens = tokenizeQuery(query);

	if (!Array.isArray(tokens)) return tokens;

	const spec = parse(query, tokens);

  if (`error` in spec) return spec;

	let element: Element;

	try {
		element = document.createElement(spec.tag);

		if (spec.classes.length) {
			element.classList.add(...spec.classes);
		}

		for (const { name, value, token } of spec.attributes) {
			try {
				element.setAttribute(name, value);
			} catch {
				return createInterpreterError(
          `INVALID ATTRIBUTE`,
					`Invalid attribute name "${name}".`,
					token.start,
					token.end,
					query
				);
			}
		}
	} catch {
		const token = tokens.find(token =>
			token.raw === `/${spec.tag}`
		);

		return createInterpreterError(
      `Invalid Tag Token`,
			`Tag token name "${spec.tag}" is invalid.`,
			token?.start ?? 0,
			token?.end ?? query.length,
			query
		);
	}

	return element;
}