#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runSpawnSync } from './child-process';
import type { JsonObject, JsonValue } from './issue-master-liveness';

interface RendererResult {
  command: string;
  status: number;
  stderr: Buffer;
  stdout: Buffer;
}

interface StatuslineDependencies {
  readUserSettings(): string;
  render(command: string, stdin: Buffer): RendererResult;
}

class BoundaryParseError extends Error {
  constructor(source: string, message: string) {
    super(`statusline boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
  }
}

function parseJson(raw: string, source: string): JsonValue {
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError(source, error.message);
    throw error;
  }
}

function asObject(value: JsonValue | undefined, source: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError(source, 'expected an object');
  return value;
}

function asString(value: JsonValue | undefined, source: string): string {
  if (typeof value !== 'string' || value.trim().length === 0)
    throw new BoundaryParseError(source, 'expected a non-empty string');
  return value;
}

export function parseUserRenderer(raw: string, source = '~/.claude/settings.json'): string {
  const settings = asObject(parseJson(raw, source), source);
  const statusLine = asObject(settings.statusLine, `${source}.statusLine`);
  if (asString(statusLine.type, `${source}.statusLine.type`) !== 'command')
    throw new BoundaryParseError(`${source}.statusLine.type`, 'expected command');
  const command = asString(statusLine.command, `${source}.statusLine.command`);
  if (command.toLowerCase().includes('issue-master-context-statusline'))
    throw new BoundaryParseError(`${source}.statusLine.command`, 'recursive wrapper command');
  return command;
}

function defaultDependencies(): StatuslineDependencies {
  return {
    readUserSettings: (): string =>
      fs.readFileSync(
        path.join(asString(process.env.HOME ?? process.env.USERPROFILE, 'HOME'), '.claude', 'settings.json'),
        'utf8'
      ),
    render: (command: string, stdin: Buffer): RendererResult => {
      const result = runSpawnSync(command, [], { shell: true, windowsHide: true, input: stdin, encoding: 'buffer' });
      if (result.error !== undefined)
        throw new Error(
          `statusline renderer process error: ${JSON.stringify({ command, status: result.status, stderr: result.stderr?.toString() ?? '', message: result.error.message })}`
        );
      if (result.status === null)
        throw new Error(
          `statusline renderer terminated without an exit status: ${JSON.stringify({ command, signal: result.signal, stderr: result.stderr?.toString() ?? '' })}`
        );
      return {
        command,
        status: result.status,
        stdout: result.stdout ?? Buffer.alloc(0),
        stderr: result.stderr ?? Buffer.alloc(0)
      };
    }
  };
}

function runStatusline(stdin: Buffer, dependencies: StatuslineDependencies = defaultDependencies()): RendererResult {
  const command = parseUserRenderer(dependencies.readUserSettings());
  return dependencies.render(command, stdin);
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function assertInvalidRenderers(): void {
  for (const settings of [
    '{}',
    JSON.stringify({ statusLine: { type: 'command', command: '' } }),
    JSON.stringify({ statusLine: { type: 'command', command: 'bun issue-master-context-statusline.ts' } })
  ]) {
    let rejected = false;
    try {
      parseUserRenderer(settings);
    } catch (error) {
      rejected = error instanceof BoundaryParseError;
    }
    assert(rejected, `expected invalid renderer rejection for ${settings}`);
  }
}

function runSelfTest(): void {
  const input = Buffer.from(
    JSON.stringify({
      session_id: 'session-1',
      context_window: {
        total_input_tokens: 150_000,
        total_output_tokens: 1_000,
        used_percentage: 75,
        context_window_size: 200_000
      }
    })
  );
  const renderInputs: Buffer[] = [];
  const dependencies: StatuslineDependencies = {
    readUserSettings: (): string =>
      JSON.stringify({ statusLine: { type: 'command', command: 'user-renderer --flag' } }),
    render: (command: string, stdin: Buffer): RendererResult => {
      assert(command === 'user-renderer --flag', 'expected configured renderer');
      renderInputs.push(stdin);
      return { command, status: 7, stdout: Buffer.from([0x66, 0x6f, 0x80]), stderr: Buffer.from('renderer stderr') };
    }
  };
  const result = runStatusline(input, dependencies);
  assert(
    renderInputs[0].equals(input) && result.stdout.equals(Buffer.from([0x66, 0x6f, 0x80])) && result.status === 7,
    'expected byte-exact delegation and status'
  );
  const plainResult = runStatusline(Buffer.from('{}'), dependencies);
  assert(plainResult.status === 7, 'expected wrapper variables to have no effect');
  assertInvalidRenderers();
  console.log('issue-master-context-statusline: self-test passed');
}

if (import.meta.main) {
  if (process.argv.includes('--self-test')) runSelfTest();
  else {
    const result = runStatusline(fs.readFileSync(0));
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    process.exitCode = result.status;
  }
}
