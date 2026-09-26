#!/usr/bin/env bun
// One batch-lane module: same handoff envelope, same path rules, one shared
// writer, one boundary YAML parser, one partition rule.
//
// Usage:
//   batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>
//   batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>
//   batch-lane.ts sync <manifest>
// create/repair print one line per handoff: <path> <unit-count>. sync prints
// per-status counts. Exit 0 success, 1 failure, 2 usage.
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import * as yaml from 'js-yaml';
import { decideSpecPath, normalizePath, specPathFamily } from '../../../hooks/validation/validate-spec-path';
import { activeWorkspace } from '../../../hooks/infrastructure/paths';
import { logHasResidueCoverage } from '../../../hooks/infrastructure/log-coverage';
import { validateBatchReads } from './check-batch-reads';

const REPO: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

type Unit = Record<string, unknown>;
type Batch = { batch_id: unknown; unit_ids: unknown[] };

// jq semantics: only null and false are falsy ('' , 0, {} are truthy).
const jqTruthy = (v: unknown): boolean => v !== null && v !== undefined && v !== false;

// jq -r rendering: strings raw, everything else JSON (null/undefined -> 'null').
const jqRender = (v: unknown): string =>
  v === null || v === undefined ? 'null' : typeof v === 'string' ? v : JSON.stringify(v);

const isRecord = (v: unknown): v is Unit => typeof v === 'object' && v !== null && !Array.isArray(v);

const loadYaml = (file: string): Unit => (yaml.load(readFileSync(file, 'utf8')) ?? {}) as Unit;

const absPath = (p: string): string => {
  if (p === REPO || p.startsWith(REPO + '/')) return p;
  if (p.startsWith('/')) return REPO + '/' + p.slice(1);
  return REPO + '/' + p;
};

const relPath = (abs: string): string =>
  '/' + (abs.startsWith(REPO + '/') ? abs.slice(REPO.length + 1) : abs);

const localToday = (): string => {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};

const logBasename = (id: string): string =>
  localToday() + '-' + id.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';

const laneCheck = (logPath: string): boolean => {
  const normalized = normalizePath(logPath);
  if (!normalized) return false;
  const ws = activeWorkspace();
  if (specPathFamily(normalized, ws) !== 'logs') return false;
  return decideSpecPath(normalized, ws).allowed;
};

const fileExists = (p: string): boolean => existsSync(p) && statSync(p).isFile();

const fail = (msg: string): never => {
  throw new Error('batch-lane: ' + msg);
};

// output_dir resolved against the envelope dir; '' and repo-absolute handled as the shell did.
const resolveOutdir = (envelope: Unit, envelopeDir: string): string => {
  const key = jqTruthy(envelope.output_dir) ? jqRender(envelope.output_dir) : '';
  if (key === '') return envelopeDir;
  if (key.startsWith('/')) return REPO + '/' + key.slice(1);
  return envelopeDir + '/' + key;
};

// units_per_batch, else config.units_per_agent_per_round, else 8.
const resolveCap = (envelope: Unit): number => {
  const config: Unit = isRecord(envelope.config) ? envelope.config : {};
  const raw = jqTruthy(envelope.units_per_batch)
    ? envelope.units_per_batch
    : jqTruthy(config.units_per_agent_per_round)
      ? config.units_per_agent_per_round
      : 8;
  const cap = JSON.parse(jqRender(raw)) as unknown;
  if (typeof cap !== 'number' || !Number.isFinite(cap) || cap < 1) {
    fail('invalid units_per_batch: ' + jqRender(raw));
  }
  return cap as number;
};

const GROUP_NONE = Symbol('implicit-group');
const groupKey = (u: Unit): unknown => (u.group === null || u.group === undefined ? GROUP_NONE : u.group);

