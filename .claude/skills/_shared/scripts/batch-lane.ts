#!/usr/bin/env bun
// One batch-lane module: same handoff envelope, same path rules, one shared
// writer, one boundary YAML parser, one partition rule.
//
// Usage:
//   batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> [--batch-type <t>]
//   batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> --units <id>[,<id>...]
//   batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> <gate-handoff>
//   batch-lane.ts fit <manifest> <batch-assignments> <skill> --parent <handoff-path> [--objective <file>] [--log-dir <rel>] [--id-prefix <s>] [--round <n>] [--batch-type <t>]
// create/rewrite/repair/fit take mode, blueprint and phase from the parent
// phase handoff, never from the manifest or repairs envelope: a direct
// parent emits direct handoffs with no blueprint or phase keys.
//   batch-lane.ts reconcile <manifest> <batch-assignments> --skill <worker> [--retire <id>[,<id>...]] [--add <spec>[,<spec>...]]
//   batch-lane.ts sync <manifest> [--units <id>[,<id>...]]
// --batch-type scopes create/fit to assignment rows carrying that batch_type
// (mixed-type files dispatch one subset per worker); partition validation
// still covers the whole file. rewrite emits the published batches filtered to
// the selected units regardless of outcome status. create/rewrite/repair print one
// absolute handoff path per line. fit checks each emitted batch against the real slot
// render and prints batch=<id> pages=<n> size=<n>. sync prints per-status counts
// over the whole manifest; --units re-evaluates only the listed rows.
// reconcile prints the added unit_ids then the surviving rewrite mark ids.
// Exit 0 success, 1 failure, 2 usage.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import * as yaml from 'js-yaml';
import { isMap, isScalar, isSeq, parseDocument, type Pair } from 'yaml';
import { decideSpecPath, normalizePath, specPathFamily } from '../../../hooks/validation/validate-spec-path';
import { extractFrontmatter, isFrontmatterError } from '../../../hooks/infrastructure/frontmatter-utils';
import { matchHaltSignal } from '../../../hooks/infrastructure/halt-signal';
import { activeWorkspace } from '../../../hooks/infrastructure/paths';
import { getSkillRegistry } from '../../../hooks/infrastructure/skill-registry';
import { contextFromHandoff, parseLogFacts, validSidecarFacts, type LogFacts } from '../../../hooks/infrastructure/log-facts';
import { validateBatchReads } from './check-batch-reads';
import { parseRepairsEnvelope, resolveUnitsPerBatch } from './repairs-envelope';
import { gateReceiptDirs, type GateHandoffLike } from './gate-repairs';
import {
  batchHandoffJson,
  createBatchItems,
  batchItems,
  fileExists,
  fitSlot,
  probeFit,
  jqRender,
  jqTruthy,
  refusalLine,
  type HandoffFields,
  type Unit,
} from './batch-size-fit';
import { resolveOutputDir, transferInventory, unitStatus } from './unit-outcomes';
import { repoRoot } from '../libraries/repo-paths/index';

type Batch = { batch_id: unknown; unit_ids: unknown[]; batch_type?: unknown };

const isRecord = (v: unknown): v is Unit => typeof v === 'object' && v !== null && !Array.isArray(v);

const loadYaml = (file: string): Unit => (yaml.load(readFileSync(file, 'utf8')) ?? {}) as Unit;

const writerSourcePaths = (inputs: Unit): unknown[] => {
  const voice = isRecord(inputs.voice) ? inputs.voice : {};
  const voc = isRecord(inputs.voc) ? inputs.voc : {};
  const sources: unknown[] = Array.isArray(voice.sources) ? voice.sources : [];
  const research: unknown = voc.research_path;
  const records: unknown[] = Array.isArray(inputs.record_paths) ? inputs.record_paths : [];
  return [...new Set([...sources, ...(jqTruthy(research) ? [research] : []), ...records])];
};

const absPath = (p: string): string => {
  const repo = repoRoot();
  if (p === repo || p.startsWith(repo + '/')) return p;
  if (p.startsWith('/')) return repo + '/' + p.slice(1);
  return repo + '/' + p;
};

const relPath = (abs: string): string => {
  const repo = repoRoot();
  return '/' + (abs === repo ? '' : abs.startsWith(repo + '/') ? abs.slice(repo.length + 1) : abs);
};

const laneCheck = (logPath: string): boolean => {
  const normalized = normalizePath(logPath);
  if (!normalized) return false;
  const ws = activeWorkspace();
  if (specPathFamily(normalized, ws) !== 'logs') return false;
  const categories: ReadonlySet<string> = new Set(getSkillRegistry().skills.map((skill) => skill.category));
  return decideSpecPath(normalized, ws, categories).allowed;
};

function fail(msg: string): never {
  throw new Error('batch-lane: ' + msg);
}

// output_dir resolves through the one resolver unit-outcomes owns: an
// envelope key spelled with a trailing '/' resolves to the same folder as
// its clean spelling (#390).
const resolveOutdir = (envelope: Unit, envelopeDir: string): string =>
  resolveOutputDir(envelopeDir, envelope.output_dir);

const nextInventoryGeneration = (manifest: Unit): number =>
  (typeof manifest.inventory_generation === 'number' ? manifest.inventory_generation : 0) + 1;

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

type EmitOpts = HandoffFields & {
  batches: { batch_id: unknown; items: Unit[] }[];
  handoffDirAbs: string;
  afterStage?: () => void;
};

