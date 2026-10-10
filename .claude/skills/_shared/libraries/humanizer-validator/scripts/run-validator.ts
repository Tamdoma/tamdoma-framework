#!/usr/bin/env bun

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { emitReport } from './lib/report-emitter';
import { validateMarkdownFile } from './lib/validator-core';
import { ValidatorHalt } from './lib/types';

interface CliArgs {
  file: string;
  format: 'json' | 'yaml';
  rules: string[];
}

let stdinDir: string | null = null;
try {
  const args = parseArgs(Bun.argv.slice(2), (dir) => {
    stdinDir = dir;
  });
  const report = validateMarkdownFile(args.file, args.rules);
  if (!Bun.argv.includes('--quiet')) process.stdout.write(emitReport(report, args.format));
  process.exitCode = report.status === 'pass' ? 0 : 1;
} catch (error) {
  if (error instanceof ValidatorHalt) {
    process.stderr.write(`${error.code}: ${error.message}\n`);
    process.exitCode = 2;
  } else {
    throw error;
  }
} finally {
  if (stdinDir !== null) rmSync(stdinDir, { recursive: true, force: true });
}

function parseArgs(argv: string[], onStdinDir: (dir: string) => void): CliArgs {
  const formatIndex = argv.indexOf('--format');
  const rulesIndex = argv.indexOf('--rules');
  const stdin = argv.includes('--stdin');
  const format = formatIndex === -1 ? 'json' : argv[formatIndex + 1];
  if (format !== 'json' && format !== 'yaml') throw new ValidatorHalt('USAGE_ERROR', '--format must be json or yaml');
  const rules = rulesIndex === -1 ? [] : argv[rulesIndex + 1].split(',').map((rule) => rule.trim()).filter(Boolean);
  if (stdin) {
    const stdinRoot = mkdtempSync(join(tmpdir(), 'humanizer-validator-'));
    onStdinDir(stdinRoot);
    const tempPath = join(stdinRoot, 'stdin.md');
    Bun.write(tempPath, readFileSync(0, 'utf8'));
    return { file: tempPath, format, rules };
  }
  const file = argv.find((arg, index) => !arg.startsWith('--') && index !== formatIndex + 1 && index !== rulesIndex + 1);
  if (!file) throw new ValidatorHalt('USAGE_ERROR', 'Missing markdown file path');
  return { file, format, rules };
}
