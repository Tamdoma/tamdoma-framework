// SATELLITE TRIAL LEDGER - turns one trial's evidence into run-ledger lines.
// Reads <captureDir>/pretool-<id>.json (every Skill call) and
// posttool-<id>.json (admitted calls only), the block ledger (one JSONL line
// per hook refusal) and the segment-guard log (one JSONL line per Skill call,
// in call order, carrying the phase at decision time). Attempts order by their
// call's first guard-log position; file age is not order. buildLedger links
// each attempt to the earlier refused/failed attempt it answers; countRounds
// counts repair rounds.

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { reviewEnvelopePath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { hashCanonicalContent } from '../../../hooks/infrastructure/hash-canonical';
import { matchHaltSignal } from '../../../hooks/infrastructure/halt-signal';
import { readJsonlLines, SEGMENT_PHASES } from './satellite-trial';

export interface Finding { unit_id: string; path: string; codes: string[] }
interface RequestScope { key: string; phase: string; output_dir: string; unit_paths: string[] }
export interface AttemptLinks { handoff_id: string | null; gate_handoff_id: string | null; repair_units: string[]; failed_units: string[]; findings: Finding[]; scope?: RequestScope }
export interface Attempt { tool_use_id: string; session: string; skill: string; phase: string | null; handoff_path: string | null; at: string; admitted: boolean; outcome: 'ok' | 'failed' | 'refused' | 'loader-stop' | 'cut-off'; rule: string | null; code: string | null; file: string | null; diagnostic: string | null; links: AttemptLinks }
export interface LedgerLine { skill: string; phase: string | null; session: string; attempt: string; tool_use_id: string; admitted: boolean; rule: string | null; code: string | null; file: string | null; diagnostic: string | null; retries: number; kind: 'dispatch' | 'loader-stop' | 'setup-stop' | 'trial-stop'; outcome: Attempt['outcome'] | null; cause: null; answers: string | null; findings: Finding[] }
export interface IncompleteEvidence { tool_use_id: string; reason: 'no-block-line' | 'multiple-block-lines' | 'no-guard-line' }

type Json = Record<string, unknown>;

interface Refusal { rule: string | null; code: string | null; file: string | null; diagnostic: string | null }

const GUARD_RULE = 'trial-segment-guard';
const GUARD_CODE = 'TRIAL_SEGMENT_CLOSED';

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

function parseJsonFile(file: string): Json {
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isRecord(parsed)) throw new Error('satellite-trial-ledger: ' + file + ' is not a JSON object');
  return parsed;
}

// A missing file has no lines; a malformed line throws naming file and line.
function readJsonl(file: string): Json[] {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').flatMap((text: string, i: number): Json[] => {
    if (text.trim() === '') return [];
    const fail = (why: string): never => { throw new Error('satellite-trial-ledger: ' + file + ':' + (i + 1) + ': ' + why); };
    const parsed: unknown = ((): unknown => {
      try { return JSON.parse(text); } catch (error) { return fail(error instanceof Error ? error.message : String(error)); }
    })();
    return isRecord(parsed) ? [parsed] : fail('line is not a JSON object');
  });
}

// Handoff paths are consumer repo paths, written /x/y or x/y; both land inside consumerRoot.
const inConsumer = (consumerRoot: string, repoPath: string): string => path.join(consumerRoot, repoPath);

// The one directory the gate run writes repairs.json into, in the order of
// gateRunDir (.claude/skills/_shared/scripts/gate-repairs.ts:237). For
// network-review-verify the canonical envelope dir leads the same rule rooted
// at consumerRoot; other phases keep the declared-output chain. (Local copy
// rather than a root parameter on the shared gateRunDir: that function
// resolves declared outputs through the detected repo root, not consumerRoot,
// and a root parameter would fork resolveRepoPathField's marker semantics for
// one consumer.)
function gateRunDirOf(consumerRoot: string, handoffId: string | null, handoff: Json): string | null {
  const outputs: Json = isRecord(handoff.outputs) ? handoff.outputs : {};
  const inputs: Json = isRecord(handoff.inputs) ? handoff.inputs : {};
  const reviewNetworkId: string | null = str(handoff.phase) === 'network-review-verify' ? str(inputs.network_id) : null;
  if (reviewNetworkId !== null) {
    return path.dirname(reviewEnvelopePath(path.join(consumerRoot, 'seo', 'satellite-network', reviewNetworkId)));
  }
  const runDir: string | null = str(outputs.run_dir) ?? str(outputs.report_dir);
  if (runDir !== null) return inConsumer(consumerRoot, runDir);
  const deliverableDir: string | null = str(outputs.deliverable_dir);
  if (deliverableDir !== null) return path.join(inConsumer(consumerRoot, deliverableDir), '_variant-review');
  const logPath: string | null = str(outputs.log_path);
  return logPath === null || handoffId === null ? null : path.join(path.dirname(inConsumer(consumerRoot, logPath)), handoffId);
}

