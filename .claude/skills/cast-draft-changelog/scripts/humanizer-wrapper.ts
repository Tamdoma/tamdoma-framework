#!/usr/bin/env bun

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';

const humanizerRules = [
  'chatbot-artifacts',
  'knowledge-cutoff',
  'em-dash',
  'banned-words',
  'formulaic-sentences',
  'promotional-tone',
  'vague-attribution',
  'hedging',
  'formatting-tells'
];

export function runHumanizer(bodyMarkdown: string): void {
  const tempDir = mkdtempSync(join(tmpdir(), 'cast-draft-changelog-'));
  const tempPath = join(tempDir, `${randomUUID()}.md`);
  writeFileSync(tempPath, humanizerEnvelope(bodyMarkdown));
  try {
    execFileSync('bun', [validatorPath(), tempPath, '--format', 'json', '--rules', humanizerRules.join(','), '--quiet'], { cwd: repoRoot(), encoding: 'utf8' });
  } catch (error) {
    if (isExecError(error) && error.status === 1) throw new ChangelogHalt(haltCodes.humanizerBlocked, error.stdout.toString() || error.stderr.toString());
    if (isExecError(error) && error.status === 2) throw new ChangelogHalt(haltCodes.humanizerConfigHalt, error.stderr.toString());
    throw error;
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

export function humanizerEnvelope(bodyMarkdown: string): string {
  return ['---', 'title: Client Changelog', '---', '', bodyMarkdown, '', '<!-- METADATA -->', 'validator: cast-draft-changelog', ''].join('\n');
}

interface ExecError extends Error {
  status?: number;
  stdout: Buffer | string;
  stderr: Buffer | string;
}

function isExecError(error: unknown): error is ExecError {
  return error instanceof Error && 'status' in error && 'stdout' in error && 'stderr' in error;
}

function skillRoot(): string {
  return dirname(dirname(fileURLToPath(import.meta.url)));
}

function repoRoot(): string {
  return dirname(dirname(dirname(skillRoot())));
}

function validatorPath(): string {
  return join(repoRoot(), '.claude', 'skills', '_shared', 'libraries', 'humanizer-validator', 'scripts', 'run-validator.ts');
}

if (import.meta.main) {
  runHumanizer(await Bun.stdin.text());
  console.log(JSON.stringify({ status: 'ok' }));
}
