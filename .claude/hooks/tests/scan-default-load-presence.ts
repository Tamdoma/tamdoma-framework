#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils');

interface MissingDefaultLoad {
  skillPath: string;
  libraryPath: string;
}

function walkSkillFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) {
    return files;
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_template') {
        continue;
      }
      walkSkillFiles(fullPath, files);
      continue;
    }

    if (entry.name === 'SKILL.md') {
      files.push(fullPath);
    }
  }

  return files;
}

function main(): void {
  const repoRoot = process.cwd();
  const skillsRoot = path.join(repoRoot, '.claude', 'skills');
  const failures: MissingDefaultLoad[] = [];

  for (const skillPath of walkSkillFiles(skillsRoot)) {
    const content = fs.readFileSync(skillPath, 'utf8');
    const frontmatter = extractFrontmatter(content);
    if (!frontmatter || isFrontmatterError(frontmatter)) {
      continue;
    }

    const requiredLibraries = Array.isArray(frontmatter.libraries?.required)
      ? frontmatter.libraries.required
      : [];

    for (const library of requiredLibraries) {
      if (!library || typeof library !== 'object') {
        continue;
      }

      if (typeof library.path !== 'string') {
        continue;
      }

      if (library.default_load !== true) {
        failures.push({
          skillPath: path.relative(repoRoot, skillPath),
          libraryPath: library.path
        });
      }
    }
  }

  console.log('Default-Load Presence Scan');
  console.log('==========================');

  if (failures.length === 0) {
    console.log('PASS: every libraries.required entry declares default_load: true');
    process.exit(0);
  }

  for (const failure of failures) {
    console.log(`FAIL ${failure.skillPath} -> ${failure.libraryPath}`);
  }

  console.log(`\nFound ${failures.length} libraries.required entries missing default_load: true`);
  process.exit(1);
}

main();
