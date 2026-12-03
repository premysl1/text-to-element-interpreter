import Terminal from "./Terminal";

export default function Page() {
  return (
    <main id="Interpreter">
      <hgroup>
        <h1>Text-to-Element-Interpreter</h1>
        <p>
          Write a single line of text to create HTML element trees with classes
          and attributes.
        </p>
        <p>
          Serialized output is printed below, and not serialized pretty output
          is printed in DevTools Console, due to JavaScript lacking a native way
          to display HTML elements.
        </p>
        <p>
          <a href="/specification">Read the interpreter specification</a>
        </p>
      </hgroup>
      <Terminal />
    </main>
  );
}
