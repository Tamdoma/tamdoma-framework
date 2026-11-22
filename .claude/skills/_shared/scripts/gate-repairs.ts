#!/usr/bin/env bun
// Findings-to-envelope adapter: every repairs_with gate records a findings JSON
// then runs emit to write the repairs envelope batch-lane repair consumes.
// Route table keys are the blueprint phase names (handoff.phase); kinds are the
// repair kinds each route's batch worker accepts. Write rules are fail closed:
// pass writes repairs: [], fail writes exactly the mapped units, halt leaves
// any prior file untouched, an unmappable kind blocks with no file.
//
// Usage:
//   gate-repairs.ts emit <findings.json> <repairs.json>
//   gate-repairs.ts run-dir <gate-handoff.json>
//   gate-repairs.ts write-findings <gate-handoff.json> < findings.json
// run-dir resolves the handoff's effective blueprint phase and prints the
// resolved run directory only when the phase declares repairs_with; a
// non-repairs phase prints NOT_REPAIRS_GATE, still exit 0.
// Exit 0 prints WRITTEN <path> <unit-count>, HALT_NOOP with no write,
// NOT_REPAIRS_GATE, or the resolved run directory; exit 1 prints
// UNMAPPABLE_FINDING:<route>:<code>:<unit> or a gate-repairs: error on
// stderr (including any unresolved phase); exit 2 is usage.
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { repoRoot, resolveInRepo, resolveRepoPathField } from '../libraries/repo-paths/index';
import { resolveHandoffPhaseDetailed, resolveWalkRepairsPhaseMatch, walkSlotRefusal } from '../../../hooks/infrastructure/handoff-route';
import { readEffectivePhaseSnapshot } from '../../../hooks/infrastructure/phase-actor';

const ROUTE_KINDS: Record<string, readonly string[]> = {
  'content-writing-verify': ['missing_sections', 'violations'],
  'content-verify': ['paragraphs', 'review', 'links', 'chrome', 'display', 'cross_site_copy_review'],
  'development-foundation-verify': ['missing_fields'],
  'development-foundation-data-verify': ['missing_fields'],
  'development-foundation-component-verify': ['component'],
  'development-render-verify': ['failing_checks', 'rendered_review'],
  'mockups-impeccable-audit': ['functional', 'distinctness'],
  'composition-maps-impeccable-audit': ['missing_slots'],
};

const VERDICTS = ['pass', 'fail', 'halt'] as const;
type Verdict = (typeof VERDICTS)[number];

// Repair owner per finding kind for the split foundation checks: the skill
// (and dispatch route, null for batch-lane skills) that may repair it.
// context-build.ts refuses cross-owner repair dispatches against this table.
export const REPAIR_OWNERS: Record<string, { skill: string; route: string | null }> = {
  missing_fields: { skill: 'dev-extract-batch', route: null },
  component: { skill: 'dev-build-astro', route: 'apply-change' },
  design: { skill: 'design-satellite-homepage', route: 'default' },
};

// The page-repair kinds share one procedure file the context builder injects
// once per batch that carries any of them; the other kinds' docs stand alone.
export const PAGE_REPAIR_KINDS: ReadonlySet<string> = new Set(['paragraphs', 'links', 'review']);

type Unit = Record<string, unknown>;
type Finding = { unit_id: string; kind: string; items: string[]; path: string } & Unit;

interface Envelope {
  blueprint: unknown;
  output_dir: unknown;
  units_per_batch?: number;
  gate_handoff_id: string;
  phase?: string;
  scope?: string | null;
  artifact_revision?: string | null;
  repairs: Finding[];
  operator_dispositions?: Finding[];
}

export interface GateHandoffLike {
  id: string;
  mode?: string;
  blueprint?: string;
  skill?: string;
  phase?: string;
  scope?: string;
  route?: string;
  outputs?: Record<string, unknown>;
  inputs?: Record<string, unknown>;
}

export class UnmappableFinding extends Error {
  constructor(
    readonly route: string,
    readonly code: string,
    readonly unit_id: string,
  ) {
    super('UNMAPPABLE_FINDING:' + route + ':' + code + ':' + unit_id);
    this.name = 'UnmappableFinding';
  }
}

const isRecord = (v: unknown): v is Unit => typeof v === 'object' && v !== null && !Array.isArray(v);

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v !== '';
const strField = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

const fail = (msg: string): never => {
  throw new Error('gate-repairs: ' + msg);
};

