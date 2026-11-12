/**
 * landing-writer-contract.test.ts
 *
 * Proves the route-aware receiving contract of write-draft-landing-copy:
 *  - route prep receives through prep/voc-research-synthesis: campaign and
 *    business file paths, no wireframe_path and no free-text offer fields.
 *  - route execution receives through sections/hero: the prep packet files
 *    plus section_sequence_path, the single section authority the producer
 *    declaration supplies.
 *  - route wireframe stays the explicit wireframe mode: its first entry
 *    prep/wireframe-spec declares wireframe_path plus the legacy offer
 *    fields, and drafts section copy from the wireframe.
 *  - route apply-change is the dispatch name the mockups-refine writer sync
 *    already emits; it resolves targeted/apply-change and its inputs.
 *  - the retired targeted route resolves to no entries.
 * No mocks: the live skill registry and the real handoff schema path.
 */

import { describe, expect, test } from 'bun:test';
import { resolveReceivingManifest, resolveRouteEntries } from '../infrastructure/subroutine-registry';
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';

const SKILL = 'write-draft-landing-copy';
const PROJECT = 'month-end-close-review';
const DELIVERABLE_DIR = `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/${PROJECT}/`;
const LOG_PATH = `/.spec/workspaces/landing-pages/logs/writing/write-draft-landing-copy/2026-11-12-${PROJECT}-log.md`;

const requiredKeys = (route: string): string[] => {
  const receiving = resolveReceivingManifest(SKILL, route);
  if (receiving.kind !== 'manifest') return [];
  return (receiving.manifest.required ?? []).map((entry) => entry.key).sort();
};

const optionalKeys = (route: string): string[] => {
  const receiving = resolveReceivingManifest(SKILL, route);
  if (receiving.kind !== 'manifest') return [];
  return (receiving.manifest.optional ?? []).map((entry) => entry.key).sort();
};

function handoff(route: string, inputs: Record<string, unknown>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `landing-contract-${route}`,
    mode: 'direct',
    skill: SKILL,
    route,
    objective: 'Draft Ledgerline landing copy',
    inputs,
    outputs: {
      deliverable_dir: DELIVERABLE_DIR,
      log_path: LOG_PATH,
    },
  };
}

const PREP_INPUTS: Record<string, unknown> = {
  campaign_brief_path: '/.spec/shared/business/campaigns/brief.md',
  audience_path: '/.spec/shared/business/goals/audience.md',
  conversion_path: '/.spec/shared/business/goals/conversion.md',
  voc_research_path: '/.spec/shared/business/voc/research.md',
};

const EXECUTION_INPUTS: Record<string, unknown> = {
  ...PREP_INPUTS,
  section_sequence_path: `${DELIVERABLE_DIR}prep/section-sequence.md`,
};

const WIREFRAME_INPUTS: Record<string, unknown> = {
  wireframe_path: `/.spec/workspaces/landing-pages/user/${PROJECT}/wireframe.md`,
  offer_description: 'a free month-end close review',
  target_audience: 'restaurant owner-operators',
  primary_pain: 'never knowing food cost until April',
  cta_goal: 'form submit',
  output_path: DELIVERABLE_DIR,
  voc_research_path: '/.spec/shared/business/voc/research.md',
};

describe('write-draft-landing-copy receiving contract', () => {
  test('route prep requires the campaign and business files, no wireframe and no free-text offer fields', () => {
    const required = requiredKeys('prep');
    for (const key of ['campaign_brief_path', 'audience_path', 'conversion_path', 'voc_research_path']) {
      expect(required, `prep required keys: ${required.join(', ')}`).toContain(key);
    }
    for (const forbidden of ['wireframe_path', 'offer_description', 'target_audience', 'primary_pain', 'cta_goal']) {
      expect(required, `prep required keys: ${required.join(', ')}`).not.toContain(forbidden);
      expect(optionalKeys('prep'), `prep optional keys: ${optionalKeys('prep').join(', ')}`).not.toContain(forbidden);
    }
    for (const key of ['approved_copy_path', 'voice_path', 'testimonials_path']) {
      expect(optionalKeys('prep'), `prep optional keys: ${optionalKeys('prep').join(', ')}`).toContain(key);
    }
  });

  test('route execution requires section_sequence_path on top of the prep packet', () => {
    const required = requiredKeys('execution');
    expect(required, `execution required keys: ${required.join(', ')}`).toContain('section_sequence_path');
    for (const key of ['campaign_brief_path', 'audience_path', 'conversion_path', 'voc_research_path']) {
      expect(required, `execution required keys: ${required.join(', ')}`).toContain(key);
    }
    expect(required, `execution required keys: ${required.join(', ')}`).not.toContain('wireframe_path');
  });

  test('route wireframe keeps the explicit wireframe contract', () => {
    const required = requiredKeys('wireframe');
    for (const key of ['wireframe_path', 'offer_description', 'target_audience', 'primary_pain', 'cta_goal', 'output_path', 'voc_research_path']) {
      expect(required, `wireframe required keys: ${required.join(', ')}`).toContain(key);
    }
    expect(required, `wireframe required keys: ${required.join(', ')}`).not.toContain('section_sequence_path');
  });

  test('route apply-change resolves targeted/apply-change and its inputs; targeted resolves to no entries', () => {
    expect(resolveRouteEntries(SKILL, null, 'apply-change').entries).toEqual(['targeted/apply-change']);
    expect(resolveRouteEntries(SKILL, null, 'targeted').entries).toEqual([]);
    expect(requiredKeys('apply-change')).toEqual(['landing_copy_path']);
  });
});

describe('write-draft-landing-copy handoff admission', () => {
  test('a prep handoff with the campaign and business files passes with no wireframe and no overlay fields', () => {
    const result = validateHandoffSchema(handoff('prep', PREP_INPUTS), SKILL, createHandoffValidationContext());
    expect(result.valid, `prep admission errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('an execution handoff carrying the section sequence passes with no wireframe', () => {
    const result = validateHandoffSchema(handoff('execution', EXECUTION_INPUTS), SKILL, createHandoffValidationContext());
    expect(result.valid, `execution admission errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('a wireframe handoff carrying the legacy fields passes', () => {
    const result = validateHandoffSchema(handoff('wireframe', WIREFRAME_INPUTS), SKILL, createHandoffValidationContext());
    expect(result.valid, `wireframe admission errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('a wireframe handoff missing wireframe_path fails naming the input', () => {
    const { wireframe_path: _dropped, ...missing } = WIREFRAME_INPUTS;
    const result = validateHandoffSchema(handoff('wireframe', missing), SKILL, createHandoffValidationContext());
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes('wireframe_path')), `errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });
});
