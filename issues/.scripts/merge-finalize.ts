#!/usr/bin/env bun
// Usage: bun issues/.scripts/merge-finalize.ts <issue <slug>|series <series> <leaf>> [--worktree <name>]
// Runs the deterministic post-merge cleanup chain of `skills/merge-issue/SKILL.md` FINALIZE as one
// target-qualified invocation and prints one machine-readable per-stage report.
// Exit codes: 0=every stage completed, 1=the chain stopped (blocked proof gate or failed stage).
import { runExecFileSync } from './child-process';
import { readConfig, resolveControlRoot } from './lifecycle';
import type { ArtifactTarget } from './lifecycle';
import { MERGE_FINALIZE_STAGES, MergeFinalizeStageError } from './merge-finalize/merge-finalize-model';
import type { MergeFinalizeResult, MergeFinalizeStage } from './merge-finalize/merge-finalize-model';
import {
  clearMergeFinalizeReceipt,
  mergeFinalizeReceiptDirectory,
  mergeFinalizeReceiptEntries,
  runMergeFinalize
} from './merge-finalize/merge-finalize-run';

// Stable capability contract: the stage vocabulary and the operation, never the private modules.
export { MERGE_FINALIZE_STAGES, MergeFinalizeStageError };
export type { MergeFinalizeResult, MergeFinalizeStage };
export { clearMergeFinalizeReceipt, mergeFinalizeReceiptDirectory, mergeFinalizeReceiptEntries, runMergeFinalize };

const USAGE =
  'Usage: merge-finalize.ts <issue <slug>|series <series> <leaf>> [--worktree <name>] OR merge-finalize.ts --self-test';

export interface MergeFinalizeInvocation {
  target: ArtifactTarget;
  worktreeName: string;
}

function parseWorktreeFlag(args: readonly string[], fallback: string): string {
  if (args.length === 0) return fallback;
  if (args.length !== 2 || args[0] !== '--worktree') throw new Error(USAGE);
  return args[1];
}

export function parseMergeFinalizeInvocation(argv: readonly string[]): MergeFinalizeInvocation {
  const [kind, ...tail] = argv;
  if (kind === 'issue' && tail[0] !== undefined)
    return { target: { target: 'issue', slug: tail[0] }, worktreeName: parseWorktreeFlag(tail.slice(1), tail[0]) };
  if (kind === 'series' && tail[0] !== undefined && tail[1] !== undefined)
    return {
      target: { target: 'series', series: tail[0], leaf: tail[1] },
      worktreeName: parseWorktreeFlag(tail.slice(2), tail[1])
    };
  throw new Error(USAGE);
}

// The CLI's two roots: git runs in the checkout it was invoked from, control state in that
// checkout's resolved control root. For the fork they are the same path.
function rootsFromCwd(): { repoRoot: string; leafRoot: string } {
  const execRoot = runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  return { repoRoot: execRoot, leafRoot: resolveControlRoot(execRoot, readConfig(execRoot)) };
}

export function runMergeFinalizeCli(argv: readonly string[]): number {
  const invocation = parseMergeFinalizeInvocation(argv);
  try {
    const result = runMergeFinalize({ ...rootsFromCwd(), ...invocation });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return result.outcome === 'finalized' ? 0 : 1;
  } catch (error) {
    // The stage report is the diagnostic; it goes to stderr so a stopped chain can never be parsed
    // off stdout as a completed one.
    if (!(error instanceof MergeFinalizeStageError)) throw error;
    process.stderr.write(`${JSON.stringify(error.result, null, 2)}\n${error.cause.message}\n`);
    return 1;
  }
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    const { runMergeFinalizeSelfTest } = await import('./merge-finalize/merge-finalize-self-test');
    runMergeFinalizeSelfTest();
    console.log('merge-finalize: self-test ok');
  } else process.exitCode = runMergeFinalizeCli(process.argv.slice(2));
}