// Document-level validation shared by emit (which needs the verdict before
// deciding to write) and mapFindings.
const checkDoc = (doc: Unit): Verdict => {
  const route = nonEmpty(doc.route) ? doc.route : fail('missing route');
  if (!(route in ROUTE_KINDS)) fail('unknown route: ' + route);
  return nonEmpty(doc.verdict) && VERDICTS.includes(doc.verdict as Verdict)
    ? (doc.verdict as Verdict)
    : fail('invalid verdict: ' + JSON.stringify(doc.verdict));
};

const findingsOf = (doc: Unit): Unit[] => {
  if (doc.findings === undefined || doc.findings === null) return [];
  if (!Array.isArray(doc.findings)) fail('findings is not an array');
  return doc.findings as Unit[];
};

// Route-required per-finding keys: unit_id, kind and path are non-empty strings
// on every verdict; items is a non-empty string array on fail only.
const checkFinding = (f: Unit, requireItems: boolean, idx: number): void => {
  const where = 'finding[' + idx + ']';
  if (!nonEmpty(f.unit_id)) fail(where + ' missing unit_id');
  if (!nonEmpty(f.kind)) fail(where + ' missing kind');
  if (!nonEmpty(f.path)) fail(where + ' missing path');
  if (!requireItems) return;
  if (!Array.isArray(f.items) || f.items.length === 0 || !f.items.every((i: unknown) => typeof i === 'string')) {
    fail(where + ' items must be a non-empty string array: ' + f.unit_id);
  }
};

// Pure: returns the repairs envelope or throws UnmappableFinding {route, code,
// unit_id}. output_dir and units_per_batch pass through verbatim. Verdict
// 'halt' produces no envelope: emit resolves it before calling this.
export function mapFindings(route: string, findings: Unit): Envelope {
  const kinds = ROUTE_KINDS[route];
  if (kinds === undefined) fail('unknown route: ' + route);
  const gateHandoffId = nonEmpty(findings.gate_handoff_id)
    ? findings.gate_handoff_id
    : fail('missing gate_handoff_id');
  const verdict = checkDoc(findings);
  if (findings.route !== route) fail('route mismatch: findings says ' + JSON.stringify(findings.route));
  if (!nonEmpty(findings.blueprint)) fail('missing blueprint');
  if (typeof findings.output_dir !== 'string') fail('output_dir must be a string');
  if (findings.units_per_batch !== undefined && typeof findings.units_per_batch !== 'number') {
    fail('units_per_batch must be a number');
  }
  if (verdict === 'halt') fail('halt verdict produces no envelope: emit resolves it before mapping');
  // Optional receipt fields pass through verbatim when present: phase must
  // equal route, scope and artifact_revision are strings or null.
  if (findings.phase !== undefined && findings.phase !== route) {
    fail('phase mismatch: ' + JSON.stringify(findings.phase));
  }
  if (findings.scope !== undefined && findings.scope !== null && typeof findings.scope !== 'string') {
    fail('scope must be a string or null');
  }
  if (findings.artifact_revision !== undefined && findings.artifact_revision !== null && typeof findings.artifact_revision !== 'string') {
    fail('artifact_revision must be a string or null');
  }

  const list = findingsOf(findings);
  if (verdict === 'fail' && list.length === 0) fail('fail verdict with zero findings');

  const repairs: Finding[] = [];
  const operatorDispositions: Finding[] = [];
  for (const [idx, raw] of list.entries()) {
    const f = isRecord(raw) ? raw : {};
    const disposition: boolean = f.producer === 'operator' && (
      (route === 'development-render-verify' && f.kind === 'rendered_review') ||
      (route === 'content-verify' && f.kind === 'cross_site_copy_review'));
    checkFinding(f, verdict === 'fail' || disposition, idx);
    if (!kinds.includes(f.kind as string)) {
      throw new UnmappableFinding(route, f.kind as string, f.unit_id as string);
    }
    if (disposition) operatorDispositions.push({ ...f } as Finding);
    else if (verdict === 'fail') repairs.push({ ...f } as Finding);
  }

  const envelope: Envelope = {
    blueprint: findings.blueprint,
    output_dir: findings.output_dir,
    ...(findings.units_per_batch !== undefined ? { units_per_batch: findings.units_per_batch as number } : {}),
    gate_handoff_id: gateHandoffId,
    ...(findings.phase !== undefined ? { phase: route } : {}),
    ...(findings.scope !== undefined ? { scope: findings.scope as string | null } : {}),
    ...(findings.artifact_revision !== undefined ? { artifact_revision: findings.artifact_revision as string | null } : {}),
    repairs,
    ...(operatorDispositions.length > 0 ? { operator_dispositions: operatorDispositions } : {}),
  };
  return envelope;
}

const HANDOFF_ID_RE = /^[A-Za-z0-9._-]+$/;

