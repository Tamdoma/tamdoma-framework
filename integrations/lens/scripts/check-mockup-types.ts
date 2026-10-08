#!/usr/bin/env bun
// Release check: the framework copy of the Lens mockup type map must equal
// Lens MOCKUP_CONTENT_TYPES at the copy's recorded revision. Fetches the Lens
// source by exact revision through the GitHub API and compares pairs as a set
// (order- and prose-insensitive). Release-only: needs network plus gh auth.
// Usage: bun check-mockup-types.ts [--rev <sha>] [--recorded <file>] [--self-test]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { LENS_MOCKUP_CONTENT_TYPES, LENS_MOCKUP_TYPES_SOURCE_REVISION } from '../mockup-types';

const LENS_CONTENTS_PATH = 'repos/Tamdoma/tamdoma-lens/contents/packages/shared/src/mockupPath.ts';
const RECORDED_FIXTURE = join(dirname(import.meta.path), '..', '..', 'tests', 'fixtures', 'lens-mockup-types', 'recorded.ts');

function fetchLensSource(rev: string): string {
  const result = spawnSync(
    'gh',
    ['api', '-H', 'Accept: application/vnd.github.raw', `${LENS_CONTENTS_PATH}?ref=${rev}`],
    { encoding: 'utf8', maxBuffer: 1024 * 1024 }
  );
  if (result.status !== 0) {
    throw new Error(`release check: gh fetch at rev ${rev.slice(0, 12)} failed: ${(result.stderr || '').trim().slice(0, 300)}`);
  }
  return result.stdout;
}

function parseLensMap(body: string): Record<string, string> {
  const source: ts.SourceFile = ts.createSourceFile('mockupPath.ts', body, ts.ScriptTarget.Latest);
  const declaration: ts.VariableDeclaration | undefined = source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement: ts.VariableStatement): readonly ts.VariableDeclaration[] => statement.declarationList.declarations)
    .find((entry: ts.VariableDeclaration): boolean => ts.isIdentifier(entry.name) && entry.name.text === 'MOCKUP_CONTENT_TYPES');
  if (!declaration || !declaration.initializer || !ts.isObjectLiteralExpression(declaration.initializer)) {
    throw new Error('release check: MOCKUP_CONTENT_TYPES object literal not found in fetched body');
  }
  const pairs: Record<string, string> = {};
  for (const entry of declaration.initializer.properties) {
    if (!ts.isPropertyAssignment(entry) || !ts.isStringLiteral(entry.name) || !ts.isStringLiteral(entry.initializer)) {
      throw new Error('release check: expected literal extension/MIME pairs in MOCKUP_CONTENT_TYPES');
    }
    pairs[entry.name.text] = entry.initializer.text;
  }
  if (Object.keys(pairs).length === 0) throw new Error('release check: no extension pairs parsed from fetched body');
  return pairs;
}

function diffMaps(copy: Record<string, string>, remote: Record<string, string>): string[] {
  const problems: string[] = [];
  for (const [ext, mime] of Object.entries(copy)) {
    if (!(ext in remote)) problems.push(`missing in Lens: ${ext} (copy needs ${mime})`);
    else if (remote[ext] !== mime) problems.push(`MIME mismatch: ${ext} copy=${mime} lens=${remote[ext]}`);
  }
  for (const ext of Object.keys(remote)) {
    if (!(ext in copy)) problems.push(`extra in Lens: ${ext} (${remote[ext]})`);
  }
  return problems.sort();
}

function runSelfTest(): number {
  const recorded = readFileSync(RECORDED_FIXTURE, 'utf8');
  let failures = 0;
  const check = (name: string, ok: boolean, detail: string): void => {
    console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}${ok ? '' : ` got: ${detail}`}`);
    if (!ok) failures += 1;
  };
  check('recorded-pass', diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(recorded)).length === 0,
    JSON.stringify(diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(recorded))));
  const changed = recorded.replace(`'.vtt': 'text/vtt'`, `'.vtt': 'text/plain'`);
  const changedProblems = diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(changed));
  check('mime-changed-names-extension',
    changedProblems.length === 1 && changedProblems[0]!.includes('.vtt'),
    JSON.stringify(changedProblems));
  const lines = recorded.split('\n');
  const entryLines = lines.filter((line) => /^\s*'\./.test(line)).reverse();
  let cursor = 0;
  const reordered = lines.map((line) => (/^\s*'\./.test(line) ? entryLines[cursor++]! : line)).join('\n');
  check('reorder-passes', diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(reordered)).length === 0,
    JSON.stringify(diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(reordered))));
  if (failures > 0) {
    console.error(`check-mockup-types: ${failures} self-test case(s) failed`);
    return 1;
  }
  console.log('[PASS] mockup type release fixtures verified');
  return 0;
}

const args: string[] = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(runSelfTest());
}
const flag = (name: string): string | undefined => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const rev = flag('--rev') ?? LENS_MOCKUP_TYPES_SOURCE_REVISION;
const recordedPath = flag('--recorded');
if (recordedPath !== undefined && !existsSync(recordedPath)) {
  console.error(`release check: recorded file not found: ${recordedPath}`);
  process.exit(2);
}
try {
  const body = recordedPath !== undefined ? readFileSync(recordedPath, 'utf8') : fetchLensSource(rev);
  const problems = diffMaps(LENS_MOCKUP_CONTENT_TYPES, parseLensMap(body));
  if (problems.length > 0) {
    for (const problem of problems) console.log(problem);
    process.exit(1);
  }
  console.log(`mockup types match: ${Object.keys(LENS_MOCKUP_CONTENT_TYPES).length} pairs at ${rev.slice(0, 12)}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
