// SATELLITE TRIAL - setup and launch pieces of the pilot-trials trial mode.
// The runner (run-satellite-live-replay.ts trial) builds the consumer, then
// uses these: an allowlist-only session env, the fixed orchestrator argv,
// snapshot restore with sha checks, a login check, one orchestrator launch
// with segment end, grace and wall limit, fork-child cost coverage and the
// trial receipt check. A TrialSetupStop names the input that stopped setup.

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export const ENV_ALLOWLIST: readonly string[] = ['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'LANG', 'LC_ALL', 'TERM', 'TMPDIR', 'XDG_RUNTIME_DIR'];

// Blueprint order of the trial segment; any phase outside it that is not
// before network-plan means the segment has been left.
export const SEGMENT_PHASES: readonly string[] = ['network-plan', 'content-prep', 'content-writing', 'content-finalize', 'content-review', 'content-verify'];
const PRE_SEGMENT_PHASES: readonly string[] = ['foundation-init', 'network-research'];

const ORCHESTRATOR_TOOLS = 'Bash,Read,Write,Edit,Glob,Grep,Skill,TaskStop,WebSearch,WebFetch';
const KILL_WAIT_MS = 10_000;
const LOGIN_TIMEOUT_MS = 120_000;

type Json = Record<string, unknown>;
type TokenUsage = Record<string, { inputTokens: number; outputTokens: number }>;

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

export class TrialSetupStop extends Error {
  input: string;
  code: string;
  constructor(input: string, code: string, diagnostic: string) {
    super(code + ' (' + input + '): ' + diagnostic);
    this.name = 'TrialSetupStop';
    this.input = input;
    this.code = code;
  }
}

export function trialEnv(base: Record<string, string | undefined>, o: { consumerRoot: string; trapLogPath: string }): Record<string, string> {
  const kept: [string, string][] = ENV_ALLOWLIST.flatMap((key: string): [string, string][] => {
    const value: string | undefined = base[key];
    return value === undefined ? [] : [[key, value]];
  });
  return {
    ...Object.fromEntries(kept),
    TAMDOMA_CAPTURE_HOOK_STDIN: '1',
    TAMDOMA_CAPTURE_DIR: path.join(o.consumerRoot, '.temp'),
    SATELLITE_REPLAY_TRAP_LOG: o.trapLogPath,
  };
}

export function orchestratorArgv(o: { sessionId: string; settingsPath: string; prompt: string }): string[] {
  return [
    'claude', '-p', '--output-format', 'stream-json', '--verbose', '--session-id', o.sessionId,
    '--model', 'claude-opus-5-5', '--effort', 'medium',
    '--setting-sources', 'project', '--strict-mcp-config',
    '--tools', ORCHESTRATOR_TOOLS,
    '--dangerously-skip-permissions', '--settings', o.settingsPath, o.prompt,
  ];
}

export function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

export function segmentLeft(phase: string): boolean {
  return !SEGMENT_PHASES.includes(phase) && !PRE_SEGMENT_PHASES.includes(phase);
}

// True once the workspace has moved past `phase` (a segment phase).
export function phaseCompleted(current: string, phase: string): boolean {
  return segmentLeft(current) || SEGMENT_PHASES.indexOf(current) > SEGMENT_PHASES.indexOf(phase);
}

// The phase line of a workspace state.md, or null while the file is absent
// or mid-rewrite (a torn read carries no phase line).
export function readStatePhase(statePath: string): string | null {
  if (!fs.existsSync(statePath)) return null;
  return /^phase:\s*(\S+)\s*$/m.exec(fs.readFileSync(statePath, 'utf8'))?.[1] ?? null;
}

interface SnapshotManifest { source_revision: string; recorded_at: string; research_session_id: string; files: { path: string; sha256: string }[] }

export function readSnapshotManifest(snapshotDir: string): SnapshotManifest {
  const file = path.join(snapshotDir, 'manifest.json');
  if (!fs.existsSync(file)) throw new TrialSetupStop('manifest.json', 'snapshot-missing', 'no snapshot manifest at ' + file);
  const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  const bad = (why: string): never => { throw new TrialSetupStop('manifest.json', 'snapshot-manifest-invalid', why + ' in ' + file); };
  if (!isRecord(raw)) return bad('not a JSON object');
  for (const key of ['source_revision', 'recorded_at', 'research_session_id']) {
    if (typeof raw[key] !== 'string') bad(key + ' is not a string');
  }
  if (!Array.isArray(raw.files) || raw.files.length === 0) return bad('files is not a non-empty array');
  const files = raw.files.map((entry: unknown): { path: string; sha256: string } => {
    if (!isRecord(entry) || typeof entry.path !== 'string' || typeof entry.sha256 !== 'string') return bad('a files entry lacks path or sha256');
    if (path.isAbsolute(entry.path) || entry.path.split('/').includes('..')) return bad('files entry ' + entry.path + ' leaves the consumer');
    return { path: entry.path, sha256: entry.sha256 };
  });
  return { source_revision: raw.source_revision as string, recorded_at: raw.recorded_at as string, research_session_id: raw.research_session_id as string, files };
}

export function restoreSnapshot(consumerRoot: string, snapshotDir: string): void {
  const manifest = readSnapshotManifest(snapshotDir);
  for (const entry of manifest.files) {
    const source = path.join(snapshotDir, 'files', entry.path);
    if (!fs.existsSync(source)) throw new TrialSetupStop(entry.path, 'snapshot-file-missing', 'manifest names ' + source + ' but it is absent');
    const actual = sha256File(source);
    if (actual !== entry.sha256) {
      throw new TrialSetupStop(entry.path, 'snapshot-sha-mismatch', source + ' has sha256 ' + actual + ', manifest says ' + entry.sha256);
    }
  }
  for (const entry of manifest.files) {
    const dest = path.join(consumerRoot, entry.path);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(snapshotDir, 'files', entry.path), dest);
  }
}