// Shared handoff writer: validate and stage every batch, run afterStage to
// publish repair or rewrite state, then copy the staged handoffs to the target.
const emitHandoffs = (opts: EmitOpts): void => {
  const stage = mkdtempSync(join(tmpdir(), 'batch-lane-'));
  try {
    const seenBasename = new Map<string, string>();
    const order: { file: string }[] = [];
    for (const b of opts.batches) {
      validateBatchReads(opts.skill, b.items);
      const { id, log, handoff } = batchHandoffJson({ ...opts, batchId: b.batch_id, items: b.items });
      const basename = log.slice(log.lastIndexOf('/') + 1);
      const prev = seenBasename.get(basename);
      if (prev !== undefined) fail('colliding log basename: ' + basename + ': ' + prev + ' ' + id);
      seenBasename.set(basename, id);
      if (!laneCheck(log)) fail('invalid log_path: ' + log);
      writeFileSync(join(stage, id + '.json'), JSON.stringify(handoff, null, 2) + '\n');
      order.push({ file: id + '.json' });
    }
    // Size backstop: a shared-overhead probe (empty items) then each candidate,
    // checked on the same handoff object just staged. First failure refuses the
    // whole emit; the staged files are discarded so nothing publishes.
    if (opts.batches.length > 0) {
      const probe = probeFit(opts);
      if (probe.status === 'fail') {
        fail(refusalLine({ reason: probe.reason, skill: opts.skill, batch: 'shared', size: probe.size, pagesNeeded: probe.pagesNeeded }));
      }
      for (const b of opts.batches) {
        const res = fitSlot({ ...opts, batchId: b.batch_id, items: b.items });
        if (res.status === 'fail') {
          fail(refusalLine({ reason: res.reason, skill: opts.skill, batch: jqRender(b.batch_id), unit: res.unit, size: res.size, pagesNeeded: res.pagesNeeded }));
        }
      }
    }
    opts.afterStage?.();
    for (const { file } of order) {
      copyFileSync(join(stage, file), join(opts.handoffDirAbs, file));
      process.stdout.write(join(opts.handoffDirAbs, file) + '\n');
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
};

// parallel_max bound for emitted handoffs: the worker's group capacity, found
// by matching the worker SKILL.md model/effort pin to a pool group.
const workerPoolCapacity = (skill: string): number => {
  const skillMd = join(repoRoot(), '.claude', 'skills', skill, 'SKILL.md');
  const fm = existsSync(skillMd) ? extractFrontmatter(readFileSync(skillMd, 'utf8')) : null;
  if (!fm || isFrontmatterError(fm) || typeof fm.model !== 'string' || fm.model === '' ||
    typeof fm.effort !== 'string' || fm.effort === '') {
    fail('unknown-batch-worker:' + skill);
  }
  const pool = JSON.parse(readFileSync(join(repoRoot(), '.claude/skills/_shared/constants/batch-slot-pool.json'), 'utf8')) as Unit;
  const groups: Unit[] = Array.isArray(pool.groups) ? pool.groups.filter(isRecord) : [];
  const group = groups.find((g) => g.model === fm.model && g.effort === fm.effort);
  if (!group || typeof group.capacity !== 'number') {
    fail('worker-pin-matches-no-group:' + String(fm.model) + '/' + String(fm.effort));
  }
  return group.capacity;
};

type ParentFields = { mode: 'direct' } | { mode: 'blueprint'; blueprint: string; phase: string };

// The one source for an emitted handoff's mode, blueprint and phase: the
// parent phase handoff. A blueprint parent must carry both fields.
const parentFields = (path: string): ParentFields => {
  let doc: unknown;
  try {
    doc = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (err) {
    return fail('cannot parse parent handoff ' + path + ': ' + (err instanceof Error ? err.message : String(err)));
  }
  if (!isRecord(doc)) fail('parent handoff is not a JSON object: ' + path);
  if (doc.mode === 'direct') return { mode: 'direct' };
  if (doc.mode === 'blueprint') {
    if (typeof doc.blueprint !== 'string' || doc.blueprint === '' ||
        typeof doc.phase !== 'string' || doc.phase === '') {
      fail('blueprint parent handoff needs non-empty blueprint and phase: ' + path);
    }
    return { mode: 'blueprint', blueprint: doc.blueprint, phase: doc.phase };
  }
  return fail('parent handoff mode must be direct or blueprint: ' + path);
};

// The manifest blueprint: only reconcile still requires it (it takes no
// parent and writes no handoffs); create/rewrite/fit ignore it.
const manifestBlueprint = (manifest: Unit): string | null =>
  jqTruthy(manifest.blueprint) && jqRender(manifest.blueprint) !== '' ? jqRender(manifest.blueprint) : null;

// Per-batch item rule, built once after the partition check from the loaded
// manifest; create/fit use create's rule, rewrite its selection.
type ItemsFor = (manifest: Unit, manifestPath: string, outdirRel: string) => {
  items: (b: Batch) => Unit[];
  afterStage?: () => void;
};

const createItemsFor: ItemsFor = (manifest, manifestPath, outdirRel) => ({
  items: (b) => createBatchItems(b, dirname(manifestPath), manifest, outdirRel),
});

// batchHandoffJson parses jqRender(batch_id) as JSON: numbers render valid
// already; a string id that is not a JSON document ('b-g2-1') is wrapped so
// the handoff carries the id itself instead of crashing the parse.
const jsonBatchId = (v: unknown): unknown => {
  if (typeof v !== 'string') return v;
  try {
    JSON.parse(v);
    return v;
  } catch {
    return JSON.stringify(v);
  }
};

// create/fit/rewrite shared loading: manifest + assignments, the partition
// check, and the emitted per-batch items under the caller's item rule.
const loadDeclaredBatches = (mAbs: string, aAbs: string, batchType?: string, itemsFor: ItemsFor = createItemsFor): {
  blueprint: string | null;
  outdirRel: string;
  subject_identity: unknown;
  schema_recommendations_path: unknown;
  emitted: { batch_id: unknown; items: Unit[] }[];
  afterStage?: () => void;
} => {
  const manifest = loadYaml(mAbs);
  const assignments = loadYaml(aAbs);
  const blueprint = manifestBlueprint(manifest);
  const outdirAbs = resolveOutdir(manifest, dirname(mAbs));
  // The repo root resolves to '/' relPath; collapsing keeps outdirRel joins
  // free of '//' however the key is spelled.
  const outdirRel = relPath(outdirAbs).replace(/\/+$/, '');
  const cap = resolveUnitsPerBatch(manifest);

  const rawBatches = assignments.batches;
  if (!Array.isArray(rawBatches)) fail('assignments file has no batches: array');
  const batches: Batch[] = (rawBatches as unknown[]).map((b: unknown) => {
    const rec = isRecord(b) ? b : {};
    return { batch_id: jsonBatchId(rec.batch_id), unit_ids: Array.isArray(rec.unit_ids) ? rec.unit_ids : [], batch_type: rec.batch_type };
  });
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];

  validatePartition(units, batches, cap, outdirRel);

  const { items, afterStage } = itemsFor(manifest, mAbs, outdirRel);
  const emitted = batches
    .filter((b) => batchType === undefined || b.batch_type === batchType)
    .map((b) => ({ batch_id: b.batch_id, items: items(b) }))
    .filter((b) => b.items.length > 0);
  return {
    blueprint,
    outdirRel,
    subject_identity: manifest.subject_identity,
    schema_recommendations_path: manifest.schema_recommendations_path,
    emitted,
    afterStage,
  };
};

// create/rewrite shared emit over the published assignments.
const emitDeclared = (positional: string[], batchType: string | undefined, itemsFor: ItemsFor): void => {
  const [m, a, h, p, r, obj, l, parent, skill] = positional;
  const mAbs = absPath(m);
  const aAbs = absPath(a);
  const hAbs = absPath(h);
  const lAbs = absPath(l);
  mkdirSync(hAbs, { recursive: true });

  const objective = readFileSync(absPath(obj), 'utf8');
  const { outdirRel, subject_identity, schema_recommendations_path, emitted, afterStage } =
    loadDeclaredBatches(mAbs, aAbs, batchType, itemsFor);

  emitHandoffs({
    batches: emitted,
    handoffDirAbs: hAbs,
    idPrefix: p,
    round: r,
    objective,
    logDirRel: relPath(lAbs),
    ...parentFields(absPath(parent)),
    skill,
    manifestRel: relPath(mAbs),
    assignmentsRel: relPath(aAbs),
    outdirRel,
    pool: workerPoolCapacity(skill),
    subject_identity,
    schema_recommendations_path,
    afterStage,
  });
};

const create = (args: string[]): number => {
  if (args.length < 9 || args.length > 11) {
    process.stderr.write('usage: batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> [--batch-type <t>]\n');
    return 2;
  }
  const rest = args.slice(9);
  if (rest.length > 0 && (rest.length !== 2 || rest[0] !== '--batch-type')) {
    process.stderr.write('usage: batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> [--batch-type <t>]\n');
    return 2;
  }
  emitDeclared(args.slice(0, 9), rest[1], createItemsFor);
  return 0;
};

// --units selection check shared by rewrite and sync: refuses empty, dangling
// and duplicate ids against the manifest before anything is emitted or written.
const selectUnits = (manifest: Unit, unitIds: string[]): Set<string> => {
  if (unitIds.some((id) => id === '')) fail('empty rewrite unit_ids');
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];
  const known = new Set(units.map((u) => jqRender(u.unit_id)));
  const unmatched = [...new Set(unitIds.filter((id) => !known.has(id)))];
  if (unmatched.length > 0) fail('unmatched rewrite unit_ids: ' + unmatched.join(' '));
  const duplicates = [...new Set(unitIds.filter((id, i) => unitIds.indexOf(id) !== i))];
  if (duplicates.length > 0) fail('duplicate rewrite unit_ids: ' + duplicates.join(' '));
  return new Set(unitIds);
};

// Selection refusals run against the manifest after the partition check and
// before any item is built or handoff written.
const rewriteItemsFor = (unitIds: string[], skill: string): ItemsFor => (manifest, manifestPath, outdirRel) => {
  const selected = selectUnits(manifest, unitIds);
  if (skill !== 'write-batch') return { items: (b) => batchItems(b, manifest, outdirRel, selected) };

  const units = manifest.units as Unit[];
  const nextUnits: Unit[] = units.map((unit) => {
    const specPath: unknown = unit.spec_path;
    if (!selected.has(jqRender(unit.unit_id)) || typeof specPath !== 'string' || !/\.ya?ml$/.test(specPath)) return unit;
    const { inputs } = loadYaml(absPath(specPath));
    if (!isRecord(inputs) || !Array.isArray(inputs.record_paths)) return unit;
    const sourcePaths: unknown[] = writerSourcePaths(inputs);
    const previous: unknown = unit.source_paths;
    if (Array.isArray(previous) && previous.length === sourcePaths.length &&
        sourcePaths.every((path, i) => path === previous[i])) return unit;
    return { ...unit, source_paths: sourcePaths };
  });
  const nextManifest: Unit = { ...manifest, units: nextUnits };
  const items = (b: Batch): Unit[] => batchItems(b, nextManifest, outdirRel, selected);
  if (nextUnits.every((unit, i) => unit === units[i])) return { items };

  return {
    items,
    afterStage: () => {
      const stage = mkdtempSync(join(dirname(manifestPath), '.rewrite-'));
      const stagedManifest = join(stage, basename(manifestPath));
      try {
        writeFileSync(stagedManifest, yaml.dump({ ...nextManifest, inventory_generation: nextInventoryGeneration(manifest) }));
        transferInventory(manifestPath, stagedManifest, selected);
        renameSync(stagedManifest, manifestPath);
      } finally {
        rmSync(stage, { recursive: true, force: true });
      }
    },
  };
};

const rewrite = (args: string[]): number => {
  if (args.length !== 11 || args[9] !== '--units') {
    process.stderr.write('usage: batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> --units <id>[,<id>...]\n');
    return 2;
  }
  emitDeclared(args.slice(0, 9), undefined, rewriteItemsFor(args[10].split(','), args[8]));
  return 0;
};

// Check-only: loads manifest + assignments like create, runs the overhead
// probe once, then fitSlot per emitted batch. Writes nothing; the first failure
// prints one refusal line and exits 1.
const fit = (args: string[]): number => {
  const usage = (): number => {
    process.stderr.write('usage: batch-lane.ts fit <manifest> <batch-assignments> <skill> --parent <handoff-path> [--objective <file>] [--log-dir <rel>] [--id-prefix <s>] [--round <n>] [--batch-type <t>]\n');
    return 2;
  };
  const positional: string[] = [];
  const flags = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      if (flags.has(args[i]) || i + 1 >= args.length) return usage();
      flags.set(args[i], args[i + 1]);
      i++;
    } else {
      positional.push(args[i]);
    }
  }
  if (positional.length !== 3 || !flags.has('--parent')) return usage();
  const [m, a, skill] = positional;
  const mAbs = absPath(m);
  const aAbs = absPath(a);
  const { outdirRel, subject_identity, schema_recommendations_path, emitted } = loadDeclaredBatches(mAbs, aAbs, flags.get('--batch-type'));
  const fields: HandoffFields = {
    idPrefix: flags.get('--id-prefix') ?? 'fit',
    round: flags.get('--round') ?? '1',
    objective: flags.has('--objective') ? readFileSync(absPath(flags.get('--objective')!), 'utf8') : 'Produce every unit the handoff carries.\n',
    logDirRel: relPath(absPath(flags.get('--log-dir') ?? '/.spec/orchestrator/logs')),
    ...parentFields(absPath(flags.get('--parent')!)),
    skill,
    manifestRel: relPath(mAbs),
    assignmentsRel: relPath(aAbs),
    outdirRel,
    pool: workerPoolCapacity(skill),
    subject_identity,
    schema_recommendations_path,
  };
  if (emitted.length > 0) {
    const probe = probeFit(fields);
    if (probe.status === 'fail') {
      fail(refusalLine({ reason: probe.reason, skill, batch: 'shared', size: probe.size, pagesNeeded: probe.pagesNeeded }));
    }
  }
  const lines: string[] = [];
  for (const b of emitted) {
    const res = fitSlot({ ...fields, batchId: b.batch_id, items: b.items });
    if (res.status === 'fail') {
      fail(refusalLine({ reason: res.reason, skill, batch: jqRender(b.batch_id), unit: res.unit, size: res.size, pagesNeeded: res.pagesNeeded }));
    }
    lines.push('batch=' + jqRender(b.batch_id) + ' pages=' + res.pagesNeeded + ' size=' + res.size + '\n');
  }
  process.stdout.write(lines.join(''));
  return 0;
};

