export default function createHTMLElementWithText(
  tag: string,
  text: string,
): Element {
  const element = document.createElement(tag);

  element.textContent = text;

  return element;
}
