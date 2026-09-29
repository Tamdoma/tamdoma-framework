import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { planImageSlots, planImageSlotsFromSources, SlotPlannerError } from '../scripts/slot-planner';
import type { SlotRulesFile } from '../scripts/slot-planner';
import type { SiteSchema } from '../scripts/schema-mapper';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imageSkillDir = path.join(skillRoot, '..', 'design-bootstrap-image-slots');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateSlotPlan = ajv.compile(
  readJson<Record<string, unknown>>(path.join(imageSkillDir, 'schemas', 'slot-plan.schema.json'))
);
const slotRules = readJson<SlotRulesFile>(path.join(imageSkillDir, 'data', 'page-kind-slot-rules.json'));

const persona: Persona = {
  _schema_version: '1.1.0',
  persona_id: 'persona-local_expert-warm',
  business_name: 'Fixture Query Desk',
  brand_archetype: 'local_expert',
  temperament: 'warm',
  tone_of_voice: 'calm and direct',
  writing_instructions: 'Keep sentences short.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 12 },
    formality: 0.3,
    signature_transitions: ['In practice,'],
    banned_transitions: ['Delve into'],
    sensory_preference: 'visual',
    clause_depth_target: 1
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'fixture site reason',
    topic_focus: 'fixture topic focus',
    research_method: 'fixture research method',
    voice: 'fixture voice'
  }
};

function schemaPage(pageKind: string): { page_kind: SiteSchema['pages'][string]['page_kind']; template_id: string; entities: string[]; payload: Record<string, unknown>[] } {
  return { page_kind: pageKind as SiteSchema['pages'][string]['page_kind'], template_id: `local_qa-${pageKind}`, entities: ['WebPage'], payload: [{ '@type': 'WebPage' }] };
}

function pageSchemaFor(kinds: string[], siteId = 'fixture-site'): SiteSchema {
  return {
    _schema_version: '0.1.0',
    _identity_binding_hash: 'a'.repeat(64),
    site_id: siteId,
    site_type: 'local_qa',
    pages: Object.fromEntries(kinds.map((kind) => [kind.replaceAll('_', '-'), schemaPage(kind)]))
  };
}

const allKinds = Object.keys(slotRules.rules);

function errorOf(run: () => void): SlotPlannerError {
  try {
    run();
  } catch (error) {
    if (error instanceof SlotPlannerError) return error;
    throw error;
  }
  throw new Error('Expected SlotPlannerError');
}

describe('planImageSlots', () => {
  test('emits the rule-assigned slot set for every page kind', () => {
    const plan = planImageSlots({ persona, pageSchema: pageSchemaFor(allKinds), geography: 'Phoenix, AZ' });
    expect(plan.site_id).toBe('fixture-site');
    expect(plan.persona_id).toBe(persona.persona_id);
    expect(plan.geography).toBe('Phoenix, AZ');
    expect(plan.pages).toHaveLength(allKinds.length);
    for (const page of plan.pages) {
      expect(page.slots.map((slot) => slot.slot_id)).toEqual(slotRules.rules[page.kind]);
    }
  });

  test('output validates against slot-plan.schema.json', () => {
    const plan = planImageSlots({ persona, pageSchema: pageSchemaFor(allKinds), geography: 'Phoenix, AZ' });
    expect(validateSlotPlan(plan)).toBe(true);
  });

  test('page order is slug-sorted regardless of input key order', () => {
    const pages = pageSchemaFor(allKinds).pages;
    const reversed = Object.fromEntries(Object.entries(pages).reverse());
    const first = planImageSlots({ persona, pageSchema: { ...pageSchemaFor(allKinds), pages }, geography: 'Phoenix, AZ' });
    const second = planImageSlots({ persona, pageSchema: { ...pageSchemaFor(allKinds), pages: reversed }, geography: 'Phoenix, AZ' });
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    const sortedSlugs = Object.keys(pages).sort();
    expect(first.pages.map((page) => page.slug)).toEqual(sortedSlugs);
  });

  test('og_card slots carry the text safe area and png preference', () => {
    const plan = planImageSlots({ persona, pageSchema: pageSchemaFor(['about']), geography: 'Phoenix, AZ' });
    const og = plan.pages[0].slots.find((slot) => slot.slot_id === 'og_card');
    expect(og?.text_safe_area).toEqual({ x: 120, y: 96, width: 960, height: 438 });
    expect(og?.format_preferred).toBe('png');
    expect(og?.drop_path).toBe('06-images/pages/about/og_card.png');
  });

  test('runs with no tokens file and never imports a token reader or generator', () => {
    const source = fs.readFileSync(path.join(skillRoot, 'scripts', 'slot-planner.ts'), 'utf8');
    expect(source).not.toMatch(/satellite-tokens|loadSatelliteTokens|generate-logo|generate-background|generate-og-card|writeLogo|writeBackground|writeOgCardTemplate/);
    const plan = planImageSlots({ persona, pageSchema: pageSchemaFor(['home']), geography: 'Phoenix, AZ' });
    expect(plan.pages[0].slots.map((slot) => slot.slot_id)).toEqual(['hero', 'inline_1', 'og_card']);
  });

  test('IMAGE_BOOTSTRAP_TAXONOMY_DRIFT names the kind missing from slot rules', () => {
    const drifted: SlotRulesFile = { _schema_version: '1.0.0', rules: { ...slotRules.rules } };
    delete drifted.rules.geo_cluster;
    const error = errorOf(() => {
      planImageSlotsFromSources({
        persona,
        pageSchema: pageSchemaFor(['geo_cluster']),
        geography: 'Phoenix, AZ',
        sources: { slotRules: drifted }
      });
    });
    expect(error.code).toBe('IMAGE_BOOTSTRAP_TAXONOMY_DRIFT');
    expect(error.details.page_kind).toBe('geo_cluster');
  });

  test('page kinds outside the slot taxonomy plan pages with empty slots', () => {
    const plan = planImageSlots({ persona, pageSchema: pageSchemaFor(['home', 'thank_you', 'not_found']), geography: 'Phoenix, AZ' });
    const byKind = new Map(plan.pages.map((page) => [page.kind, page]));
    expect(byKind.get('home')?.slots.map((slot) => slot.slot_id)).toEqual(['hero', 'inline_1', 'og_card']);
    expect(byKind.get('thank_you')?.slots.map((slot) => slot.slot_id)).toEqual(['og_card']);
    expect(byKind.get('not_found')?.slots).toEqual([]);
  });
});