const parseJsonFile = <T>(file: string): T => {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (err) {
    return fail('cannot parse ' + file + ': ' + (err instanceof Error ? err.message : String(err)));
  }
};

const repair = (args: string[]): number => {
  if (args.length !== 9) {
    process.stderr.write('usage: batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> <gate-handoff>\n');
    return 2;
  }
  const [rfile, h, p, r, obj, l, parent, skill, gfile] = args;
  const rAbs = absPath(rfile);
  const hAbs = absPath(h);
  const lAbs = absPath(l);
  const gAbs = absPath(gfile);

  const { envelope, raw } = parseRepairsEnvelope(rAbs);
  const gateHandoff = parseJsonFile<GateHandoffLike>(gAbs);

  const gateId = gateHandoff.id;
  if (envelope.gate_handoff_id !== jqRender(gateId)) {
    fail('GATE_HANDOFF_ID_MISMATCH:' + envelope.gate_handoff_id + ':' + jqRender(gateId));
  }
  const receiptDirs = gateReceiptDirs(gateHandoff);
  const receiptDir = dirname(rAbs);
  if (!receiptDirs.includes(receiptDir)) {
    fail('GATE_RECEIPT_UNBOUND:' + receiptDir + ':' + receiptDirs[0]);
  }
  const frozenAbs = join(receiptDir, String(gateId) + '.' + basename(rAbs));
  copyFileSync(rAbs, frozenAbs);
  const logField = isRecord(gateHandoff.outputs) ? gateHandoff.outputs.log_path : undefined;
  const gateLogAbs = typeof logField === 'string' && logField !== '' ? absPath(logField) : '';
  if (gateLogAbs === '' || !fileExists(gateLogAbs)) fail('GATE_LOG_MISSING:' + jqRender(logField));
  // Same outcome rule as skill-completion.ts: residue coverage, HALT or failed.
  // A sidecar beside the gate log is the script outcome home: when one exists
  // the sidecar outcome decides and the body scan never runs. A malformed or
  // id-mismatched sidecar throws UnresolvedLogFacts out of validSidecarFacts
  // before either scan — never repaired around. Without a sidecar the log is
  // an agent log and reads exactly as before: the halt matcher first (a halted
  // log may carry no parseable facts), then the context-free facts parse.
  const logRef = logField as string;
  const gateContext = typeof gateHandoff.skill === 'string'
    ? contextFromHandoff(gateHandoff as unknown as Parameters<typeof contextFromHandoff>[0], gateHandoff.skill)
    : null;
  const scanBodyFacts = (): LogFacts => {
    const gateLog = readFileSync(gateLogAbs, 'utf8');
    if (matchHaltSignal(gateLog) !== null) fail('GATE_LOG_HALTED:' + logField);
    return parseLogFacts(gateLog, null);
  };
  const gateFacts = validSidecarFacts(logRef, gateContext) ?? scanBodyFacts();
  if (gateFacts.outcome === 'FAILED' || gateFacts.coverage.kind === 'residue') {
    fail('GATE_LOG_HALTED:' + logField);
  }

  mkdirSync(hAbs, { recursive: true });
  const objective = readFileSync(absPath(obj), 'utf8');
  const repairsDir = dirname(rAbs);
  const outdirAbs = resolveOutdir(raw, repairsDir);
  const outdirRel = relPath(outdirAbs).replace(/\/+$/, '');
  const per = envelope.units_per_batch;
  const batchesAbs = rAbs + '.batches.yaml';

  // Boundary-validated entries: unit_id/path/kind non-empty, items an array.
  // Extra entry keys pass through; status is stripped.
  const entries: Unit[] = raw.repairs as Unit[];
  for (const disposition of envelope.operator_dispositions) {
    process.stdout.write('OPERATOR_DISPOSITION:' + disposition.unit_id + ':' + disposition.judgment + '\n');
  }
  for (const entry of entries) {
    if (entry.producer === 'operator') {
      process.stdout.write('OPERATOR_DISPOSITION:' + jqRender(entry.unit_id) + ':' + jqRender(entry.judgment) + '\n');
    }
  }
  // Site-annotations dispatch contract (plan correction 9): the producer inputs
  // the gate handoff binds reach the site_annotations unit; envelope-authored keys win.
  const SITE_ANNOTATION_INPUT_KEYS: readonly string[] = [
    'writer_content_path',
    'composition_maps_path',
    'component_library_path',
    'bundle_path',
    'site_media_map_path',
    'design_system_path',
    'meta_mapping_path',
    'page_plan_path',
  ];
  const gateInputs: Record<string, unknown> = isRecord(gateHandoff.inputs) ? gateHandoff.inputs : {};
  const rawUnits: Unit[] = entries.filter((entry): boolean => entry.producer !== 'operator').map((e): Unit => {
    const unit: Unit = { ...e };
    unit.repair = { kind: e.kind, items: e.items };
    delete unit.kind;
    delete unit.items;
    delete unit.status;
    const op = outdirRel + '/' + jqRender(e.path);
    unit.path = op;
    unit.output_path = op;
    if (e.kind === 'site_annotations') {
      for (const key of SITE_ANNOTATION_INPUT_KEYS) {
        if (gateInputs[key] !== undefined && unit[key] === undefined) unit[key] = gateInputs[key];
      }
    }
    return unit;
  });

  // A gate can emit several findings for one unit (rendered_review carries one
  // per judgment, so a page can repeat as unit_id): the partition rule requires
  // unique membership, so coalesce same-unit entries into a single repair unit
  // whose items carry every finding. The merged unit keeps the first
  // occurrence's scalar fields; a same-unit entry whose repair kind differs
  // stays unmerged and keeps tripping the partition rule.
  const mergedByKey = new Map<string, Unit[]>();
  for (const u of rawUnits) {
    const key = jqRender(u.producer ?? '') + '\0' + jqRender(u.unit_id);
    const list = mergedByKey.get(key) ?? [];
    const kind = (u.repair as { kind?: unknown }).kind;
    const target = list.find((p) => (p.repair as { kind?: unknown }).kind === kind);
    if (target === undefined) {
      list.push(u);
    } else {
      ((target.repair as { items: unknown[] }).items).push(...((u.repair as { items: unknown[] }).items));
    }
    mergedByKey.set(key, list);
  }
  const units = [...mergedByKey.values()].flat();

  // Join source_paths from the verified phase's manifest.
  // The writing gate also accepts non-batch handoffs that name the writer
  // output directory, where write-content publishes its manifest. Every
  // other lane keeps the output-dir join: <output_path>/manifest.yaml is the
  // lane manifest for assembly. Only dev-extract-batch must not read it —
  // page assembly owns the project-root manifest after prep.
  let manifestAbs: string | null = null;
  const phaseHandoffInput = isRecord(gateHandoff.inputs) ? gateHandoff.inputs.phase_handoff_path : undefined;
  if (typeof phaseHandoffInput === 'string' && phaseHandoffInput !== '' && fileExists(absPath(phaseHandoffInput))) {
    const phaseHandoff = parseJsonFile<{ inputs?: unknown }>(absPath(phaseHandoffInput));
    if (isRecord(phaseHandoff.inputs)) {
      const { manifest_path, output_path } = phaseHandoff.inputs;
      if (typeof manifest_path === 'string' && manifest_path !== '') {
        manifestAbs = absPath(manifest_path);
      } else if (skill === 'write-batch' && typeof output_path === 'string' && output_path !== '') {
        manifestAbs = join(absPath(output_path), 'manifest.yaml');
      }
    }
  }
  if (manifestAbs === null && skill !== 'dev-extract-batch') {
    manifestAbs = outdirAbs + '/manifest.yaml';
  }
  const manifestById = new Map<string, Unit>();
  let manifestBinding: unknown;
  if (manifestAbs !== null && fileExists(manifestAbs)) {
    const laneManifest = loadYaml(manifestAbs);
    // Repair workers need the same binding signal create emits: the lane
    // manifest declares it, so the join carries it into repair inputs.
    manifestBinding = laneManifest.schema_recommendations_path;
    const manifestUnits = laneManifest.units;
    for (const mu of Array.isArray(manifestUnits) ? (manifestUnits as Unit[]) : []) {
      manifestById.set(jqRender(mu.unit_id), mu);
    }
  }
  for (const unit of units) {
    const row = manifestById.get(jqRender(unit.unit_id));
    if (row !== undefined && row.source_paths !== undefined && unit.source_paths === undefined) unit.source_paths = row.source_paths;
  }

  // Chunk in file order within each group; groups ordered by first appearance.
  const byGroup = new Map<unknown, Unit[]>();
  for (const u of units) {
    const g = groupKey(u);
    byGroup.set(g, [...(byGroup.get(g) ?? []), u]);
  }
  // Largest fitting prefix in stable order: extend a batch while the count is
  // under the cap and the candidate passes fitSlot; cut at the first non-fit
  // item or at the cap and continue from it. A first-in-batch item that fails
  // fit refuses unit-over-limit naming its unit_id.
  const fitFields: HandoffFields = {
    idPrefix: p,
    round: r,
    objective,
    logDirRel: relPath(lAbs),
    ...parentFields(absPath(parent)),
    skill,
    manifestRel: relPath(frozenAbs),
    assignmentsRel: relPath(batchesAbs),
    outdirRel,
    pool: workerPoolCapacity(skill),
    subject_identity: raw.subject_identity,
    schema_recommendations_path: manifestBinding,
  };
  if (units.length > 0) {
    const probe = probeFit(fitFields);
    if (probe.status === 'fail') {
      fail(refusalLine({ reason: probe.reason, skill, batch: 'shared', size: probe.size, pagesNeeded: probe.pagesNeeded }));
    }
  }
  const batches: { batch_id: number; items: Unit[] }[] = [];
  let nextBid = 1;
  for (const groupUnits of byGroup.values()) {
    let cur: Unit[] = [];
    for (const u of groupUnits) {
      if (cur.length >= per) {
        batches.push({ batch_id: nextBid++, items: cur });
        cur = [];
      }
      const res = fitSlot({ ...fitFields, batchId: nextBid, items: [...cur, u] });
      if (res.status === 'ok') {
        cur.push(u);
        continue;
      }
      if (cur.length === 0) {
        fail(refusalLine({ reason: res.reason, skill, batch: jqRender(nextBid), unit: res.unit, size: res.size, pagesNeeded: res.pagesNeeded }));
      }
      batches.push({ batch_id: nextBid++, items: cur });
      cur = [];
      const alone = fitSlot({ ...fitFields, batchId: nextBid, items: [u] });
      if (alone.status === 'fail') {
        fail(refusalLine({ reason: alone.reason, skill, batch: jqRender(nextBid), unit: alone.unit, size: alone.size, pagesNeeded: alone.pagesNeeded }));
      }
      cur.push(u);
    }
    if (cur.length > 0) batches.push({ batch_id: nextBid++, items: cur });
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
    ...parentFields(absPath(parent)),
    skill,
    manifestRel: relPath(frozenAbs),
    assignmentsRel: relPath(batchesAbs),
    outdirRel,
    pool: workerPoolCapacity(skill),
    subject_identity: raw.subject_identity,
    schema_recommendations_path: manifestBinding,
    afterStage: () => {
      const lines = ['batches:', ...batches.map((b) => '- batch_id: ' + jqRender(b.batch_id))];
      writeFileSync(batchesAbs, lines.join('\n') + '\n');
    },
  });
  return 0;
};

