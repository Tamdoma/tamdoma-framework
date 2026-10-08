/**
 * landing-writer-context.test.ts
 *
 * Proves the real injector's context for write-draft-landing-copy carries no
 * formula stock (library, deleted subroutines, retired names, formula markers,
 * word caps) and that the execution route carries the hero subroutine with a
 * Page Title field. Checks absence and one field's presence, never wording.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

const repoRoot: string = path.resolve(__dirname, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const skillMd: string = path.join(repoRoot, '.claude/skills/write-draft-landing-copy/SKILL.md');
const skillName = 'write-draft-landing-copy';
const tmpDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-writer-context-'));

afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

const routes = ['prep', 'execution', 'default', 'targeted'] as const;
type Route = (typeof routes)[number];

interface Forbidden { label: string; pattern: RegExp }

const escapeRegExp = (token: string): string => token.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const pathTokens: string[] = [
  'joanna-wiebe-methodology',
  'framework/rule-of-one',
  'validation/rule-of-one',
  'validation/seven-sweeps',
];
const wordTokens: string[] = [
  'SPO', 'Trojan Horse', 'Russian Doll', 'Citation Nugget', 'Entity Anchoring', 'Bursty',
  'Token Proximity', 'Simulated Specificity', 'Double Duty', 'vectorized', '12 principles',
  'Rule of One', 'Sweep', 'PAS', 'Even If', 'I Want To', 'twist the knife', 'best friend',
];

const forbidden: Forbidden[] = [
  ...pathTokens.map((t): Forbidden => ({ label: t, pattern: new RegExp(escapeRegExp(t), 'i') })),
  ...wordTokens.map((t): Forbidden => ({ label: t, pattern: new RegExp(`\\b${escapeRegExp(t)}\\b`, 'i') })),
  { label: 'word cap', pattern: /\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i },
];

const leaks = (text: string, where: string): string[] =>
  forbidden.flatMap(({ label, pattern }): string[] => {
    const match = pattern.exec(text);
    return match ? [`"${label}" leaked in ${where}: matched "${match[0]}"`] : [];
  });

interface RunResult { code: number; stdout: string; stderr: string }

const buildContext = (route: Route): RunResult => {
  const handoff: string = path.join(tmpDir, `handoff-${route}.json`);
  fs.writeFileSync(
    handoff,
    JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', route, inputs: {}, outputs: {} }),
  );
  const proc = Bun.spawnSync(['bun', script, skillName, handoff, route], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const results: Record<Route, RunResult> = {
  prep: buildContext('prep'),
  execution: buildContext('execution'),
  default: buildContext('default'),
  targeted: buildContext('targeted'),
};

// Sections are joined by "\n---\n\n"; cut only where a known section heading follows.
const sectionsOf = (stdout: string): string[] =>
  stdout.split(/\n---\n\n(?=## (?:Handoff|Principles|Quick reference|Contracts|Library: |Subroutine: |Log facts))/);

describe('write-draft-landing-copy injector context', () => {
  for (const route of routes) {
    test(`${route}: injector exits 0`, () => {
      const { code, stderr } = results[route];
      expect(code, `route ${route} exit ${code}: ${stderr}`).toBe(0);
    });

    test(`${route}: stdout carries no formula stock`, () => {
      expect(leaks(results[route].stdout, `route ${route}`)).toEqual([]);
    });
  }

  test('SKILL.md body carries no formula stock', () => {
    const body: string = fs.readFileSync(skillMd, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
    expect(leaks(body, 'SKILL.md body')).toEqual([]);
  });

  test('execution carries the hero subroutine with a Page Title field', () => {
    const hero: string | undefined = sectionsOf(results.execution.stdout).find((s) =>
      s.startsWith('## Subroutine: sections/hero'),
    );
    expect(hero, 'execution stdout has no sections/hero subroutine').toBeDefined();
    expect(hero ?? '', 'hero subroutine has no Page Title field').toMatch(/page title/i);
  });

  test('execution carries no joanna-wiebe-methodology library section', () => {
    const library: string | undefined = sectionsOf(results.execution.stdout).find(
      (s) => s.startsWith('## Library: ') && /joanna-wiebe-methodology/i.test(s.split('\n')[0]),
    );
    expect(library, 'execution stdout has a joanna-wiebe-methodology library section').toBeUndefined();
  });
});
