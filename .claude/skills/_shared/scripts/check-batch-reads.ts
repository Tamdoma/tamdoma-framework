// Validates declared batch.reads keys for handoff items in preflight.
// Usage: bun check-batch-reads.ts <skill> <items-json-file>
// Exit 0 on pass or passthrough (missing SKILL.md/batch/reads); exit 1 on failure.
// Imports for library use have no side effects; the CLI body runs only as main.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractFrontmatter, isFrontmatterError } from '../../../hooks/infrastructure/frontmatter-utils';

// Same repo root as batch-lane (git rev-parse): handoffs resolve paths against
// the repo the command runs in, not the tree the script file lives in. Resolved
// lazily: importing for deriveUnitMode must not exec git (module import is not
// the CLI, and callers may run from a non-git cwd).
const root = (): string => execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

type Mode = 'create' | 'review' | 'repair';

export function deriveUnitMode(item: Record<string, unknown>): Mode {
  if (item.repair !== undefined && item.repair !== null) return 'repair';
  if (item.review_only === true) return 'review';
  return 'create';
}

const resolveUnderRepo = (p: string): string => {
  const repo = root();
  if (p === repo || p.startsWith(repo + '/')) return p;
  if (p.startsWith('/')) return join(repo, p.slice(1));
  return join(repo, p);
};

const failMode = (unit: unknown, mode: Mode, skill: string): never => {
  const id: string = typeof unit === 'string' && unit !== '' ? unit : '<unknown>';
  throw new Error('check-batch-reads: unit ' + id + ' mode ' + mode + ' not declared by ' + skill);
};

const fail = (unit: unknown, mode: Mode, key: string, offending?: string): never => {
  const id: string = typeof unit === 'string' && unit !== '' ? unit : '<unknown>';
  if (offending !== undefined) {
    throw new Error('check-batch-reads: unit ' + id + ' mode ' + mode + ' key ' + key + ' path not found: ' + offending);
  }
  throw new Error('check-batch-reads: unit ' + id + ' mode ' + mode + ' missing required key ' + key);
};

const loadReadsByMode = (skill: string): Record<string, unknown> | null => {
  const skillMd: string = join(root(), '.claude', 'skills', skill, 'SKILL.md');
  if (!existsSync(skillMd)) return null;

  const fm = extractFrontmatter(readFileSync(skillMd, 'utf8'));
  if (!fm || isFrontmatterError(fm)) return null;

  const batch: unknown = fm.batch;
  if (!batch || typeof batch !== 'object' || Array.isArray(batch)) return null;

  const reads: unknown = (batch as Record<string, unknown>).reads;
  if (!reads || typeof reads !== 'object' || Array.isArray(reads)) return null;
  return reads as Record<string, unknown>;
};

const checkItems = (skill: string, readsByMode: Record<string, unknown>, items: unknown[]): void => {
  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item: Record<string, unknown> = raw as Record<string, unknown>;
    const mode: Mode = deriveUnitMode(item);
    const keys: unknown = readsByMode[mode];
    // An explicitly marked mode (review_only / repair) the skill does not
    // declare is refused: the skill cannot serve units it has no reads for.
    if (keys === undefined) {
      if (mode === 'create') continue;
      failMode(item.unit_id, mode, skill);
    }
    if (!Array.isArray(keys)) continue;
    // dilutor_choice repair units produce a file that does not exist yet:
    // their path is the repair output (the stale-choice case exists exactly
    // because the file is absent), so the existence check does not apply.
    // Presence of the key is still required.
    const pathOptional = mode === 'repair' && item.unit_type === 'dilutor_choice';
    for (const k of keys) {
      if (typeof k !== 'string') continue;
      if (!(k in item) || item[k] === undefined) fail(item.unit_id, mode, k);
      const v: unknown = item[k];
      if (v === null) continue;
      if (typeof v === 'string') {
        const existenceChecked = !(pathOptional && k === 'path');
        if (v.trim() === '' || (existenceChecked && !existsSync(resolveUnderRepo(v)))) fail(item.unit_id, mode, k, v);
      } else if (Array.isArray(v)) {
        for (const e of v) {
          if (e === null || e === undefined) continue;
          if (typeof e !== 'string') continue;
          if (e.trim() === '' || !existsSync(resolveUnderRepo(e))) fail(item.unit_id, mode, k, e);
        }
      } else {
        fail(item.unit_id, mode, k);
      }
    }
  }
};

export function validateBatchReads(skill: string, items: unknown[]): void {
  const readsByMode: Record<string, unknown> | null = loadReadsByMode(skill);
  if (readsByMode === null) return;
  checkItems(skill, readsByMode, items);
}

if (import.meta.main) {
  const [skill, itemsFile]: string[] = process.argv.slice(2);
  if (!skill || !itemsFile) {
    console.error('usage: check-batch-reads.ts <skill> <items-json-file>');
    process.exit(2);
  }

  const readsByMode: Record<string, unknown> | null = loadReadsByMode(skill);
  if (readsByMode === null) process.exit(0);

  let items: unknown;
  try {
    items = JSON.parse(readFileSync(itemsFile, 'utf8'));
  } catch {
    console.error('check-batch-reads: cannot parse items file: ' + itemsFile);
    process.exit(1);
  }
  if (!Array.isArray(items)) {
    console.error('check-batch-reads: items file is not an array: ' + itemsFile);
    process.exit(1);
  }

  try {
    checkItems(skill, readsByMode, items as unknown[]);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
