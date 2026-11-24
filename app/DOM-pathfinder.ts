//function makeDocEditable(parent) {
//	parent.setAttribute(`tabindex`, `0`);

//	if (parent.children === undefined) return;

//	[...parent.children].forEach(child => makeDocEditable(child));
//}

//document.addEventListener(`DOMContentLoaded`, () => makeDocEditable(document.body))

export default function findPath(element: Element, path = ``): string {
	if (element === document.body) return `~` + path;

	const id = element.getAttribute(`id`);
	let idOrTag;

	if (id === null) idOrTag = element.localName;
	else idOrTag = `#` + id;

  let ie = String([...element.parentElement!.children].indexOf(element) + 1);

  switch (ie) {
    case `1`: ie += `st`; break;
    case `2`: ie += `nd`; break;
    case `3`: ie += `rd`; break;
    default: ie += `th`;
  }

	path = `>` + `${ie}+` + idOrTag + path;

	return findPath(element.parentElement!, path);
}

//document.addEventListener(`keydown`, e => {
//	if (e.key !== `Tab`) return;
	
//	console.log(findPath(document.activeElement));
//});