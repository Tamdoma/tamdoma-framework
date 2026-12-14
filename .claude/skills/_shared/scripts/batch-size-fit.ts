// Size-aware fit check for batch handoffs: fitSlot stages the exact candidate
// handoff JSON, renders the worker slot through the real builder, and runs the
// real pager's fit check. refusalLine owns the one-line refusal format shared
// by batch-lane's fit/create/repair emitters. The handoff-object constructor
// and the emitted-items rule live here once so create/rewrite/repair/fit and the
// emit backstop all serialize and measure the same bytes.
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BATCH_SCRATCH_ROOT } from '../../../hooks/infrastructure/path-security';
import { buildSlotRender } from './context-build';
import { checkFit, pageBodies, PAGE_COUNT, PAGE_USABLE } from './context-pages';
import { unfinishedUnits } from './unit-outcomes';

export type Unit = Record<string, unknown>;

// jq semantics: only null and false are falsy ('' , 0, {} are truthy).
export const jqTruthy = (v: unknown): boolean => v !== null && v !== undefined && v !== false;

// jq -r rendering: strings raw, everything else JSON (null/undefined -> 'null').
export const jqRender = (v: unknown): string =>
  v === null || v === undefined ? 'null' : typeof v === 'string' ? v : JSON.stringify(v);

export const fileExists = (p: string): boolean => existsSync(p) && statSync(p).isFile();

import { logBasename } from '../../../hooks/infrastructure/skill-registry';
export { logBasename };

// Everything emitHandoffs needs to serialize one batch handoff besides the
// batch identity itself. The mode arm comes from the parent phase handoff:
// a direct parent emits no blueprint or phase keys at all, a blueprint
// parent carries both.
interface HandoffFieldsBase {
  idPrefix: string;
  round: string;
  objective: string;
  logDirRel: string;
  skill: string;
  manifestRel: string;
  assignmentsRel: string;
  outdirRel: string;
  pool: number;
  subject_identity?: unknown;
  schema_recommendations_path?: unknown;
}

export type HandoffFields = HandoffFieldsBase &
  ({ mode: 'direct' } | { mode: 'blueprint'; blueprint: string; phase: string });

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
  const bidJson = JSON.parse(jqRender(f.batchId)) as unknown;
  // A string id names the file bare: a quote in a handoff path breaks the slot's shell-injected render.
  const id = f.idPrefix + '-r' + f.round + '-b' + (typeof bidJson === 'string' ? bidJson : jqRender(f.batchId));
  const log = f.logDirRel + '/' + logBasename(id);
  const handoff = {
    '$schema': 'handoff-v1',
    id,
    mode: f.mode,
    skill: f.skill,
    objective: f.objective,
    ...(f.mode === 'blueprint'
      ? { blueprint: normalizeHandoffBlueprint(f.blueprint), phase: f.phase }
      : {}),
    inputs: {
      batch_id: bidJson,
      manifest_path: f.manifestRel,
      batch_assignments_path: f.assignmentsRel,
      output_path: f.outdirRel + '/',
      // The schema binding signal the worker branch contract reads: prep
      // declares it top-level in the manifest when the blueprint binds it.
      ...(f.schema_recommendations_path !== undefined ? { schema_recommendations_path: f.schema_recommendations_path } : {}),
    },
    verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
    outputs: { deliverable_dir: f.outdirRel + '/', log_path: log, scratch_dir: `${BATCH_SCRATCH_ROOT}/${id}/` },
    work: { batchId: 'b' + String(bidJson), parallel_max: f.pool, items: f.items },
    ...(f.subject_identity !== undefined ? { subject_identity: f.subject_identity } : {}),
  };
  return { id, log, handoff };
};

// The one item rule: the manifest's units in manifest order filtered to the
// batch's unit_ids intersect the chosen ids. status is dropped and
// path/output_path are rebased under the manifest output_dir. rewrite calls it
// directly with the operator's selection as the chosen ids.
export const batchItems = (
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
