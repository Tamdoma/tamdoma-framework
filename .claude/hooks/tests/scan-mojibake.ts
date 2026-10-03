#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

interface Match {
  filePath: string;
  lineNumber: number;
  line: string;
}

const TARGET_DIRS = [
  path.join(process.cwd(), '.claude', 'workflow'),
  path.join(process.cwd(), '.claude', 'skills')
];

const SUSPICIOUS_PATTERNS: RegExp[] = [
  /\u00E2/,
  /\u00C3/,
  /\u00C2/,
  /\uFFFD/,
  /Ã/,
  /Â/,
  /â€/,
  /â€™/,
  /â€œ/,
  /â€¢/,
  /â€“/,
  /â€”/,
  /â€¦/,
  /â†/,
  /âœ/,
  /ðŸ/
];

function walkMarkdownFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) {
    return files;
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Installed dependency trees are not project content; fixture sites can
      // leave their own node_modules behind after a run.
      if (entry.name === 'node_modules') continue;
      walkMarkdownFiles(fullPath, files);
      continue;
    }

    if (entry.name.endsWith('.md')) {
      files.push(fullPath);
    }
  }

  return files;
}

function lineHasMojibake(line: string): boolean {
  return SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(line));
}

function main(): void {
  const repoRoot = process.cwd();
  const matches: Match[] = [];

  for (const targetDir of TARGET_DIRS) {
    for (const filePath of walkMarkdownFiles(targetDir)) {
      let lines: string[];
      try {
        lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
          continue;
        }
        throw e;
      }
      lines.forEach((line, index) => {
        if (!lineHasMojibake(line)) {
          return;
        }

        matches.push({
          filePath: path.relative(repoRoot, filePath),
          lineNumber: index + 1,
          line: line.trim()
        });
      });
    }
  }

  console.log('Mojibake Scan');
  console.log('=============');

  if (matches.length === 0) {
    console.log('PASS: no suspicious mojibake sequences found in .claude/workflow or .claude/skills');
    process.exit(0);
  }

  for (const match of matches) {
    console.log(`FAIL ${match.filePath}:${match.lineNumber} -> ${match.line}`);
  }

  console.log(`\nFound ${matches.length} suspicious mojibake lines`);
  process.exit(1);
}

main();
