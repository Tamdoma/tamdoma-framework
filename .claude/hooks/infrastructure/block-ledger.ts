/**
 * BLOCK LEDGER - One JSON line per refusal, appended to the git common dir
 * so every worktree of a repository writes to the same file.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export const LEDGER_FILE = 'tamdoma-blocks.jsonl';
export const TEST_RUN_ENV = 'TAMDOMA_TEST_RUN';

export interface HookBlockRecord {
  rule: string; code: string;
  skill: string | null; session: string | null; attempt: string | null;
  file: string | null; diagnostic: string;
}

export type LedgerEntry =
  | ({ source: 'hook' } & HookBlockRecord)
  | { source: 'contracts-verify'; kind: string; file: string | null; sha: string };

export type LedgerWrite = { ok: true; path: string } | { ok: false; path: string | null; error: string };

type CommonDir = { ok: true; dir: string } | { ok: false; error: string };

const commonDirs: Map<string, CommonDir> = new Map();

function resolveCommonDir(root: string): CommonDir {
  const result = spawnSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' });
  if (result.error) return { ok: false, error: result.error.message };
  if (result.status !== 0) return { ok: false, error: `git rev-parse exited ${result.status}: ${result.stderr.trim()}` };
  return { ok: true, dir: result.stdout.trim() };
}

export function appendLedgerLine(root: string, entry: LedgerEntry): LedgerWrite {
  const commonDir: CommonDir = commonDirs.get(root) ?? resolveCommonDir(root);
  commonDirs.set(root, commonDir);
  if (!commonDir.ok) return { ok: false, path: null, error: commonDir.error };
  const ledgerPath: string = path.join(commonDir.dir, LEDGER_FILE);
  const testRun: string | null = process.env[TEST_RUN_ENV] || null;
  try {
    fs.appendFileSync(ledgerPath, JSON.stringify({ ts: new Date().toISOString(), ...entry, test_run: testRun }) + '\n');
  } catch (error) {
    return { ok: false, path: ledgerPath, error: error instanceof Error ? error.message : String(error) };
  }
  return { ok: true, path: ledgerPath };
}
