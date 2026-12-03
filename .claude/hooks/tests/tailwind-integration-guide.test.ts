/**
 * tailwind-integration-guide.test.ts: tailwind-v4-guide leaf (seed decision #811).
 *
 * - criterion 1: the guide's @utility block, wrapped with `@import "tailwindcss"` and
 *   `@plugin "@tailwindcss/typography"` and compiled by @tailwindcss/node, yields rules for
 *   text-role-heading, hover:text-role-heading, prose-headings:text-role-heading, bg-surface-base
 *   and hover:bg-surface-base; the same block written inside @layer utilities yields plain classes only.
 * - criterion 2: the version on the guide's typography install line equals the installed
 *   @tailwindcss/typography version.
 * - criterion 3: tailwind-integration-reference.md holds no role or surface class definition and
 *   points to the guide.
 * - criterion 4: the guide states the not-prose rule for a carried heading inside .prose, and no
 *   line in it tells a reader to put custom utilities inside @layer utilities.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { compile } from '@tailwindcss/node';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const GUIDE: string = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'libraries', 'tailwind-integration.md');
const REFERENCE: string = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'libraries', 'tailwind-integration-reference.md');

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');

const cssFences = (markdown: string): string[] =>
  [...markdown.matchAll(/```css\n([\s\S]*?)```/g)].map((match: RegExpMatchArray): string => match[1]);

const utilityNames = (css: string): string[] =>
  [...css.matchAll(/@utility\s+((?:bg-surface|text-role)-[\w-]+)\s*\{/g)].map((match: RegExpMatchArray): string => match[1]);

type Extraction = { block: string | null; count: number };

const extractUtilityBlock = (markdown: string): Extraction => {
  const blocks: string[] = cssFences(markdown).filter((block: string): boolean => /@utility\s+(?:bg-surface|text-role)-/.test(block));
  return { block: blocks[0] ?? null, count: blocks.length };
};

const asLayerForm = (utilityBlock: string): string => {
  const rules: string = utilityBlock.replace(/@utility\s+([\w-]+)\s*\{/g, '.$1 {');
  return `@layer utilities {\n${rules}}\n`;
};

const compileCandidates = async (css: string, candidates: string[]): Promise<string> => {
  const compiler = await compile(css, { base: REPO_ROOT, onDependency: (): void => undefined });
  return compiler.build([...candidates]);
};

describe('criterion 1: the guide compiles surface and role variants', () => {
  test('the guide holds exactly one css fence carrying the role and surface @utility rules', () => {
    const extraction: Extraction = extractUtilityBlock(read(GUIDE));
    expect(extraction.count, 'exactly one css fence with role or surface @utility rules').toBe(1);
    const block: string = extraction.block ?? '';
    const names: string[] = utilityNames(block);
    expect(names.includes('text-role-heading'), 'block defines text-role-heading').toBe(true);
    expect(names.includes('bg-surface-base'), 'block defines bg-surface-base').toBe(true);
    expect(block.includes('@layer utilities'), 'guide block is not written inside @layer utilities').toBe(false);
  });

  test('compiling the guide block yields plain, hover and prose-headings forms', async () => {
    const extraction: Extraction = extractUtilityBlock(read(GUIDE));
    const block: string = extraction.block ?? '';
    const names: string[] = utilityNames(block);
    const candidates: string[] = [
      ...names,
      ...names.map((name: string): string => `hover:${name}`),
      'prose-headings:text-role-heading',
    ];
    const css: string = `@import "tailwindcss";\n@plugin "@tailwindcss/typography";\n${block}`;
    const output: string = await compileCandidates(css, candidates);
    for (const name of names) {
      expect(output.includes(`.${name}`), `plain .${name} rule`).toBe(true);
      expect(output.includes(`.hover\\:${name}`), `hover variant of .${name}`).toBe(true);
    }
    expect(output.includes('.prose-headings\\:text-role-heading'), 'prose-headings variant of text-role-heading').toBe(true);
  });

  test('the typography plugin scopes its rules with not-prose exclusions, so not-prose lifts a carried heading', async () => {
    const extraction: Extraction = extractUtilityBlock(read(GUIDE));
    const block: string = extraction.block ?? '';
    const css: string = `@import "tailwindcss";\n@plugin "@tailwindcss/typography";\n${block}`;
    const output: string = await compileCandidates(css, ['prose']);
    expect(output.includes('[class~="not-prose"]'), 'plugin rules carry not-prose exclusions').toBe(true);
  });

  test('the same block written inside @layer utilities yields plain classes only', async () => {
    const extraction: Extraction = extractUtilityBlock(read(GUIDE));
    const block: string = extraction.block ?? '';
    const names: string[] = utilityNames(block);
    expect(names.length, 'control needs the guide @utility names').toBeGreaterThan(0);
    const candidates: string[] = [
      ...names,
      ...names.map((name: string): string => `hover:${name}`),
      'prose-headings:text-role-heading',
    ];
    const css: string = `@import "tailwindcss";\n@plugin "@tailwindcss/typography";\n${asLayerForm(block)}`;
    const output: string = await compileCandidates(css, candidates);
    for (const name of names) {
      expect(output.includes(`.${name}`), `plain .${name} rule`).toBe(true);
      expect(output.includes(`.hover\\:${name}`), `no hover variant of .${name}`).toBe(false);
    }
    expect(output.includes('.prose-headings\\:text-role-heading'), 'no prose-headings variant of text-role-heading').toBe(false);
  });
});

describe('criterion 2: the guide typography install line matches the installed version', () => {
  test('exactly one pinned typography install line, at the installed @tailwindcss/typography version', () => {
    const guide: string = read(GUIDE);
    const lines: string[] = guide.split('\n');
    const pinMatches: RegExpMatchArray[] = [...guide.matchAll(/@tailwindcss\/typography@([\w.-]+)/g)];
    expect(pinMatches, 'exactly one pinned typography install line').toHaveLength(1);
    const pinnedLines: string[] = lines.filter((line: string): boolean => /@tailwindcss\/typography@[\w.-]+/.test(line));
    expect(pinnedLines.every((line: string): boolean => /(?:install|add)\b/.test(line)), 'the pin sits on an install line').toBe(true);
    const unpinnedInstallLines: string[] = lines.filter(
      (line: string): boolean =>
        /@tailwindcss\/typography(?!@[\w.-])/.test(line) &&
        /@tailwindcss\/typography@[\w.-]+/.test(line) === false &&
        /(?:install|add)\b/.test(line)
    );
    expect(unpinnedInstallLines, 'no unpinned typography install line').toHaveLength(0);
    const installed: { version: string } = JSON.parse(read(path.join(REPO_ROOT, 'node_modules', '@tailwindcss', 'typography', 'package.json')));
    expect(pinMatches[0]?.[1], 'guide pin equals the installed version').toBe(installed.version);
  });
});

describe('criterion 3: the reference holds no role or surface definition and points to the guide', () => {
  test('no role or surface class definition in any css fence of the reference', () => {
    const reference: string = read(REFERENCE);
    const definitions: string[] = [];
    for (const block of cssFences(reference)) {
      for (const match of block.matchAll(/\.((?:text-role|bg-surface)-[\w-]*)\s*\{/g)) {
        definitions.push(`.${match[1]}`);
      }
      for (const match of block.matchAll(/@utility\s+((?:text-role|bg-surface)-[\w-]*)/g)) {
        definitions.push(`@utility ${match[1]}`);
      }
    }
    expect(definitions, 'role and surface definitions inside reference css fences').toEqual([]);
  });

  test('the reference links to the guide', () => {
    const reference: string = read(REFERENCE);
    expect(reference.includes('tailwind-integration.md]'), 'link to tailwind-integration.md').toBe(true);
  });
});

describe('criterion 4: the guide states not-prose and no layered-utilities directive', () => {
  test('the guide states the not-prose rule for a carried heading inside .prose', () => {
    const lines: string[] = read(GUIDE).split('\n');
    const notProseLines: string[] = lines.filter((line: string): boolean => line.includes('not-prose'));
    expect(notProseLines.length, 'the guide mentions not-prose').toBeGreaterThan(0);
    const ruleLines: string[] = notProseLines.filter((line: string): boolean => /heading/i.test(line) && line.includes('prose') && line.replace(/not-prose/g, '').includes('prose'));
    expect(ruleLines.length, 'a not-prose line ties the rule to a heading inside prose').toBeGreaterThan(0);
  });

  test('no line tells a reader to put custom utilities inside @layer utilities', () => {
    const lines: string[] = read(GUIDE).split('\n');
    const faulty: string[] = lines.filter(
      (line: string): boolean =>
        /custom utilities/.test(line) &&
        /@layer utilities/.test(line) &&
        !/(never|do not|don't|instead of|rather than|forbidden)/i.test(line)
    );
    expect(faulty, 'lines telling the reader to put custom utilities inside @layer utilities').toEqual([]);
  });
});
