#!/usr/bin/env bun
/**
 * Contracts Verification
 *
 * Verifies that generated framework artifacts are fresh without mutating
 * tracked files on disk, and warns on subroutine contract drift.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { resolveInClaude } from '../../hooks/infrastructure/paths';
import { collectSkillContracts, generateYaml } from './generate-skill-deps';

interface ExistingProducerEntry {
  description?: string;
  fallback_option?: string;
  fallback_description?: string;
  prerequisite?: string;
  note?: string;
  [key: string]: unknown;
}

interface ExistingDeps {
  schema_version?: number;
  version?: string;
  last_updated?: string;
  input_producers?: Record<string, ExistingProducerEntry>;
  [key: string]: unknown;
}

const DEPS_PATH = resolveInClaude('workflow', 'skill-dependencies.yaml');
const SKILLS_DIR = resolveInClaude('skills');
const CLAUDE_DIR = resolveInClaude();

function stripGeneratedHeader(content: string): string {
  return content.replace(/^#[^\n]*\n/gm, '');
}

function normalizeForComparison(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/^last_updated:.*\n/m, '')
    .trim();
}

function loadExistingDeps(content: string): ExistingDeps {
  return (yaml.load(stripGeneratedHeader(content)) as ExistingDeps) || {};
}

function firstDiffLine(actual: string, expected: string): number | null {
  const actualLines = actual.split('\n');
  const expectedLines = expected.split('\n');
  const maxLines = Math.max(actualLines.length, expectedLines.length);

  for (let i = 0; i < maxLines; i++) {
    if ((actualLines[i] || '') !== (expectedLines[i] || '')) {
      return i + 1;
    }
  }

  return null;
}

function validateSubroutineInputsShape(filePath: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm) return warnings;

  if (isFrontmatterError(fm)) {
    warnings.push(`${path.relative(process.cwd(), filePath)} has invalid frontmatter: ${fm._error}`);
    return warnings;
  }

  if (!Object.prototype.hasOwnProperty.call(fm, 'inputs')) {
    return warnings;
  }

  const inputs = fm.inputs;
  if (!inputs || typeof inputs !== 'object') {
    warnings.push(`${path.relative(process.cwd(), filePath)} has non-object inputs frontmatter`);
    return warnings;
  }

  for (const section of ['required', 'optional'] as const) {
    const entries = (inputs as Record<string, unknown>)[section];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) {
      warnings.push(`${path.relative(process.cwd(), filePath)} has non-array inputs.${section}`);
      continue;
    }
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i] as Record<string, unknown> | undefined;
      if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string' || entry.key.trim() === '' || typeof entry.type !== 'string' || entry.type.trim() === '') {
        warnings.push(`${path.relative(process.cwd(), filePath)} has malformed inputs.${section}[${i}] (expected key + type)`);
      }
    }
  }

  return warnings;
}

function validateSubroutineOutputsWrittenShape(filePath: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm || isFrontmatterError(fm) || !Object.prototype.hasOwnProperty.call(fm, 'outputs_written')) {
    return warnings;
  }

  const outputsWritten = fm.outputs_written;
  if (!Array.isArray(outputsWritten)) {
    warnings.push(`${path.relative(process.cwd(), filePath)} has non-array outputs_written frontmatter`);
    return warnings;
  }

  for (let i = 0; i < outputsWritten.length; i++) {
    const entry = outputsWritten[i] as Record<string, unknown> | undefined;
    if (!entry || typeof entry !== 'object' || typeof entry.path !== 'string' || entry.path.trim() === '' || typeof entry.description !== 'string' || entry.description.trim() === '') {
      warnings.push(`${path.relative(process.cwd(), filePath)} has malformed outputs_written[${i}] (expected path + description)`);
      continue;
    }
    if (entry.ownership !== undefined && entry.ownership !== 'workspace' && entry.ownership !== 'shared') {
      warnings.push(`${path.relative(process.cwd(), filePath)} has invalid outputs_written[${i}].ownership (expected workspace|shared)`);
    }
  }

  return warnings;
}

function collectSubroutineConformanceWarnings(): string[] {
  const warnings: string[] = [];
  const templateRoot = path.join(SKILLS_DIR, '_template');

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;
    if (dirPath.startsWith(templateRoot)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.md') && fullPath.includes(`${path.sep}subroutines${path.sep}`)) {
        warnings.push(...validateSubroutineInputsShape(fullPath));
        warnings.push(...validateSubroutineOutputsWrittenShape(fullPath));
      }
    }
  }

  walk(SKILLS_DIR);
  return warnings;
}

function collectLiveSingularSubroutineReferences(): string[] {
  const selectedObjectPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'handoff\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const inputMirrorPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'inputs\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const hits: string[] = [];

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (selectedObjectPattern.test(content) || inputMirrorPattern.test(content)) {
        hits.push(path.relative(process.cwd(), fullPath));
      }
    }
  }

  walk(CLAUDE_DIR);
  return hits;
}

function main(): void {
  if (!fs.existsSync(DEPS_PATH)) {
    console.log('contracts: verify skipped (skill-dependencies.yaml not found)');
    process.exit(0);
  }

  const committedContent = fs.readFileSync(DEPS_PATH, 'utf8');
  const existingDeps = loadExistingDeps(committedContent);
  const { registry, contracts } = collectSkillContracts();
  const expectedYaml = generateYaml(contracts, existingDeps);
  const warnings = collectSubroutineConformanceWarnings();
  const singularReferenceHits = collectLiveSingularSubroutineReferences();

  const normalizedCommitted = normalizeForComparison(stripGeneratedHeader(committedContent));
  const normalizedExpected = normalizeForComparison(expectedYaml);

  if (normalizedCommitted !== normalizedExpected) {
    const diffLine = firstDiffLine(normalizedCommitted, normalizedExpected);
    console.error('contracts: verify failed - skill-dependencies.yaml is stale');
    if (diffLine !== null) {
      console.error(`First differing normalized line: ${diffLine}`);
    }
    console.error('Run: bun run generate:deps');
    process.exit(1);
  }

  if (singularReferenceHits.length > 0) {
    console.error('contracts: verify failed - live singular subroutine references remain');
    for (const hit of singularReferenceHits) {
      console.error(` - ${hit}`);
    }
    process.exit(1);
  }

  for (const warning of warnings) {
    console.warn(`contracts: warn - ${warning}`);
  }

  console.log('contracts: ok');
}

main();
