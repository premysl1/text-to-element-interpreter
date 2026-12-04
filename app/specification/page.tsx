export default function SpecificationPage() {
  return (
    <main id="Specification">
      <ol>
        <li>
          <i>Query</i> is a string supplied by the user to the interpreter.
        </li>
        <li>The query is the interpreter's only input.</li>
        <li>
          If the query is empty or contains only whitespace, the interpreter
          returns an empty <code>&lt;p&gt;</code> element.
        </li>
        <li>
          <i>Token</i> is a contiguous sequence of query characters. Whitespace
          separates tokens, except that whitespace inside a quoted attribute
          value belongs to that attribute token.
        </li>
        <li>
          A token's type is determined by its first character:
          <ol>
            <li>
              A token beginning with <code>/</code> or <code>\</code> is a{" "}
              <i>tag token</i>.
            </li>
            <li>
              A token beginning with <code>.</code> is a <i>class token</i>.
            </li>
            <li>
              Any other token is an <i>attribute token</i>.
            </li>
          </ol>
        </li>
        <li>
          An attribute token consists of a non-empty attribute name, optionally
          followed by one quoted value. For example:{" "}
          <code>
            <pre>attributeName"value"</pre>
          </code>
          <ol>
            <li>
              The attribute name is the part before the first double quote, or
              the whole token if it has no double quote.
            </li>
            <li>
              A quoted value starts with a double quote immediately after the
              attribute name and ends at the first unescaped double quote.
            </li>
            <li>
              Inside a quoted value, <code>\"</code> represents a double quote
              and <code>\\</code> represents a backslash. A forward slash does
              not need escaping.
            </li>
            <li>
              The closing double quote must be the final character of the token.
            </li>
            <li>
              An attribute token may have no quoted value or one quoted value.
              It may not contain multiple values. For example, these forms are
              invalid:
              <ul>
                <li>
                  <code>attributeName"value""</code>
                </li>
                <li>
                  <code>attributeName"value"""</code>
                </li>
                <li>
                  <code>attributeName"value""valueTwo"</code>
                </li>
              </ul>
            </li>
            <li>A quoted value must not be empty.</li>
          </ol>
        </li>
        <li>Tag tokens and class tokens do not contain whitespace.</li>
        <li>
          <i>Attribute token value</i> is the content between the opening and
          closing double quotes, with <code>\"</code> decoded as <code>"</code>{" "}
          and <code>\\</code> decoded as <code>\</code>. If an attribute token
          has no quoted value, its value is the empty string.
        </li>
        <li>
          Tag name is contiguous character selection starting right after a
          forward slash or backslash and ending right before the nearest forward
          slash or backslash.
        </li>
        <li>
          A tag token is invalid if:
          <ol>
            <li>
              It consists of only a <code>/</code> or only a <code>\</code>.
            </li>
            <li>
              One of its ascension directives would move the element below the
              root.
            </li>
            <li>
              One of its tag names causes <code>document.createElement</code> to
              throw an exception.
            </li>
          </ol>
        </li>
        <li>
          Class name is contiguous character selection starting right after dot
          and ending right before the nearest a dot.
        </li>
        <li>
          A class token is invalid if:
          <ol>
            <li>
              It is exactly: <code>.</code>
            </li>
            <li>
              It contains: <code>..</code>
            </li>
            <li>
              Its last character is: <code>.</code>
            </li>
            <li>Another class token occurs earlier for the same element.</li>
            <li>It contains the same class name more than once.</li>
            <li>
              One of its class names causes <code>element.classList.add</code>{" "}
              to throw an exception.
            </li>
          </ol>
        </li>
      </ol>
      <section>
        <h2>Interpreter return values</h2>
        <p>
          <code>createElementFrom(query)</code> returns one of the following:
        </p>
        <ul>
          <li>
            A single <code>Element</code> when the query produces one root
            element. An empty or whitespace-only query produces an empty{" "}
            <code>&lt;p&gt;</code> element.
          </li>
          <li>
            An array of <code>Element</code> objects when the query produces
            multiple root elements. These are sibling roots, represented as
            separate elements rather than wrapped in an additional element.
          </li>
          <li>
            An error object with the shape{" "}
            <code>&#123; error: string, at: string &#125;</code> when
            tokenization, validation, tree construction, or DOM creation reports
            an error. <code>error</code> names the error; <code>at</code>{" "}
            contains the query with the relevant source text marked using a{" "}
            <code>&lt;code&gt;</code> element.
          </li>
          <li>
            An array containing elements and/or error objects if DOM creation
            reports an error while converting one of several root branches.
          </li>
        </ul>
      </section>
      <section>
        <h2>Tag directives</h2>
        <p>
          A tag token contains tag names and the slash characters that introduce
          them. Each slash run immediately before a tag name is a directive for
          placing that element in the tree. The first directive introduces the
          first root element and does not place it relative to a previous
          element.
        </p>
        <ul>
          <li>
            <code>/</code> places the following element as a child of the
            preceding element.
          </li>
          <li>
            <code>\</code> places the following element as a sibling of the
            preceding element, under the preceding element's parent.
          </li>
          <li>
            A run of two or more backslashes ascends that many levels from the
            preceding element, then places the following element under the
            resulting parent. If the ascent would pass the root, the query is
            invalid.
          </li>
        </ul>
        <p>
          A sibling of the root element is another root element. If a query
          creates more than one root, <code>createElementFrom</code> returns an
          array in root order.
        </p>
        <p>
          In a tag token, each adjacent pair of forward slashes inserts a{" "}
          <code>div</code> between the surrounding tag directives. A tag token
          ending in <code>/</code> inserts a final <code>div</code>. For example,
          <code>/section//p/</code> is interpreted as{" "}
          <code>/section/div/p/div</code>. These insertions do not affect
          attribute values or class tokens.
        </p>
      </section>
      <section>
        <h2>Examples</h2>
        <p>
          Each example shows a query and its resulting element structure. The
          notation shown in the query is literal input to{" "}
          <code>createElementFrom</code>.
        </p>
        <ol>
          <li>
            <p>Make a nested list. A slash introduces a child:</p>
            <code>/ul .shopping-list /li /li</code>
            <p>Result:</p>
            <code>
              &lt;ul
              class="shopping-list"&gt;&lt;li&gt;&lt;/li&gt;&lt;li&gt;&lt;/li&gt;&lt;/ul&gt;
            </code>
          </li>
          <li>
            <p>
              Make sibling children. One backslash ascends from the first{" "}
              <code>li</code> to the <code>ul</code>, so the second{" "}
              <code>li</code> is its sibling:
            </p>
            <code>/ul /li .item title"First" \li .item title"Second"</code>
            <p>Result:</p>
            <code>
              &lt;ul&gt;&lt;li class="item" title="First"&gt;&lt;/li&gt;&lt;li
              class="item" title="Second"&gt;&lt;/li&gt;&lt;/ul&gt;
            </code>
          </li>
          <li>
            <p>
              Make two root siblings. The result is an array containing an{" "}
              <code>h1</code> and a <code>p</code>:
            </p>
            <code>/h1 \p</code>
            <p>Resulting array, shown as separate HTML elements:</p>
            <code>[&lt;h1&gt;&lt;/h1&gt;, &lt;p&gt;&lt;/p&gt;]</code>
          </li>
          <li>
            <p>Make an attribute value containing whitespace:</p>
            <code>/a href"https://example.com" title"Open this page"</code>
            <p>Result:</p>
            <code>
              &lt;a href="https://example.com" title="Open this
              page"&gt;&lt;/a&gt;
            </code>
          </li>
          <li>
            <p>
              Build several nested branches with child and sibling directives:
            </p>
            <code>
              createElementFrom(`/body/html/header/a\\a\\\\hgroup/h1\\p\\\\main/h2\\p\\p\\p\\p\\\\footer/h2\\ul/li\\li\\li\\li\\address`)
            </code>
            <p>Result:</p>
            <pre>
              <code>
                &lt;body&gt; &lt;html&gt; &lt;header&gt; &lt;a&gt;&lt;/a&gt;
                &lt;a&gt;&lt;/a&gt; &lt;/header&gt; &lt;hgroup&gt;
                &lt;h1&gt;&lt;/h1&gt; &lt;p&gt;&lt;/p&gt; &lt;/hgroup&gt;
                &lt;main&gt; &lt;h2&gt;&lt;/h2&gt; &lt;p&gt;&lt;/p&gt;
                &lt;p&gt;&lt;/p&gt; &lt;p&gt;&lt;/p&gt; &lt;p&gt;&lt;/p&gt;
                &lt;/main&gt; &lt;footer&gt; &lt;h2&gt;&lt;/h2&gt; &lt;ul&gt;
                &lt;li&gt;&lt;/li&gt; &lt;li&gt;&lt;/li&gt;
                &lt;li&gt;&lt;/li&gt; &lt;li&gt;&lt;/li&gt; &lt;/ul&gt;
                &lt;address&gt;&lt;/address&gt; &lt;/footer&gt; &lt;/html&gt;
                &lt;/body&gt;
              </code>
            </pre>
          </li>
        </ol>
      </section>
      <section>
        <h2>(verbalized) Interpreter architecture:</h2>
        <ol>
          <li>tokenize</li>
          <li>validate</li>
          <li>create branches</li>
          <li>construct tree from branches</li>
          <li>create DOM from tree</li>
        </ol>
      </section>
    </main>
  );
}