// Repair handoffs (batch-lane.ts repair) carry work.items[].repair and point
// inputs.manifest_path at the repairs envelope holding gate_handoff_id. A gate
// handoff's failed units are its repairs.json entries in its gate run directory.
export function linksOf(consumerRoot: string, captureDir: string, handoff: Json | null): AttemptLinks {
  if (handoff === null) return { handoff_id: null, gate_handoff_id: null, repair_units: [], failed_units: [], findings: [] };
  const handoffId: string | null = str(handoff.id);
  const work: Json = isRecord(handoff.work) ? handoff.work : {};
  const items: Json[] = Array.isArray(work.items) ? work.items.filter(isRecord) : [];
  const repairUnits: string[] = items.filter((item: Json) => isRecord(item.repair)).map((item: Json) => str(item.unit_id)).filter((id: string | null): id is string => id !== null);
  const inputs: Json = isRecord(handoff.inputs) ? handoff.inputs : {};
  const manifestRel: string | null = str(inputs.manifest_path);
  const envelopeCopy: string | null = repairUnits.length > 0 && manifestRel !== null && handoffId !== null
    ? archivedCopyOf(inConsumer(consumerRoot, manifestRel), path.join(captureDir, 'gate-receipts', handoffId + '.envelope.json'), (): boolean => true)
    : null;
  const envelope: Json | null = envelopeCopy === null ? null : readJsonOrYaml(envelopeCopy);
  const outputs: Json = isRecord(handoff.outputs) ? handoff.outputs : {};
  const runDir: string | null = gateRunDirOf(consumerRoot, handoffId, handoff);
  const receipt: string | null = runDir === null || handoffId === null
    ? null
    : archivedCopyOf(path.join(runDir, 'repairs.json'), path.join(captureDir, 'gate-receipts', handoffId + '.repairs.json'), (doc: Json): boolean => str(doc.gate_handoff_id) === handoffId);
  const findings: Finding[] = receipt === null ? [] : findingsOf(receipt, parseJsonFile(receipt));
  const phase: string | null = str(handoff.phase);
  const outputDir: string | null = str(outputs.deliverable_dir);
  const scope: RequestScope | undefined = phase === null || outputDir === null ? undefined : {
    key: hashCanonicalContent(JSON.stringify({ skill: handoff.skill, phase, route: handoff.route ?? inputs.mode, inputs, work, outputs: { ...outputs, log_path: null, deliverable_dir: path.resolve(inConsumer(consumerRoot, outputDir)) } }), '.json'),
    phase,
    output_dir: path.resolve(inConsumer(consumerRoot, outputDir)),
    unit_paths: items.flatMap((item: Json): string[] => {
      const unitPath: string | null = str(item.path);
      return unitPath === null ? [] : [path.resolve(inConsumer(consumerRoot, unitPath))];
    }),
  };
  return {
    handoff_id: handoffId,
    gate_handoff_id: envelope === null ? null : str(envelope.gate_handoff_id),
    repair_units: repairUnits,
    failed_units: [...new Set(findings.map((f: Finding) => f.unit_id))],
    findings,
    ...(scope === undefined ? {} : { scope }),
  };
}

// Gate runs of one phase share one run dir and each rewrites repairs.json,
// which repair handoffs also name as their envelope, so the first copy that
// parses and passes keep is archived and never overwritten. A live file that
// does not parse yet (half written: empty or a YAML/JSON prefix) is archived on
// a later call. One YAML loader covers JSON and the YAML envelope form.
function archivedCopyOf(liveFile: string, archive: string, keep: (doc: Json) => boolean): string | null {
  if (fs.existsSync(archive)) return archive;
  if (!fs.existsSync(liveFile)) return null;
  const bytes: Buffer = fs.readFileSync(liveFile);
  const parsed: unknown = ((): unknown => {
    try {
      return yaml.load(bytes.toString('utf8'));
    } catch (error) {
      if (error instanceof yaml.YAMLException) return undefined;
      throw error;
    }
  })();
  if (parsed === undefined) return null;
  if (!isRecord(parsed)) throw new Error('satellite-trial-ledger: ' + liveFile + ' is not a mapping');
  if (!keep(parsed)) return null;
  fs.mkdirSync(path.dirname(archive), { recursive: true });
  fs.writeFileSync(archive, bytes);
  return archive;
}

