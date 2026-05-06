#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils');
const { invalidateCache } = require('../infrastructure/skill-registry');

interface Failure {
  code: string;
  skillPath: string;
  detail: string;
}

interface SkillCoverage {
  skill: string;
  skillPath: string;
  classification: 'legacy_full' | 'conditional' | 'no_libraries';
  inventorySize: number;
  targetCount: number;
  targets: Array<{ target: string; libraries: string[] }>;
}

interface RequiredLibrary {
  path: string;
  default_load?: boolean;
}

interface FrontmatterShape {
  name?: string;
  libraries?: {
    required?: RequiredLibrary[];
  };
  context_loading?: {
    mode?: string;
    always?: {
      libraries?: string[];
    };
    targets?: {
      full?: {
        libraries?: string[];
      };
      subroutines?: Record<string, { libraries?: string[] }>;
    };
  };
}

const repoRoot = process.cwd();
const skillsRoot = path.join(repoRoot, '.claude', 'skills');
const coveragePath = path.join(repoRoot, '.claude', 'hooks', 'tests', 'context-loading-coverage.md');
const targetTokenPattern = /^[a-z][a-z0-9-]*\/[a-z][a-z0-9_-]*$/;

function normalizeRelative(filePath: string): string {
  return path.relative(repoRoot, filePath).replace(/\\/g, '/');
}

function walkSkillFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_template') continue;
      walkSkillFiles(fullPath, files);
      continue;
    }

    if (entry.name === 'SKILL.md') {
      files.push(fullPath);
    }
  }

  return files.sort((left, right) => normalizeRelative(left).localeCompare(normalizeRelative(right)));
}

function readLibrarySet(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const libraries = (value as { libraries?: unknown }).libraries;
  return Array.isArray(libraries)
    ? libraries.filter((library): library is string => typeof library === 'string')
    : [];
}

function subroutineTargets(skillPath: string): string[] {
  const skillDir = path.dirname(skillPath);
  const subroutinesDir = path.join(skillDir, 'subroutines');
  if (!fs.existsSync(subroutinesDir)) return [];

  const targets: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (!entry.name.endsWith('.md')) continue;
      const relative = path.relative(subroutinesDir, fullPath).replace(/\\/g, '/');
      targets.push(relative.replace(/\.md$/, ''));
    }
  };

  walk(subroutinesDir);
  return targets.sort();
}

function addFailure(failures: Failure[], code: string, skillPath: string, detail: string): void {
  failures.push({ code, skillPath: normalizeRelative(skillPath), detail });
}

function validateLibraryFiles(failures: Failure[], skillPath: string, requiredLibraries: RequiredLibrary[]): void {
  const skillDir = path.dirname(skillPath);
  for (const library of requiredLibraries) {
    if (!fs.existsSync(path.join(skillDir, library.path))) {
      addFailure(failures, 'library-path-missing', skillPath, library.path);
    }
  }
}

function validateLegacyFull(failures: Failure[], skillPath: string, requiredLibraries: RequiredLibrary[]): void {
  for (const library of requiredLibraries) {
    if (library.default_load !== true) {
      addFailure(failures, 'library-default-load-required', skillPath, library.path);
    }
  }
}

function validateConditional(failures: Failure[], skillPath: string, fm: FrontmatterShape, requiredLibraries: RequiredLibrary[]): Array<{ target: string; libraries: string[] }> {
  const inventory = new Set(requiredLibraries.map(library => library.path));
  const referenced = new Set<string>();
  const targets: Array<{ target: string; libraries: string[] }> = [];
  const callableSubroutines = new Set(subroutineTargets(skillPath));
  const contextLoading = fm.context_loading;

  for (const library of requiredLibraries) {
    if (library.default_load !== undefined) {
      addFailure(failures, 'library-default-load-in-conditional', skillPath, library.path);
    }
  }

  const recordReferences = (target: string, libraries: string[]): void => {
    targets.push({ target, libraries });
    for (const library of libraries) {
      referenced.add(library);
      if (!inventory.has(library)) {
        addFailure(failures, 'library-contract-phantom', skillPath, `${target} -> ${library}`);
      }
    }
  };

  recordReferences('always', readLibrarySet(contextLoading?.always));

  if (contextLoading?.targets && Object.prototype.hasOwnProperty.call(contextLoading.targets, 'full')) {
    recordReferences('full', readLibrarySet(contextLoading.targets.full));
  }

  const subroutineEntries = Object.entries(contextLoading?.targets?.subroutines || {});
  for (const [target, loadSet] of subroutineEntries) {
    const malformed = !targetTokenPattern.test(target);
    if (malformed || !callableSubroutines.has(target)) {
      addFailure(failures, 'library-target-token-invalid', skillPath, target);
    }
    recordReferences(target, readLibrarySet(loadSet));
  }

  for (const subroutine of callableSubroutines) {
    if (!Object.prototype.hasOwnProperty.call(contextLoading?.targets?.subroutines || {}, subroutine)) {
      addFailure(failures, 'library-target-uncovered', skillPath, subroutine);
    }
  }

  for (const library of inventory) {
    if (!referenced.has(library)) {
      addFailure(failures, 'library-inventory-orphan', skillPath, library);
    }
  }

  return targets;
}

