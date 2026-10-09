// component-fragments.mjs — extracts each component's markup fragment from the
// seeded _component-library.html. Each library entry wraps a component in a
// div with id=comp-... and a .comp-label header div; the fragment is the markup
// between the label and the wrapper close.
import fs from 'node:fs';
import path from 'node:path';

// Astro prerenders chunks inside outDir/.prerender; import.meta.url cannot
// reach src/. cwd is the project root for astro build and astro dev.
export function seededFile(name) {
  return path.join(process.cwd(), 'src', 'seeded', name);
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TAG_PATTERN = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

// Returns [innerStart, innerEnd] around the children of the element whose open
// tag begins at openIndex, scanning past balanced child elements of the same tag.
function elementInner(html, openIndex) {
  TAG_PATTERN.lastIndex = openIndex;
  const open = TAG_PATTERN.exec(html);
  if (open === null || open.index !== openIndex) {
    throw new Error('fragment-parse: no open tag at ' + openIndex);
  }
  const innerStart = open.index + open[0].length;
  const tag = open[2].toLowerCase();
  if (open[0].endsWith('/>') || VOID_TAGS.has(tag)) return [innerStart, innerStart];
  let depth = 1;
  for (;;) {
    const next = TAG_PATTERN.exec(html);
    if (next === null) throw new Error('fragment-parse: unclosed <' + tag + '> at ' + openIndex);
    const name = next[2].toLowerCase();
    const closing = next[1] === '/';
    if (name !== tag) continue;
    if (closing) {
      depth -= 1;
      if (depth === 0) return [innerStart, next.index];
    } else if (!next[0].endsWith('/>')) {
      depth += 1;
    }
  }
}

export function componentFragment(libraryHtml, componentId) {
  const marker = 'id="' + componentId + '"';
  const markerAt = libraryHtml.indexOf(marker);
  if (markerAt < 0) throw new Error('fragment-missing: ' + componentId + ' not in component library');
  const wrapperAt = libraryHtml.lastIndexOf('<div', markerAt);
  const [, wrapperInnerEnd] = elementInner(libraryHtml, wrapperAt);
  const labelAt = libraryHtml.indexOf('<div', markerAt);
  const [, labelInnerEnd] = elementInner(libraryHtml, labelAt);
  // labelInnerEnd is the label's close; the fragment runs from there to the
  // wrapper close. Slice the label's full element so its markup is excluded.
  const labelCloseTagEnd = libraryHtml.indexOf('>', labelInnerEnd) + 1;
  return libraryHtml.slice(labelCloseTagEnd, wrapperInnerEnd).trim();
}

export function loadComponentFragments(libraryPath) {
  const html = fs.readFileSync(libraryPath, 'utf8');
  const cache = new Map();
  return (componentId) => {
    if (!cache.has(componentId)) cache.set(componentId, componentFragment(html, componentId));
    return cache.get(componentId);
  };
}