const gateHandoffIdOf = (handoff: GateHandoffLike): string =>
  typeof handoff.id === 'string' && HANDOFF_ID_RE.test(handoff.id)
    ? handoff.id
    : fail('invalid gate handoff id: ' + JSON.stringify(handoff.id));

// Ordered candidate dirs a gate run's repairs.json may live in, mirroring
// advance-phase repairsFileCandidates with the log-dir candidate suffixed by
// the handoff id. Readers scan this list in order; run-dir prints [0].
export function gateReceiptDirs(
  handoff: GateHandoffLike,
  phaseOutputs?: Record<string, unknown> | null,
): string[] {
  const id = gateHandoffIdOf(handoff);
  const candidates: string[] = [];
  const pushDir = (dir: string | null): void => {
    if (dir !== null && !candidates.includes(dir)) {
      candidates.push(dir);
    }
  };
  // The rendered-review envelope lives at
  // <repo>/seo/satellite-network/<network_id>/08-review/repairs.json; that
  // canonical path is owned by reviewEnvelopePath in
  // workspaces/seo/satellite-network/lib/network-paths.ts. This file cannot
  // import that library: gate-repairs sits in the inject-context module
  // graph, which runs against private copies that carry .claude/skills and
  // .claude/hooks only, with no workspaces tree. The receipt dir is resolved
  // here from the same segments reviewEnvelopePath joins.
  const verifyNetworkId =
    handoff.phase === 'network-review-verify' && isRecord(handoff.inputs)
      ? strField(handoff.inputs.network_id)
      : null;
  pushDir(
    verifyNetworkId === null
      ? null
      : resolveInRepo('seo', 'satellite-network', verifyNetworkId, '08-review'),
  );
  const outputs: Record<string, unknown> = handoff.outputs ?? {};
  const reportDir = strField(outputs.report_dir);
  pushDir(reportDir === null ? null : resolveRepoPathField(reportDir));
  const runDirField = strField(outputs.run_dir);
  pushDir(runDirField === null ? null : resolveRepoPathField(runDirField));
  const upstream: Record<string, unknown> | null = phaseOutputs !== undefined
    ? phaseOutputs
    : ((): Record<string, unknown> | null => {
        const phaseHandoffPath = handoff.inputs?.phase_handoff_path;
        if (typeof phaseHandoffPath !== 'string') return null;
        try {
          const parsed: unknown = JSON.parse(readFileSync(resolveRepoPathField(phaseHandoffPath), 'utf8'));
          const out: unknown = isRecord(parsed) ? parsed.outputs : null;
          return isRecord(out) ? out : null;
        } catch {
          return null;
        }
      })();
  const variantBase = upstream === null
    ? null
    : (strField(upstream.variants_dir) ?? strField(upstream.deliverable_dir));
  pushDir(variantBase === null ? null : join(resolveRepoPathField(variantBase), '_variant-review'));
  const deliverableField = strField(outputs.deliverable_dir);
  const deliverableDir = deliverableField === null ? null : resolveRepoPathField(deliverableField);
  pushDir(deliverableDir === null ? null : join(deliverableDir, '_variant-review'));
  if (deliverableDir !== null && typeof handoff.phase === 'string' && existsSync(deliverableDir)) {
    const minted = readdirSync(deliverableDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(handoff.phase + '-'))
      .map((entry) => entry.name)
      .sort()
      .reverse();
    for (const dir of minted) {
      pushDir(join(deliverableDir, dir));
    }
  }
  pushDir(deliverableDir);
  const logPath = strField(outputs.log_path);
  pushDir(logPath === null ? null : join(dirname(resolveRepoPathField(logPath)), id));
  return candidates;
}

// The one directory this gate run writes findings.json and repairs.json into:
// run_dir, else report_dir, else <deliverable_dir>/_variant-review, else
// dirname(log_path)/<id>. No filesystem I/O beyond path resolution.
export function gateRunDir(handoff: GateHandoffLike): string {
  const id = gateHandoffIdOf(handoff);
  const outputs: Record<string, unknown> = handoff.outputs ?? {};
  const runDirField = strField(outputs.run_dir);
  if (runDirField !== null) return resolveRepoPathField(runDirField);
  const reportDir = strField(outputs.report_dir);
  if (reportDir !== null) return resolveRepoPathField(reportDir);
  const deliverableField = strField(outputs.deliverable_dir);
  if (deliverableField !== null) return join(resolveRepoPathField(deliverableField), '_variant-review');
  const logPath = strField(outputs.log_path);
  return logPath === null
    ? fail('gate handoff declares no usable output directory')
    : join(dirname(resolveRepoPathField(logPath)), id);
}

