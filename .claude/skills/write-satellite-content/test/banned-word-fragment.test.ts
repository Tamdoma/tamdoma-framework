import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';
import { buildBannedWordFragment } from '../scripts/banned-word-fragment';

const REPO_ROOT = resolve(import.meta.dir, '../../../..');
const TIC_BANS_PATH = join(REPO_ROOT, '.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json');
const UNIVERSAL_BANS_PATH = join(REPO_ROOT, '.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json');
const SCRIPT_PATH = '.claude/skills/write-satellite-content/scripts/banned-word-fragment.ts';

test('shipped ban lists union into a sorted fragment covering both sources', () => {
  const { tokens, fragment } = buildBannedWordFragment(TIC_BANS_PATH, UNIVERSAL_BANS_PATH);
  expect(tokens.length > 0).toBe(true);
  expect(tokens).toEqual([...tokens].sort());
  expect(tokens.includes('furthermore')).toBe(true);
  expect(tokens.includes('ever evolving')).toBe(true);
  expect(fragment.startsWith('Avoid these banned tokens exactly: ')).toBe(true);
  expect(fragment.includes('furthermore')).toBe(true);
  expect(fragment.includes('ever evolving')).toBe(true);
  expect(tokens.includes('^top-[0-9]+')).toBe(false);
  expect(fragment.includes('^top-[0-9]+')).toBe(false);
});

test('missing ban list halts with BANNED_WORD_LIST_NOT_FOUND naming the path', () => {
  const missing = join(REPO_ROOT, '.claude/skills/write-satellite-content/test/fixtures/does-not-exist.json');
  expect(() => buildBannedWordFragment(missing, UNIVERSAL_BANS_PATH)).toThrow(
    `HALT: BANNED_WORD_LIST_NOT_FOUND: [${missing}]`
  );
});

test('malformed ban lists halt with BANNED_WORD_LIST_INVALID naming file and key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'banned-word-fragment-'));

  const missingKey = join(dir, 'missing-key.json');
  writeFileSync(missingKey, JSON.stringify({ _schema_version: '0.1.0', phrase_patterns: [] }));
  expect(() => buildBannedWordFragment(missingKey, UNIVERSAL_BANS_PATH)).toThrow(
    `HALT: BANNED_WORD_LIST_INVALID: [${missingKey}] missing key [banned_tokens]`
  );

  const wrongType = join(dir, 'wrong-type.json');
  writeFileSync(wrongType, JSON.stringify({ _schema_version: '1.0.0', phrases: 'ever evolving' }));
  expect(() => buildBannedWordFragment(TIC_BANS_PATH, wrongType)).toThrow(
    `HALT: BANNED_WORD_LIST_INVALID: [${wrongType}] invalid key [phrases] (expected string[])`
  );

  const badJson = join(dir, 'bad.json');
  writeFileSync(badJson, '{not json');
  expect(() => buildBannedWordFragment(badJson, UNIVERSAL_BANS_PATH)).toThrow(
    `HALT: BANNED_WORD_LIST_INVALID: [${badJson}] invalid JSON`
  );

  const nullShape = join(dir, 'null.json');
  writeFileSync(nullShape, 'null');
  expect(() => buildBannedWordFragment(nullShape, UNIVERSAL_BANS_PATH)).toThrow(
    `HALT: BANNED_WORD_LIST_INVALID: [${nullShape}] missing key [banned_tokens]`
  );
});

test('CLI prints the tokens and fragment JSON on stdout', () => {
  const result = spawnSync(process.execPath, [SCRIPT_PATH, TIC_BANS_PATH, UNIVERSAL_BANS_PATH], { encoding: 'utf8' });
  expect(result.status, `CLI should exit 0: ${result.stderr}`).toBe(0);
  const payload = JSON.parse(result.stdout) as { tokens: string[]; fragment: string };
  expect(payload.tokens.length > 0).toBe(true);
  expect(payload.fragment.includes('furthermore')).toBe(true);
  expect(payload.fragment.includes('ever evolving')).toBe(true);
});

test('preflight still declares the MISSING_INPUT halt for absent inputs', () => {
  const preflight = readFileSync(
    join(REPO_ROOT, '.claude/skills/write-satellite-content/subroutines/validation/preflight.md'),
    'utf8'
  );
  expect(preflight.includes('MISSING_INPUT')).toBe(true);
});