function resolveOnPath(command: string, env: Record<string, string>): string | null {
  return Bun.which(command, { PATH: env.PATH ?? '' });
}

export function checkLogin(consumerRoot: string, env: Record<string, string>): void {
  const bin = resolveOnPath('claude', env);
  if (bin === null) throw new TrialSetupStop('claude-login', 'claude-not-found', 'no claude executable on the trial PATH ' + String(env.PATH));
  const run = Bun.spawnSync([bin, '-p', '--model', 'claude-haiku-5-5', '--effort', 'low', '--output-format', 'json', 'Reply ok.'], {
    cwd: consumerRoot, env, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe', timeout: LOGIN_TIMEOUT_MS,
  });
  const stdout = run.stdout.toString();
  const stderr = run.stderr.toString();
  const detail = 'exit ' + String(run.exitCode) + ', stdout ' + stdout.slice(0, 500) + ', stderr ' + stderr.slice(0, 500);
  if (run.exitCode !== 0) throw new TrialSetupStop('claude-login', 'claude-login-failed', detail);
  const parsed: unknown = JSON.parse(stdout);
  if (!isRecord(parsed) || parsed.subtype !== 'success' || parsed.is_error === true) {
    throw new TrialSetupStop('claude-login', 'claude-login-failed', detail);
  }
}

export interface TrialEnd { end: 'returned' | 'grace-kill' | 'time-limit' | 'no-result'; result: Record<string, unknown> | null; wall_seconds: number; cost: { total_cost_usd: number | null; complete: boolean } }

// Grace starts only after the segment was left or the probe was decided, so a
// grace-kill is never a stop. A null final phase counts as not left.
export function trialStopReason(o: { end: TrialEnd['end']; finalPhase: string | null; probeDecided: boolean }): 'time-limit' | 'no-result' | 'returned-before-segment-end' | null {
  if (o.end === 'time-limit') return o.end;
  if (o.end === 'grace-kill' || (o.finalPhase !== null && segmentLeft(o.finalPhase)) || o.probeDecided) return null;
  return o.end === 'no-result' ? o.end : 'returned-before-segment-end';
}

