#!/usr/bin/env bun
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const USAGE = 'usage: resolve-run-dir.ts <run_dir>';

export const REQUIRED_FILES = ['impeccable-audit.json', 'impeccable-audit.md'] as const;

export type RequiredFile = (typeof REQUIRED_FILES)[number];

export class MissingInputError extends Error {
  readonly filename: string;
  constructor(filename: string) {
    super(`MISSING_INPUT: ${filename}`);
    this.name = 'MissingInputError';
    this.filename = filename;
  }
}

export const resolveRunDir = (runDir: string): string => {
  const absolute = resolve(runDir);
  for (const filename of REQUIRED_FILES) {
    if (!existsSync(join(absolute, filename))) throw new MissingInputError(filename);
  }
  return absolute;
};

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }
  try {
    const resolved = resolveRunDir(args[0]);
    process.stdout.write(`${resolved}\n`);
  } catch (error) {
    if (error instanceof MissingInputError) {
      process.stderr.write(`${error.message}\n`);
      process.exit(2);
    }
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
