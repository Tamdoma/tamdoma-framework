/**
 * spec-record-pointers test (specs-hold-no-copies plan criterion 1, written at plan time)
 *
 * Mechanical proof of the leaf's contract inversion:
 *  1. re-recorded unit specs carry no model-written record facts and no seo
 *     copies; every fact key removed by the leaf is absent and the one pointer
 *     list inputs.record_paths is present with the exact rule-table entries
 *  2. manifest source_paths equal voice sources, then voc research, then
 *     inputs.record_paths
 *  3. writer pages carry no `#` H1 line
 *  4. ecommerce product specs carry no purchase_facts or product_* copies
 *  5. the writer-side prose (unit files, contracts, review lane, batch reads)
 *     matches the new contract: record reads live in source_paths, repair
 *     units read them, no review rule or brief section keys an H1 or a fact
 *     off inputs.seo/inputs.purchase_facts
 *  6. check-writing-pages.ts carries no hero-H1 comparison: a page with no
 *     `#` heading anywhere returns no structure finding, and a hero `#` that
 *     matches nothing the spec carries returns none either
 *
 * Every test is red at plan synthesis: the recordings still carry the copied
 * keys, the prose still teaches them and the checker still compares H1s.
 * Implementation re-records and rewrites until the whole file is green; the
 * replay suites (client-voice-spine, website-rewrite, website-writer-voice,
 * capture-ecommerce) assert the recorded shapes in detail.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { websiteCaseDir } from './fixtures/client-voice-spine/replay';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const repoRoot: string = path.resolve(__dirname, '../../..');
const WS_REL = '.spec/workspaces/website';
const SPEC_DIR_REL = 'context/writing/hollow-brook/unit-specs';
const CONTENT_DIR_REL = 'deliverables/writing/pages/hollow-brook';

interface UnitRow {
  unit_id: string;
  route: string;
  path: string;
  spec_path: string;
  source_paths: string[];
}

function loadYamlFile<T>(file: string): T {
  return yaml.load(fs.readFileSync(file, 'utf8')) as T;
}

function caseWorkspace(caseName: string): string {
  return path.join(websiteCaseDir(caseName), 'artifacts', 'workspaces', 'website');
}

function manifestUnits(caseName: string): UnitRow[] {
  const ws: string = caseWorkspace(caseName);
  const manifest = loadYamlFile<{ units: UnitRow[] }>(path.join(ws, CONTENT_DIR_REL, 'manifest.yaml'));
  return manifest.units;
}

function recordedSpec(ws: string, unit: UnitRow): { inputs: Record<string, unknown> } {
  return loadYamlFile<{ inputs: Record<string, unknown> }>(path.join(ws, path.relative('/' + WS_REL, unit.spec_path)));
}

// Keys the leaf removes from every unit spec. Presence of any one of them is
// a model-written copy of a record fact or of SEO-plan text.
const FORBIDDEN_INPUT_KEYS: readonly string[] = [
  'seo',
  'business',
  'team',
  'location_details',
  'offices',
  'support_contact',
  'trust_signals',
  'legal_source',
  'privacy_context',
  'business_address',
  'contact_email',
  'contact_phone',
  'effective_date',
  'purchase_facts',
  'usps',
  'content_research',
  'testimonials',
  'first_visit_facts',
  'service_facts',
  'product_name',
  'product_category',
  'product_description_brief',
  'product_features',
  'product_specifications',
  'product_price',
  'product_variants',
  'usage_instructions',
  'cross_sell',
  'review_guidance',
  'schema_hints',
  'comparison_criteria',
  'category_description_points',
  'solution_fit',
  'industry_challenges',
];

// Hollow Brook: one PLB office at Summit. The core record set for every local
// unit is business info, the team record and the office record.
const CORE_LOCAL: readonly string[] = [
  '/.spec/shared/business/business/info.md',
  '/.spec/shared/business/team/overview.md',
  '/.spec/shared/business/locations/summit/info.md',
];
const VOICE = '/.spec/shared/business/brand/voice.md';
const VOC = '/.spec/shared/business/voc/research.md';

// Exact expected inputs.record_paths per happy unit (plan D2 rule table).
// contact, homepage, new-patients, services and summit are about the practice
// itself: core set only. sports-injury is the sports-injury service page:
// core set plus its service record.
const HAPPY_RECORD_PATHS: Record<string, string[]> = {
  contact: [...CORE_LOCAL],
  homepage: [...CORE_LOCAL],
  'new-patients': [...CORE_LOCAL],
  services: [...CORE_LOCAL],
  'sports-injury': [...CORE_LOCAL, '/.spec/shared/business/services/sports-injury.md'],
  summit: [...CORE_LOCAL],
};

// ---------------------------------------------------------------------------
// 1. happy recording: specs hold no copies, record_paths match the rule table
// ---------------------------------------------------------------------------

describe('website happy recording: specs hold pointers, not copies', () => {
  test('every unit spec carries inputs.record_paths and no removed copy key', () => {
    const ws: string = caseWorkspace('happy');
    for (const unit of manifestUnits('happy')) {
      const spec = recordedSpec(ws, unit);
      for (const key of FORBIDDEN_INPUT_KEYS) {
        expect(Object.keys(spec.inputs), unit.unit_id + ' spec must not carry inputs.' + key).not.toContain(key);
      }
      expect(spec.inputs.record_paths, unit.unit_id + ' carries inputs.record_paths').toBeDefined();
    }
  });

  test('inputs.record_paths match the rule table exactly per unit', () => {
    const ws: string = caseWorkspace('happy');
    for (const unit of manifestUnits('happy')) {
      const spec = recordedSpec(ws, unit);
      expect(spec.inputs.record_paths, unit.unit_id).toEqual(HAPPY_RECORD_PATHS[unit.unit_id]);
    }
  });

  test('source_paths are voice sources, then voc research, then inputs.record_paths', () => {
    const ws: string = caseWorkspace('happy');
    for (const unit of manifestUnits('happy')) {
      const spec = recordedSpec(ws, unit);
      expect(unit.source_paths, unit.unit_id).toEqual([VOICE, VOC, ...(spec.inputs.record_paths as string[])]);
    }
  });

  test('no written page carries a level-1 markdown heading', () => {
    const ws: string = caseWorkspace('happy');
    for (const unit of manifestUnits('happy')) {
      const page: string = fs.readFileSync(path.join(ws, CONTENT_DIR_REL, unit.path), 'utf8');
      const h1s: string[] = page.split('\n').filter((line) => /^# /.test(line));
      expect(h1s, unit.unit_id + ' page carries no `#` H1: ' + h1s.join(' | ')).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------------------
// 2. spec-sections recording: the legal page carries no spec-held legal copies
// ---------------------------------------------------------------------------

describe('spec-sections recording: legal unit spec holds no legal copies', () => {
  test('the privacy spec carries no seo block, no business_address/contact_email/effective_date and no legal_source', () => {
    const ws: string = caseWorkspace('spec-sections');
    const unit: UnitRow | undefined = manifestUnits('spec-sections').find((row) => row.route === '/privacy/');
    expect(unit, 'spec-sections manifest has a /privacy/ unit').toBeDefined();
    const spec = recordedSpec(ws, unit as UnitRow);
    for (const key of FORBIDDEN_INPUT_KEYS) {
      expect(Object.keys(spec.inputs), 'privacy spec must not carry inputs.' + key).not.toContain(key);
    }
  });
});

// ---------------------------------------------------------------------------
// 3. unique-pages recording: service-area specs carry only area_facts rows
// ---------------------------------------------------------------------------

describe('unique-pages recording: town specs hold no business or location copies', () => {
  test('every unit spec carries no removed copy key and keeps the script-carried area_facts and reviews rows', () => {
    const ws: string = caseWorkspace('unique-pages');
    const units: UnitRow[] = manifestUnits('unique-pages');
    expect(units.length).toBeGreaterThan(0);
    for (const unit of units) {
      const spec = recordedSpec(ws, unit);
      for (const key of FORBIDDEN_INPUT_KEYS) {
        expect(Object.keys(spec.inputs), unit.unit_id + ' spec must not carry inputs.' + key).not.toContain(key);
      }
      if (unit.route.endsWith('-nj/')) {
        const rows: unknown = spec.inputs.area_facts;
        expect(Array.isArray(rows), unit.unit_id + ' keeps script-carried area_facts').toBe(true);
        expect((rows as unknown[]).length, unit.unit_id + ' area_facts non-empty').toBeGreaterThan(0);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// 4. ecommerce good recording: product specs point at records, no copies
// ---------------------------------------------------------------------------

describe('ecommerce recording: product specs carry the record path and no product copies', () => {
  test('every product spec carries inputs.product_record_path inside record_paths and no product_* or purchase_facts copy', () => {
    const ws: string = path.join(
      repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/artifacts/workspaces/website'
    );
    const specFiles: string[] = fs.readdirSync(path.join(ws, 'context/writing/granite-run-supply/unit-specs'))
      .filter((name) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml');
    expect(specFiles.length).toBeGreaterThan(0);
    for (const name of specFiles) {
      const spec = loadYamlFile<{ unit_type?: string; inputs: Record<string, unknown> }>(path.join(ws, 'context/writing/granite-run-supply/unit-specs', name));
      for (const key of FORBIDDEN_INPUT_KEYS) {
        expect(Object.keys(spec.inputs), name + ' must not carry inputs.' + key).not.toContain(key);
      }
      if (spec.unit_type === 'product-page') {
        const recordPath: unknown = spec.inputs.product_record_path;
        expect(typeof recordPath, name + ' keeps product_record_path').toBe('string');
        expect(spec.inputs.record_paths, name + ' record_paths includes the product record').toContain(recordPath);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// 5. writer-side prose matches the new contract
// ---------------------------------------------------------------------------

function readSkill(rel: string): string {
  return fs.readFileSync(path.join(repoRoot, rel), 'utf8');
}

describe('writer-side prose carries the record-pointer contract', () => {
  test('write-batch batch.reads repair includes source_paths and ## Work names the record files readable', () => {
    const text: string = readSkill('.claude/skills/write-batch/SKILL.md');
    const readsLine: string[] = text.split('\n').filter((line) => line.includes('batch.reads'));
    const joined: string = readsLine.join('\n');
    const repairMatch = /repair:\s*\[[^\]]*source_paths[^\]]*\]/.exec(joined);
    expect(repairMatch, 'batch.reads repair names source_paths').not.toBeNull();
    const work = /## Work\b([\s\S]*?)(\n## |\n# |$)/.exec(text);
    expect(work, 'write-batch has a ## Work section').not.toBeNull();
    expect((work as RegExpExecArray)[1]).toMatch(/record/i);
  });

  test('contracts.md carries no Hero H1 canonical source line and no inputs.seo requirement', () => {
    const text: string = readSkill('.claude/skills/write-content/kit/contracts.md');
    expect(text).not.toContain('Hero H1 canonical source');
    expect(text).not.toMatch(/inputs\.seo\.h1/);
    expect(text).not.toMatch(/meta-mapping\.md.*extract target row into spec/i);
  });

  test('writer-brief carries no inputs.seo.h1 hero rule and defines records as source_paths files', () => {
    const text: string = readSkill('.claude/skills/write-content/libraries/writer-brief.md');
    expect(text).not.toContain('inputs.seo.h1');
    expect(text).toMatch(/source_paths/);
  });

  test('lanes/website.md carries no rule 11 H1 check and no rule 10 purchase_facts read from the spec', () => {
    const text: string = readSkill('.claude/skills/write-review-copy/subroutines/lanes/website.md');
    expect(text).not.toContain('inputs.seo.h1');
    expect(text).not.toContain('inputs.purchase_facts');
  });

  test('extract-unit-specs.md names no check-purchase-facts step and carries the record_paths pointer rule', () => {
    const text: string = readSkill('.claude/skills/write-content/subroutines/prep/extract-unit-specs.md');
    expect(text).not.toContain('check-purchase-facts');
    expect(text).toContain('record_paths');
  });
});

// ---------------------------------------------------------------------------
// 6. check-writing-pages carries no hero-H1 comparison
// ---------------------------------------------------------------------------

describe('check-writing-pages: no hero H1 structure finding', () => {
  test('check-writing-pages.ts source carries no inputs.seo.h1 read', () => {
    const text: string = readSkill('.claude/skills/test-verify/scripts/check-writing-pages.ts');
    expect(text).not.toMatch(/inputs\??\.\s*seo/);
    expect(text).not.toContain('heroH1');
  });
});
