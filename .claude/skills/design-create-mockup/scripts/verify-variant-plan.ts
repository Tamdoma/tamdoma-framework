#!/usr/bin/env bun
// Purpose: gate a variant plan directory (_variant-assignments.yaml + manifest.yaml) on the locked function-only contract.
// Halt codes: VARIANT_PLAN_COUNT, VARIANT_PLAN_COUNT_SOURCE, VARIANT_PLAN_UNIT_KEY,
//   VARIANT_PLAN_MISSING_BRIEF, VARIANT_PLAN_EMPTY_BRIEF, VARIANT_PLAN_DANGLING_PATH,
//   VARIANT_PLAN_EMPTY_SECTIONS, VARIANT_PLAN_UNKNOWN_REQUIREMENT,
//   VARIANT_PLAN_MISSING_REQUIREMENT, VARIANT_PLAN_LANDING_FIELD, VARIANT_PLAN_LANDING_COPY,
//   VARIANT_PLAN_LANDING_CONTENT, VARIANT_PLAN_LANDING_FORBIDDEN, VARIANT_PLAN_SUPPLIED_SOURCE,
//   VARIANT_PLAN_SUPPLIED_VERBATIM, VARIANT_PLAN_IO.
// Fixtures: --self-test runs the pass/fail table under ../test/variant-plan-fixtures/.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { load as loadYaml } from 'js-yaml';

const root: string = join(import.meta.dir, '..', '..', '..', '..');
const fixturesDir: string = join(import.meta.dir, '..', 'test', 'variant-plan-fixtures');

const UNIT_KEYS: readonly string[] = [
  'unit_id',
  'unit_type',
  'path',
  'spec_path',
  'tokens_path',
  'content_files',
  'ia_path',
  'asset_paths',
  'reference_path'
];

