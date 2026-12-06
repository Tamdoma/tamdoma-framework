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
 * - criterion 4 is a model-choice criterion (check.fix 2026-12-03, B's F1): whether the guide
 *   states the not-prose rule and forbids the layered-utilities directive is judged by reading,
 *   recorded in implementation/report.md; this file holds no scripted keyword judgment of meaning.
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
