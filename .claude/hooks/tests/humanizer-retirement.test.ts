/**
 * Humanizer refusal retirement: the nine humanizer rules refuse nowhere.
 * The changelog skill carries no humanizer step, no file outside recorded
 * fixtures names a deleted validator file, the backlink audit's instruction
 * text names no pass-1 result file or prose-tell finding code, and the
 * fixture checker loads no humanizer rule.
 */

import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const repoRoot: string = join(import.meta.dir, '..', '..', '..');
const selfPath: string = relative(repoRoot, import.meta.path);
const changelogRoot = '.claude/skills/cast-draft-changelog';
const validatorRoot = '.claude/skills/_shared/libraries/humanizer-validator';
const backlinkRoot = '.claude/skills/test-audit-backlink-portfolio';
const contractRoot = '.claude/skills/_shared/libraries/humanizer-contract';

const listedFiles = (): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .filter((rel: string): boolean => rel !== '' && existsSync(join(repoRoot, rel)));

const read = (rel: string): string => readFileSync(join(repoRoot, rel), 'utf8');

const offenders = (files: readonly string[], tokens: readonly string[]): string[] =>
  files.flatMap((rel: string): string[] => {
    const text = read(rel);
    return tokens.filter((token: string): boolean => text.includes(token)).map((token: string): string => `${rel}: ${token}`);
  });

describe('changelog humanizer step', () => {
  test('no file in cast-draft-changelog mentions the humanizer, its wrapper or its halt codes', () => {
    const files = listedFiles().filter((rel: string): boolean => rel.startsWith(`${changelogRoot}/`));
    expect(files.length).toBeGreaterThan(0);
    const hits = files.filter((rel: string): boolean => /humanizer/i.test(read(rel)));
    expect(hits).toEqual([]);
  });
});

describe('deleted validator files', () => {
  const kept = ['INDEX.md', 'SKILL.md', 'scripts/lib/markdown-body.ts', 'scripts/lib/paragraph-splitter.ts', 'scripts/lib/skip-marker.ts', 'scripts/lib/types.ts'];

  test('the validator library holds only its kept text-reading parts and their docs', () => {
    const present = listedFiles()
      .filter((rel: string): boolean => rel.startsWith(`${validatorRoot}/`))
      .map((rel: string): string => relative(validatorRoot, rel))
      .sort();
    expect(present).toEqual([...kept].sort());
  });

  test('no package script, test, hook or skill text names a deleted validator file', () => {
    const deletedNames = [
      'run-validator.ts',
      'validator-core',
      'rule-runner',
      'rule-loader',
      'humanizer-validator/scripts/lib/report-emitter',
      'humanizer-validator/scripts/collect-all',
      'verify-validator-fixtures',
      'verify-rule-consistency',
      'humanizer-validator/kit',
      'humanizer-wrapper',
      'validators:verify-fixtures',
      'validators:rule-consistency',
    ];
    const scope = listedFiles().filter((rel: string): boolean =>
      rel !== selfPath
      && (rel === 'package.json' || rel.startsWith('.claude/hooks/') || rel.startsWith('.claude/skills/') || rel.startsWith('.claude/workflow/'))
      && /\.(ts|md|py|json|ya?ml|mjs|js)$/.test(rel)
      && !rel.includes('/fixtures/')
      && !rel.includes('/recordings/'));
    expect(offenders(scope, deletedNames)).toEqual([]);
  });
});

describe('backlink audit prose-tell refusal', () => {
  const instructionFiles = [
    `${backlinkRoot}/SKILL.md`,
    `${backlinkRoot}/subroutines/validation/anti-ai-smell.md`,
    `${backlinkRoot}/subroutines/phases/whole-skill-analysis.md`,
    `${backlinkRoot}/kit/INDEX.md`,
    `${backlinkRoot}/kit/fixtures/validation/INDEX.md`,
    '.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md',
  ];
  const contractFiles = (): string[] =>
    listedFiles().filter((rel: string): boolean => rel.startsWith(`${contractRoot}/`) && rel.endsWith('.md') && rel !== `${contractRoot}/SKILL.md`);
  const refusalTokens = [
    'validation-pass-1',
    'HARD_FAIL_MATCH',
    'DENSITY_CAP_EXCEEDED',
    'RULE_SCHEMA_MISMATCH',
    'VALIDATION_FAIL: anti-ai-smell',
    'Hard-fail the analysis phase',
  ];

  test('the audit instruction text names no pass-1 result file or prose-tell finding code', () => {
    expect(offenders(instructionFiles, refusalTokens)).toEqual([]);
    const passOne = instructionFiles.filter((rel: string): boolean => /pass[- ]1/i.test(read(rel)));
    expect(passOne).toEqual([]);
  });

  test('the humanizer contract rule texts carry no blocking severity or deleted fixture pointer', () => {
    const files = contractFiles();
    expect(files.length).toBeGreaterThan(0);
    expect(offenders(files, [...refusalTokens, 'blocks_phase: true', 'severity: hard-fail', 'severity: density-capped'])).toEqual([]);
    const pointers = files.filter((rel: string): boolean => /anti-ai-smell\/(0[2-9]|1[0-2])-/.test(read(rel)));
    expect(pointers).toEqual([]);
  });

  test('the completion gate and the capture name no pass-1 result file', () => {
    expect(offenders([
      `${backlinkRoot}/scripts/check-analysis-completion.ts`,
      `${backlinkRoot}/scripts/capture-analysis-validation.ts`,
    ], ['validation-pass-1'])).toEqual([]);
  });

  test('the fixture checker loads no humanizer rule and keeps only the clean anti-ai-smell seed', () => {
    expect(/humanizer/i.test(read(`${backlinkRoot}/scripts/verify-validation-fixtures.py`))).toBe(false);
    const seeds = readdirSync(join(repoRoot, backlinkRoot, 'kit', 'fixtures', 'validation', 'anti-ai-smell'));
    expect(seeds).toEqual(['01-clean-both-reports']);
  });
});
