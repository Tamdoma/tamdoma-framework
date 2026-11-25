/**
 * framing-route-removal (composition-contract-by-prop, criterion 4): no
 * live skill, script, fixture or doc text names the deleted unit-spec
 * framing route's three keys. Recordings under recordings/ directories and
 * transcript-child.jsonl files are records and excepted by the brief; this
 * test file builds the key strings by concatenation so it never trips its
 * own scan.
 *
 * RED before implementation: contracts.md Rule 13/16, the schema examples,
 * the coherence fixtures, the apply-change composition fixture, the writer
 * guidance and the composition-validator text all carry the keys today.
 */
import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as path from 'node:path';

const ROOT: string = path.resolve(import.meta.dir, '../../..');

// Concatenated so this file never matches its own scan.
const KEYS: string[] = [
  'props' + 'Source',
  'canonical_section' + '_props',
  'service-area' + '-framing',
];

const SCAN_ROOTS: string[] = [
  '.claude/skills',
  '.claude/docs',
  '.claude/workspaces',
  '.claude/workflow',
  '.claude/guides',
  '.claude/agents',
  '.claude/hooks/tests/fixtures',
  'docs',
];

function hitsFor(key: string): string[] {
  const args = [
    '-rln',
    '--include=*.md', '--include=*.json', '--include=*.yaml', '--include=*.yml',
    '--include=*.ts', '--include=*.js', '--include=*.astro',
    '--exclude-dir=recordings',
    key,
    ...SCAN_ROOTS,
  ];
  const proc = spawnSync('grep', args, { cwd: ROOT, encoding: 'utf8' });
  return proc.stdout
    .split('\n')
    .filter((line) => line.length > 0 && !line.endsWith('transcript-child.jsonl'));
}

for (const key of KEYS) {
  test(`no live text names key ${key.length === 11 ? 'one' : key.length === 23 ? 'two' : 'three'}`, () => {
    expect(hitsFor(key)).toEqual([]);
  });
}
