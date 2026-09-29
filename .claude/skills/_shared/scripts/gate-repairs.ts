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
// Exit 0 prints WRITTEN <path> <unit-count> or HALT_NOOP with no write;
// exit 1 prints UNMAPPABLE_FINDING:<route>:<code>:<unit> or a gate-repairs:
// error on stderr; exit 2 is usage.
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROUTE_KINDS: Record<string, readonly string[]> = {
  'content-writing-verify': ['missing_sections', 'violations'],
  'content-quality-check': ['violations'],
  'content-verify': ['paragraphs', 'review', 'links', 'chrome'],
  'development-foundation-verify': ['missing_fields'],
  'development-render-verify': ['failing_checks'],
  'mockups-impeccable-audit': ['functional', 'distinctness'],
  'composition-maps-impeccable-audit': ['missing_slots'],
};

const VERDICTS = ['pass', 'fail', 'halt'] as const;
type Verdict = (typeof VERDICTS)[number];

type Unit = Record<string, unknown>;
type Finding = { unit_id: string; kind: string; items: string[]; path: string } & Unit;

interface Envelope {
  blueprint: unknown;
  output_dir: unknown;
  units_per_batch?: number;
  gate_handoff_id: string;
  repairs: Finding[];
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

  const list = findingsOf(findings);
  if (verdict === 'fail' && list.length === 0) fail('fail verdict with zero findings');

  const repairs: Finding[] = [];
  for (const [idx, raw] of list.entries()) {
    const f = isRecord(raw) ? raw : {};
    checkFinding(f, verdict === 'fail', idx);
    if (!kinds.includes(f.kind as string)) {
      throw new UnmappableFinding(route, f.kind as string, f.unit_id as string);
    }
    if (verdict === 'fail') repairs.push({ ...f } as Finding);
  }

  const envelope: Envelope = {
    blueprint: findings.blueprint,
    output_dir: findings.output_dir,
    ...(findings.units_per_batch !== undefined ? { units_per_batch: findings.units_per_batch as number } : {}),
    gate_handoff_id: gateHandoffId,
    repairs,
  };
  return envelope;
}

const emit = (args: string[]): void => {
  if (args.length !== 2) {
    process.stderr.write('usage: gate-repairs.ts emit <findings.json> <repairs.json>\n');
    process.exit(2);
  }
  const repo: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const absPath = (p: string): string =>
    p === repo || p.startsWith(repo + '/') ? p : p.startsWith('/') ? repo + '/' + p.slice(1) : repo + '/' + p;
  const findingsPath = absPath(args[0]);
  const outPath = absPath(args[1]);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(findingsPath, 'utf8'));
  } catch (err) {
    fail('cannot parse findings file: ' + args[0] + ': ' + (err instanceof Error ? err.message : String(err)));
  }
  const doc: Unit = isRecord(parsed) ? parsed : fail('findings file is not an object: ' + args[0]);

  const verdict = checkDoc(doc);
  if (verdict === 'halt') {
    process.stdout.write('HALT_NOOP\n');
    return;
  }

  const envelope = mapFindings(doc.route as string, doc);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(envelope, null, 2) + '\n');
  process.stdout.write('WRITTEN ' + outPath + ' ' + envelope.repairs.length + '\n');
};

const main = (): void => {
  const [sub, ...rest] = process.argv.slice(2);
  try {
    if (sub === 'emit') emit(rest);
    else {
      process.stderr.write('usage: gate-repairs.ts <emit> ...\n');
      process.exit(2);
    }
  } catch (err) {
    process.stderr.write((err instanceof Error ? err.message : String(err)) + '\n');
    process.exit(1);
  }
};

if (import.meta.main) main();
