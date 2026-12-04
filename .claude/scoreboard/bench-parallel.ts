/**
 * BENCH PARALLEL - job (c) of the step bench: the side-by-side check, the
 * fanout measure, the committed prep input's shape check, and the run-trial
 * driver. run-trial mirrors the capture lane: build a replay consumer, copy
 * the committed pre-dispatch input into it, run the content-writing preflight,
 * launch one parent session dispatching meta-batch-slot-6/7/8 in one message,
 * then read each dispatched child's transcript for the overlap proof and the
 * fanout figure. stdout carries exactly one JSON object line with the result;
 * everything diagnostic goes to stderr.
 *
 * Usage:
 *   bun .claude/scoreboard/bench-parallel.ts run-trial --evidence-root <dir> --max-budget-usd <n>
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';

import { launchSkillSession } from '../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../workflow/scripts/lib/satellite-replay-consumer';
import {
  fail,
  spawnBun,
  writeSpecRoots,
  writeWorkspaceState,
  seedHookState,
  PARENT,
  type CaptureTarget,
} from '../workflow/scripts/lib/phase-capture';
import {
  applySessionEnv,
  finishEvidenceRun,
  mergeAvailableModels,
} from '../hooks/tests/fixtures/client-voice-spine/scripts/capture-shared';

export interface AgentWindow {
  agent: string;
  firstAssistantTs: string;
  lastAssistantTs: string;
}

// ---------------------------------------------------------------------------
// Side-by-side check: the three agents truly overlap when the latest first
// assistant row still precedes the earliest last assistant row. Failures name
// every agent whose first row begins at or after that earliest last.
// ---------------------------------------------------------------------------

export function checkSideBySide(windows: AgentWindow[]): { pass: boolean; failures: string[] } {
  if (windows.length === 0) return { pass: false, failures: ['no agent windows'] };
  const maxFirst = Math.max(...windows.map((w) => Date.parse(w.firstAssistantTs)));
  const minLast = Math.min(...windows.map((w) => Date.parse(w.lastAssistantTs)));
  if (maxFirst < minLast) return { pass: true, failures: [] };
  const failures = windows
    .filter((w) => Date.parse(w.firstAssistantTs) >= minLast)
    .map(
      (w) =>
        'agent ' + w.agent + ' first assistant row ' + w.firstAssistantTs +
        ' starts at or after the earliest last assistant row ' + new Date(minLast).toISOString() +
        ': the agents serialized',
    );
  return { pass: false, failures };
}

// Summed per-agent assistant time over wall time.
export function computeFanout(windows: AgentWindow[], wallMs: number): number {
  const summed = windows.reduce((total, w) => total + (Date.parse(w.lastAssistantTs) - Date.parse(w.firstAssistantTs)), 0);
  return summed / wallMs;
}

// ---------------------------------------------------------------------------
// Prep input shape check (criterion 4): the committed tree is exactly the
// pre-dispatch state the capture lane's prep would publish, and nothing more.
// ---------------------------------------------------------------------------

type Yaml = Record<string, unknown>;

const PREP_SPEC = path.join('spec', 'workspaces', 'website');
const HANDOFFS_DIR = path.join(PREP_SPEC, 'orchestrator', 'handoffs');
const UNIT_SPECS_DIR = path.join(PREP_SPEC, 'context', 'writing', 'hollow-brook', 'unit-specs');
const PAGES_DIR = path.join(PREP_SPEC, 'deliverables', 'writing', 'pages', 'hollow-brook');

const isRecord = (v: unknown): v is Yaml => typeof v === 'object' && v !== null && !Array.isArray(v);

function readYaml(file: string): Yaml {
  return (yaml.load(fs.readFileSync(file, 'utf8')) ?? {}) as Yaml;
}

// Consumer-convention '/.spec/...' and '/.temp/...' paths map onto the input
// tree's spec/ and temp/ folders; anything else maps under the input root.
function inputPath(root: string, consumerPath: string): string {
  if (consumerPath.startsWith('/.spec/')) return path.join(root, 'spec', consumerPath.slice('/.spec/'.length));
  if (consumerPath.startsWith('/.temp/')) return path.join(root, 'temp', consumerPath.slice('/.temp/'.length));
  return path.join(root, consumerPath.replace(/^\/+/, ''));
}

function* walkFiles(dir: string): Generator<string> {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walkFiles(p);
    else if (entry.isFile()) yield p;
  }
}

export function checkPrepInputShape(root: string): { ok: boolean; failures: string[] } {
  const failures: string[] = [];
  const need = (rel: string, what: string): string | null => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      failures.push('missing ' + what + ': ' + rel);
      return null;
    }
    return abs;
  };

  // Presence: state, config, business voice, writer objective.
  need(path.join(PREP_SPEC, 'orchestrator', 'state.md'), 'workspace state.md');
  need(path.join('spec', 'config.md'), 'spec config.md');
  need(path.join('spec', 'shared', 'business', 'brand', 'voice.md'), 'business brand/voice.md');
  need(path.join('temp', 'website-inputs', 'writer-objective.md'), 'writer-objective.md');

  // Manifest: exactly the surviving units.
  const manifestPath = need(path.join(PAGES_DIR, 'manifest.yaml'), 'manifest.yaml');
  const manifest: Yaml = manifestPath !== null ? readYaml(manifestPath) : {};
  const manifestUnits: Yaml[] = Array.isArray(manifest.units) ? (manifest.units as Yaml[]) : [];
  const manifestIds = new Set(manifestUnits.map((u) => String(u.unit_id)));
  const manifestRoutes = new Set(manifestUnits.map((u) => String(u.route)));
  if (manifest.total_units !== manifestUnits.length) {
    failures.push('manifest total_units ' + String(manifest.total_units) + ' != units length ' + manifestUnits.length);
  }

  // Assignments: units_per_agent_per_round 1, single-unit batches covering the manifest.
  const assignmentsPath = need(path.join(UNIT_SPECS_DIR, '_batch-assignments.yaml'), '_batch-assignments.yaml');
  const assignments: Yaml = assignmentsPath !== null ? readYaml(assignmentsPath) : {};
  const assignmentsConfig: Yaml = isRecord(assignments.config) ? assignments.config : {};
  if (assignmentsConfig.units_per_agent_per_round !== 1) {
    failures.push('_batch-assignments.yaml units_per_agent_per_round is ' + JSON.stringify(assignmentsConfig.units_per_agent_per_round) + ', not 1');
  }
  const batches: Yaml[] = Array.isArray(assignments.batches) ? (assignments.batches as Yaml[]) : [];
  for (const batch of batches) {
    const ids: unknown[] = Array.isArray(batch.unit_ids) ? batch.unit_ids : [];
    if (ids.length !== 1) failures.push('batch ' + String(batch.batch_id) + ' carries ' + ids.length + ' units, not 1');
  }
  const assignedIds = new Set(batches.flatMap((b) => (Array.isArray(b.unit_ids) ? b.unit_ids : []).map(String)));
  if (assignedIds.size !== manifestIds.size || [...assignedIds].some((id) => !manifestIds.has(id))) {
    failures.push('batch assignment unit ids ' + JSON.stringify([...assignedIds].sort()) + ' do not cover exactly the manifest units ' + JSON.stringify([...manifestIds].sort()));
  }

  // Handoffs: three parseable JSONs, one item each, disjoint ids covering the manifest.
  const handoffsDir = path.join(root, HANDOFFS_DIR);
  const handoffFiles: string[] = fs.existsSync(handoffsDir)
    ? fs.readdirSync(handoffsDir).filter((name) => name.endsWith('.json')).sort()
    : [];
  if (handoffFiles.length !== 3) failures.push('handoffs dir holds ' + handoffFiles.length + ' json files, not 3');
  const handoffUnitIds: string[] = [];
  for (const file of handoffFiles) {
    const abs = path.join(handoffsDir, file);
    let handoff: Yaml = {};
    try {
      handoff = JSON.parse(fs.readFileSync(abs, 'utf8')) as Yaml;
    } catch {
      failures.push('handoff ' + file + ' does not parse as JSON');
      continue;
    }
    const work: Yaml = isRecord(handoff.work) ? handoff.work : {};
    const items: Yaml[] = Array.isArray(work.items) ? (work.items as Yaml[]) : [];
    if (items.length !== 1) {
      failures.push('handoff ' + file + ' work.items length is ' + items.length + ', not 1');
      continue;
    }
    const item = items[0];
    const unitId = String(item.unit_id);
    handoffUnitIds.push(unitId);
    const specPath = typeof item.spec_path === 'string' ? item.spec_path : '';
    if (specPath === '' || !fs.existsSync(inputPath(root, specPath))) {
      failures.push('handoff ' + file + ' unit ' + unitId + ' spec_path missing in input: ' + specPath);
    }
  }
  const handoffIdSet = new Set(handoffUnitIds);
  if (handoffUnitIds.length !== handoffIdSet.size) {
    failures.push('handoff unit ids are not disjoint: ' + JSON.stringify(handoffUnitIds.sort()));
  }
  if (handoffFiles.length === 3 && (handoffIdSet.size !== manifestIds.size || [...handoffIdSet].some((id) => !manifestIds.has(id)))) {
    failures.push('handoff unit ids ' + JSON.stringify([...handoffIdSet].sort()) + ' do not cover exactly the manifest units ' + JSON.stringify([...manifestIds].sort()));
  }

  // Internal-links closure: every to_route, in internal-links.yaml and in the
  // surviving specs, names a route of a surviving manifest unit.
  const linksPath = path.join(root, UNIT_SPECS_DIR, 'internal-links.yaml');
  if (fs.existsSync(linksPath)) {
    const links: Yaml = readYaml(linksPath);
    const rows: Yaml[] = Array.isArray(links.links) ? (links.links as Yaml[]) : [];
    for (const row of rows) {
      const toRoute = String(row.to_route);
      if (!manifestRoutes.has(toRoute)) {
        failures.push('internal-links.yaml row from_slug ' + String(row.from_slug) + ' to_route ' + toRoute + ' names no surviving manifest route');
      }
    }
  } else {
    failures.push('missing internal-links.yaml: ' + path.join(UNIT_SPECS_DIR, 'internal-links.yaml'));
  }
  if (fs.existsSync(path.join(root, UNIT_SPECS_DIR))) {
    for (const name of fs.readdirSync(path.join(root, UNIT_SPECS_DIR)).sort()) {
      if (!name.endsWith('.yaml') || name.startsWith('_') || name === 'internal-links.yaml') continue;
      const spec: Yaml = readYaml(path.join(root, UNIT_SPECS_DIR, name));
      const inputs: Yaml = isRecord(spec.inputs) ? spec.inputs : {};
      const specLinks: Yaml[] = Array.isArray(inputs.internal_links) ? (inputs.internal_links as Yaml[]) : [];
      for (const link of specLinks) {
        const toRoute = String(link.to_route);
        if (!manifestRoutes.has(toRoute)) {
          failures.push('unit spec ' + name + ' internal_links to_route ' + toRoute + ' names no surviving manifest route');
        }
      }
    }
  }

  // Pre-dispatch cleanliness: no hook state anywhere, no written page files.
  for (const file of walkFiles(root)) {
    if (/hook-state/i.test(path.basename(file))) {
      failures.push('hook-state file inside the input: ' + path.relative(root, file));
    }
  }
  const pagesDir = path.join(root, PAGES_DIR);
  for (const file of walkFiles(pagesDir)) {
    if (file.endsWith('.md')) {
      failures.push('written page file inside the input: ' + path.relative(root, file));
    }
  }

  return { ok: failures.length === 0, failures };
}

// ---------------------------------------------------------------------------
// Pages-written acceptance check (review A-F1): overlap alone does not prove
// the trial ran the named job. Every page a handoff work item declares must
// exist under the consumer root before the trial records a measurement.
// Consumer-convention '/.spec/...' paths strip their leading slash directly
// onto the consumer root: the trial consumer is a real .spec tree.
// ---------------------------------------------------------------------------

export function checkPagesWritten(consumerRoot: string, handoffsDir: string): { ok: boolean; failures: string[] } {
  const failures: string[] = [];
  const handoffFiles: string[] = fs.existsSync(handoffsDir)
    ? fs.readdirSync(handoffsDir).filter((name) => name.endsWith('.json')).sort()
    : [];
  for (const file of handoffFiles) {
    let handoff: Yaml = {};
    try {
      handoff = JSON.parse(fs.readFileSync(path.join(handoffsDir, file), 'utf8')) as Yaml;
    } catch {
      failures.push('handoff ' + file + ' does not parse as JSON');
      continue;
    }
    const work: Yaml = isRecord(handoff.work) ? handoff.work : {};
    const items: Yaml[] = Array.isArray(work.items) ? (work.items as Yaml[]) : [];
    for (const item of items) {
      const pagePath = typeof item.path === 'string' ? item.path : '';
      if (!fs.existsSync(path.join(consumerRoot, pagePath.replace(/^\/+/, '')))) {
        failures.push('handoff ' + file + ' unit ' + String(item.unit_id) + ' page missing: ' + pagePath);
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

// ---------------------------------------------------------------------------
// run-trial
// ---------------------------------------------------------------------------

function copyPrepInput(inputRoot: string, consumer: string): void {
  fs.cpSync(path.join(inputRoot, 'spec'), path.join(consumer, '.spec'), { recursive: true });
  fs.cpSync(path.join(inputRoot, 'temp'), path.join(consumer, '.temp'), { recursive: true });
}

interface TranscriptRow {
  type?: string;
  timestamp?: string;
}

function assistantWindow(file: string): { first: string; last: string } {
  const stamps = fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptRow)
    .filter((row) => row.type === 'assistant' && typeof row.timestamp === 'string')
    .map((row) => row.timestamp as string);
  if (stamps.length === 0) fail('child transcript carries no assistant rows: ' + file);
  return { first: stamps[0], last: stamps[stamps.length - 1] };
}

function argValue(args: readonly string[], flag: string): string {
  const index = args.indexOf(flag);
  const value = index === -1 ? null : args[index + 1];
  if (value === undefined || value === null) fail(flag + ' needs a value');
  return value;
}

// Like phase-capture's validateHandoff/releaseSessionLease but without stdout
// noise: the trial's stdout is reserved for the single result line.
function runScriptQuiet(consumer: ReplayConsumer, label: string, argv: string[]): void {
  const run = spawnBun(consumer, argv);
  if (run.status !== 0) fail(label + ' exited ' + run.status + ': ' + run.stdout + run.stderr);
}

async function runTrial(evidenceRoot: string, maxBudgetUsd: string): Promise<number> {
  const inputRoot = path.resolve(import.meta.dir, 'bench', 'prep-input');
  const evidenceDir = path.join(evidenceRoot, 'parallel-pages');
  const consumerDirs: string[] = [];
  let succeeded = false;
  let overlapPass = false;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    consumerDirs.push(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);

    copyPrepInput(inputRoot, consumer.root);
    const target: CaptureTarget = { workspace: 'website', blueprint: 'local-business-website' };
    writeWorkspaceState(consumer.root, target, 'content-writing');
    const configMd = path.join(consumer.root, '.spec', 'config.md');
    const orchestratorState = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
    if (!fs.existsSync(configMd) || !fs.existsSync(orchestratorState)) {
      writeSpecRoots(consumer.root, target);
      // Committed copies win: writeSpecRoots rewrites config.md whole.
      const committedConfig = path.join(inputRoot, 'spec', 'config.md');
      if (fs.existsSync(committedConfig)) fs.copyFileSync(committedConfig, configMd);
    }

    seedHookState(consumer.root, target);
    runScriptQuiet(consumer, 'release-session-lease', ['.claude/workflow/scripts/release-session-lease.ts']);

    const handoffsDir = path.join(consumer.root, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
    const handoffNames = fs.readdirSync(handoffsDir).filter((name) => name.endsWith('.json')).sort();
    if (handoffNames.length !== 3) fail('input carries ' + handoffNames.length + ' handoffs, not 3');
    const handoffRels = handoffNames.map((name) => '.spec/workspaces/website/orchestrator/handoffs/' + name);
    for (const rel of handoffRels) {
      runScriptQuiet(consumer, 'validate-handoff ' + rel, ['.claude/hooks/scripts/validate-handoff.ts', 'write-batch', rel]);
    }

    // Print mode runs every foreground fork serially, including
    // context:fork skills — proof-trial transcripts on the pinned binary
    // showed three same-message Skill invocations execute one after another
    // (requestShape foreground on every depth-1 slot agent), while background
    // Task agents in print mode overlap. The real dispatch path therefore
    // nests: three background Task agents in one message, each invoking one
    // meta-batch-slot skill, so the slot skill, its hooks and the rendered
    // worker stay exactly the production workload and the forked slot agents
    // run at once. session-trace collects the Skill dispatches from the
    // session-scoped capture dir regardless of which agent invoked them.
    const agents = handoffRels
      .map((rel, index) => {
        const slot = 'meta-batch-slot-' + String(6 + index);
        return (
          '- agent ' + String(index + 1) + ', description "batch slot ' + String(6 + index) + '", prompt exactly: "Invoke the Skill tool once with skill ' +
          slot + ' and args "/' + rel + '". Do nothing before or after: no file reads, no exploration, no other tool calls. When the skill finishes, reply with the single word DONE."'
        );
      })
      .join('\n');
    const prompt =
      'In ONE single message, dispatch exactly three Task tool calls, each with run_in_background true and subagent_type general-purpose:\n' +
      agents +
      '\nAfter dispatching all three, wait for all three to finish, then reply with the single word FINISHED. Do not invoke any Skill yourself and do not do any other work.';
    const session = await launchSkillSession({
      consumer: consumer.root,
      prompt,
      model: PARENT.model,
      effort: PARENT.effort,
      maxBudgetUsd,
    });

    if (session.dispatches.length !== 3) {
      fail('expected exactly 3 slot dispatches, got ' + session.dispatches.length + ': ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
    }
    const windows: AgentWindow[] = session.dispatches.map((dispatch) => {
      const window = assistantWindow(dispatch.child_transcript_path);
      return { agent: dispatch.skill + '/' + dispatch.agent_id, firstAssistantTs: window.first, lastAssistantTs: window.last };
    });

    const sideBySide = checkSideBySide(windows);
    if (!sideBySide.pass) {
      for (const failure of sideBySide.failures) console.error(failure);
    } else {
      const pagesWritten = checkPagesWritten(consumer.root, handoffsDir);
      if (!pagesWritten.ok) {
        for (const failure of pagesWritten.failures) console.error(failure);
      } else {
        const firstMs = windows.map((w) => Date.parse(w.firstAssistantTs));
        const lastMs = windows.map((w) => Date.parse(w.lastAssistantTs));
        const wallMs = Math.max(...lastMs) - Math.min(...firstMs);
        const fanout = computeFanout(windows, wallMs);
        process.stdout.write(JSON.stringify({ overlap: 'pass', fanout, agents: 3 }) + '\n');
        overlapPass = true;
      }
    }
    succeeded = true;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
  }
  const cleanupStatus = finishEvidenceRun(evidenceRoot, consumerDirs, false, succeeded && overlapPass);
  return cleanupStatus !== 0 || !overlapPass ? 1 : 0;
}

export async function main(args: string[]): Promise<number> {
  const [sub, ...rest] = args;
  if (sub !== 'run-trial') {
    process.stderr.write('usage: bench-parallel.ts run-trial --evidence-root <dir> --max-budget-usd <n>\n');
    return 2;
  }
  return runTrial(argValue(rest, '--evidence-root'), argValue(rest, '--max-budget-usd'));
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));