function child(value: unknown, key: string): unknown {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function resolveRepoPath(p: string): string {
  if (p === root || p.startsWith(`${root}/`)) return p;
  return join(root, p.replace(/^\/+/, ''));
}

function isReadableFile(p: string): boolean {
  try {
    if (!existsSync(p) || !statSync(p).isFile()) return false;
    readFileSync(p, 'utf8');
    return true;
  } catch {
    return false;
  }
}

function sha256File(p: string): string {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

function halt(code: string, detail: string): number {
  console.error(`${code}: ${detail}`);
  return 1;
}

function pathError(value: unknown, label: string, nullable: boolean): string | null {
  if (value === null && nullable) return null;
  if (typeof value !== 'string' || value.trim() === '') return `${label}: not a path string`;
  if (!isReadableFile(resolveRepoPath(value))) return `${label}: not readable: ${value}`;
  return null;
}

function loadPlan(dir: string): { assignments: unknown; manifest: unknown } | null {
  const assignmentsPath: string = join(dir, '_variant-assignments.yaml');
  const manifestPath: string = join(dir, 'manifest.yaml');
  for (const p of [assignmentsPath, manifestPath]) {
    if (!isReadableFile(p)) {
      halt('VARIANT_PLAN_IO', `missing ${p}`);
      return null;
    }
  }
  try {
    return {
      assignments: loadYaml(readFileSync(assignmentsPath, 'utf8')),
      manifest: loadYaml(readFileSync(manifestPath, 'utf8'))
    };
  } catch (error) {
    halt('VARIANT_PLAN_IO', `unparseable yaml in ${dir}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function verifyPlan(dir: string): number {
  const plan: { assignments: unknown; manifest: unknown } | null = loadPlan(dir);
  if (plan === null) return 1;
  const { assignments, manifest } = plan;

  const variants: unknown = child(assignments, 'variants');
  if (!Array.isArray(variants) || variants.length < 1) {
    return halt('VARIANT_PLAN_COUNT', `variants: expected at least 1, got ${Array.isArray(variants) ? variants.length : 'none'}`);
  }
  const units: unknown = child(manifest, 'units');
  if (!Array.isArray(units) || units.length < 1) {
    return halt('VARIANT_PLAN_COUNT', `units: expected at least 1, got ${Array.isArray(units) ? units.length : 'none'}`);
  }
  if (variants.length !== units.length) {
    return halt('VARIANT_PLAN_COUNT', `variants/units mismatch: ${variants.length} variants, ${units.length} units`);
  }

  const meta: unknown = child(assignments, 'meta');
  const totalVariants: unknown = child(meta, 'total_variants');
  if (typeof totalVariants !== 'number' || !Number.isInteger(totalVariants) || totalVariants !== variants.length) {
    return halt('VARIANT_PLAN_COUNT', `meta.total_variants: expected ${variants.length}, got ${String(totalVariants)}`);
  }

  const countSource: unknown = child(meta, 'count_source');
  if (countSource !== 'explicit' && countSource !== 'default') {
    return halt('VARIANT_PLAN_COUNT_SOURCE', `meta.count_source: ${String(countSource)}`);
  }

  for (const unit of units) {
    const id: string = String(child(unit, 'unit_id') ?? '<unknown>');
    for (const key of UNIT_KEYS) {
      if (child(unit, key) === undefined) return halt('VARIANT_PLAN_UNIT_KEY', `${id}: missing ${key}`);
    }
  }

  for (const variant of variants) {
    const id: string = String(child(variant, 'id') ?? '<unknown>');
    const briefPath: unknown = child(variant, 'brief_path');
    if (typeof briefPath !== 'string' || !isReadableFile(resolveRepoPath(briefPath))) {
      return halt('VARIANT_PLAN_MISSING_BRIEF', `${id}: ${String(briefPath)}`);
    }
    if (readFileSync(resolveRepoPath(briefPath), 'utf8').trim().length === 0) {
      return halt('VARIANT_PLAN_EMPTY_BRIEF', `${id}: ${briefPath}`);
    }
  }

  for (const variant of variants) {
    const id: string = String(child(variant, 'id') ?? '<unknown>');
    const provenance: unknown = child(variant, 'provenance');
    if (provenance !== 'generated' && provenance !== 'supplied') {
      return halt('VARIANT_PLAN_SUPPLIED_SOURCE', `${id}.provenance: ${String(provenance)}`);
    }
    if (provenance !== 'supplied') continue;
    const suppliedSource: unknown = child(variant, 'supplied_source');
    const sourcePath: unknown = child(suppliedSource, 'path');
    const sourceError: string | null = pathError(sourcePath, `${id}.supplied_source.path`, false);
    if (sourceError !== null) return halt('VARIANT_PLAN_SUPPLIED_SOURCE', sourceError);
    const recorded: unknown = child(suppliedSource, 'sha256');
    if (typeof recorded !== 'string' || !/^[0-9a-f]{64}$/.test(recorded)) {
      return halt('VARIANT_PLAN_SUPPLIED_SOURCE', `${id}.supplied_source.sha256: ${String(recorded)}`);
    }
    const resolvedSource: string = resolveRepoPath(sourcePath as string);
    const digest: string = sha256File(resolvedSource);
    if (digest !== recorded) {
      return halt('VARIANT_PLAN_SUPPLIED_SOURCE', `${id}.supplied_source.sha256: recorded ${recorded} != file ${digest}`);
    }
    const briefBytes: Buffer = readFileSync(resolveRepoPath(child(variant, 'brief_path') as string));
    if (!briefBytes.includes(readFileSync(resolvedSource))) {
      return halt('VARIANT_PLAN_SUPPLIED_VERBATIM', `${id}: brief lacks ${String(sourcePath)} bytes verbatim`);
    }
  }

  const blueprintError: string | null = pathError(child(manifest, 'blueprint'), 'blueprint', false);
  if (blueprintError !== null) return halt('VARIANT_PLAN_DANGLING_PATH', blueprintError);
  for (const unit of units) {
    const id: string = String(child(unit, 'unit_id') ?? '<unknown>');
    const singles: Array<[string, boolean]> = [
      ['spec_path', false],
      ['tokens_path', false],
      ['ia_path', true],
      ['reference_path', true]
    ];
    for (const [key, nullable] of singles) {
      const error: string | null = pathError(child(unit, key), `${id}.${key}`, nullable);
      if (error !== null) return halt('VARIANT_PLAN_DANGLING_PATH', error);
    }
    for (const key of ['content_files', 'asset_paths']) {
      const list: unknown = child(unit, key);
      if (!Array.isArray(list)) return halt('VARIANT_PLAN_DANGLING_PATH', `${id}.${key}: not a list`);
      for (const entry of list) {
        const error: string | null = pathError(entry, `${id}.${key}`, false);
        if (error !== null) return halt('VARIANT_PLAN_DANGLING_PATH', error);
      }
    }
  }

  for (const variant of variants) {
    const id: string = String(child(variant, 'id') ?? '<unknown>');
    const sections: unknown = child(variant, 'section_ids');
    if (!Array.isArray(sections) || sections.length === 0) {
      return halt('VARIANT_PLAN_EMPTY_SECTIONS', id);
    }
  }

  const declared: Set<string> = new Set<string>();
  const hardRequirements: unknown = child(assignments, 'hard_requirements');
  if (Array.isArray(hardRequirements)) {
    for (const req of hardRequirements) {
      const rid: unknown = child(req, 'id');
      if (typeof rid === 'string') declared.add(rid);
    }
  }
  const requirementIdsOf = (variant: unknown): unknown[] => {
    const ids: unknown = child(variant, 'requirement_ids');
    return Array.isArray(ids) ? ids : [];
  };
  for (const variant of variants) {
    const id: string = String(child(variant, 'id') ?? '<unknown>');
    for (const entry of requirementIdsOf(variant)) {
      if (typeof entry !== 'string' || !declared.has(entry)) {
        return halt('VARIANT_PLAN_UNKNOWN_REQUIREMENT', `${id}: ${String(entry)}`);
      }
    }
  }
  for (const rid of declared) {
    for (const variant of variants) {
      if (!requirementIdsOf(variant).includes(rid)) {
        const id: string = String(child(variant, 'id') ?? '<unknown>');
        return halt('VARIANT_PLAN_MISSING_REQUIREMENT', `${id}: missing ${rid}`);
      }
    }
  }

  if (child(child(assignments, 'meta'), 'landing') === true) {
    const landing: unknown = child(assignments, 'landing');
    for (const key of ['audience', 'offer', 'conversion_action', 'approved_copy_path', 'form_intent']) {
      const value: unknown = child(landing, key);
      if (typeof value !== 'string' || value.trim() === '') {
        return halt('VARIANT_PLAN_LANDING_FIELD', `landing.${key}: missing or empty`);
      }
    }
    const copyPath: string = child(landing, 'approved_copy_path') as string;
    if (!isReadableFile(resolveRepoPath(copyPath))) {
      return halt('VARIANT_PLAN_LANDING_COPY', `landing.approved_copy_path: not readable: ${copyPath}`);
    }
    for (const unit of units) {
      const id: string = String(child(unit, 'unit_id') ?? '<unknown>');
      const files: unknown[] = child(unit, 'content_files') as unknown[];
      if (files.some((entry) => typeof entry === 'string' && (entry === 'landing-page-variants.md' || entry.endsWith('/landing-page-variants.md')))) {
        return halt('VARIANT_PLAN_LANDING_FORBIDDEN', `${id}.content_files: names landing-page-variants.md`);
      }
      if (!files.includes(copyPath)) {
        return halt('VARIANT_PLAN_LANDING_CONTENT', `${id}.content_files: lacks ${copyPath}`);
      }
    }
  }
  return 0;
}

function expectStatus(run: () => number, expectedStatus: number, expectedPrefix?: string): string | null {
  const errors: string[] = [];
  const originalError = console.error;
  console.error = (message?: unknown) => {
    errors.push(String(message));
  };
  try {
    const status: number = run();
    if (status !== expectedStatus) {
      return `expected exit ${expectedStatus}, got ${status}`;
    }
    if (expectedPrefix !== undefined && !errors.some((message) => message.startsWith(expectedPrefix))) {
      return `expected ${expectedPrefix}, got ${errors.join(' | ') || 'no output'}`;
    }
    return null;
  } finally {
    console.error = originalError;
  }
}

export interface VariantPlanCase {
  name: string;
  expectedStatus: number;
  expectedPrefix?: string;
}

const SELF_TEST_CASES: VariantPlanCase[] = [
  { name: 'explore-freely', expectedStatus: 0 },
  { name: 'with-direction', expectedStatus: 0 },
  { name: 'reskin-bound', expectedStatus: 0 },
  { name: 'shared-structure', expectedStatus: 0 },
  { name: 'pass-count-1', expectedStatus: 0 },
  { name: 'pass-count-12', expectedStatus: 0 },
  { name: 'fail-count-0', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_COUNT' },
  { name: 'fail-missing-brief', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_MISSING_BRIEF' },
  { name: 'fail-empty-brief', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_EMPTY_BRIEF' },
  { name: 'fail-unit-missing-key', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_UNIT_KEY' },
  { name: 'fail-dangling-spec', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_DANGLING_PATH' },
  { name: 'fail-undeclared-requirement', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_UNKNOWN_REQUIREMENT' },
  { name: 'fail-missing-requirement', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_MISSING_REQUIREMENT' },
  { name: 'landing-pass', expectedStatus: 0 },
  { name: 'fail-landing-empty-field', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_LANDING_FIELD' },
  { name: 'fail-landing-unreadable-copy', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_LANDING_COPY' },
  { name: 'fail-landing-missing-copy', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_LANDING_CONTENT' },
  { name: 'fail-landing-forbidden-variants', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_LANDING_FORBIDDEN' },
  { name: 'fail-count-source-missing', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_COUNT_SOURCE' },
  { name: 'fail-total-mismatch', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_COUNT' },
  { name: 'pass-supplied-brief', expectedStatus: 0 },
  { name: 'fail-supplied-hash-mismatch', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_SUPPLIED_SOURCE' },
  { name: 'fail-supplied-not-verbatim', expectedStatus: 1, expectedPrefix: 'VARIANT_PLAN_SUPPLIED_VERBATIM' }
];

export function selfTest(cases: readonly VariantPlanCase[] = SELF_TEST_CASES): number {
  let failures = 0;
  for (const { name, expectedStatus, expectedPrefix } of cases) {
    const dir: string = join(fixturesDir, name);
    const reason: string | null = expectStatus(() => verifyPlan(dir), expectedStatus, expectedPrefix);
    if (reason !== null) {
      console.log(`FAIL ${name} ${reason}`);
      failures += 1;
    } else {
      console.log(`PASS ${name} (${expectedStatus === 0 ? 'pass' : expectedPrefix})`);
    }
  }
  const passes: number = cases.filter((entry) => entry.expectedStatus === 0).length;
  const negatives: number = cases.length - passes;
  console.log(`[${failures === 0 ? 'PASS' : 'FAIL'}] variant-plan fixtures verified (${passes} pass, ${negatives} fail)`);
  return failures === 0 ? 0 : 1;
}

export function main(args: string[]): number {
  if (args.includes('--self-test')) return selfTest();
  const dirs: string[] = args.filter((arg) => !arg.startsWith('--'));
  if (dirs.length === 0) {
    console.error('usage: verify-variant-plan.ts <plan-dir> [...] | --self-test');
    return 1;
  }
  let failures = 0;
  for (const dir of dirs) {
    if (verifyPlan(resolveRepoPath(dir)) !== 0) {
      console.log(`FAIL ${dir}`);
      failures += 1;
    }
  }
  return failures === 0 ? 0 : 1;
}

if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2));
}
