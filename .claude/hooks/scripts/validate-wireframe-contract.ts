#!/usr/bin/env bun
/**
 * WIREFRAME CONTRACT VALIDATOR (Markdown-only)
 *
 * Scalable alternative to "design compliance" HTML/Astro parsing.
 * Validates the Section Skeleton Contract inside wireframe Markdown.
 *
 * Usage:
 *   bun .claude/hooks/scripts/validate-wireframe-contract.ts <wireframe.md>
 *   bun .claude/hooks/scripts/validate-wireframe-contract.ts --dir .spec/workspaces/<workspace>/deliverables/architecture/wireframes
 *
 * Options:
 *   --dir <dir>   Validate all .md files under dir (recursive)
 *   --strict      Fail on any violations (including medium/low)
 *   --json        Output machine-readable JSON
 */

import * as fs from 'fs';
import * as path from 'path';

import {
  validateSectionContract,
  shouldValidate
} from '../validation/validate-section-contract';

type ContractViolation = NonNullable<ReturnType<typeof validateSectionContract>['violations']>[number];

interface ValidationResult {
  filePath: string;
  allowed: boolean;
  originalAllowed?: boolean;
  strict?: boolean;
  violations?: ContractViolation[];
  message?: string;
}

function walkMarkdownFiles(dir: string): string[] {
  const results: string[] = [];
  const entries: fs.Dirent[] = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath: string = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      results.push(fullPath);
    }
  }

  return results;
}

function validateOneFile(filePath: string, strict: boolean): ValidationResult {
  if (!fs.existsSync(filePath)) {
    return { filePath, allowed: false, message: `File not found: ${filePath}` };
  }

  const content: string = fs.readFileSync(filePath, 'utf8');
  const result = validateSectionContract(filePath, content);

  const violations: ContractViolation[] = Array.isArray(result.violations) ? result.violations : [];
  const strictFail: boolean = strict && violations.length > 0;

  return {
    filePath,
    allowed: result.allowed && !strictFail,
    originalAllowed: result.allowed,
    strict,
    violations,
    message: result.message
  };
}

function usage(): void {
  console.log(`
Usage:
  bun .claude/hooks/scripts/validate-wireframe-contract.ts <wireframe.md>
  bun .claude/hooks/scripts/validate-wireframe-contract.ts --dir <wireframes-dir>

Options:
  --dir <dir>   Validate all .md files under dir (recursive)
  --strict      Fail on any violations (including medium/low)
  --json        Output results as JSON
  --help        Show this help
`);
}

function main(): void {
  const args: string[] = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    usage();
    process.exit(args.length === 0 ? 1 : 0);
  }

  const isJson: boolean = args.includes('--json');
  const strict: boolean = args.includes('--strict');
  const dirIdx: number = args.indexOf('--dir');

  let files: string[] = [];

  if (dirIdx >= 0) {
    const dir: string | undefined = args[dirIdx + 1];
    if (!dir) {
      console.error('Error: --dir requires a directory path');
      process.exit(1);
    }
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      console.error(`Error: Not a directory: ${dir}`);
      process.exit(1);
    }
    files = walkMarkdownFiles(dir);
  } else {
    files = args.filter((a: string) => !a.startsWith('--'));
  }

  const results: ValidationResult[] = files
    .filter((f: string) => shouldValidate(f))
    .map((f: string) => validateOneFile(f, strict));

  if (results.length === 0) {
    const hint: string = dirIdx >= 0
      ? 'No eligible wireframe markdown files found under the provided directory.'
      : 'No eligible wireframe markdown files provided.';
    const out = { ok: false, results: [] as ValidationResult[], hint };
    if (isJson) console.log(JSON.stringify(out, null, 2));
    else console.error(hint);
    process.exit(1);
  }

  const allPassed: boolean = results.every((r: ValidationResult) => r.allowed);

  if (isJson) {
    console.log(JSON.stringify({ ok: allPassed, results }, null, 2));
  } else {
    for (const r of results) {
      if (r.allowed) {
        console.log(`\u2705 PASS: ${r.filePath}`);
      } else {
        console.log(`\u274C FAIL: ${r.filePath}`);
        console.log(r.message);
      }
    }
  }

  process.exit(allPassed ? 0 : 1);
}

if (require.main === module) {
  main();
}
