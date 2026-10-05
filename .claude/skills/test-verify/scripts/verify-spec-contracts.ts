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
  specRequires(spec, failures, 'declared gate', 'gate: ');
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

// The gate is declared in the spec's frontmatter `gate:` field as data, so
// the corpus expectations are checked against the declared rule, not a copy
// of prose. The checker computes every corpus verdict under the declared
// gate; a spec edit that changes the declared rule flips at least one corpus
// case, and a prose-only rewording stays green (D6).
type GateRule = 'both' | 'either' | 'vacuous-pass';

const parseGate = (spec: string): GateRule | undefined => {
  const match = spec.match(/^gate:\s*([a-z-]+)\s*$/m);
  const value: string | undefined = match === null ? undefined : match[1];
  return value === 'both' || value === 'either' || value === 'vacuous-pass' ? value : undefined;
};

export const REPORT_RULE = {
  whoSections: ['11', '15'],
  audienceSections: ['3', '4'],
  failCode: 'SOCIAL_LAYER_MISSING',
} as const;

export function evaluateReportGate(corpusCase: CorpusCase, gate: GateRule = 'both'): 'PASS' | 'FAIL' {
  const whoRendered = corpusCase.prescriptive_who_sections.length > 0;
  if (!whoRendered || gate === 'vacuous-pass') return 'PASS';
  if (gate === 'either') {
    return REPORT_RULE.audienceSections.some((section) =>
      corpusCase.audience_social_sections.includes(section),
    )
      ? 'PASS'
      : 'FAIL';
  }
  const audienceComplete = REPORT_RULE.audienceSections.every((section) =>
    corpusCase.audience_social_sections.includes(section),
  );
  return audienceComplete ? 'PASS' : 'FAIL';
}

export function checkReportCoverageCorpus(spec: string): string[] {
  const failures: string[] = [];
  const declaredGate: GateRule | undefined = parseGate(spec);
  if (declaredGate === undefined) return ['spec declares a missing or unsupported gate'];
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
    const computed = evaluateReportGate(corpusCase, declaredGate);
    if (computed !== corpusCase.expect) {
      failures.push(`${entry.name}: declared gate "${declaredGate}" computes ${computed}, corpus expects ${corpusCase.expect}`);
    }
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

const EMITTER_PUSH_PATTERN = /\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g;

export function emittedMetaCodes(source: string): string[] {
  return [...new Set([...source.matchAll(EMITTER_PUSH_PATTERN)].map((m) => m[2]))].sort();
}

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
  const emitted = emitterSource === undefined ? [] : emittedMetaCodes(emitterSource);
  if (emitted.length === 0) {
    failures.push('emitter source is unreadable or pushes no META_ codes');
  }
  for (const code of emitted) {
    if (!failCodes.has(code)) failures.push(`emitter code ${code} is not a declared spec FAIL code`);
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
