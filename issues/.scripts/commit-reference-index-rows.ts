#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runExecFileSync, runSpawnSync } from './child-process';
import { readConfig } from './lifecycle';
import { withFileLock } from './lifecycle/merge-status-reconciliation';
import { applyRowOperations, parseRowManifest } from './reference-index-row-manifest';

interface CliOptions {
  repoRoot: string;
  manifestPath: string;
  selfTest: boolean;
}

interface CommitInputs {
  repoRoot: string;
  referenceIndexPath: string;
  manifestPath: string;
}

interface CommitResult {
  commit: string;
  path: string;
}

function defaultRoot(): string {
  return runExecFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { repoRoot: '', manifestPath: '', selfTest: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--self-test') {
      options.selfTest = true;
    } else if (arg === '--repo') {
      options.repoRoot = path.resolve(argv[index + 1]);
      index += 1;
    } else if (arg === '--manifest') {
      options.manifestPath = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw new Error(`Unknown argument ${arg}`);
    }
  }
  if (options.repoRoot === '') options.repoRoot = defaultRoot();
  return options;
}

function resolveReferenceIndexPath(repoRoot: string): string {
  const config = readConfig(repoRoot);
  if (config.grounding === 'none' || config.grounding.index === undefined) {
    throw new Error('Reference index audit requires grounding.index');
  }
  return config.grounding.index;
}

function git(repoRoot: string, args: readonly string[], env: NodeJS.ProcessEnv = process.env): string {
  return runExecFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8', env }).trim();
}

function currentBranchRef(repoRoot: string): string {
  const result = runSpawnSync('git', ['-C', repoRoot, 'symbolic-ref', '--quiet', 'HEAD'], {
    encoding: 'utf8',
    windowsHide: true
  });
  if (result.status !== 0) throw new Error(`Cannot commit reference-index rows from detached HEAD at ${repoRoot}`);
  return result.stdout.trim();
}

function writeTree(inputs: CommitInputs, content: string): { oid: string; tree: string } {
  const scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'reference-index-rows-'));
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_INDEX_FILE: path.join(scratchRoot, 'index') };
  try {
    git(inputs.repoRoot, ['read-tree', 'HEAD'], env);
    const oid = runExecFileSync('git', ['-C', inputs.repoRoot, 'hash-object', '-w', '--stdin'], {
      encoding: 'utf8',
      input: content
    }).trim();
    git(inputs.repoRoot, ['update-index', '--add', '--cacheinfo', `100644,${oid},${inputs.referenceIndexPath}`], env);
    return { oid, tree: git(inputs.repoRoot, ['write-tree'], env) };
  } finally {
    fs.rmSync(scratchRoot, { recursive: true, force: true });
  }
}

function publishCommit(
  inputs: CommitInputs,
  publish: { ref: string; capturedHead: string; tree: string; message: string }
): string {
  const { ref, capturedHead, tree, message } = publish;
  const commit = git(inputs.repoRoot, ['commit-tree', tree, '-p', capturedHead, '-m', message]);
  const update = runSpawnSync('git', ['-C', inputs.repoRoot, 'update-ref', ref, commit, capturedHead], {
    encoding: 'utf8',
    windowsHide: true
  });
  if (update.status !== 0) {
    throw new Error(
      `Reference-index HEAD moved while publishing ${JSON.stringify({ capturedHead, newCommit: commit })}: ${update.stderr.trim()}`
    );
  }
  return commit;
}

function commitReferenceIndexRows(inputs: CommitInputs): CommitResult {
  return withFileLock(
    {
      filePath: path.join(inputs.repoRoot, inputs.referenceIndexPath),
      displayPath: inputs.referenceIndexPath,
      purpose: 'reference-index-rows'
    },
    () => {
      const ref = currentBranchRef(inputs.repoRoot);
      const capturedHead = git(inputs.repoRoot, ['rev-parse', 'HEAD']);
      const staged = git(inputs.repoRoot, ['diff', '--cached', '--name-only', '--', inputs.referenceIndexPath]);
      if (staged !== '')
        throw new Error(`Protected reference-index path is already staged: ${inputs.referenceIndexPath}`);

      const headContent = runExecFileSync('git', ['-C', inputs.repoRoot, 'show', `HEAD:${inputs.referenceIndexPath}`], {
        encoding: 'utf8'
      });
      const worktreeContent = fs.readFileSync(path.join(inputs.repoRoot, inputs.referenceIndexPath), 'utf8');
      const manifest = parseRowManifest(fs.readFileSync(inputs.manifestPath, 'utf8'));
      const content = applyRowOperations(headContent, worktreeContent, manifest);
      const written = writeTree(inputs, content);
      const commit = publishCommit(inputs, { ref, capturedHead, tree: written.tree, message: manifest.message });
      git(inputs.repoRoot, [
        'update-index',
        '--add',
        '--cacheinfo',
        `100644,${written.oid},${inputs.referenceIndexPath}`
      ]);
      return { commit, path: inputs.referenceIndexPath };
    }
  );
}

function assertThrows(callback: () => void, expected: string): void {
  try {
    callback();
  } catch (error) {
    if (error instanceof Error && error.message.includes(expected)) return;
    throw error;
  }
  throw new Error(`Expected throw containing ${expected}`);
}

function runSelfTest(): void {
  assertThrows(() => parseRowManifest('{}'), 'protocol');
  assertThrows(
    () =>
      parseRowManifest(
        JSON.stringify({
          protocol: 'reference-index-rows/v1',
          message: 'duplicate',
          operations: [
            { kind: 'remove', key: 'a.ts', before: '| `a.ts` | A | A |' },
            { kind: 'remove', key: 'a.ts', before: '| `a.ts` | A | A |' }
          ]
        })
      ),
    'duplicate key'
  );
  console.log('commit-reference-index-rows: self-test ok');
}

function runCli(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.selfTest) return runSelfTest();
  if (options.manifestPath === '') {
    throw new Error('Usage: commit-reference-index-rows.ts --manifest <path> [--repo <path>]');
  }
  const inputs: CommitInputs = {
    repoRoot: options.repoRoot,
    referenceIndexPath: resolveReferenceIndexPath(options.repoRoot),
    manifestPath: options.manifestPath
  };
  console.log(JSON.stringify(commitReferenceIndexRows(inputs)));
}

if (import.meta.main) runCli();