// A gate's repairs.json entry (verify-network.ts) holds unit_id, path and
// items "<code>: <detail>"; codes are the item prefixes, in order, deduplicated.
function findingsOf(file: string, repairs: Json): Finding[] {
  const fail = (why: string): never => { throw new Error('satellite-trial-ledger: ' + file + ': ' + why); };
  const entries: unknown[] = Array.isArray(repairs.repairs) ? repairs.repairs : fail('repairs is not an array');
  return entries.map((entry: unknown, i: number): Finding => {
    if (!isRecord(entry)) return fail('repairs[' + i + '] is not an object');
    const unitId: string = str(entry.unit_id) ?? fail('repairs[' + i + '].unit_id is not a non-empty string');
    const unitPath: string = str(entry.path) ?? fail('repairs[' + i + '].path is not a non-empty string');
    const items: unknown[] = Array.isArray(entry.items) ? entry.items : fail('repairs[' + i + '].items is not an array');
    const codes: string[] = items.map((item: unknown, j: number): string => {
      const sep: number = typeof item === 'string' ? item.indexOf(': ') : -1;
      return sep > 0 ? (item as string).slice(0, sep) : fail('repairs[' + i + '].items[' + j + '] is not "<code>: <detail>"');
    });
    return { unit_id: unitId, path: unitPath, codes: [...new Set(codes)] };
  });
}

// The repairs envelope is YAML or JSON (repairs-envelope.ts reads it with
// js-yaml); JSON is valid YAML, so one loader covers both.
function readJsonOrYaml(file: string): Json {
  const parsed: unknown = yaml.load(fs.readFileSync(file, 'utf8'));
  if (!isRecord(parsed)) throw new Error('satellite-trial-ledger: ' + file + ' is not a mapping');
  return parsed;
}

// Admitted calls fail on a halted/failed step log or gate repairs to make.
function admittedOutcome(consumerRoot: string, handoff: Json | null, links: AttemptLinks): Pick<Attempt, 'outcome' | 'code' | 'file' | 'diagnostic'> {
  const ordinary: Pick<Attempt, 'outcome' | 'code' | 'file' | 'diagnostic'> = {
    outcome: links.failed_units.length > 0 ? 'failed' : 'ok', code: null, file: null, diagnostic: null,
  };
  const outputs: Json = handoff !== null && isRecord(handoff.outputs) ? handoff.outputs : {};
  const logRel: string | null = str(outputs.log_path);
  const logAbs: string | null = logRel === null ? null : inConsumer(consumerRoot, logRel);
  if (logAbs === null || !fs.existsSync(logAbs)) return ordinary;
  const log: string = fs.readFileSync(logAbs, 'utf8');
  const logFailed: boolean = matchHaltSignal(log) !== null || /^(?:status:\s*partial|result:\s*(?:FAILED|PARTIAL))\s*$/im.test(log);
  const loader: RegExpMatchArray | null = logFailed ? log.match(/\b(PROVIDERS_SCHEMA_INVALID|CHROME_PLAN_INVALID): ([^\r\n]+)/) : null;
  if (loader !== null) {
    const inputs: Json = handoff !== null && isRecord(handoff.inputs) ? handoff.inputs : {};
    const networkRoot: string | null = str(inputs.network_root);
    const providers: string | null = str(inputs.providers_path);
    const file: string | null = loader[1] === 'PROVIDERS_SCHEMA_INVALID'
      ? providers === null || networkRoot === null ? null : path.relative(inConsumer(consumerRoot, networkRoot), inConsumer(consumerRoot, providers))
      : loader[2].split(':', 1)[0] + '/03-ia/chrome-plan.json';
    if (file === null) throw new Error('satellite-trial-ledger: ' + logAbs + ': ' + loader[1] + ' lacks providers_path or network_root in its handoff');
    return { outcome: 'loader-stop', code: loader[1], file, diagnostic: loader[0] };
  }
  return { ...ordinary, outcome: logFailed ? 'failed' : ordinary.outcome };
}

