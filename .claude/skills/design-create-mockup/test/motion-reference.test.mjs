// Criterion 8 proof for hero-first-paint: the "Staggered reveals" and
// "Masked line reveal" sections of motion-reference.md must stop teaching a
// hidden start (opacity: 0) and must state that hero and first-viewport
// content uses transform-only motion with opacity held at 1.

import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOC = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..', 'libraries', 'motion-reference.md'
);

function sectionBody(content, heading) {
  const marker = `### ${heading}`;
  const start = content.indexOf(marker);
  if (start < 0) throw new Error(`section not found: ${heading}`);
  const rest = content.slice(start + marker.length);
  const next = rest.search(/\n#{1,3} /);
  return next < 0 ? rest : rest.slice(0, next);
}

const content = fs.readFileSync(DOC, 'utf8');
const sections = ['Staggered reveals', 'Masked line reveal'];

for (const heading of sections) {
  test(`motion-reference "${heading}" teaches no hidden start on first-viewport content`, () => {
    const body = sectionBody(content, heading);
    expect(body.includes('opacity: 0'),
      `"${heading}" still contains a hidden-start example (opacity: 0)`).toBe(false);
    expect(/first-viewport/i.test(body),
      `"${heading}" must state that first-viewport content uses transform-only motion`).toBe(true);
    expect(body.includes('transform-only'),
      `"${heading}" must say transform-only`).toBe(true);
    expect(body.includes('opacity 1'),
      `"${heading}" must say opacity is held at 1`).toBe(true);
  });
}
