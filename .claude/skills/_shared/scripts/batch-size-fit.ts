// Size-aware fit check for batch handoffs: fitSlot stages the exact candidate
// handoff JSON, renders the worker slot through the real builder, and runs the
// real pager's fit check. refusalLine owns the one-line refusal format shared
// by batch-lane's fit/create/repair emitters. The handoff-object constructor
// and create's emitted-items rule live here once so create/repair/fit and the
// emit backstop all serialize and measure the same bytes.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSlotRender } from './context-build';
import { checkFit, pageBodies, PAGE_COUNT, PAGE_USABLE } from './context-pages';
import { unfinishedUnits } from './unit-outcomes';
import { resolveInRepo } from '../libraries/repo-paths/index';

// Untyped require: extract-template-family imports untyped .js composition
// modules; a static import would pull them into the hooks tsconfig's checked
// set. Same precedent as context-delivery.ts.
const { parseSections } = require('../../dev-build-astro/scripts/extract-template-family') as {
  parseSections: (body: string, page: string) => Map<string, string>;
};

export type Unit = Record<string, unknown>;

// jq semantics: only null and false are falsy ('' , 0, {} are truthy).
export const jqTruthy = (v: unknown): boolean => v !== null && v !== undefined && v !== false;

// jq -r rendering: strings raw, everything else JSON (null/undefined -> 'null').
export const jqRender = (v: unknown): string =>
  v === null || v === undefined ? 'null' : typeof v === 'string' ? v : JSON.stringify(v);

export const fileExists = (p: string): boolean => existsSync(p) && statSync(p).isFile();

const localToday = (): string => {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};

export const logBasename = (id: string): string =>
  localToday() + '-' + id.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';

// Everything emitHandoffs needs to serialize one batch handoff besides the
// batch identity itself.
export interface HandoffFields {
  idPrefix: string;
  round: string;
  objective: string;
  logDirRel: string;
  phase: string;
  skill: string;
  blueprint: string;
  manifestRel: string;
  assignmentsRel: string;
  outdirRel: string;
  pool: number;
  subject_identity?: unknown;
}

// Handoff blueprint is a name (handoff-schema), but plan manifests record the
// repo path and batch-lane copies it across. Normalize the path form to the
// qualified package/name so phase resolution, which only understands names,
// accepts batch handoffs; names pass through verbatim.
export const normalizeHandoffBlueprint = (raw: string): string => {
  const match = /^\/?\.claude\/workspaces\/([^/]+)\/blueprints\/([^/]+)\.md$/.exec(raw.trim());
  return match ? `${match[1]}/${match[2]}` : raw;
};

// The one constructor for the handoff object emitHandoffs serializes. Returns
// the emitted id and log path so callers keep their collision and lane checks.
export const batchHandoffJson = (f: HandoffFields & { batchId: unknown; items: Unit[] }): {
  id: string;
  log: string;
  handoff: Unit;
} => {
  const id = f.idPrefix + '-r' + f.round + '-b' + jqRender(f.batchId);
  const log = f.logDirRel + '/' + logBasename(id);
  const bidJson = JSON.parse(jqRender(f.batchId)) as unknown;
  const handoff = {
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill: f.skill,
    objective: f.objective,
    blueprint: normalizeHandoffBlueprint(f.blueprint),
    phase: f.phase,
    inputs: {
      batch_id: bidJson,
      manifest_path: f.manifestRel,
      batch_assignments_path: f.assignmentsRel,
      output_path: f.outdirRel + '/',
    },
    verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
    outputs: { deliverable_dir: f.outdirRel + '/', log_path: log },
    work: { batchId: 'b' + String(bidJson), parallel_max: f.pool, items: f.items },
    ...(f.subject_identity !== undefined ? { subject_identity: f.subject_identity } : {}),
  };
  return { id, log, handoff };
};

// The one item rule: the manifest's units in manifest order filtered to the
// batch's unit_ids intersect the chosen ids. status is dropped and
// path/output_path are rebased under the manifest output_dir.
const batchItems = (
  b: { unit_ids: unknown[] },
  manifest: Unit,
  outdirRel: string,
  chosen: ReadonlySet<string>,
): Unit[] => {
  const ids = new Set(b.unit_ids.map(jqRender));
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];
  return units
    .filter((u) => ids.has(jqRender(u.unit_id)))
    .filter((u) => chosen.has(jqRender(u.unit_id)))
    .map((u) => {
      const unit: Unit = { ...u };
      delete unit.status;
      if (jqTruthy(u.path)) {
        const op = outdirRel + '/' + jqRender(u.path);
        unit.path = op;
        unit.output_path = op;
      }
      return unit;
    });
};

// create's emitted-items rule: the chosen ids are unfinishedUnits(manifestDir,
// manifest) — a complete record stays complete only while its recorded
// revisions still match disk, so a voided or missing artifact re-emits with
// the batch.
export const createBatchItems = (
  b: { unit_ids: unknown[] },
  manifestDir: string,
  manifest: Unit,
  outdirRel: string,
): Unit[] => {
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];
  return batchItems(b, manifest, outdirRel, unfinishedUnits(manifestDir, { ...manifest, units }));
};