// Complete JSONL lines only: a killed session can leave an unterminated tail.
export function readJsonlLines(file: string): Json[] {
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const complete = text.slice(0, text.lastIndexOf('\n') + 1);
  return complete.split('\n').flatMap((line: string, i: number): Json[] => {
    if (line.trim() === '') return [];
    const parsed: unknown = JSON.parse(line);
    if (!isRecord(parsed)) throw new Error('satellite-trial: ' + file + ':' + (i + 1) + ' is not a JSON object');
    return [parsed];
  });
}

function resultLine(sessionJsonl: string): Json | null {
  return readJsonlLines(sessionJsonl).filter((line: Json) => line.type === 'result').pop() ?? null;
}

export async function launchOrchestrator(o: { consumerRoot: string; evidenceDir: string; env: Record<string, string>; argv: string[]; statePath: string; limitMs: number; graceMs: number; pollMs: number; endWhen?: () => boolean; onPoll?: () => void }): Promise<TrialEnd> {
  const bin = resolveOnPath(o.argv[0], o.env);
  if (bin === null) throw new Error('satellite-trial: ' + o.argv[0] + ' not found on the trial PATH ' + String(o.env.PATH));
  const sessionJsonl = path.join(o.evidenceDir, 'session.jsonl');
  const started = Date.now();
  // stdout goes straight to the evidence file, so a killed session keeps its
  // partial transcript and no pipe reader can stall on a grandchild.
  const proc = Bun.spawn([bin, ...o.argv.slice(1)], {
    cwd: o.consumerRoot,
    env: o.env,
    stdin: Bun.file('/dev/null'),
    stdout: Bun.file(sessionJsonl),
    stderr: Bun.file(path.join(o.evidenceDir, 'session.stderr.log')),
    detached: true,
  });
  let exited = false;
  const exitedPromise: Promise<void> = proc.exited.then((): void => { exited = true; });

  const killGroup = async (): Promise<void> => {
    process.kill(-proc.pid, 'SIGTERM');
    await Promise.race([exitedPromise, Bun.sleep(KILL_WAIT_MS)]);
    try {
      process.kill(-proc.pid, 'SIGKILL');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error; // the group already ended
    }
    await exitedPromise;
  };

  const finish = (end: TrialEnd['end']): TrialEnd => {
    const result = end === 'grace-kill' || end === 'time-limit' ? null : resultLine(sessionJsonl);
    const finalEnd: TrialEnd['end'] = end === 'returned' && result === null ? 'no-result' : end;
    const total = result !== null && typeof result.total_cost_usd === 'number' ? result.total_cost_usd : null;
    return {
      end: finalEnd,
      result,
      wall_seconds: Math.round((Date.now() - started) / 1000),
      cost: { total_cost_usd: finalEnd === 'returned' ? total : null, complete: finalEnd === 'returned' && total !== null },
    };
  };

  // never leave a detached session running behind a failed check
  const guarded = async <T>(check: () => T): Promise<T> => {
    try {
      return check();
    } catch (error) {
      await killGroup();
      throw error;
    }
  };

  let graceDeadline: number | null = null;
  for (;;) {
    if (exited) return finish('returned');
    if (o.onPoll !== undefined) await guarded(o.onPoll);
    if (graceDeadline === null) {
      const phase = readStatePhase(o.statePath);
      const ended: boolean = await guarded((): boolean => (phase !== null && segmentLeft(phase)) || (o.endWhen !== undefined && o.endWhen()));
      if (ended) graceDeadline = Date.now() + o.graceMs;
    }
    if (graceDeadline !== null && Date.now() >= graceDeadline) {
      await killGroup();
      return finish('grace-kill');
    }
    if (graceDeadline === null && Date.now() - started >= o.limitMs) {
      await killGroup();
      return finish('time-limit');
    }
    await Promise.race([exitedPromise, Bun.sleep(o.pollMs)]);
  }
}