// reconcile: change a closed inventory in one deterministic step. All
// validations run before any write; the successor manifest+assignments stage
// beside the targets as <path>.reconcile-next, pass the same probeFit+fitSlot
// check fit() runs, transfer recorded outcomes, then rename over the
// published paths. Staged files are removed on refusal so nothing is left
// behind. Prints the added unit_ids then the surviving rewrite mark ids.
const reconcile = (args: string[]): number => {
  const usage = (): number => {
    process.stderr.write('usage: batch-lane.ts reconcile <manifest> <batch-assignments> --skill <worker> [--retire <id>[,<id>...]] [--add <spec>[,<spec>...]]\n');
    return 2;
  };
  const positional: string[] = [];
  const flags = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      if (flags.has(args[i]) || i + 1 >= args.length) return usage();
      flags.set(args[i], args[i + 1]);
      i++;
    } else {
      positional.push(args[i]);
    }
  }
  const list = (raw: string | undefined): string[] | null => {
    if (raw === undefined) return [];
    const ids = raw.split(',');
    if (ids.some((id) => id === '')) return null;
    return [...new Set(ids)];
  };
  const retireIds = list(flags.get('--retire'));
  const addArgs = list(flags.get('--add'));
  const skill = flags.get('--skill');
  if (positional.length !== 2 || retireIds === null || addArgs === null || skill === undefined ||
      (retireIds.length === 0 && addArgs.length === 0)) return usage();

  const mAbs = absPath(positional[0]);
  const aAbs = absPath(positional[1]);
  const manifest = loadYaml(mAbs);
  const assignments = loadYaml(aAbs);
  const units: Unit[] = Array.isArray(manifest.units) ? (manifest.units as Unit[]) : [];
  const byId = new Map<string, Unit>();
  for (const u of units) byId.set(jqRender(u.unit_id), u);

  const rewriteRaw: unknown = isRecord(manifest.rewrite) ? manifest.rewrite.unit_ids : undefined;
  const markIds: string[] = Array.isArray(rewriteRaw) && rewriteRaw.every((id) => typeof id === 'string')
    ? (rewriteRaw as string[])
    : [];
  const rewriteSet = new Set(markIds);

  // Validations: every refusal below exits 1 before a byte is staged.
  const unknownRetire = retireIds.filter((id) => !byId.has(id));
  if (unknownRetire.length > 0) fail('unmatched retire unit_ids: ' + unknownRetire.join(' '));
  const retired = new Set(retireIds);

  const addedSpecs = addArgs.map((arg) => {
    const spec = loadYaml(absPath(arg));
    if (!isRecord(spec) || typeof spec.unit_id !== 'string') {
      fail('reconcile add spec needs unit_id: ' + arg);
    }
    return { arg, spec, id: spec.unit_id };
  });
  const dupAdd = addedSpecs.map((s) => s.id).filter((id, i, ids) => ids.indexOf(id) !== i);
  if (dupAdd.length > 0) fail('duplicate add unit_ids: ' + [...new Set(dupAdd)].join(' '));
  const existingAdd = addedSpecs.filter((s) => byId.has(s.id)).map((s) => s.id);
  if (existingAdd.length > 0) fail('add unit_ids already in manifest: ' + existingAdd.join(' '));

  const retiredRoutes = new Set(
    [...retired].map((id) => jqRender((byId.get(id) ?? {}).route)),
  );
  for (const u of units) {
    const uid = jqRender(u.unit_id);
    if (retired.has(uid) || rewriteSet.has(uid) || !jqTruthy(u.spec_path)) continue;
    const spec = loadYaml(absPath(jqRender(u.spec_path)));
    const links = isRecord(spec.inputs) && Array.isArray(spec.inputs.internal_links)
      ? (spec.inputs.internal_links as Unit[])
      : [];
    for (const link of links) {
      const route = isRecord(link) ? jqRender(link.to_route) : 'null';
      if (retiredRoutes.has(route)) fail('RETAINED_LINKS_TO_RETIRED:' + uid + ':' + route);
    }
  }

  const newGen = nextInventoryGeneration(manifest);
  const cap = resolveUnitsPerBatch(manifest);
  const manifestDir = dirname(mAbs);
  const outdirRel = relPath(resolveOutdir(manifest, manifestDir)).replace(/\/+$/, '');

  // Successor assignments: drop retired ids, drop emptied rows, then append
  // per-group chunks of added units as '<prefix>-g<newGen>-<n>' rows.
  const rawBatches = Array.isArray(assignments.batches) ? (assignments.batches as unknown[]) : [];
  const keptBatches = rawBatches.filter(isRecord)
    .map((rec) => {
      const unitIds = (Array.isArray(rec.unit_ids) ? rec.unit_ids : []).filter((id) => !retired.has(jqRender(id)));
      const row: Unit = { ...rec, unit_ids: unitIds };
      if (rec.unit_count !== undefined) row.unit_count = unitIds.length;
      return row;
    })
    .filter((rec) => (rec.unit_ids as unknown[]).length > 0);
  const leadingNonDigit = (s: string): string => {
    const m = /^[^0-9]*/.exec(s);
    return m === null ? '' : m[0];
  };
  const sharedPrefix = keptBatches.length === 0 ? ''
    : keptBatches.map((b) => leadingNonDigit(jqRender(b.batch_id)))
      .reduce((p, c) => {
        let i = 0;
        while (i < p.length && p[i] === c[i]) i++;
        return p.slice(0, i);
      });
  const prefix = sharedPrefix === '' ? 'b' : sharedPrefix;

  const addGroups = new Map<unknown, { arg: string; spec: Unit; id: string }[]>();
  for (const s of addedSpecs) {
    const g = groupKey(s.spec);
    addGroups.set(g, [...(addGroups.get(g) ?? []), s]);
  }
  const newBatches: Unit[] = [];
  const addedRows: Unit[] = [];
  const specBatch = new Map<string, { batch_id: string; sequence: number }>();
  let n = 1;
  for (const groupUnits of addGroups.values()) {
    for (let i = 0; i < groupUnits.length; i += cap) {
      const chunk = groupUnits.slice(i, i + cap);
      const bid = prefix + '-g' + newGen + '-' + n;
      n++;
      const batchType = chunk[0].spec.batch_type;
      newBatches.push({
        batch_id: bid,
        unit_ids: chunk.map((s) => s.id),
        unit_count: chunk.length,
        ...(batchType !== undefined ? { batch_type: batchType } : {}),
      });
      chunk.forEach((s, seq) => {
        specBatch.set(s.id, { batch_id: bid, sequence: seq });
        const inputs = isRecord(s.spec.inputs) ? s.spec.inputs : {};
        addedRows.push({
          unit_id: s.id,
          unit_type: s.spec.unit_type,
          path: s.spec.output_relpath,
          route: s.spec.route,
          title: s.spec.title,
          spec_path: s.arg,
          source_paths: writerSourcePaths(inputs),
          batch_id: bid,
          batch_sequence: seq,
          status: 'pending',
          ...(s.spec.group !== undefined ? { group: s.spec.group } : {}),
          ...(batchType !== undefined ? { batch_type: batchType } : {}),
        });
      });
    }
  }

  const printedSet = [...new Set([...addedSpecs.map((s) => s.id), ...markIds.filter((id) => !retired.has(id))])];
  const rewriteMark = new Set(markIds.filter((id) => !retired.has(id)));

  const retained = units
    .filter((u) => !retired.has(jqRender(u.unit_id)))
    .map((u) => rewriteMark.has(jqRender(u.unit_id)) ? { ...u, status: 'pending' } : u);
  const nextUnits = [...retained, ...addedRows];

  const nextManifest: Unit = {
    ...manifest,
    units: nextUnits,
    inventory_generation: newGen,
    total_units: nextUnits.length,
    updated: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  };
  if (isRecord(nextManifest.batching)) {
    nextManifest.batching = { ...nextManifest.batching, total_batches: keptBatches.length + newBatches.length };
  }
  const rewriteOut: Unit = isRecord(manifest.rewrite) ? { ...manifest.rewrite } : {};
  rewriteOut.unit_ids = printedSet;
  if (printedSet.length === 0) delete rewriteOut.prep_run;
  nextManifest.rewrite = rewriteOut;

  const nextAssignments: Unit = { ...assignments, batches: [...keptBatches, ...newBatches] };
  if (isRecord(nextAssignments.config)) {
    nextAssignments.config = {
      ...nextAssignments.config,
      total_units: nextUnits.length,
      total_batches: keptBatches.length + newBatches.length,
    };
  }

  const stagedM = mAbs + '.reconcile-next';
  const stagedA = aAbs + '.reconcile-next';
  let published = false;
  try {
    writeFileSync(stagedM, yaml.dump(nextManifest));
    writeFileSync(stagedA, yaml.dump(nextAssignments));
    const { blueprint, subject_identity, emitted } = loadDeclaredBatches(stagedM, stagedA);
    if (blueprint === null) fail('reconcile: file has no top-level blueprint: key');
    const fields: HandoffFields = {
      idPrefix: 'reconcile',
      round: '1',
      objective: 'Produce every unit the handoff carries.\n',
      logDirRel: '/.spec/orchestrator/logs',
      mode: 'blueprint',
      phase: 'reconcile',
      skill,
      blueprint,
      manifestRel: relPath(mAbs),
      assignmentsRel: relPath(aAbs),
      outdirRel,
      pool: workerPoolCapacity(skill),
      subject_identity,
    };
    if (emitted.length > 0) {
      const probe = probeFit(fields);
      if (probe.status === 'fail') {
        fail(refusalLine({ reason: probe.reason, skill, batch: 'shared', size: probe.size, pagesNeeded: probe.pagesNeeded }));
      }
      for (const b of emitted) {
        const res = fitSlot({ ...fields, batchId: b.batch_id, items: b.items });
        if (res.status === 'fail') {
          fail(refusalLine({ reason: res.reason, skill, batch: jqRender(b.batch_id), unit: res.unit, size: res.size, pagesNeeded: res.pagesNeeded }));
        }
      }
    }
    transferInventory(mAbs, stagedM, rewriteSet);
    renameSync(stagedM, mAbs);
    renameSync(stagedA, aAbs);
    published = true;
  } finally {
    if (!published) {
      rmSync(stagedM, { force: true });
      rmSync(stagedA, { force: true });
    }
  }

  for (const s of addedSpecs) {
    const abs = absPath(s.arg);
    const spec = loadYaml(abs);
    spec.batch = specBatch.get(s.id);
    writeFileSync(abs, yaml.dump(spec));
  }
  for (const id of retired) {
    const u = byId.get(id);
    if (u === undefined) continue;
    if (jqTruthy(u.path)) {
      const page = absPath(outdirRel + '/' + jqRender(u.path));
      if (fileExists(page)) rmSync(page);
    }
    if (jqTruthy(u.spec_path)) {
      const sp = absPath(jqRender(u.spec_path));
      if (fileExists(sp)) rmSync(sp);
    }
  }
  for (const id of printedSet) process.stdout.write(id + '\n');
  return 0;
};