export function collectAttempts(input: { consumerRoot: string; captureDir: string; blockLedgerPath: string; guardLogPath: string; sessionIds: string[]; interruptedSessionJsonl?: string }): { attempts: Attempt[]; incomplete: IncompleteEvidence[] } {
  const sessions: Set<string> = new Set(input.sessionIds);
  const blockLines: Json[] = readJsonl(input.blockLedgerPath);
  const guardLines: Json[] = readJsonl(input.guardLogPath);
  // First line per call: the guard appends one line per Skill call at the call,
  // so its position is the call order and capture mtime is never consulted.
  const guardIndex: Map<string, number> = new Map();
  guardLines.forEach((line: Json, i: number): void => {
    const id: unknown = line.tool_use_id;
    if (typeof id === 'string' && !guardIndex.has(id)) guardIndex.set(id, i);
  });
  const started: Json[] = input.interruptedSessionJsonl === undefined ? [] : readJsonlLines(input.interruptedSessionJsonl)
    .filter((line: Json) => line.type === 'system' && line.subtype === 'task_started');
  const captures = fs.readdirSync(input.captureDir)
    .filter((name: string) => /^pretool-.+\.json$/.test(name))
    .map((name: string) => {
      const file: string = path.join(input.captureDir, name);
      return { file, mtimeMs: fs.statSync(file).mtimeMs, raw: parseJsonFile(file) };
    })
    .filter((c) => {
      const toolInput: Json = isRecord(c.raw.tool_input) ? c.raw.tool_input : {};
      return sessions.has(String(c.raw.session_id)) && str(toolInput.skill) !== null;
    })
    // Guardless captures carry no call order: they sort after every guarded
    // call by file name for a deterministic placement and report no-guard-line.
    .map((c) => ({ ...c, guardPos: guardIndex.get(String(c.raw.tool_use_id)) }))
    .sort((a, b) =>
      a.guardPos === undefined
        ? b.guardPos === undefined ? (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) : 1
        : b.guardPos === undefined ? -1 : a.guardPos - b.guardPos);

  const incomplete: IncompleteEvidence[] = [];
  const attempts: Attempt[] = captures.map((c): Attempt => {
    const id: string = String(c.raw.tool_use_id);
    const session: string = String(c.raw.session_id);
    const toolInput: Json = c.raw.tool_input as Json;
    const handoffRel: string | null = str(toolInput.args);
    const handoffAbs: string | null = handoffRel === null ? null : inConsumer(input.consumerRoot, handoffRel.trim());
    const handoff: Json | null = handoffAbs !== null && fs.existsSync(handoffAbs) && fs.statSync(handoffAbs).isFile() ? parseJsonFile(handoffAbs) : null;
    const links: AttemptLinks = linksOf(input.consumerRoot, input.captureDir, handoff);
    const guardForCall: Json[] = guardLines.filter((g: Json) => g.tool_use_id === id);
    if (c.guardPos === undefined) incomplete.push({ tool_use_id: id, reason: 'no-guard-line' });
    const phase: string | null = guardForCall.length > 0 ? str(guardForCall[guardForCall.length - 1].phase) : null;
    const admitted: boolean = fs.existsSync(path.join(input.captureDir, 'posttool-' + id + '.json'));
    const base = { tool_use_id: id, session, skill: String(toolInput.skill), phase, handoff_path: handoffRel, at: new Date(c.mtimeMs).toISOString(), admitted, links };
    if (admitted) return { ...base, ...admittedOutcome(input.consumerRoot, handoff, links), rule: null };
    const sources: Refusal[] = [
      ...blockLines.filter((b: Json) => b.session === session && b.attempt === id)
        .map((b: Json): Refusal => ({ rule: str(b.rule), code: str(b.code), file: str(b.file), diagnostic: str(b.diagnostic) })),
      ...guardForCall.filter((g: Json) => g.decision === 'deny')
        .map((g: Json): Refusal => ({ rule: GUARD_RULE, code: GUARD_CODE, file: handoffRel, diagnostic: 'segment guard denied ' + String(toolInput.skill) + ' in phase ' + String(g.phase) })),
    ];
    if (sources.length === 0 && started.some((line: Json) => line.tool_use_id === id && line.session_id === session)) {
      return { ...base, admitted: true, outcome: 'cut-off', rule: null, code: null, file: null, diagnostic: null };
    }
    if (sources.length !== 1) incomplete.push({ tool_use_id: id, reason: sources.length === 0 ? 'no-block-line' : 'multiple-block-lines' });
    const refusal: Refusal = sources.length === 1 ? sources[0] : { rule: null, code: null, file: null, diagnostic: null };
    return { ...base, outcome: 'refused', ...refusal };
  });
  return { attempts, incomplete };
}

