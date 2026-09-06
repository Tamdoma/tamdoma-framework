import * as fs from 'node:fs';
import * as path from 'node:path';
import { getFileInfo } from 'prettier';
import { QUALITY_PRETTIER_ARGS } from './quality-contract.ts';

// Formatting never blocks: prettier auto-applies in write mode over the tree's changed files before
// each commit. The scope is the diff only — files the item did not touch keep whatever formatting
// they have — and the run is idempotent, so a second pass reports zero rewritten files.
export interface FormatApplyRequest {
  readonly repoRoot: string;
  // The directory whose node_modules provides prettier: this script's own checkout, so the command
  // works from a tree that installs nothing.
  readonly scriptsDir: string;
  // Repo-relative paths the tree changed against its base, working tree and untracked included.
  readonly changedFiles: readonly string[];
  readonly runPrettier: (operation: string, args: readonly string[], cwd: string) => FormatApplyResult;
}

export interface FormatApplyResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

async function prettierTargets(request: FormatApplyRequest): Promise<string[]> {
  const present = request.changedFiles.filter((file) => fs.existsSync(path.join(request.repoRoot, file)));
  const ignorePath = path.join(request.repoRoot, '.prettierignore');
  const fileInfo = await Promise.all(
    present.map((file) => getFileInfo(path.join(request.repoRoot, file), { ignorePath }))
  );
  return present.filter((_, index) => !fileInfo[index].ignored && fileInfo[index].inferredParser !== null);
}

// Returns the repo-relative files prettier rewrote: `--list-different` under `--write` prints exactly
// the files whose content changed, so an idempotent second run returns an empty list.
export async function applyFormat(request: FormatApplyRequest): Promise<string[]> {
  const targets = await prettierTargets(request);
  if (targets.length === 0) return [];
  const result = request.runPrettier(
    path.join(request.scriptsDir, 'node_modules', '.bin', 'prettier'),
    [...QUALITY_PRETTIER_ARGS, '--write', '--list-different', ...targets],
    request.repoRoot
  );
  if (result.status !== 0) {
    throw new Error(
      `format-apply prettier failed: ${JSON.stringify({ status: result.status, stderr: result.stderr, targets })}`
    );
  }
  return result.stdout.split(/\r?\n/).filter((line) => line.length > 0);
}
