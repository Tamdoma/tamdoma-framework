const { test, expect } = require('bun:test');
const fs = require('fs');
const path = require('path');
const { scanHtml } = require('./index');

const attributesPath = path.join(
  __dirname, '..', '..', 'constants', 'writer-content-attributes.json'
);
const writerAttributes = JSON.parse(fs.readFileSync(attributesPath, 'utf8')).attributes;
const docPath = path.join(__dirname, 'markdown-leak-walker.md');

function scan(html) {
  return scanHtml('fixture.html', html, writerAttributes);
}

function reasons(findings) {
  return findings.map(f => f.reason);
}

// Criterion 1: an asterisk run that is the whole content of a () or [] pair
// is a literal marker and reports nothing.
const literalMarkerInputs = [
  '<li>Ovime izjavljujem/izjavljujemo (*) da jednostrano raskidam/raskidamo (*) ugovor</li>',
  '<li>Datum narudžbe (*)/primitka (*)</li>',
  '<p>[*] a [*]</p>',
  '<p>(**) i (**)</p>',
  '<li>Ovime izjavljujem/izjavljujemo (&#42;) da jednostrano raskidam/raskidamo (&#42;) ugovor</li>',
  '<li>Datum narudžbe (&#42;)/primitka (&#42;)</li>',
  '<p>[&#42;] a [&#42;]</p>',
  '<p>(&#42;&#42;) i (&#42;&#42;)</p>',
  '<p><img src="x" alt="(*) a (*)"></p>'
];

for (const html of literalMarkerInputs) {
  test(`literal marker reports nothing: ${html}`, () => {
    expect(scan(html)).toEqual([]);
  });
}

// Criterion 2: real leaks still report by rule name, at the position and with
// the snippet the unblanked text gives.
test('markers around real italic leak: one italic-leak with unblanked snippet', () => {
  const findings = scan('<p>(*) *stvarno* (*)</p>');
  expect(reasons(findings)).toEqual(['italic-leak']);
  expect(findings[0].line).toBe(1);
  expect(findings[0].column).toBe(8);
  expect(findings[0].snippet).toBe('(*) *stvarno* (*)');
});

test('marker beside real italic leak still reports', () => {
  expect(reasons(scan('<p>Polje (*) je *obvezno*</p>'))).toContain('italic-leak');
});

test('escaped asterisks in brackets are not markers and still leak', () => {
  expect(reasons(scan('<p>(\\*) da (\\*)</p>'))).toContain('italic-leak');
});

test('markers beside real bold leak report bold-leak and no italic-leak', () => {
  const found = reasons(scan('<p>cijena (*) i **24-hour** tim (*)</p>'));
  expect(found).toContain('bold-leak');
  expect(found).not.toContain('italic-leak');
});

test('mismatched bracket pairs are not markers and still leak', () => {
  expect(reasons(scan('<p>(*] a [*)</p>'))).toContain('italic-leak');
});

test('markdown link leak still reports inside brackets', () => {
  expect(reasons(scan('<p>[*](/info)</p>'))).toContain('markdown-link-leak');
});

// Criterion 4: the contract doc states the bracket-marker rule and names the
// recorded known limits.
test('contract doc states the bracket-marker rule and known limits', () => {
  const doc = fs.readFileSync(docPath, 'utf8');
  expect(doc).toContain('(*)');
  expect(doc).toContain('[*]');
  expect(doc).toContain('dostava*, povrat*');
  expect(doc).toContain('5*4*3');
});
