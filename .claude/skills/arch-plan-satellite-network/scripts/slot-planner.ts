// slot-planner.ts: token-independent image-slot derivation for plan D7. Reads
// persona, page schema, geography, and page-kind slot rules only; the caller
// (network-plan.ts) writes the returned plan to <site_root>/06-images/slot-plan.json.
// Token-dependent prompt composition stays in design-bootstrap-image-slots
// build-image-model.mjs so the manifest bytes are unchanged by the move.

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import type { SiteSchema } from './schema-mapper';

export interface SlotSpecDimensions {
  width: number;
  height: number;
}

export interface SlotSpecSafeArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SlotSpec {
  aspect_ratio: string;
  dimensions_target: SlotSpecDimensions;
  dimensions_min: SlotSpecDimensions;
  format_preferred: 'webp' | 'jpg' | 'png';
  format_fallback: 'jpg' | 'png';
  reference_path: string;
  text_safe_area?: SlotSpecSafeArea;
}

export interface PlannedSlot {
  slot_id: string;
  aspect_ratio: string;
  dimensions_target: SlotSpecDimensions;
  dimensions_min: SlotSpecDimensions;
  reference_path: string;
  drop_path: string;
  format_preferred: string;
  format_fallback: string;
  exif_required: 'stripped';
  text_safe_area?: SlotSpecSafeArea;
}

export interface SlotPlanPage {
  slug: string;
  kind: string;
  slots: PlannedSlot[];
}

export interface SlotPlan {
  _schema_version: '1.0.0';
  site_id: string;
  persona_id: string;
  geography: string;
  pages: SlotPlanPage[];
}

// SlotRulesFile is the parsed shape of design-bootstrap-image-slots
// data/page-kind-slot-rules.json.
export interface SlotRulesFile {
  _schema_version: '1.0.0';
  rules: Record<string, string[]>;
}

export interface SlotPlannerSources {
  slotRules: SlotRulesFile;
  // Page-kind enum declared by the producer schema. Kinds outside it are not
  // taxonomy drift: they plan a page with empty slots (photo-free kinds like
  // thank_you and not_found). Kinds inside it with no rules entry still refuse
  // IMAGE_BOOTSTRAP_TAXONOMY_DRIFT.
  producerPageKinds?: string[];
}

export class SlotPlannerError extends Error {
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(code: string, details: Record<string, unknown>) {
    super(JSON.stringify({ error_code: code, ...details }));
    this.name = 'SlotPlannerError';
    this.code = code;
    this.details = details;
  }
}

function refuse(code: string, details: Record<string, unknown>): never {
  throw new SlotPlannerError(code, details);
}

const slotSpecs: Record<string, SlotSpec> = {
  hero: {
    aspect_ratio: '16:9',
    dimensions_target: { width: 1600, height: 900 },
    dimensions_min: { width: 1200, height: 675 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  inline_1: {
    aspect_ratio: '4:3',
    dimensions_target: { width: 1200, height: 900 },
    dimensions_min: { width: 800, height: 600 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  inline_2: {
    aspect_ratio: '3:2',
    dimensions_target: { width: 1200, height: 800 },
    dimensions_min: { width: 900, height: 600 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  og_card: {
    aspect_ratio: '1200:630',
    dimensions_target: { width: 1200, height: 630 },
    dimensions_min: { width: 1200, height: 630 },
    format_preferred: 'png',
    format_fallback: 'jpg',
    reference_path: '06-images/og-card-template.svg',
    text_safe_area: { x: 120, y: 96, width: 960, height: 438 }
  }
};

const imageSkillData = '.claude/skills/design-bootstrap-image-slots/data';
const producerSchemaPath = '.claude/skills/arch-discover-page-schema/schema.schema.json';

function loadProducerPageKinds(): string[] {
  const schema = JSON.parse(fs.readFileSync(producerSchemaPath, 'utf8')) as { $defs: { page: { properties: { page_kind: { enum: string[] } } } } };
  return schema.$defs.page.properties.page_kind.enum;
}

function loadSlotPlannerSources(): SlotPlannerSources {
  return {
    slotRules: JSON.parse(fs.readFileSync(path.join(imageSkillData, 'page-kind-slot-rules.json'), 'utf8')) as SlotRulesFile,
    producerPageKinds: loadProducerPageKinds()
  };
}

export interface PlanImageSlotsArgs {
  persona: Persona;
  pageSchema: SiteSchema;
  geography: string;
}

export function planImageSlots(args: PlanImageSlotsArgs): SlotPlan {
  return planImageSlotsFromSources({ ...args, sources: loadSlotPlannerSources() });
}

export function planImageSlotsFromSources(args: PlanImageSlotsArgs & { sources: SlotPlannerSources }): SlotPlan {
  const producerPageKinds = args.sources.producerPageKinds ?? loadProducerPageKinds();
  const pages = Object.entries(args.pageSchema.pages)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([slug, page]) => buildPage(slug, page, args.sources.slotRules, producerPageKinds));
  return {
    _schema_version: '1.0.0',
    site_id: args.pageSchema.site_id,
    persona_id: args.persona.persona_id,
    geography: args.geography,
    pages
  };
}

function buildPage(slug: string, page: SiteSchema['pages'][string], slotRules: SlotRulesFile, producerPageKinds: string[]): SlotPlanPage {
  const slotIds = slotRules.rules[page.page_kind];
  if (slotIds === undefined) {
    if (producerPageKinds.includes(page.page_kind)) {
      refuse('IMAGE_BOOTSTRAP_TAXONOMY_DRIFT', { page_kind: page.page_kind });
    }
    return { slug, kind: page.page_kind, slots: [] };
  }
  return {
    slug,
    kind: page.page_kind,
    slots: slotIds.map((slotId) => buildSlot(slug, slotId))
  };
}

function buildSlot(slug: string, slotId: string): PlannedSlot {
  const spec = slotSpecs[slotId];
  const slot: PlannedSlot = {
    slot_id: slotId,
    aspect_ratio: spec.aspect_ratio,
    dimensions_target: spec.dimensions_target,
    dimensions_min: spec.dimensions_min,
    reference_path: spec.reference_path,
    drop_path: `06-images/pages/${slug}/${slotId}.${spec.format_preferred}`,
    format_preferred: spec.format_preferred,
    format_fallback: spec.format_fallback,
    exif_required: 'stripped'
  };

  return spec.text_safe_area !== undefined ? { ...slot, text_safe_area: spec.text_safe_area } : slot;
}
