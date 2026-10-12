/**
 * audit-phase-inputs.test.ts
 *
 * Owner file for the audit-phase-inputs leaf done-criterion 1:
 * a handoff for each of technical SEO's setup, crawl, planning and validation
 * phases and meta-create-skill's default phase, carrying that phase's flat
 * inputs and no nested inputs.handoff, is admitted by handoff validation.
 * On the base commit the same handoffs are refused with
 * `Missing required input: handoff` because each phase subroutine declares the
 * invocation envelope as a required input.
 */

import { expect, test } from 'bun:test';
import type { HandoffObject } from '../types/contracts';
import {
  createHandoffValidationContext,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';
import { resolveRouteEntries } from '../infrastructure/subroutine-registry';

interface AdmissionCase {
  label: string;
  skill: string;
  route: string;
  expectedPhase: string;
  inputs: Record<string, unknown>;
}

const ADMISSION_CASES: AdmissionCase[] = [
  {
    label: 'technical SEO setup phase',
    skill: 'test-audit-technical-seo',
    route: 'setup',
    expectedPhase: 'phases/whole-skill-setup',
    inputs: {
      scope: 'setup',
      business_data_path: '.spec/shared/business/'
    }
  },
  {
    label: 'technical SEO crawl phase',
    skill: 'test-audit-technical-seo',
    route: 'crawl',
    expectedPhase: 'phases/whole-skill-crawl',
    inputs: {
      scope: 'crawl',
      target_url: 'https://example.com',
      business_data_path: '.spec/shared/business/'
    }
  },
  {
    label: 'technical SEO planning phase',
    skill: 'test-audit-technical-seo',
    route: 'default',
    expectedPhase: 'phases/whole-skill-planning',
    inputs: {
      scope: 'planning',
      ia_path: '.claude/hooks/tests/fixtures/audit-phase-inputs/ia.md',
      business_data_path: '.spec/shared/business/'
    }
  },
  {
    label: 'technical SEO validation phase',
    skill: 'test-audit-technical-seo',
    route: 'default',
    expectedPhase: 'phases/whole-skill-validation',
    inputs: {
      scope: 'validation',
      target_url: 'https://example.com',
      business_data_path: '.spec/shared/business/'
    }
  },
  {
    label: 'meta-create-skill default phase',
    skill: 'meta-create-skill',
    route: 'default',
    expectedPhase: 'phases/whole-skill-default',
    inputs: {
      name: 'test-audit-probe',
      description: 'Probe skill description.',
      'output-type': 'log',
      'process-steps': ['probe step'],
      'validation-checks': ['probe check']
    }
  }
];

function phaseHandoff(c: AdmissionCase): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: `audit-phase-inputs-${c.skill}-${c.route}`,
    skill: c.skill,
    mode: 'direct',
    route: c.route,
    objective: `Run ${c.label} with flat inputs and no nested handoff`,
    inputs: c.inputs,
    outputs: {
      log_path: '/.temp/audit-phase-inputs/log.md',
      deliverable_dir: '/.temp/audit-phase-inputs/deliverables/'
    },
    verified_inputs: Object.keys(c.inputs)
  } as unknown as HandoffObject;
}

for (const c of ADMISSION_CASES) {
  test(`handoff admitted for ${c.label}`, () => {
    const resolved = resolveRouteEntries(c.skill, null, c.route);
    expect(
      resolved.entries.includes(c.expectedPhase),
      `route ${c.route} on ${c.skill} should select ${c.expectedPhase}: ${JSON.stringify(resolved.entries)}`
    ).toBe(true);
    const result = validateHandoffSchema(phaseHandoff(c), c.skill, createHandoffValidationContext());
    expect(result.valid, `expected admission, got errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });
}