const emit = (args: string[]): number => {
  if (args.length !== 2) {
    process.stderr.write('usage: gate-repairs.ts emit <findings.json> <repairs.json>\n');
    return 2;
  }
  return emitRepairs(args[0], args[1]);
};

export function emitRepairs(findingsArg: string, repairsArg: string): number {
  const repo: string = repoRoot();
  const absPath = (p: string): string =>
    p === repo || p.startsWith(repo + '/') ? p : p.startsWith('/') ? repo + '/' + p.slice(1) : repo + '/' + p;
  const findingsPath = absPath(findingsArg);
  const outPath = absPath(repairsArg);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(findingsPath, 'utf8'));
  } catch (err) {
    fail('cannot parse findings file: ' + findingsArg + ': ' + (err instanceof Error ? err.message : String(err)));
  }
  const doc: Unit = isRecord(parsed) ? parsed : fail('findings file is not an object: ' + findingsArg);

  const verdict = checkDoc(doc);
  if (verdict === 'halt') {
    process.stdout.write('HALT_NOOP\n');
    return 0;
  }

  const envelope = mapFindings(doc.route as string, doc);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(envelope, null, 2) + '\n');
  process.stdout.write('WRITTEN ' + outPath + ' ' + envelope.repairs.length + '\n');
  return 0;
}

const readGateHandoff = (file: string): GateHandoffLike => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(resolveRepoPathField(file), 'utf8'));
  } catch (err) {
    fail('cannot parse gate handoff file: ' + file + ': ' + (err instanceof Error ? err.message : String(err)));
  }
  return isRecord(parsed)
    ? (parsed as unknown as GateHandoffLike)
    : fail('gate handoff file is not an object: ' + file);
};

const runDir = (args: string[]): number => {
  if (args.length !== 1) {
    process.stderr.write('usage: gate-repairs.ts run-dir <gate-handoff.json>\n');
    return 2;
  }
  const handoff = readGateHandoff(args[0]);
  gateHandoffIdOf(handoff);
  const resolution = resolveHandoffPhaseDetailed(handoff, handoff.skill);
  if (resolution.status !== 'resolved' && handoff.mode !== 'blueprint') {
    // Walk-gate carry (#816): a direct walk handoff is judged by the same
    // lookup draft used — earlier match: name the phase it must carry;
    // current-or-later: the shared slot refusal; none: not a repairs gate.
    const match = resolveWalkRepairsPhaseMatch(
      { skill: handoff.skill, route: handoff.route },
      readEffectivePhaseSnapshot()
    );
    if (match.status === 'earlier') {
      fail(`walk handoff matches earlier repairs phase "${match.phase.name}"; carry mode "blueprint" with phase "${match.phase.name}"`);
    }
    if (match.status === 'current-or-later') {
      fail(walkSlotRefusal(match.phase));
    }
    process.stdout.write('NOT_REPAIRS_GATE\n');
    return 0;
  }
  const repairsGate = resolution.status === 'resolved'
    ? resolution.phase.repairs_with !== undefined
    : fail(resolution.reason);
  if (!repairsGate) {
    process.stdout.write('NOT_REPAIRS_GATE\n');
    return 0;
  }
  process.stdout.write(gateRunDir(handoff) + '\n');
  return 0;
};

const writeFindings = (args: string[]): number => {
  if (args.length !== 1) {
    process.stderr.write('usage: gate-repairs.ts write-findings <gate-handoff.json> < findings.json\n');
    return 2;
  }
  const directory: string = gateRunDir(readGateHandoff(args[0]));
  const parsed: unknown = JSON.parse(readFileSync(0, 'utf8'));
  const document: Unit = isRecord(parsed) ? parsed : fail('findings input is not an object');
  if (checkDoc(document) === 'halt') {
    process.stdout.write('HALT_NOOP\n');
    return 0;
  }
  const findingsPath: string = join(directory, 'findings.json');
  mkdirSync(directory, { recursive: true });
  writeFileSync(findingsPath, JSON.stringify(document, null, 2) + '\n');
  process.stdout.write('WRITTEN ' + findingsPath + '\n');
  return 0;
};

export function main(args: string[]): number {
  const [sub, ...rest] = args;
  try {
    if (sub === 'emit') return emit(rest);
    else if (sub === 'run-dir') return runDir(rest);
    else if (sub === 'write-findings') return writeFindings(rest);
    else {
      process.stderr.write('usage: gate-repairs.ts <emit|run-dir|write-findings> ...\n');
      return 2;
    }
  } catch (err) {
    process.stderr.write((err instanceof Error ? err.message : String(err)) + '\n');
    return 1;
  }
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
