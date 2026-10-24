'use client';

import { useEffect } from 'react';
import makeElementFrom from '../text-to-element-interpreter';

export default function TestPage() {
	useEffect(() => {

const testInputs: string[] = [
	// Basic valid inputs
	"",
	" ",
	"hello",
	"/div",
	"/p",
	"/span",
	"/h1",
	"/custom-element",
	".card",
	".card.active",
	".a.b.c.d",
	"id",
	"disabled",
	"hidden",
	"title\"Hello\"",
	"data-id\"123\"",

	// Combined valid inputs
	"/div .card",
	"/div .card.active",
	"/div id\"main\"",
	"/div .card title\"Hello\"",
	"/div .card.active id\"main\" hidden",
	"/button .primary disabled title\"Submit\"",
	"/input type\"text\" required",
	"/a href\"https://example.com\" target\"_blank\"",
	"/div data-value\"hello world\"",
	"/div title\"Hello, world!\"",
	"/div title\"a=b c=d\"",
	"/div title\"/div .class\"",

	// Token order
	".card /div",
	"title\"Hello\" /div",
	"disabled .card /button",
	"id\"main\" /div .card",
	".first title\"Hello\" .second /div",
	"/div title\"Hello\" .card hidden",

	// Whitespace
	"   /div   ",
	"/div    .card",
	"/div\t.card",
	"/div\n.card",
	"/div\r\n.card",
	"/div \t\n .card",
	"title\"hello world\"",
	"title\"  hello  \"",
	"title\"hello\tworld\"",
	"title\"hello\nworld\"",

	// Escaping (JavaScript string escaping included)
	'title"Say \\"hello\\""',
	'title"Backslash: \\\\"',
	'title"Quote: \\" and slash: \\\\"',
	'title"hello\\\\world"',
	'title"\\\\"',
	'title"\\""',

	// Invalid characters
	"@",
	"#id",
	"!important",
	"$variable",
	"%value",
	"&",
	"*",
	"(",
	")",
	"[",
	"]",
	"{",
	"}",
	";",
	":",
	"=",
	"+",
	"?",
	"|",
	"`",
	"é",
	"😀",
	"/div @invalid",
	".card#id",
	"title\"hello\"@",

	// Invalid tag syntax
	"/",
	"//",
	"//div",
	"/123",
	"/-div",
	"/div!",
	"/div/span",
	"/div /span",
	"/div /div",
	"/div /p /span",
	"/div .card /span",

	// Invalid class syntax
	".",
	"..",
	"...",
	".123",
	".-",
	".card.",
	".card..active",
	".card!",
	".card@active",
	".card#id",
	".card\"value\"",

	// Duplicate and conflicting classes
	".card .card",
	".card.card",
	".card .active .card",
	".card class\"card\"",
	"class\"card\" .card",
	"/div .a class\"b\"",
	"/div class\"a\" .b",

	// Invalid attributes
	"123",
	"-name",
	"name!",
	"name@",
	"name=value",
	"name'value'",
	"name\"\"",
	"title\"\"",
	"id\"\"",
	"/div title\"\"",
	"title\"hello\"world",
	"title\"hello\"\"world\"",
	"title\"hello\"extra\"value\"",

	// Duplicate attributes
	"id id",
	"id\"a\" id\"b\"",
	"title\"a\" title\"b\"",
	"disabled disabled",
	"id ID",
	"ID id",
	"Title\"a\" title\"b\"",
	"/div id\"a\" .card id\"b\"",
	"data-id\"1\" data-id\"2\"",

	// Unclosed quotes
	'title"',
	'title"hello',
	'title"hello world',
	'/div title"hello',
	'title"hello\\"',
	'title"hello\\\\',
	'title"hello" description"world',
	'title"hello" description"world\\"',

	// Invalid escape sequences
	'title"\\n"',
	'title"\\t"',
	'title"\\x"',
	'title"\\u1234"',
	'title"\\q"',
	'title"\\/"',
	'title"\\."',
	'title"\\ "',
	'title"abc\\def"',

	// Quotes outside attribute values
	'"hello"',
	'""',
	'"',
	'hello"',
	'hello"world"',
	'/div "hello"',
	'.card "hello"',

	// Missing token separators
	"/div.card",
	"/divtitle\"hello\"",
	".cardtitle\"hello\"",
	"disabledrequired",
	"title\"hello\"disabled",
	"title\"hello\".card",
	".card/div",
	"id\"a\"/div",

	// HTML-related edge cases
	"/script",
	"/style",
	"/template",
	"/svg",
	"/input",
	"/br",
	"/my-component",
	"onclick\"alert(1)\"",
	"style\"color:red\"",
	"innerHTML\"<b>Hello</b>\"",
	"title\"<script>alert(1)</script>\"",
	"href\"javascript:alert(1)\"",

	// Long and unusual inputs
	"/div .a.b.c.d.e.f.g.h.i.j",
	"/div a b c d e f g h i j",
	"/div title\"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\"",
	"/div data-a\"1\" data-b\"2\" data-c\"3\"",
	"/div .card title\"hello world\" disabled id\"x\"",

	// Repeated separators
	"////",
	"....",
	"\"\"\"\"",
	"/div //span",
	".a..b..c",
	"title\"a\"\"b\"\"c\"",
];

  testInputs.forEach((input, idx) => {
    try {
      const result = makeElementFrom(input);

      if (result instanceof Element) {
        console.log(
          idx + `: ` + input,
          result
        );
      } else {
        console.log(result);
      }
    } catch (error) {
      console.log(
        idx + `: ` + input + `\n`
        + error
      );
    }
  });
	}, []);
}