// Sync manifest unit statuses from the evaluator store: rewrite only status:
// per unit plus updated:. unitStatus keeps a recorded complete only while its
// revisions match disk, so a voided record degrades to pending on its own;
// status is never sourced from file presence. Never emits in_progress.
// --units re-evaluates only the listed rows; every other status: line is kept.
// Binding is by YAML node path, not line indent: only direct pairs of the root
// units items are patched, so a member unit_id inside members:/fidelity_source
// never steals its parent's record and any parse error refuses before a write.
const sync = (args: string[]): number => {
  if (args.length !== 1 && (args.length !== 3 || args[1] !== '--units')) {
    process.stderr.write('usage: batch-lane.ts sync <manifest> [--units <id>[,<id>...]]\n');
    return 2;
  }
  const mAbs = absPath(args[0]);
  const source = readFileSync(mAbs, 'utf8');
  const doc = parseDocument(source);
  if (doc.errors.length > 0) fail('cannot parse ' + mAbs + ': ' + doc.errors[0].message);
  const selected: Set<string> | null = args.length === 3 ? selectUnits(doc.toJS() as Unit, args[2].split(',')) : null;
  const manifestDir = dirname(mAbs);

  const updated = "'" + new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') + "'";
  const patches: { offset: number; end: number; text: string }[] = [];
  const counts = new Map<string, number>();
  if (isMap(doc.contents)) {
    for (const pair of doc.contents.items as Pair[]) {
      const key = isScalar(pair.key) ? pair.key.value : undefined;
      const updatedRange = isScalar(pair.value) ? pair.value.range : null;
      if (key === 'updated' && updatedRange) {
        patches.push({ offset: updatedRange[0], end: updatedRange[1], text: updated });
      }
      if (key !== 'units' || !isSeq(pair.value)) continue;
      for (const item of pair.value.items) {
        if (!isMap(item)) continue;
        let unitId: string | null = null;
        let statusText: string | null = null;
        let statusRange: readonly [number, number] | null = null;
        for (const unitPair of item.items as Pair[]) {
          const k = isScalar(unitPair.key) ? unitPair.key.value : undefined;
          if (k === 'unit_id' && isScalar(unitPair.value)) unitId = String(unitPair.value.value);
          const range = isScalar(unitPair.value) ? unitPair.value.range : null;
          if (k === 'status' && isScalar(unitPair.value) && range) {
            statusText = String(unitPair.value.value);
            statusRange = [range[0], range[1]];
          }
        }
        if (unitId === null || statusText === null || statusRange === null) continue;
        const status = selected === null || selected.has(unitId) ? unitStatus(manifestDir, { unit_id: unitId }) : statusText;
        if (status !== statusText) patches.push({ offset: statusRange[0], end: statusRange[1], text: status });
        counts.set(status, (counts.get(status) ?? 0) + 1);
      }
    }
  }
  let out = source;
  for (const patch of [...patches].sort((a, b) => b.offset - a.offset)) {
    out = out.slice(0, patch.offset) + patch.text + out.slice(patch.end);
  }
  if (out !== source) writeFileSync(mAbs, out);
  for (const [status, count] of [...counts.entries()].sort()) {
    process.stdout.write(count + ' ' + status + '\n');
  }
  return 0;
};

export function main(args: string[]): number {
  const [sub, ...rest] = args;
  try {
    if (sub === 'create') return create(rest);
    else if (sub === 'rewrite') return rewrite(rest);
    else if (sub === 'repair') return repair(rest);
    else if (sub === 'fit') return fit(rest);
    else if (sub === 'reconcile') return reconcile(rest);
    else if (sub === 'sync') return sync(rest);
    else {
      process.stderr.write('usage: batch-lane.ts <create|rewrite|repair|fit|reconcile|sync> ...\n');
      return 2;
    }
  } catch (err) {
    process.stderr.write((err instanceof Error ? err.message : String(err)) + '\n');
    return 1;
  }
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
