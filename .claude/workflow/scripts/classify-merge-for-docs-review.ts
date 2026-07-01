#!/usr/bin/env bun

import * as path from 'path';
import { execFileSync } from 'child_process';
import type { DiffEntry } from '../../../issues/.scripts/audit-reference-index-drift';

export interface DocsReviewClassification {
  trigger: boolean;
  reasons: string[];
}

const DOC_REVIEW_PATH_PREFIXES: readonly string[] = [
  '.claude/docs/',
  '.claude/skills/',
  '.claude/workflow/',
  '.claude/hooks/',
  '.claude/schemas/',
  '.claude/shared/',
  '.claude/workspaces/',
  'integrations/docs/'
];

const MESSAGE_TRIGGER_PATTERN = /\b(reference[- ]index|docs?|documentation|framework:verify|grounding|anchor)\b/i;

function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

export function classifyMergeForDocsReview(diffEntries: DiffEntry[], commitMessages: string[]): DocsReviewClassification {
  const reasons = new Set<string>();

  for (const entry of diffEntries) {
    const changedPaths = [entry.path, ...(entry.oldPath === null ? [] : [entry.oldPath])].map(normalizeRepoPath);
    for (const changedPath of changedPaths) {
      if (DOC_REVIEW_PATH_PREFIXES.some((prefix) => changedPath.startsWith(prefix))) {
        reasons.add(`path:${changedPath}`);
      }
    }
  }

  for (const message of commitMessages) {
    const firstLine = message.split(/\r?\n/).find((line) => line.trim() !== '') || '';
    if (MESSAGE_TRIGGER_PATTERN.test(message)) {
      reasons.add(`commit-message:${firstLine.trim()}`);
    }
  }

  return {
    trigger: reasons.size > 0,
    reasons: Array.from(reasons).sort((left, right) => left.localeCompare(right))
  };
}

function gitDiffEntries(repoRoot: string, baseRef: string, headRef: string): DiffEntry[] {
  const output = execFileSync('git', [
    '-C',
    repoRoot,
    'diff',
    '--name-status',
    '--find-renames',
    baseRef,
    headRef
  ], { encoding: 'utf8' });

  return output.split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line): DiffEntry => {
      const parts = line.split('\t');
      const status = parts[0];
      if (status.startsWith('R')) {
        return {
          changeKind: 'renamed',
          oldPath: normalizeRepoPath(parts[1]),
          path: normalizeRepoPath(parts[2])
        };
      }
      if (status === 'A') return { changeKind: 'added', oldPath: null, path: normalizeRepoPath(parts[1]) };
      if (status === 'D') return { changeKind: 'deleted', oldPath: null, path: normalizeRepoPath(parts[1]) };
      return { changeKind: 'modified', oldPath: null, path: normalizeRepoPath(parts[1]) };
    });
}

function gitCommitMessages(repoRoot: string, baseRef: string, headRef: string): string[] {
  const output = execFileSync('git', [
    '-C',
    repoRoot,
    'log',
    '--format=%B%x00',
    `${baseRef}..${headRef}`
  ], { encoding: 'utf8' });
  return output.split('\0').map((message) => message.trim()).filter((message) => message !== '');
}

interface CliOptions {
  repoRoot: string;
  baseRef: string;
  headRef: string;
  selfTest: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    repoRoot: defaultRoot(),
    baseRef: '',
    headRef: '',
    selfTest: false
  };
  const positional: string[] = [];

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--self-test') {
      options.selfTest = true;
    } else if (arg === '--repo') {
      options.repoRoot = path.resolve(argv[index + 1]);
      index++;
    } else {
      positional.push(arg);
    }
  }

  options.baseRef = positional[0] || '';
  options.headRef = positional[1] || '';
  return options;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runSelfTest(): void {
  const pathTriggered = classifyMergeForDocsReview([
    { changeKind: 'modified', path: '.claude/docs/validation.md', oldPath: null }
  ], []);
  assert(pathTriggered.trigger, 'expected docs path to trigger review');

  const messageTriggered = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'README.md', oldPath: null }
  ], ['Refresh reference index wording']);
  assert(messageTriggered.trigger, 'expected reference-index commit message to trigger review');

  const frameworkOriginRename = classifyMergeForDocsReview([
    { changeKind: 'renamed', path: 'archive/validation.md', oldPath: '.claude/docs/validation.md' }
  ], ['Archive old validation doc']);
  assert(frameworkOriginRename.trigger, 'expected old framework path in rename to trigger review');

  const clean = classifyMergeForDocsReview([
    { changeKind: 'modified', path: 'website/src/main.ts', oldPath: null }
  ], ['Update website copy']);
  assert(!clean.trigger, 'expected non-framework path and message to stay clean');

  console.log('classify-merge-for-docs-review: self-test ok');
}

function runCli(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.selfTest) {
    runSelfTest();
    return;
  }
  if (options.baseRef === '' || options.headRef === '') {
    throw new Error('Usage: classify-merge-for-docs-review.ts <base-ref> <head-ref> [--repo <path>]');
  }

  const report = classifyMergeForDocsReview(
    gitDiffEntries(options.repoRoot, options.baseRef, options.headRef),
    gitCommitMessages(options.repoRoot, options.baseRef, options.headRef)
  );
  console.log(JSON.stringify(report, null, 2));
}

if (require.main === module) {
  runCli();
}
