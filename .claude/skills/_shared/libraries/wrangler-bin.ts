// WRANGLER BIN RESOLVER — the single answer to "which wrangler runs". Two
// lanes share it: pages deploys run the repo-pinned install under
// <repo root>/.claude/tools/pages-wrangler (pagesWranglerRoot), and workers
// callers keep their project-local pin at
// <project_root>/node_modules/.bin/wrangler via wranglerBin(projectRoot).
// Nothing resolves wrangler on PATH. The caller supplies the root:
// wranglerRoot() for the pages lane, or the project_root the runner was
// configured with (workers lane, replay seam).
//
// expected comes from the caller's wrangler-version.txt so each skill keeps
// its own pin. Callers map each non-ok status to their own halt message.
//
// TAMDOMA_WRANGLER_ROOT overrides the resolved pages root only; the
// repo-path resolver itself keeps answering the real root (canonical
// "/<rel>" handoff fields depend on it). Tests bind a fixture root through
// this env var.

import { existsSync } from 'fs';
import * as path from 'path';
import { repoRoot } from './repo-paths';

export const WRANGLER_ROOT_ENV = 'TAMDOMA_WRANGLER_ROOT';

export const pagesWranglerRoot = (root: string): string =>
  path.join(root, ".claude", "tools", "pages-wrangler");

export const wranglerRoot = (): string =>
  process.env[WRANGLER_ROOT_ENV] ?? pagesWranglerRoot(repoRoot());

export type WranglerProbe =
  | { status: 'ok'; bin: string; version: string }
  | { status: 'missing'; bin: string }
  | { status: 'failed'; bin: string; exitCode: number; stdout: string; stderr: string }
  | { status: 'mismatch'; bin: string; expected: string; reported: string };

export const wranglerBin = (root: string): string => path.join(root, 'node_modules', '.bin', 'wrangler');

const parseVersion = (stdout: string): string => {
  const match = /\d+\.\d+\.\d+/.exec(stdout);
  return match?.[0] ?? stdout.trim();
};

export const resolveWrangler = async (input: {
  root: string;
  expected: string;
  env: NodeJS.ProcessEnv;
  cwd?: string;
}): Promise<WranglerProbe> => {
  const bin = wranglerBin(input.root);
  if (!existsSync(bin)) return { status: 'missing', bin };
  const proc = Bun.spawn({ cmd: [bin, '--version'], cwd: input.cwd, stdout: 'pipe', stderr: 'pipe', env: input.env });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) return { status: 'failed', bin, exitCode, stdout, stderr };
  const reported = parseVersion(stdout);
  if (reported !== input.expected) return { status: 'mismatch', bin, expected: input.expected, reported };
  return { status: 'ok', bin, version: reported };
};
