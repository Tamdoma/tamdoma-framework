/**
 * Analytics preflight election + retired-vocabulary tests (preflight-inputs leaf).
 *
 * Proves, at the real handoff-schema boundary and over real blueprint/skill
 * source, that:
 * 1. route `preflight` requires `analytics_election` (enum apply|decline) — the
 *    validator refuses a missing or non-enum value before any step runs, and
 *    check-credentials names MISSING_ELECTION / INVALID_ELECTION as the
 *    procedure-level check.
 * 2. Each website blueprint binds `analytics_election: apply` on the
 *    preflight phase (decline only on operator request), and the preflight
 *    handoff validates with either election and refuses without it.
 * 3. Every blueprint whose later phase reads google-analytics.yaml carries an
 *    info-gathering step that collects the GTM container ID, GA4 measurement
 *    ID and GA4 property ID (creating only the missing resources, container
 *    left unpublished) and writes the file during a phase business-write-gate
 *    allows.
 * 4. No skill procedure, blueprint or kit doc reads or documents the retired
 *    analytics_apply.decision, target_mode or parent-account fields, and
 *    the apply scripts have no creation branch.
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { rootSpecPath } from '../infrastructure/paths';
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';
import { resolvedEffectivePhases } from './harness/state-fixtures';
import type { HandoffObject } from '../types/contracts';
const yaml = require('js-yaml');

const SKILL = 'arch-create-analytics-config';
const PRIVACY_CONTEXT_PATH = '/.spec/shared/business/legal/privacy-context.yaml';
const PRIVACY_FIXTURE = '.claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-us-opt-out/record.yaml';

const WEBSITE_BLUEPRINTS = [
  'website/local-business-website',
  'website/ecommerce-website',
  'website/national-brand-website'
] as const;

const ALL_BLUEPRINT_REFS = [...WEBSITE_BLUEPRINTS, 'landing-pages/advertising-landing-page'] as const;

function blueprintRelPath(ref: string): string {
  const [pkg, name] = ref.split('/');
  return `.claude/workspaces/${pkg}/blueprints/${name}.md`;
}

function readText(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
}

interface ParsedBlueprintPhase {
  name: string;
  skill?: string;
  inputs?: Record<string, unknown>;
  route?: string;
  checkpoint?: boolean;
}

function parseBlueprintPhases(ref: string): ParsedBlueprintPhase[] {
  const content = readText(blueprintRelPath(ref)).replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  expect(Boolean(match), `${ref} must have YAML frontmatter`).toBe(true);
  const frontmatter = yaml.load((match as RegExpMatchArray)[1]);
  expect(Boolean(frontmatter) && Array.isArray(frontmatter.phases), `${ref} frontmatter must define phases[]`).toBe(true);
  return frontmatter.phases as ParsedBlueprintPhase[];
}

function preflightPhase(ref: string): ParsedBlueprintPhase {
  const phase = parseBlueprintPhases(ref).find((p) => p?.name === 'analytics-apply-preflight');
  expect(Boolean(phase), `${ref} must define analytics-apply-preflight`).toBe(true);
  return phase as ParsedBlueprintPhase;
}

function makePreflightHandoff(ref: string, election: unknown): Record<string, unknown> {
  const phase = preflightPhase(ref);
  const inputs: Record<string, unknown> = {
    ...(phase.inputs ?? {}),
    project_slug: 'election-proof',
    privacy_context_path: PRIVACY_CONTEXT_PATH
  };
  if (election === undefined) delete inputs.analytics_election;
  else inputs.analytics_election = election;
  return {
    $schema: 'handoff-v1',
    id: `preflight-election-${ref.split('/')[1]}`,
    mode: 'blueprint',
    blueprint: ref,
    skill: SKILL,
    phase: 'analytics-apply-preflight',
    objective: 'Record the analytics apply election and validate outside inputs before any change.',
    inputs,
    verified_inputs: ['privacy_context_path'],
    outputs: {
      deliverable_dir: '/.spec/workspaces/website/deliverables/architecture/analytics-config/election-proof',
      log_path: '/.spec/workspaces/website/logs/architecture/arch-create-analytics-config/2026-05-24-election-proof.md'
    },
    user_confirmation: { proceed: true }
  };
}

function withPrivacyRecord(run: () => void): void {
  const recordPath = rootSpecPath('shared/business/legal/privacy-context.yaml');
  fs.mkdirSync(path.dirname(recordPath), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), PRIVACY_FIXTURE), recordPath);
  try {
    run();
  } finally {
    fs.unlinkSync(recordPath);
  }
}

// ---------------------------------------------------------------------------
// Criterion 3 + 4: election required on the preflight route, per blueprint.
// ---------------------------------------------------------------------------

test('preflight route requires analytics_election and each website blueprint binds apply', () => {
  withPrivacyRecord(() => {
    for (const ref of WEBSITE_BLUEPRINTS) {
      const phases = parseBlueprintPhases(ref) as never[];
      const context = createHandoffValidationContext(() => resolvedEffectivePhases(ref, phases));
      const preflight = parseBlueprintPhases(ref).find((p) => p?.name === 'analytics-apply-preflight');
      expect(preflight?.inputs?.analytics_election, `${ref}: preflight phase must bind analytics_election: apply`).toBe('apply');

      const bound = validateHandoffSchema(makePreflightHandoff(ref, 'apply') as HandoffObject, SKILL, context);
      expect(bound.errors, `${ref}: handoff with the bound apply election must validate: ${JSON.stringify(bound.errors)}`).toEqual([]);

      const accepted = validateHandoffSchema(
        makePreflightHandoff(ref, 'decline') as HandoffObject,
        SKILL,
        context
      );
      expect(accepted.errors, `${ref}: handoff with election must validate: ${JSON.stringify(accepted.errors)}`).toEqual([]);

      const refused = validateHandoffSchema(
        makePreflightHandoff(ref, undefined) as HandoffObject,
        SKILL,
        context
      );
      expect(refused.valid, `${ref}: handoff without election must be refused`).toBe(false);
      expect(
        refused.errors.some((e) => e.includes('analytics_election')),
        `${ref}: refusal must name analytics_election, got ${JSON.stringify(refused.errors)}`
      ).toBe(true);
    }
  });
});

test('a non-enum election is refused before any step runs', () => {
  withPrivacyRecord(() => {
    const ref = WEBSITE_BLUEPRINTS[0];
    const phases = parseBlueprintPhases(ref) as never[];
    const context = createHandoffValidationContext(() => resolvedEffectivePhases(ref, phases));
    const result = validateHandoffSchema(makePreflightHandoff(ref, 'google') as HandoffObject, SKILL, context);
    expect(result.valid).toBe(false);
    expect(
      result.errors.some((e) => e.includes('analytics_election')),
      `refusal must name analytics_election, got ${JSON.stringify(result.errors)}`
    ).toBe(true);
  });
});

test('check-credentials carries the named election refusals', () => {
  const doc = readText('.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md');
  expect(doc.includes('MISSING_ELECTION'), 'check-credentials must name MISSING_ELECTION').toBe(true);
  expect(doc.includes('INVALID_ELECTION'), 'check-credentials must name INVALID_ELECTION').toBe(true);
  expect(doc.includes('analytics_election'), 'check-credentials must declare the analytics_election input').toBe(true);
});

test('each website blueprint states the bound apply election and the decline override', () => {
  for (const ref of WEBSITE_BLUEPRINTS) {
    const body = readText(blueprintRelPath(ref));
    expect(body.includes('binds `inputs.analytics_election: apply`'), `${ref} must state the bound apply election`).toBe(true);
    expect(body.includes('`analytics_election: decline` only when the operator asks for the JSON container import'), `${ref} must state when decline is set`).toBe(true);
    expect(/orchestrator asks? the operator "Apply analytics/i.test(body), `${ref} must not keep the per-run apply/decline question`).toBe(false);
  }
});

// ---------------------------------------------------------------------------
// Criterion 5: info-gathering writes google-analytics.yaml in every blueprint
// whose later phase reads it, inside a phase the write gate allows.
// ---------------------------------------------------------------------------

test('every google-analytics.yaml-reading blueprint writes it at info-gathering', () => {
  const gate = readText('.claude/hooks/validation/business-write-gate.ts');
  expect(gate.includes("v.phase === 'info-gathering'"), 'write gate must allow info-gathering').toBe(true);
  expect(gate.includes("v.phase === 'project-init'"), 'write gate must allow project-init').toBe(true);

  for (const ref of ALL_BLUEPRINT_REFS) {
    const phases = parseBlueprintPhases(ref);
    const info = phases.find((p) => p?.name === 'info-gathering');
    expect(Boolean(info), `${ref} must define an info-gathering phase (the write-gate-allowed name)`).toBe(true);

    const body = readText(blueprintRelPath(ref));
    for (const needle of [
      'google-analytics.yaml',
      'gtm.container_public_id',
      'ga4.measurement_id',
      'ga4.property_id',
      'unpublished'
    ]) {
      expect(body.includes(needle), `${ref} info-gathering text must carry ${needle}`).toBe(true);
    }
  }
});

// ---------------------------------------------------------------------------
// Criterion 6: retired vocabulary is gone; the apply scripts have no creation branch.
// ---------------------------------------------------------------------------

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      walk(abs, out);
    } else if (/\.(md|yaml|yml|json|ts|js)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      out.push(abs);
    }
  }
  return out;
}

test('retired election and greenfield vocabulary is absent from procedures, blueprints and docs', () => {
  const retired = ['analytics_apply', 'target_mode', 'parent_account', 'AskUserQuestion'];
  const files = [
    ...walk('.claude/skills/arch-create-analytics-config')
      .filter((f) => f !== '.claude/skills/arch-create-analytics-config/test/run-fixtures.ts'),
    ...walk('.claude/skills/dev-build-astro'),
    '.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md',
    '.claude/docs/analytics-tracking.md',
    ...ALL_BLUEPRINT_REFS.map(blueprintRelPath)
  ];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const literal of retired) {
      expect(content.includes(literal), `${file} must not contain retired vocabulary: ${literal}`).toBe(false);
    }
  }
});

test('the apply script configures existing resources only', () => {
  const source = readText('.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts')
    + readText('.claude/skills/arch-create-analytics-config/scripts/google-targets.ts');
  for (const gone of ['greenfield', 'parent_account', 'target_mode']) {
    expect(source.includes(gone), `apply scripts must not contain ${gone}`).toBe(false);
  }
  expect(/POST[^\n]*\/containers[`"']/.test(source), 'apply scripts must not create containers').toBe(false);
  for (const run of ['"readback-only"', '"published-existing"', '"built"']) {
    expect(source.includes(run), `apply script converges on rerun (${run})`).toBe(true);
  }
});