const failed = (outcome: Attempt['outcome'] | null): boolean => outcome === 'failed' || outcome === 'refused' || outcome === 'loader-stop';

function answersScope(b: Attempt, a: Attempt): boolean {
  const from: RequestScope | undefined = a.links.scope;
  const to: RequestScope | undefined = b.links.scope;
  return from !== undefined && to !== undefined && (
    from.key === to.key || (
      from.unit_paths.length === 0 && a.links.failed_units.length === 0 && b.phase === a.phase &&
      SEGMENT_PHASES.indexOf(to.phase) >= 0 && SEGMENT_PHASES.indexOf(to.phase) < SEGMENT_PHASES.indexOf(from.phase) &&
      to.unit_paths.length > 0 && to.unit_paths.every((unitPath: string) => unitPath.startsWith(from.output_dir + path.sep))
    )
  );
}

const answersAttempt = (b: Attempt, a: Attempt): boolean =>
  failed(a.outcome) && a.links.handoff_id !== null && (
    b.links.handoff_id === a.links.handoff_id ||
    (b.links.gate_handoff_id === a.links.handoff_id && b.links.repair_units.length > 0 &&
      b.links.repair_units.every((unit: string) => a.links.failed_units.includes(unit))) || answersScope(b, a)
  );

export function buildLedger(attempts: Attempt[], stop: { reason: 'time-limit' | 'no-result' | 'returned-before-segment-end'; at: string } | null): LedgerLine[] {
  const lines: LedgerLine[] = attempts.reduce((acc: LedgerLine[], b: Attempt, i: number): LedgerLine[] => {
    const answeredIndex: number = attempts.slice(0, i).findLastIndex((a: Attempt) => answersAttempt(b, a));
    const line: LedgerLine = {
      skill: b.skill, phase: b.phase, session: b.session, attempt: b.tool_use_id, tool_use_id: b.tool_use_id,
      admitted: b.admitted, rule: b.rule, code: b.code, file: b.file, diagnostic: b.diagnostic,
      retries: answeredIndex === -1 ? 0 : acc[answeredIndex].retries + 1,
      kind: b.outcome === 'loader-stop' ? 'loader-stop' : 'dispatch',
      outcome: b.outcome, cause: null,
      answers: answeredIndex === -1 ? null : attempts[answeredIndex].tool_use_id,
      findings: b.links.findings,
    };
    return [...acc, line];
  }, []);
  const unanswered: LedgerLine[] = lines.filter((l: LedgerLine) => failed(l.outcome) && !lines.some((o: LedgerLine) => o.answers === l.tool_use_id));
  if (stop === null) return lines;
  const source: Pick<LedgerLine, 'skill' | 'phase' | 'session'> = unanswered.at(-1) ?? lines.at(-1) ?? { skill: 'trial', phase: null, session: '' };
  return [...lines, {
    skill: source.skill, phase: source.phase, session: source.session,
    attempt: 'trial-stop', tool_use_id: 'trial-stop', admitted: false, rule: null, code: stop.reason,
    file: null, diagnostic: 'trial stopped at ' + stop.at + ' with ' + unanswered.length + ' unanswered attempt(s)',
    retries: 0, kind: 'trial-stop', outcome: null, cause: null, answers: null, findings: [],
  }];
}

export function countRounds(lines: LedgerLine[]): number {
  const answered: number = lines.filter((l: LedgerLine) =>
    (l.kind === 'dispatch' || l.kind === 'loader-stop') && failed(l.outcome) &&
    lines.some((o: LedgerLine) => o.answers === l.tool_use_id)).length;
  return answered + lines.filter((l: LedgerLine) => l.kind === 'trial-stop').length;
}

export function setupStopLine(input: { input: string; code: string; diagnostic: string }): LedgerLine {
  return {
    skill: 'trial-setup', phase: null, session: '', attempt: 'setup-stop', tool_use_id: 'setup-stop',
    admitted: false, rule: 'trial-setup', code: input.code, file: input.input, diagnostic: input.diagnostic,
    retries: 0, kind: 'setup-stop', outcome: null, cause: null, answers: null, findings: [],
  };
}