// One partition rule for create (declared batches) and repair (synthesized batches):
// exact coverage, unique membership, cap, collision-free output paths, one group per batch.
const validatePartition = (units: Unit[], batches: Batch[], cap: number, outdirRel: string): void => {
  const byId = new Map<string, Unit>();
  for (const u of units) byId.set(jqRender(u.unit_id), u);

  const assigned: unknown[] = batches.flatMap((b) => b.unit_ids);

  const dangling = [...new Set(assigned.map(jqRender).filter((id) => !byId.has(id)))];
  if (dangling.length > 0) fail('unmatched unit_ids: ' + dangling.join(' '));

  const bidSeen = new Map<string, number>();
  for (const b of batches) {
    const k = jqRender(b.batch_id);
    bidSeen.set(k, (bidSeen.get(k) ?? 0) + 1);
  }
  const dupBids = [...bidSeen.entries()].filter(([, n]) => n > 1).map(([k]) => k);
  if (dupBids.length > 0) fail('duplicate batch_id: ' + dupBids.join(' '));

  const assignedKeys = new Set(assigned.map(jqRender));
  const unassigned = units.map((u) => jqRender(u.unit_id)).filter((id) => !assignedKeys.has(id));
  if (unassigned.length > 0) fail('unassigned manifest units: ' + unassigned.join(' '));

  const memberCount = new Map<string, number>();
  for (const id of assigned) memberCount.set(jqRender(id), (memberCount.get(jqRender(id)) ?? 0) + 1);
  const multi = [...memberCount.entries()].filter(([, n]) => n > 1).map(([k]) => k);
  if (multi.length > 0) fail('unit_ids in more than one batch: ' + multi.join(' '));

  for (const b of batches) {
    if (b.unit_ids.length > cap) {
      fail('batch ' + jqRender(b.batch_id) + ' has ' + b.unit_ids.length + ' units over cap ' + cap +
        ': ' + b.unit_ids.map(jqRender).join(' '));
    }
  }

  const byPath = new Map<string, string[]>();
  for (const u of units) {
    if (!jqTruthy(u.path)) continue;
    const op = outdirRel + '/' + jqRender(u.path);
    byPath.set(op, [...(byPath.get(op) ?? []), jqRender(u.unit_id)]);
  }
  for (const [p, ids] of byPath) {
    if (ids.length > 1) fail('output_path collision: ' + p + ': ' + ids.join(' '));
  }

  for (const b of batches) {
    const groups = new Set<unknown>();
    for (const id of b.unit_ids) groups.add(groupKey(byId.get(jqRender(id)) ?? {}));
    if (groups.size > 1) {
      fail('batch ' + jqRender(b.batch_id) + ' mixes groups: ' + b.unit_ids.map(jqRender).join(' '));
    }
  }
};

interface EmitOpts {
  batches: { batch_id: unknown; items: Unit[] }[];
  handoffDirAbs: string;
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
  afterStage?: () => void;
}

// Shared handoff writer: validate and stage every batch, run afterStage (repair
// writes its sidecar there), then copy to the target dir. A failure leaves no
// handoff files behind.
const emitHandoffs = (opts: EmitOpts): void => {
  const stage = mkdtempSync(join(tmpdir(), 'batch-lane-'));
  try {
    const seenBasename = new Map<string, string>();
    const order: { file: string; count: number }[] = [];
    for (const b of opts.batches) {
      validateBatchReads(opts.skill, b.items);
      const id = opts.idPrefix + '-r' + opts.round + '-b' + jqRender(b.batch_id);
      const basename = logBasename(id);
      const log = opts.logDirRel + '/' + basename;
      const prev = seenBasename.get(basename);
      if (prev !== undefined) fail('colliding log basename: ' + basename + ': ' + prev + ' ' + id);
      seenBasename.set(basename, id);
      if (!laneCheck(log)) fail('invalid log_path: ' + log);
      const bidJson = JSON.parse(jqRender(b.batch_id)) as unknown;
      const handoff = {
        '$schema': 'handoff-v1',
        id,
        mode: 'blueprint',
        skill: opts.skill,
        objective: opts.objective,
        blueprint: opts.blueprint,
        phase: opts.phase,
        inputs: {
          batch_id: bidJson,
          manifest_path: opts.manifestRel,
          batch_assignments_path: opts.assignmentsRel,
          output_path: opts.outdirRel + '/',
        },
        verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
        outputs: { deliverable_dir: opts.outdirRel + '/', log_path: log },
        work: { batchId: 'b' + String(bidJson), parallel_max: opts.pool, items: b.items },
      };
      writeFileSync(join(stage, id + '.json'), JSON.stringify(handoff, null, 2) + '\n');
      order.push({ file: id + '.json', count: b.items.length });
    }
    opts.afterStage?.();
    for (const { file, count } of order) {
      copyFileSync(join(stage, file), join(opts.handoffDirAbs, file));
      process.stdout.write(join(opts.handoffDirAbs, file) + ' ' + count + '\n');
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
};

const poolSize = (): number => {
  const pool = JSON.parse(readFileSync(join(REPO, '.claude/skills/_shared/constants/batch-slot-pool.json'), 'utf8')) as Unit;
  return pool.size as number;
};

const blueprintOf = (envelope: Unit, who: string): string => {
  const bp = envelope.blueprint;
  if (!jqTruthy(bp) || jqRender(bp) === '') fail(who + ': file has no top-level blueprint: key');
  return jqRender(bp);
};

const create = (args: string[]): void => {
  if (args.length !== 9) {
    process.stderr.write('usage: batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>\n');
    process.exit(2);
  }
  const [m, a, h, p, r, obj, l, phase, skill] = args;
  const mAbs = absPath(m);
  const aAbs = absPath(a);
  const hAbs = absPath(h);
  const lAbs = absPath(l);
  mkdirSync(hAbs, { recursive: true });

  const manifest = loadYaml(mAbs);
  const assignments = loadYaml(aAbs);
  const objective = readFileSync(absPath(obj), 'utf8');
  const blueprint = blueprintOf(manifest, 'create');
  const outdirAbs = resolveOutdir(manifest, dirname(mAbs));
  const outdirRel = relPath(outdirAbs);
  const cap = resolveCap(manifest);

  const rawBatches = assignments.batches;
  if (!Array.isArray(rawBatches)) fail('assignments file has no batches: array');
  const batches: Batch[] = (rawBatches as unknown[]).map((b: unknown) => {
    const rec = isRecord(b) ? b : {};
    return { batch_id: rec.batch_id, unit_ids: Array.isArray(rec.unit_ids) ? rec.unit_ids : [] };
  });
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];

  validatePartition(units, batches, cap, outdirRel);

  const emitted = batches
    .map((b) => {
      const ids = new Set(b.unit_ids.map(jqRender));
      const items = units
        .filter((u) => ids.has(jqRender(u.unit_id)))
        .filter((u) => u.review_only === true || !jqTruthy(u.path) || jqRender(u.path) === '' ||
          !fileExists(outdirAbs + '/' + jqRender(u.path)))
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
      return { batch_id: b.batch_id, items };
    })
    .filter((b) => b.items.length > 0);

  emitHandoffs({
    batches: emitted,
    handoffDirAbs: hAbs,
    idPrefix: p,
    round: r,
    objective,
    logDirRel: relPath(lAbs),
    phase,
    skill,
    blueprint,
    manifestRel: relPath(mAbs),
    assignmentsRel: relPath(aAbs),
    outdirRel,
    pool: poolSize(),
  });
};

const parseJsonFile = (file: string): Unit => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as Unit;
  } catch (err) {
    return fail('cannot parse ' + file + ': ' + (err instanceof Error ? err.message : String(err)));
  }
};

