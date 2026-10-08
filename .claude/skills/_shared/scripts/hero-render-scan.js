/**
 * hero-render-scan — shared tag-scan helpers for hero render-target checks.
 *
 * Used by design-create-compositions hero-check.js (design time, with writer
 * inventory) and dev-build-astro section-contract.js (entry time, with entry
 * values). Both layers share these semantics: an H1 carrier is a prop
 * interpolated inside <h1>; a display prop belongs inside <p>, never <h2>.
 *
 * String heuristic over .astro sources (frontmatter and HTML comments
 * stripped). ponytail: naive tag scan, no HTML parser; upgrade path is
 * parse5 regions if components grow conditional H1 branches.
 */

function stripScanned(source) {
  let text = String(source == null ? '' : source).replace(/\r\n/g, '\n');
  if (text.startsWith('---')) {
    const end = text.indexOf('\n---', 3);
    if (end !== -1) text = text.slice(end + 4);
  }
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

function regions(source, tag) {
  const matches = [];
  const pattern = new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let match = pattern.exec(source);
  while (match) {
    matches.push(match[2]);
    match = pattern.exec(source);
  }
  return matches;
}

function interpolates(region, prop) {
  return new RegExp(`\\{[^\\{\\}]*\\b${prop}\\b[^\\{\\}]*\\}`).test(region);
}

function renderedIn(source, prop, tag) {
  return regions(stripScanned(source), tag).some((region) => interpolates(region, prop));
}

module.exports = { stripScanned, regions, interpolates, renderedIn };
