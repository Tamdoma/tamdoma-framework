// Check 2 / Check 6 tag-scan tests: tags inside script/style bodies and HTML
// comments are not page markup and are never reported, while the same tag in
// real markup is (project-status-pages criterion 4).

import { describe, expect, test } from 'bun:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  findFirstDisallowedHtmlTag,
  countAllDisallowedTags,
  findSuspiciousTags,
} = require('../scripts/lib/architecture/scan-helpers.js');

describe('tag scan ignores script bodies', () => {
  test('denied tag inside a script body is not reported', () => {
    const body = [
      '<main>',
      '  <script is:inline>',
      "    document.querySelector('section');",
      '    const tpl = `<p>lead recorded</p>`;',
      '  </script>',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toBe(null);
    expect(countAllDisallowedTags(body)).toEqual([]);
  });

  test('denied tag inside a self-closed script body is not reported', () => {
    const body = [
      '<main>',
      '  <script src="/x.js"></script>',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toBe(null);
  });

  test('denied tag inside a style body is not reported', () => {
    const body = [
      '<main>',
      '  <style>',
      '    section.hero > p.lead { color: navy; }',
      '  </style>',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toBe(null);
  });

  test('denied tag inside an HTML comment is not reported', () => {
    const body = [
      '<main>',
      '  <!-- <section class="old"><p>kept for reference</p></section> -->',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toBe(null);
    expect(countAllDisallowedTags(body)).toEqual([]);
  });

  test('denied tag inside a comment between scripts is not reported', () => {
    const body = [
      '<main>',
      '  <script>const a = 1;</script>',
      '  <!-- <h1>draft heading</h1> -->',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toBe(null);
  });
});

describe('tag scan still reports markup', () => {
  test('a commented script opener does not consume later markup', () => {
    const body = [
      '<!-- Old integration: <script src="/old.js"> -->',
      '<p>Real page content</p>',
      '<script>const enabled = true;</script>',
      '<StatusPanel data={data} />',
    ].join('\n');
    expect(findFirstDisallowedHtmlTag(body)).toEqual({ tag: 'p', line: 2 });
    expect(countAllDisallowedTags(body)).toEqual(['p']);
  });

  test('the same denied tag in markup is reported with its line', () => {
    const body = [
      '<main>',
      '  <!-- <section>ignored</section> -->',
      '  <script>document.querySelector("p");</script>',
      '  <p>inline copy</p>',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    const found = findFirstDisallowedHtmlTag(body);
    expect(found).not.toBe(null);
    expect(found.tag).toBe('p');
    expect(found.line).toBe(4);
    expect(countAllDisallowedTags(body)).toEqual(['p']);
  });

  test('denied tag before a script body is reported', () => {
    const body = [
      '<main>',
      '  <h1>hardcoded</h1>',
      '  <script>document.querySelector("section");</script>',
      '</main>',
    ].join('\n');
    const found = findFirstDisallowedHtmlTag(body);
    expect(found).not.toBe(null);
    expect(found.tag).toBe('h1');
    expect(found.line).toBe(2);
  });

  test('suspicious tag inside a script body is not flagged', () => {
    const body = [
      '<main>',
      '  <script>const icon = `<svg viewBox="0 0 1 1"></svg>`;</script>',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findSuspiciousTags(body)).toEqual([]);
  });

  test('suspicious tag inside a comment is not flagged', () => {
    const body = [
      '<main>',
      '  <!-- <svg viewBox="0 0 1 1"></svg> -->',
      '  <StatusPanel data={data} />',
      '</main>',
    ].join('\n');
    expect(findSuspiciousTags(body)).toEqual([]);
  });

  test('suspicious tag in markup is still flagged', () => {
    const body = [
      '<main>',
      '  <svg viewBox="0 0 1 1"></svg>',
      '</main>',
    ].join('\n');
    expect(findSuspiciousTags(body).length).toBe(1);
    expect(findSuspiciousTags(body)[0].tag).toBe('svg');
  });
});
