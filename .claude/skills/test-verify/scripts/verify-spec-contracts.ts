#!/usr/bin/env bun

// Contract checks for agent-executed verify subroutines. Each assertion pins a
// fixed reference — a fail code a consumer or the spec's own repairs mapping
// names, a recipe kind the operator-invariants hook supports, a script path
// that must exist, a numeric cap, or a structured coverage_basis field. No
// whole-sentence prose is asserted (D6); the contract surface is what runs
// literally.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const testVerifyRoot = '.claude/skills/test-verify';
const specPathFor = (name: string): string => `${testVerifyRoot}/subroutines/verify/${name}.md`;

const readSpec = (name: string): string => readFileSync(specPathFor(name), 'utf8');

const specRequires = (spec: string, failures: string[], label: string, ref: string): void => {
  if (!spec.includes(ref)) failures.push(`${label}: spec is missing fixed reference "${ref}"`);
};

// ---------- report-coverage ----------

export function checkReportCoverageSpec(spec: string): string[] {
  const failures: string[] = [];
  const corpusPath = `${testVerifyRoot}/kit/fixtures/report-coverage`;
  specRequires(spec, failures, 'fail code', 'SOCIAL_LAYER_MISSING');
  specRequires(spec, failures, 'census basis', 'coverage_basis: scope=census; surface=report sections 3, 4, 11, 15');
  specRequires(spec, failures, 'corpus surface', corpusPath);
  return failures;
}

interface CorpusCase {
  name: string;
  prescriptive_who_sections: string[];
  audience_social_sections: string[];
  expect: 'PASS' | 'FAIL';
  expect_code?: string;
}

const KNOWN_CODES = new Set(['SOCIAL_LAYER_MISSING', 'WHO_GATE_SILENT']);