const repair = (args: string[]): void => {
  if (args.length !== 9) {
    process.stderr.write('usage: batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>\n');
    process.exit(2);
  }
  const [rfile, h, p, r, obj, l, phase, skill, gfile] = args;
  const rAbs = absPath(rfile);
  const hAbs = absPath(h);
  const lAbs = absPath(l);
  const gAbs = absPath(gfile);

  const envelope: Unit = rAbs.endsWith('.json')
    ? parseJsonFile(rAbs)
    : loadYaml(rAbs);
  const gateHandoff: Unit = parseJsonFile(gAbs);

  const envelopeId = envelope.gate_handoff_id;
  if (!jqTruthy(envelopeId) || jqRender(envelopeId) === '') fail('GATE_HANDOFF_ID_MISSING: ' + rfile);
  const gateId = gateHandoff.id;
  if (jqRender(envelopeId) !== jqRender(gateId)) {
    fail('GATE_HANDOFF_ID_MISMATCH:' + jqRender(envelopeId) + ':' + jqRender(gateId));
  }
  const logField = isRecord(gateHandoff.outputs) ? gateHandoff.outputs.log_path : undefined;
  const gateLogAbs = typeof logField === 'string' && logField !== '' ? absPath(logField) : '';
  if (gateLogAbs === '' || !fileExists(gateLogAbs)) fail('GATE_LOG_MISSING:' + jqRender(logField));
  // Same outcome rule as skill-completion.ts: residue coverage, HALT or failed.
  const gateLog = readFileSync(gateLogAbs, 'utf8');
  if (logHasResidueCoverage(gateLog) || /HALT:/i.test(gateLog) || /status:\s*failed/i.test(gateLog)) {
    fail('GATE_LOG_HALTED:' + logField);
  }

  mkdirSync(hAbs, { recursive: true });
  const objective = readFileSync(absPath(obj), 'utf8');
  const blueprint = blueprintOf(envelope, 'repair');
  const repairsDir = dirname(rAbs);
  const outdirAbs = resolveOutdir(envelope, repairsDir);
  const outdirRel = relPath(outdirAbs);
  const per = resolveCap(envelope);
  const batchesAbs = rAbs + '.batches.yaml';

  const repairs: unknown[] = Array.isArray(envelope.repairs) ? envelope.repairs : [];
  const missingIdx = repairs
    .map((e, i) => (isRecord(e) && e.unit_id !== null && e.unit_id !== undefined && String(e.unit_id) !== '' ? -1 : i))
    .filter((i) => i >= 0);
  if (missingIdx.length > 0) fail('repair entry missing unit_id: ' + missingIdx.join(' '));

  const units: Unit[] = (repairs as Unit[]).map((e) => {
    const unit: Unit = { ...e };
    if (unit.kind !== null && unit.kind !== undefined && unit.items !== null && unit.items !== undefined) {
      const kind = unit.kind;
      const items = unit.items;
      delete unit.kind;
      delete unit.items;
      unit.repair = { kind, items };
    }
    delete unit.status;
    if (jqTruthy(unit.path)) {
      const op = outdirRel + '/' + jqRender(unit.path);
      unit.path = op;
      unit.output_path = op;
    }
    return unit;
  });

  // Chunk in file order within each group; groups ordered by first appearance.
  const byGroup = new Map<unknown, Unit[]>();
  for (const u of units) {
    const g = groupKey(u);
    byGroup.set(g, [...(byGroup.get(g) ?? []), u]);
  }
  const batches: { batch_id: number; items: Unit[] }[] = [];
  let nextBid = 1;
  for (const groupUnits of byGroup.values()) {
    for (let i = 0; i < groupUnits.length; i += per) {
      batches.push({ batch_id: nextBid++, items: groupUnits.slice(i, i + per) });
    }
  }

  validatePartition(
    units,
    batches.map((b) => ({ batch_id: b.batch_id, unit_ids: b.items.map((u) => u.unit_id) })),
    per,
    outdirRel,
  );

  emitHandoffs({
    batches,
    handoffDirAbs: hAbs,
    idPrefix: p,
    round: r,
    objective,
    logDirRel: relPath(lAbs),
    phase,
    skill,
    blueprint,
    manifestRel: relPath(rAbs),
    assignmentsRel: relPath(batchesAbs),
    outdirRel,
    pool: poolSize(),
    afterStage: () => {
      const lines = ['batches:', ...batches.map((b) => '- batch_id: ' + jqRender(b.batch_id))];
      writeFileSync(batchesAbs, lines.join('\n') + '\n');
    },
  });
};