export interface SiblingHero {
  unit_id: string;
  route: string;
  text: string;
}

// '/services/a/' -> '/services/'; '/' has no parent.
const routeParent = (route: string): string | null => {
  const trimmed = route.replace(/\/+$/, '');
  return trimmed === '' ? null : trimmed.slice(0, trimmed.lastIndexOf('/') + 1);
};

// Hero text of every unselected manifest unit sharing this unit's route
// parent, in manifest order. A sibling without a page file is skipped; a page
// without a hero section refuses.
const siblingHeroes = (unit: Unit, units: Unit[], outdirRel: string, selected: ReadonlySet<string>): SiblingHero[] => {
  const parent = routeParent(jqRender(unit.route));
  if (parent === null) return [];
  return units
    .filter((u) => jqTruthy(u.route) && jqTruthy(u.path) && !selected.has(jqRender(u.unit_id)))
    .filter((u) => routeParent(jqRender(u.route)) === parent)
    .flatMap((u) => {
      const page = outdirRel + '/' + jqRender(u.path);
      const abs = resolveInRepo(page);
      if (!fileExists(abs)) return [];
      const hero = parseSections(readFileSync(abs, 'utf8'), page).get('hero');
      if (hero === undefined) throw new Error('SIBLING_HERO_MISSING:' + jqRender(u.unit_id));
      return [{ unit_id: jqRender(u.unit_id), route: jqRender(u.route), text: hero }];
    });
};

// rewrite's emitted-items rule: the chosen ids are the operator's selection,
// regardless of outcome status. A unit carrying route also gets
// sibling_heroes.
export const rewriteBatchItems = (
  b: { unit_ids: unknown[] },
  manifest: Unit,
  outdirRel: string,
  selected: ReadonlySet<string>,
): Unit[] => {
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];
  return batchItems(b, manifest, outdirRel, selected).map((unit) =>
    jqTruthy(unit.route) ? { ...unit, sibling_heroes: siblingHeroes(unit, units, outdirRel, selected) } : unit);
};

export type FitSlotResult =
  | { status: 'ok'; size: number; pagesNeeded: number }
  | { status: 'fail'; reason: string; size: number; pagesNeeded: number; unit?: string };

// Renders the real worker slot for a candidate batch and runs the real pager's
// fit check over it; the candidate handoff is serialized by batchHandoffJson so
// the measured bytes are the emitted bytes. Reason mapping: the empty-items
// overhead probe fails -> handoff-over-limit; a one-item batch fails ->
// unit-over-limit naming the unit; otherwise the checkFit reason verbatim.
export const fitSlot = (f: HandoffFields & { batchId: unknown; items: Unit[] }): FitSlotResult => {
  const { handoff } = batchHandoffJson(f);
  const stage = mkdtempSync(join(tmpdir(), 'batch-fit-'));
  try {
    const handoffPath = join(stage, 'handoff.json');
    writeFileSync(handoffPath, JSON.stringify(handoff, null, 2) + '\n');
    const render = buildSlotRender('fit-probe', handoffPath);
    if (render.status === 'fail') throw new Error(render.reason);
    const failures = checkFit({
      skill: f.skill,
      route: null,
      batch: f.items.length === 0 ? 'shared' : jqRender(f.batchId),
      handoffText: render.handoffText,
      text: render.text,
    });
    const first = failures[0];
    if (first === undefined) {
      const cut = pageBodies(render.text);
      return {
        status: 'ok',
        size: render.text.length,
        pagesNeeded: cut.status === 'ok'
          ? cut.bodies.length
          : Math.max(1, Math.ceil(render.text.length / PAGE_USABLE)),
      };
    }
    if (f.items.length === 0) {
      return { status: 'fail', reason: 'handoff-over-limit', size: first.size, pagesNeeded: first.pagesNeeded };
    }
    if (f.items.length === 1) {
      return { status: 'fail', reason: 'unit-over-limit', unit: jqRender(f.items[0].unit_id), size: first.size, pagesNeeded: first.pagesNeeded };
    }
    return { status: 'fail', reason: first.reason, size: first.size, pagesNeeded: first.pagesNeeded };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
};

// The shared-overhead probe: the candidate handoff with empty work.items. The
// staged batch_id is the JSON string "shared" (the probe's handoff is measured,
// never published); a failure surfaces as handoff-over-limit batch=shared.
export const probeFit = (f: HandoffFields): FitSlotResult =>
  fitSlot({ ...f, batchId: '"shared"', items: [] });

// One refusal line for fit, create and repair, printed under the batch-lane:
// prefix via fail(): reason=<w> skill=<s> batch=<b>|shared [unit=<u>] size=<n>
// pages_needed=<n> max_pages=10
export const refusalLine = (f: {
  reason: string;
  skill: string;
  batch: string;
  unit?: string;
  size: number;
  pagesNeeded: number;
}): string =>
  'reason=' + f.reason + ' skill=' + f.skill + ' batch=' + f.batch +
  (f.unit !== undefined ? ' unit=' + f.unit : '') +
  ' size=' + f.size + ' pages_needed=' + f.pagesNeeded + ' max_pages=' + PAGE_COUNT;
