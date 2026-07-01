#!/usr/bin/env bun

import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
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
  mkdirSync('.temp/cast-draft-changelog', { recursive: true });
  const tempPath = join('.temp', 'cast-draft-changelog', `${randomUUID()}.md`);
  writeFileSync(tempPath, ['---', 'title: Client Changelog', '---', '', bodyMarkdown, '', '<!-- METADATA -->', 'validator: cast-draft-changelog', ''].join('\n'));
  try {
    execFileSync('bun', ['.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts', tempPath, '--format', 'json', '--rules', humanizerRules.join(','), '--quiet'], { encoding: 'utf8' });
  } catch (error) {
    if (isExecError(error) && error.status === 1) throw new ChangelogHalt(haltCodes.humanizerBlocked, error.stdout.toString() || error.stderr.toString());
    if (isExecError(error) && error.status === 2) throw new ChangelogHalt(haltCodes.humanizerConfigHalt, error.stderr.toString());
    throw error;
  }
}

interface ExecError extends Error {
  status?: number;
  stdout: Buffer | string;
  stderr: Buffer | string;
}

function isExecError(error: unknown): error is ExecError {
  return error instanceof Error && 'status' in error && 'stdout' in error && 'stderr' in error;
}

if (import.meta.main) {
  runHumanizer(await Bun.stdin.text());
  console.log(JSON.stringify({ status: 'ok' }));
}