function renderCoverage(coverage: SkillCoverage[]): string {
  const lines = [
    '# Context Loading Coverage',
    '',
    '| Skill | Classification | Libraries | Targets | Coverage |',
    '|---|---:|---:|---:|---|'
  ];

  for (const entry of coverage) {
    const matrix = entry.targets.length === 0
      ? '-'
      : entry.targets
        .map(target => `${target.target}: ${target.libraries.length === 0 ? '[]' : target.libraries.join(', ')}`)
        .join('<br>');
    lines.push(`| ${entry.skill} | ${entry.classification} | ${entry.inventorySize} | ${entry.targetCount} | ${matrix} |`);
  }

  lines.push('');
  return lines.join('\n');
}

function main(): void {
  invalidateCache();
  const failures: Failure[] = [];
  const coverage: SkillCoverage[] = [];

  for (const skillPath of walkSkillFiles(skillsRoot)) {
    const content = fs.readFileSync(skillPath, 'utf8');
    const frontmatter = extractFrontmatter(content);
    if (!frontmatter || isFrontmatterError(frontmatter)) continue;

    const fm = frontmatter as FrontmatterShape;
    const requiredLibraries = Array.isArray(fm.libraries?.required) ? fm.libraries.required : [];
    const skillName = fm.name || normalizeRelative(path.dirname(skillPath));

    if (requiredLibraries.length === 0) {
      coverage.push({
        skill: skillName,
        skillPath: normalizeRelative(skillPath),
        classification: 'no_libraries',
        inventorySize: 0,
        targetCount: 0,
        targets: []
      });
      continue;
    }

    validateLibraryFiles(failures, skillPath, requiredLibraries);

    if (fm.context_loading?.mode === 'legacy_full') {
      validateLegacyFull(failures, skillPath, requiredLibraries);
      coverage.push({
        skill: skillName,
        skillPath: normalizeRelative(skillPath),
        classification: 'legacy_full',
        inventorySize: requiredLibraries.length,
        targetCount: 0,
        targets: []
      });
      continue;
    }

    if (fm.context_loading?.mode === 'conditional') {
      const targets = validateConditional(failures, skillPath, fm, requiredLibraries);
      coverage.push({
        skill: skillName,
        skillPath: normalizeRelative(skillPath),
        classification: 'conditional',
        inventorySize: requiredLibraries.length,
        targetCount: targets.filter(target => target.target !== 'always').length,
        targets
      });
      continue;
    }

    addFailure(failures, 'library-mode-missing', skillPath, 'libraries.required present without context_loading.mode');
  }

  coverage.sort((left, right) => left.skill.localeCompare(right.skill));
  fs.writeFileSync(coveragePath, renderCoverage(coverage), 'utf8');

  console.log('Context Loading Scan');
  console.log('====================');

  if (failures.length === 0) {
    console.log(`PASS: ${coverage.length} skills classified`);
    console.log(`Coverage: ${normalizeRelative(coveragePath)}`);
    process.exit(0);
  }

  for (const failure of failures) {
    console.log(`FAIL [${failure.code}] ${failure.skillPath} -> ${failure.detail}`);
  }

  console.log(`\nFound ${failures.length} context-loading failures`);
  process.exit(1);
}

main();
