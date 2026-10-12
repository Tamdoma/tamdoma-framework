/**
 * Unit Execution Lane Tests
 *
 * Every skill's unit_execution path patterns must be admitted by decideSpecPath.
 * spec_path_pattern is a directory root: unit-1.yaml is appended before submission.
 * No exclusion list: this test FAILS while skills declare project-level
 * manifest/batch paths (brief-1 red state; skill fixes are a later brief).
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import type { Frontmatter } from '../types';
import { decideSpecPath, normalizePath } from '../validation/validate-spec-path';

const REPO_ROOT: string = path.resolve(__dirname, '../../..');
const SKILLS_DIR: string = path.join(REPO_ROOT, '.claude', 'skills');

const OUTPUT_PATH_BY_SKILL: Record<string, string> = {
  'design-create-components': '/.spec/workspaces/website/deliverables/design/components/site/',
  'design-create-mockup': '/.spec/workspaces/website/deliverables/design/mockups/site/',
  'test-audit-deliverable': '/.spec/workspaces/website/deliverables/testing/qa-reports/site/',
  'test-audit-technical-seo': '/.spec/workspaces/website/deliverables/testing/technical-seo/site/',
  'write-content': '/.spec/workspaces/website/deliverables/writing/pages/site/',
  'arch-create-wireframe': '/.spec/workspaces/website/deliverables/architecture/wireframes/site/',
  'design-create-compositions': '/.spec/workspaces/website/deliverables/design/compositions/site/'
};

const PREFIX_TO_CATEGORY: Record<string, string> = {
  admin: 'administration',
  arch: 'architecture',
  cast: 'broadcasting',
  design: 'design',
  dev: 'development',
  meta: 'meta',
  test: 'testing',
  write: 'writing'
};

const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));

interface UnitPatternCase {
  skill: string;
  key: string;
  pattern: string;
  substituted: string;
  normalized: string;
  allowed: boolean;
  message: string;
}

function substitutePlaceholders(pattern: string, outputPath: string): string {
  return pattern
    .replace(/\[workspace\]/g, 'website')
    .replace(/\[project\]/g, 'site')
    .replace(/\[output_path\]/g, outputPath)
    .replace(/\[[^\]]+\]/g, 'sample');
}

function substituteDeliverablePlaceholders(pattern: string): string {
  return pattern
    .replace(/\[workspace\]/g, 'website')
    .replace(/\[project\]/g, 'site')
    .replace(/\[[^\]]+\]/g, 'sample');
}

function resolveOutputPath(skillName: string, frontmatter: Frontmatter): string {
  const seed: string | undefined = OUTPUT_PATH_BY_SKILL[skillName];
  if (seed !== undefined) return seed;
  const produces: unknown = frontmatter['produces'];
  if (Array.isArray(produces)) {
    for (const entry of produces) {
      if (entry !== null && typeof entry === 'object' && !Array.isArray(entry)) {
        const pattern: unknown = (entry as Record<string, unknown>)['output_path_pattern'];
        if (typeof pattern === 'string') {
          const substituted: string = substituteDeliverablePlaceholders(pattern);
          return substituted.endsWith('/')
            ? substituted
            : path.posix.dirname(substituted) + '/';
        }
      }
    }
  }
  const prefix: string = skillName.split('-')[0] as string;
  const category: string = PREFIX_TO_CATEGORY[prefix] ?? prefix;
  return '/.spec/workspaces/website/deliverables/' + category + '/' + skillName + '/site/';
}

function collectUnitPatternCases(): UnitPatternCase[] {
  const cases: UnitPatternCase[] = [];
  for (const entry of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile: string = path.join(SKILLS_DIR, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    const frontmatter: Frontmatter | null = extractFrontmatter(fs.readFileSync(skillFile, 'utf8'));
    if (frontmatter === null || isFrontmatterError(frontmatter)) continue;
    const unitExecution: unknown = frontmatter['unit_execution'];
    if (unitExecution === null || typeof unitExecution !== 'object' || Array.isArray(unitExecution)) continue;
    const outputPath: string = resolveOutputPath(entry.name, frontmatter);
    for (const [key, value] of Object.entries(unitExecution as Record<string, unknown>)) {
      if (!key.endsWith('_pattern') || typeof value !== 'string') continue;
      let substituted: string = substitutePlaceholders(value, outputPath);
      if (key === 'spec_path_pattern') {
        substituted = substituted.endsWith('/') ? substituted + 'unit-1.yaml' : substituted + '/unit-1.yaml';
      }
      const normalized: string | null = normalizePath(substituted);
      if (normalized === null) continue;
      const workspace: string | null =
        substituted.startsWith('/.spec/workspaces/') || substituted.startsWith('.spec/workspaces/')
          ? 'website'
          : null;
      const result: { allowed: boolean; message: string } = decideSpecPath(normalized, workspace, LOG_CATEGORIES);
      cases.push({
        skill: entry.name,
        key,
        pattern: value,
        substituted,
        normalized,
        allowed: result.allowed,
        message: result.message
      });
    }
  }
  return cases;
}

const CASES: UnitPatternCase[] = collectUnitPatternCases();
const CASES_BY_SKILL: Map<string, UnitPatternCase[]> = new Map();
for (const unitCase of CASES) {
  CASES_BY_SKILL.set(unitCase.skill, [...(CASES_BY_SKILL.get(unitCase.skill) ?? []), unitCase]);
}

console.log('Unit Execution Lane Tests');
console.log('================================');
console.log('');

test('at least one skill declares unit_execution patterns', () => {
  expect(CASES_BY_SKILL.size > 0, 'Expected unit_execution patterns in at least one skill').toBe(true);
});

for (const [skill, skillCases] of CASES_BY_SKILL) {
  test('unit_execution lanes allow: ' + skill, () => {
    for (const unitCase of skillCases) {
      expect(
        unitCase.allowed,
        unitCase.skill + '.' + unitCase.key + ': ' + unitCase.pattern + ' -> ' + unitCase.substituted + ' -> ' + unitCase.normalized + ': ' + unitCase.message
      ).toBe(true);
    }
  });
}