// Per-model token sums of assistant messages, one count per message id
// (stream-json and transcripts repeat a message once per content block).
export function assistantUsage(lines: Json[]): TokenUsage {
  const byId = new Map<string, { model: string; input: number; output: number }>();
  lines.forEach((line: Json, i: number) => {
    const message = line.message;
    if (line.type !== 'assistant' || !isRecord(message) || !isRecord(message.usage) || typeof message.model !== 'string') return;
    const id = typeof message.id === 'string' ? message.id : 'line-' + i;
    const input = typeof message.usage.input_tokens === 'number' ? message.usage.input_tokens : 0;
    const output = typeof message.usage.output_tokens === 'number' ? message.usage.output_tokens : 0;
    byId.set(id, { model: message.model, input, output });
  });
  return [...byId.values()].reduce((acc: TokenUsage, m) => {
    const prev = acc[m.model] ?? { inputTokens: 0, outputTokens: 0 };
    return { ...acc, [m.model]: { inputTokens: prev.inputTokens + m.input, outputTokens: prev.outputTokens + m.output } };
  }, {});
}

// The parent's result covers its fork children when, for every child model,
// its modelUsage holds the parent's own tokens plus the children's. Child
// cost is priced at the parent's per-model rate; it is never added to the
// parent total.
export function forkCostCoverage(o: { parentModelUsage: Record<string, { inputTokens: number; outputTokens: number; costUSD?: number }>; parentOwnUsage: Record<string, { inputTokens: number; outputTokens: number }>; childUsage: Record<string, { inputTokens: number; outputTokens: number }> }): { covers_fork_children: boolean; fork_children_usd: number | null } {
  const models = Object.keys(o.childUsage);
  const covers = models.every((model: string): boolean => {
    const parent = o.parentModelUsage[model];
    const own = o.parentOwnUsage[model] ?? { inputTokens: 0, outputTokens: 0 };
    const child = o.childUsage[model];
    return parent !== undefined && parent.inputTokens >= own.inputTokens + child.inputTokens && parent.outputTokens >= own.outputTokens + child.outputTokens;
  });
  const priced = models.map((model: string): number | null => {
    const parent = o.parentModelUsage[model];
    const tokens = parent === undefined ? 0 : parent.inputTokens + parent.outputTokens;
    if (parent === undefined || parent.costUSD === undefined || tokens === 0) return null;
    return (parent.costUSD / tokens) * (o.childUsage[model].inputTokens + o.childUsage[model].outputTokens);
  });
  return { covers_fork_children: covers, fork_children_usd: priced.includes(null) ? null : priced.reduce((sum: number, v) => sum + (v as number), 0) };
}

const RECEIPT_FIELDS: readonly string[] = [
  'runner_revision', 'consumer_revision', 'kind', 'case', 'snapshot_manifest_sha256', 'frozen_input_set', 'settings_identity', 'prompt_sha256',
  'limit_minutes', 'started_at', 'ended_at', 'wall_seconds', 'end', 'rounds', 'log_read_calls', 'incomplete_evidence', 'cost', 'probe',
];
const NULLABLE_FIELDS: readonly string[] = ['case', 'probe'];
const COST_FIELDS: readonly string[] = ['total_cost_usd', 'complete', 'covers_fork_children'];

export function checkTrialReceipt(receipt: Record<string, unknown>): string[] {
  const missing = RECEIPT_FIELDS.filter((key: string) => !(key in receipt) || receipt[key] === undefined || (receipt[key] === null && !NULLABLE_FIELDS.includes(key)));
  const cost = receipt.cost;
  const costMissing = isRecord(cost) ? COST_FIELDS.filter((key: string) => !(key in cost) || cost[key] === undefined).map((key: string) => 'cost.' + key) : [];
  return [...missing, ...costMissing];
}