export function checkReportCoverageCorpus(spec: string): string[] {
  const failures: string[] = [];
  const corpusPath = `${testVerifyRoot}/kit/fixtures/report-coverage`;
  const sections = new Set(['3', '4', '11', '15']);
  let passCases = 0;
  let failCases = 0;
  for (const entry of readdirSync(corpusPath, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const casePath = join(corpusPath, entry.name, 'case.json');
    let corpusCase: CorpusCase;
    try {
      corpusCase = JSON.parse(readFileSync(casePath, 'utf8')) as CorpusCase;
    } catch {
      failures.push(`corpus case ${entry.name} parses`);
      continue;
    }
    if (corpusCase.expect !== 'PASS' && corpusCase.expect !== 'FAIL') failures.push(`${entry.name}: expect is PASS or FAIL`);
    if (!corpusCase.prescriptive_who_sections.every((s) => sections.has(s))) failures.push(`${entry.name}: prescriptive section outside {3,4,11,15}`);
    if (!corpusCase.audience_social_sections.every((s) => sections.has(s))) failures.push(`${entry.name}: audience section outside {3,4,11,15}`);
    if (corpusCase.expect_code !== undefined && !KNOWN_CODES.has(corpusCase.expect_code)) failures.push(`${entry.name}: expect_code ${corpusCase.expect_code} is not a declared code`);
    if (corpusCase.expect_code === 'SOCIAL_LAYER_MISSING' && !spec.includes('SOCIAL_LAYER_MISSING')) failures.push(`${entry.name}: cites SOCIAL_LAYER_MISSING the spec no longer declares`);
    if (corpusCase.expect === 'FAIL') failCases += 1;
    else passCases += 1;
  }
  if (failCases === 0) failures.push('corpus carries at least one FAIL case');
  if (passCases === 0) failures.push('corpus carries at least one PASS case');
  return failures;
}

// ---------- meta-content-coverage ----------

const extractFailCodes = (spec: string): string[] =>
  [...spec.matchAll(/FAIL with `([A-Z0-9_]+)/g)].map((m) => m[1]);

const extractRepairsCodes = (spec: string): string[] =>
  [...spec.matchAll(/\| `(META_[A-Z0-9_]+)/g)].map((m) => m[1]);

export function checkMetaContentCoverageSpec(spec: string, emitterSource?: string): string[] {
  const failures: string[] = [];
  const failCodes = new Set(extractFailCodes(spec));
  const repairCodes = new Set(extractRepairsCodes(spec));
  if (failCodes.size === 0) failures.push('spec declares no META_ fail codes');
  for (const code of failCodes) {
    if (!repairCodes.has(code)) failures.push(`fail code ${code} has no repairs-mapping row`);
  }
  for (const code of repairCodes) {
    if (!failCodes.has(code)) failures.push(`repairs row ${code} is not a declared FAIL code`);
  }
  specRequires(spec, failures, 'summary script', '.claude/skills/test-verify/scripts/meta-plan-summary.js');
  specRequires(spec, failures, 'extractor script', '.claude/skills/test-verify/scripts/extract-meta-slice.js');
  specRequires(spec, failures, 'mapping glob', 'deliverables/testing/seo-planning/*/meta-mapping.md');
  specRequires(spec, failures, 'title cap', '60 characters');
  specRequires(spec, failures, 'description cap', '160 characters');
  specRequires(spec, failures, 'indexability filter', 'noindex');
  specRequires(spec, failures, 'census basis', 'coverage_basis: scope=census; surface=every built HTML route');
  specRequires(spec, failures, 'unmappable kind', 'kind: unmappable');
  if (emitterSource !== undefined) {
    const emitted = new Set([...emitterSource.matchAll(/`(META_[A-Z0-9_]+)`/g)].map((m) => m[1]));
    for (const code of emitted) {
      if (!failCodes.has(code)) failures.push(`emitter code ${code} is not a declared spec FAIL code`);
    }
  }
  return failures;
}

// ---------- invariant-adherence ----------

export function checkInvariantAdherenceSpec(spec: string, hookSource: string): string[] {
  const failures: string[] = [];
  const hookKinds = new Set([...hookSource.matchAll(/'(artifact-[a-z-]+)'/g)].map((m) => m[1]));
  const specKinds = new Set([...spec.matchAll(/`(artifact-[a-z-]+)`/g)].map((m) => m[1]));
  if (specKinds.size === 0) failures.push('spec declares no verify_recipe kinds');
  for (const kind of specKinds) {
    if (!hookKinds.has(kind)) failures.push(`recipe kind ${kind} is not supported by operator-invariants`);
  }
  for (const kind of hookKinds) {
    if (!specKinds.has(kind)) failures.push(`hook-supported recipe kind ${kind} is not declared by the spec`);
  }
  specRequires(spec, failures, 'unsupported-recipe halt', 'INV_UNSUPPORTED_RECIPE_KIND');
  specRequires(spec, failures, 'declaration refs input', 'operator_invariant_refs');
  specRequires(spec, failures, 'hard-fail semantics', 'hard-fail');
  specRequires(spec, failures, 'census basis', 'coverage_basis: scope=census; surface=every operator_invariant_refs[] declaration');
  return failures;
}

// ---------- runner ----------

export function runAll(repoRoot = '.'): string[] {
  const failures: string[] = [];
  const hookPath = join(repoRoot, '.claude/hooks/infrastructure/operator-invariants.ts');
  const emitterPath = join(repoRoot, '.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js');
  const readOr = (path: string): string | undefined => (existsSync(path) ? readFileSync(path, 'utf8') : undefined);

  failures.push(...checkReportCoverageSpec(readSpec('report-coverage')));
  failures.push(...checkReportCoverageCorpus(readSpec('report-coverage')));
  failures.push(...checkMetaContentCoverageSpec(readSpec('meta-content-coverage'), readOr(emitterPath)));
  const hookSource = readOr(hookPath);
  if (hookSource === undefined) {
    failures.push(`operator-invariants hook not readable at ${hookPath}`);
  } else {
    failures.push(...checkInvariantAdherenceSpec(readSpec('invariant-adherence'), hookSource));
  }
  return failures;
}

if (import.meta.main) {
  const failures = runAll();
  for (const failure of failures) console.log(`  [FAIL] ${failure}`);
  console.log(`Results: ${failures.length === 0 ? 'all checks passed' : `${String(failures.length)} failed`}`);
  process.exit(failures.length > 0 ? 1 : 0);
}