// Sync manifest unit statuses from files on disk: rewrite only status: per unit
// plus updated:. Never emits in_progress.
const sync = (args: string[]): void => {
  if (args.length !== 1) {
    process.stderr.write('usage: batch-lane.ts sync <manifest>\n');
    process.exit(2);
  }
  const mAbs = absPath(args[0]);
  const manifest = loadYaml(mAbs);
  const outdirAbs = resolveOutdir(manifest, dirname(mAbs));

  const updated = 'updated: ' + "'" + new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') + "'";
  const lines = readFileSync(mAbs, 'utf8').split('\n');
  // Item-local binding like the awk: path:/status: belong to the enclosing
  // column-0 '- unit_id:' item; status: outside one passes through untouched.
  let unitpath: string | null = null;
  const out = lines.map((line) => {
    if (/^[a-zA-Z_]/.test(line)) unitpath = null;
    if (/^- unit_id:/.test(line)) unitpath = '';
    if (unitpath !== null && /^  path:/.test(line)) unitpath = line.slice('  path:'.length).trim().split(/\s+/)[0];
    if (unitpath !== null && /^  status:/.test(line)) {
      const status = unitpath !== '' && fileExists(outdirAbs + '/' + unitpath) ? 'complete' : 'pending';
      return '  status: ' + status;
    }
    if (/^updated:/.test(line)) return updated;
    return line;
  });
  writeFileSync(mAbs, out.join('\n'));
  const counts = new Map<string, number>();
  for (const line of out) {
    const m = /^  status:\s*(\S+)/.exec(line);
    if (m) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  }
  for (const [status, count] of [...counts.entries()].sort()) {
    process.stdout.write(count + ' ' + status + '\n');
  }
};

const main = (): void => {
  const [sub, ...rest] = process.argv.slice(2);
  try {
    if (sub === 'create') create(rest);
    else if (sub === 'repair') repair(rest);
    else if (sub === 'sync') sync(rest);
    else {
      process.stderr.write('usage: batch-lane.ts <create|repair|sync> ...\n');
      process.exit(2);
    }
  } catch (err) {
    process.stderr.write((err instanceof Error ? err.message : String(err)) + '\n');
    process.exit(1);
  }
};

if (import.meta.main) main();
