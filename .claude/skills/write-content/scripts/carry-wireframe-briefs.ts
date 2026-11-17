#!/usr/bin/env bun
// Carries each unit spec's wireframe section list, section briefs, page brief, meta-mapping H1 and
// parent lock link into the spec. Prep runs it after Step 5b.
//
// Usage: bun carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <meta-mapping.md> --page-plan <page-plan.yaml> --specs <dir> [unit_id ...]
// With no unit ids it carries every <dir>/*.yaml except `_`-prefixed files and internal-links.yaml.
// Every spec is computed before any is written; one refusal writes nothing.
// Exit 1 printing `carry-wireframe-briefs: <CODE>: <detail>` on stderr.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { type Yaml, type YamlRecord, isRecord } from '../../admin-add-business-records/scripts/business-facts';
import { IaPlanError, readPagePlan } from '../../arch-create-ia/scripts/ia-plan';
import { type Bad, type Shape, list, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { type RouteView, type Wireframes, WireframeError, joinRoute, readWireframes, sectionBriefs } from '../../_shared/libraries/wireframe/wireframe';

type CarryCode = 'SPEC_INVALID' | 'H1_MISSING' | 'LOCK_UNKNOWN';
type MetaRecord = { route: string; h1: string };
type PlanParent = { route: string; lock?: string };

class CarryError extends Error {
  constructor(code: CarryCode, detail: string) {
    super(`${code} ${detail}`);
  }
}

const requireJs = createRequire(import.meta.url);
const metaMapping = requireJs('../../_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaRecord>;
  normalizeRouteKey: (route: string) => string;
  MetaMappingError: abstract new (...args: never[]) => Error;
};

const mapping: Shape<YamlRecord> = (value, where, bad) => (isRecord(value) ? value : bad(where, 'must be a mapping'));

function carrySpec(file: string, set: Wireframes, rows: Map<string, MetaRecord>, parents: Map<string, PlanParent>): YamlRecord {
  const bad: Bad = (where, detail) => {
    throw new CarryError('SPEC_INVALID', `${file}: ${where}: ${detail}`);
  };
  const spec = mapping(readYamlFile(file), '', bad);
  const route = text(spec.route, 'route', bad);
  const inputs = mapping(spec.inputs, 'inputs', bad);
  const seo = mapping(inputs.seo, 'inputs.seo', bad);
  const links = list(mapping)(inputs.internal_links, 'inputs.internal_links', bad);
  const framing = spec.sections === undefined ? {} : mapping(spec.sections, 'sections', bad);

  const view: RouteView = joinRoute(set, route);
  const h1 = rows.get(metaMapping.normalizeRouteKey(route))?.h1 ?? '';
  if (h1.trim() === '') throw new CarryError('H1_MISSING', `${route}: meta-mapping has no H1 for the route`);

  const parent = parents.get(route);
  const lockLinks = ((): Yaml[] => {
    if (parent?.lock === undefined) return links;
    const lock = joinRoute(set, parent.route).locks.find((entry) => entry.key === parent.lock);
    if (lock === undefined) throw new CarryError('LOCK_UNKNOWN', `${route} ${parent.lock}: not a lock of ${parent.route}`);
    const old = links.find((link: YamlRecord) => link.to_route === parent.route);
    const anchor = old === undefined ? lock.key : text(old.anchor_text, 'inputs.internal_links.anchor_text', bad);
    return [...links.filter((link: YamlRecord) => link.to_route !== parent.route), { to_route: parent.route, href: parent.route + (lock.fragment ?? ''), anchor_text: anchor }];
  })();

  const briefs = sectionBriefs(view);
  return {
    ...spec,
    inputs: {
      ...inputs,
      seo: { ...seo, h1 },
      sections: view.sections,
      target_word_count: null,
      page_brief: {
        stem: view.stem,
        blocks: view.stem_brief.blocks,
        prohibited_topics: view.page_brief?.prohibited_topics ?? [],
        prohibited_sections: (view.page_brief ?? view.stem_brief).prohibited_sections
      },
      internal_links: lockLinks
    },
    sections: {
      ...framing,
      ...Object.fromEntries(view.sections.map((id: string): [string, YamlRecord] => [id, { ...(isRecord(framing[id]) ? framing[id] : {}), brief: briefs[id] }]))
    }
  };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    options: { wireframes: { type: 'string' }, 'meta-mapping': { type: 'string' }, 'page-plan': { type: 'string' }, specs: { type: 'string' } },
    allowPositionals: true,
    strict: true
  });
  const { wireframes, 'meta-mapping': meta, 'page-plan': plan, specs } = values;
  if (wireframes === undefined || meta === undefined || plan === undefined || specs === undefined) {
    console.error('carry-wireframe-briefs: usage: carry-wireframe-briefs.ts --wireframes <W> --meta-mapping <file> --page-plan <file> --specs <dir> [unit_id ...]');
    process.exit(2);
  }
  try {
    const set = readWireframes(wireframes);
    const rows = metaMapping.parseMetaMapping(readFileSync(meta, 'utf8'));
    const parents = new Map(readPagePlan(plan).flatMap((entry): [string, PlanParent][] => (entry.parent === undefined ? [] : [[entry.route, entry.parent]])));
    const files =
      positionals.length > 0
        ? positionals.map((unit: string) => join(specs, `${unit}.yaml`))
        : readdirSync(specs)
            .filter((name: string) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
            .map((name: string) => join(specs, name));
    const carried = files.map((file: string): [string, YamlRecord] => [file, carrySpec(file, set, rows, parents)]);
    for (const [file, spec] of carried) writeAtomic(file, toYaml(spec));
    console.log(carried.map(([file]) => `CARRIED ${file}`).join('\n'));
  } catch (error) {
    if (!(error instanceof WireframeError || error instanceof CarryError || error instanceof IaPlanError || error instanceof metaMapping.MetaMappingError)) throw error;
    console.error(`carry-wireframe-briefs: ${error.message}`);
    process.exit(1);
  }
}
