const { test, expect } = require('bun:test');
const fs = require('fs');
const path = require('path');
const { scanHtml } = require('./index');

const attributesPath = path.join(
  __dirname, '..', '..', 'constants', 'writer-content-attributes.json'
);
const writerAttributes = JSON.parse(fs.readFileSync(attributesPath, 'utf8')).attributes;

function reasons(html) {
  return scanHtml('fixture.html', html, writerAttributes).map(f => f.reason);
}

// Criterion: a raw blockquote marker that survived inline rendering leaks as
// `>` + space + opening quote mark in visible text; ordinary comparison and
// navigation shapes never match.
const POSITIVE = [
  '<p>&gt; "He said plainly."</p>',
  '<p>&gt; “He said plainly.”</p>',
  '<blockquote>&gt; "doubled marker"</blockquote>'
];

for (const html of POSITIVE) {
  test(`blockquote marker reports blockquote-leak: ${html}`, () => {
    expect(reasons(html)).toEqual(['blockquote-leak']);
  });
}

const NEGATIVE = [
  // Visible "Home > Services" comparison/crumb text.
  '<p>Home &gt; Services</p>',
  // A " > " text segment sitting between two <a> crumbs.
  '<nav><a href="/">Home</a> &gt; <a href="/services">Services</a></nav>',
  // Arrows and comparisons.
  '<p>first -&gt; second and price =&gt; value</p>',
  '<p>Coverage &gt; 50% guaranteed</p>',
  // A > inside a scanned writer-content attribute is only flagged when it is a
  // real leaked marker; plain comparison text in the same attribute passes.
  '<img src="x.png" alt="rating &gt; 4 stars">',
  // An unquoted > in a tag attribute is never text content.
  '<a href="/x" title="a&gt;b">link</a>'
];

for (const html of NEGATIVE) {
  test(`no blockquote-leak: ${html}`, () => {
    expect(reasons(html)).toEqual([]);
  });
}

test('blockquote-leak inside a scanned attribute reports the attribute', () => {
  const found = scanHtml('fixture.html', '<img src="x.png" alt="&gt; “leak”">', writerAttributes);
  expect(found).toHaveLength(1);
  expect(found[0].reason).toBe('blockquote-leak:alt');
});
