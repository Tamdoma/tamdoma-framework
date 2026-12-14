#!/usr/bin/env bun
/**
 * RUN BATCH LANE TRACE - proves the D2-D6 batch-lane flow end-to-end on a
 * fresh consumer: real write-content prep -> batch-lane create -> 5-batch
 * sequential write-batch execution through the worker's slot group ->
 * write-content finalize -> clean gate -> scripted mutation -> failing gate ->
 * batch-lane repair -> 1-slot repair dispatch -> rerun clean gate. Emits
 * TraceReceipt<BatchLaneTraceExtension> consumed by
 * check-batch-lane-trace.ts --receipt.
 *
 * Usage: bun .claude/workflow/scripts/run-batch-lane-trace.ts [--out-dir <dir>] [--scratch-root <dir>]
 * Default run root: a fresh mkdtemp under os.tmpdir(); run dir = <root>/<head7>-<timestamp>.
 * Caller-named failure evidence: failure.json, failure-state (.spec), and failure-captures (.temp); consumer removed.
 * Exits 2 when the framework worktree is dirty (label 'live' must reflect HEAD).
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import * as yaml from 'js-yaml';
import {
  launchSkillSession,
  type GateRecord,
  type SessionRecord,
  type TraceReceipt,
} from './lib/session-trace';
import type { BatchLaneTraceExtension } from './check-batch-lane-trace';
import { mapFindings } from '../../skills/_shared/scripts/gate-repairs';
import { stampPlan } from '../../skills/arch-create-ia/scripts/stamp-page-plan';
import { toYaml } from '../../skills/arch-research-keywords/scripts/keyword-research';
import type { WritingPageFinding } from '../../skills/test-verify/scripts/check-writing-pages';

const ROOT = path.resolve(__dirname, '../../..');
const WORKSPACE = 'trace';
const PROJECT = 'trace';
const BLUEPRINT = 'local-business-website';
const PHASE = 'content-writing';
const MODEL = 'sonnet';
const EFFORT = 'high';
const MUTATION_LINE = '## TODO: confirm pricing';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const GATE_CHECK = '.claude/skills/test-verify/scripts/check-writing-pages.ts';
const GATE_ROUTE = 'content-writing-verify';

const SERVICES: ReadonlyArray<readonly [string, string]> = [
  ['svc01', 'Dock Door Service'],
  ['svc02', 'Line Lubrication'],
  ['svc03', 'Pump Overhaul'],
  ['svc04', 'Conveyor Repair'],
  ['svc05', 'Tank Cleaning'],
  ['svc06', 'Motor Rewind'],
  ['svc07', 'Filter Changeout'],
  ['svc08', 'Valve Service'],
];
const LOCATIONS: ReadonlyArray<readonly [string, string]> = [
  ['loc1', 'Riverton'],
  ['loc2', 'Millbrook'],
  ['loc3', 'Kestrel Falls'],
  ['loc4', 'Northgate'],
  ['loc5', 'Harlan Creek'],
];
const BUSINESS = 'Northline Field Services';
const OBJECTIVE = 'Write 40 service-location pages for the ' + BUSINESS + ' website trace.';

// ---------------------------------------------------------------------------
// Exported helpers (testable via bun -e per brief criterion 6)
// ---------------------------------------------------------------------------

export function traceUnitIds(): string[] {
  const ids: string[] = [];
  for (const [svcSlug] of SERVICES) {
    for (const [locSlug] of LOCATIONS) {
      ids.push('trace-' + svcSlug + '-' + locSlug);
    }
  }
  return ids;
}

export interface UnitMeta { serviceSlug: string; serviceLabel: string; locationSlug: string; locationLabel: string }

export function unitMeta(unitId: string): UnitMeta {
  const match = /^trace-(svc\d+)-(loc\d+)$/.exec(unitId);
  if (!match) throw new Error('unknown trace unit id: ' + unitId);
  const service = SERVICES.find(([slug]) => slug === match[1]);
  const location = LOCATIONS.find(([slug]) => slug === match[2]);
  if (!service || !location) throw new Error('unknown trace unit id: ' + unitId);
  return { serviceSlug: service[0], serviceLabel: service[1], locationSlug: location[0], locationLabel: location[1] };
}

export interface TraceSeeds {
  files: Record<string, string>;   // consumer-relative path -> content
  unitIds: string[];
}

function pageTitle(unitId: string): string {
  const meta = unitMeta(unitId);
  return meta.serviceLabel + ' in ' + meta.locationLabel + ' | ' + BUSINESS;
}

function serviceTreeRow(unitId: string, last: boolean): string {
  const meta = unitMeta(unitId);
  const keyword = meta.serviceLabel.toLowerCase() + ' ' + meta.locationLabel.toLowerCase();
  return (last ? '│   └── ' : '│   ├── ') + '🔧 ' + meta.serviceLabel + ' | /services/' + unitId + ' | SERVICE | SERVICE | "' + keyword + '"';
}

function metaRow(unitId: string): string {
  const meta = unitMeta(unitId);
  const desc = BUSINESS + ' provides scheduled ' + meta.serviceLabel.toLowerCase() + ' for facilities in ' + meta.locationLabel + '. Request a service visit today.';
  return '| /services/' + unitId + ' | ' + pageTitle(unitId) + ' | ' + desc + ' |';
}

export function workspaceState(nowIso: string): string {
  return [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "trace"',
    'workflow_state: ready',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    'phase: ' + PHASE,
    'current_phase_index: 6',
    'active_agent: null',
    'blocked: false',
    'blocked_reason: null',
    'resume_state_path: null',
    'pending_units: []',
    'failed_units: []',
    'selected_extension_ids: []',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Workspace State - ' + WORKSPACE,
    '',
  ].join('\n');
}

export function generateTraceSeeds(nowIso: string): TraceSeeds {
  const unitIds = traceUnitIds();
  const today = nowIso.slice(0, 10);
  const files: Record<string, string> = {};

  files['.spec/config.md'] = [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "trace"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Trace consumer for the batch-lane live trace run.',
    '',
  ].join('\n');

  files['.spec/orchestrator/state.md'] = [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "trace"',
    'last_updated: "' + nowIso + '"',
    'workspace: ' + WORKSPACE,
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n');

  files[WS_REL + '/orchestrator/state.md'] = workspaceState(nowIso);

  files['.spec/shared/business/business/info.md'] = [
    '# Business Info',
    '',
    '- business_name: ' + BUSINESS,
    '- business_type: SAB',
    '- industry: facility-services',
    '- service_area: ' + LOCATIONS.map(([, label]) => label).join(', '),
    '- summary: ' + BUSINESS + ' provides scheduled facility maintenance and repair for commercial and industrial sites.',
    '- services: ' + SERVICES.map(([, label]) => label).join(', '),
    '',
  ].join('\n');

  files['.spec/shared/business/team/overview.md'] = [
    '---',
    'inputs:',
    '  business:',
    '    name: ' + BUSINESS,
    '---',
    '',
    '# Team Overview',
    '',
    BUSINESS + ' operates a rotating field roster. No individual team member names are',
    'approved for publication; use the business name for all attribution.',
    '',
    '## Roster',
    '',
    '| Name | Role |',
    '|------|------|',
    '| Northline Dispatch Desk | Scheduling |',
    '',
  ].join('\n');

  files['.spec/shared/business/brand/voice.md'] = [
    '# Brand Voice',
    '',
    'Plain, direct, professional. Write for facility managers: short sentences,',
    'concrete details, no hype, no invented claims, no invented people or quotes.',
    'No bold or asterisk markdown anywhere in body copy, list items, CTA lines,',
    'or headings; plain text only. Keep every paragraph at three sentences or',
    'fewer and under 40 words.',
    '',
  ].join('\n');

  files['.spec/shared/business/business/word-counts.yaml'] = 'defaults:\n  service-page: 420\n';
  files['.spec/shared/business/business/entity-vectors.yaml'] = 'entities:\n  - ' + BUSINESS + '\n';

  const treeRows: string[] = [
    '🏠 Home | / | HOME | CUSTOM | "facility services"',
    '├── 📂 Services | /services | CUSTOM | CUSTOM | -',
    ...unitIds.map((unitId: string, index: number): string => serviceTreeRow(unitId, index === unitIds.length - 1)),
    '├── 📂 Locations | /locations | CUSTOM | CUSTOM | -',
    '└── 📄 Contact | /contact | SECONDARY | SECONDARY | -',
  ];
  const iaText: string = [
    '---',
    'skill: arch-create-ia',
    'project: ' + PROJECT,
    'generated: "' + today + '"',
    'business_type: SAB',
    '---',
    '',
    '# Information Architecture - ' + BUSINESS,
    '',
    'Business: ' + BUSINESS + '. Scope: LOCAL. Services operate at client facilities in',
    LOCATIONS.map(([, label]) => label).join(', ') + '.',
    '',
    '## Sections (top-level routes)',
    '',
    '| Slug | Label |',
    '|------|-------|',
    '| services | Services |',
    '| locations | Locations |',
    '| contact | Contact |',
    '',
    '## Page Hierarchy',
    '',
    '```',
    ...treeRows,
    '```',
    '',
  ].join('\n');
  files[WS_REL + '/deliverables/architecture/local-business-ia/ia.md'] = iaText;
  files[WS_REL + '/deliverables/architecture/local-business-ia/page-plan.yaml'] = toYaml(stampPlan(iaText, {
    routes: unitIds.map((unitId: string) => ({ route: '/services/' + unitId })),
  }));

  files[WS_REL + '/deliverables/testing/meta-mapping.md'] = [
    '# Meta Mapping - ' + BUSINESS,
    '',
    '| Route | Title | Meta Description |',
    '|-------|-------|------------------|',
    '| /services | Facility Services | ' + BUSINESS + ' delivers scheduled maintenance and repair for commercial and industrial facilities. |',
    '| /locations | Locations Served | ' + BUSINESS + ' serves facilities in ' + LOCATIONS.map(([, label]) => label).join(', ') + '. |',
    '| /contact | Contact ' + BUSINESS + ' | Reach the ' + BUSINESS + ' dispatch desk to schedule facility service or request a quote. |',
    ...unitIds.map(metaRow),
    '',
  ].join('\n');

  files[WS_REL + '/deliverables/architecture/trace-wireframes/service.md'] = [
    '---',
    'template-type: SERVICE',
    '---',
    '',
    '# SERVICE Wireframe',
    '',
    '## Section Order',
    '',
    '- hero',
    '- service-intro',
    '- process-steps',
    '- benefits',
    '- deliverables',
    '- cta',
    '',
    '## Section Contracts',
    '',
    '- hero: H1 from unit spec title; one-sentence value line; primary CTA label.',
    '- service-intro: two paragraphs describing what the service covers.',
    '- process-steps: ordered list of 3-5 steps.',
    '- benefits: bullet list of 3-5 concrete benefits.',
    '- deliverables: bullet list of included deliverables or outcome items.',
    '- cta: one closing paragraph with contact call to action.',
    '',
  ].join('\n');

  files[WS_REL + '/context/writing/' + PROJECT + '/unit-specs/_batch-assignments.yaml'] = [
    'config:',
    '  parallel_max: 5',
    '  total_units: ' + unitIds.length,
    'batches: []',
    '',
  ].join('\n');

  files[WS_REL + '/context/writing/' + PROJECT + '/objective.md'] = [
    '# Objective',
    '',
    OBJECTIVE,
    '',
    'All units are service-page units under route /services/<unit_id>. Write',
    'reader-first copy for facility managers. No invented claims, people, or quotes.',
    '',
  ].join('\n');

  return { files, unitIds };
}

export interface SlotEventLike { dispatched_at: string; stopped_at: string }

export function computeOverlap(events: SlotEventLike[]): { overlap_start: string; overlap_end: string } {
  if (events.length < 2) throw new Error('need 2+ slot events to compute overlap');
  const start = events.map((event) => Date.parse(event.dispatched_at)).reduce((a, b) => Math.max(a, b));
  const end = events.map((event) => Date.parse(event.stopped_at)).reduce((a, b) => Math.min(a, b));
  return { overlap_start: new Date(start).toISOString(), overlap_end: new Date(end).toISOString() };
}

export function sha256Text(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

export function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

export interface SlotPoolGroup { name: string; model: string; effort: string; members: string[]; capacity: number }
export interface SlotPool { session_max_claims: number; groups: SlotPoolGroup[] }

// Slot identity resolves from the committed pool: the worker's declared pin
// picks its group (D9), and group members are the dispatch skill names.
export function slotGroupMembers(pool: SlotPool, pin: { model: string; effort: string }): string[] {
  const group = pool.groups.find((g) => g.model === pin.model && g.effort === pin.effort);
  if (group === undefined) throw new Error('no slot group matches pin ' + pin.model + '/' + pin.effort);
  return group.members;
}
// ---------------------------------------------------------------------------
// Driver
// ---------------------------------------------------------------------------

function fail(message: string): never {
  console.error('[run-batch-lane-trace] ' + message);
  process.exit(1);
}

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function repoRel(consumer: string, absPath: string): string {
  return '/' + path.relative(consumer, absPath).split(path.sep).join('/');
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function runBun(args: string[], cwd: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    throw new Error('bun ' + args.join(' ') + ' failed (exit ' + result.exitCode + '): ' + result.stderr.toString());
  }
  return result.stdout.toString();
}

function assertCleanTree(): void {
  const status = runGit(['status', '--porcelain'], ROOT);
  if (status !== '') {
    console.error('[run-batch-lane-trace] dirty framework worktree; commit or stash before a live trace run:');
    console.error(status);
    process.exit(2);
  }
}

// Copied SKILL.md injectors embed the source-tree toplevel via git rev-parse;
// rewrite them to the consumer path so inject lines resolve inside the
// consumer (same rewrite as run-effort-guard-live.ts).
function rewriteInjectors(consumer: string): void {
  const skillsDir = path.join(consumer, '.claude', 'skills');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
  if (!fs.existsSync(skillsDir)) return;
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const content = fs.readFileSync(skillMd, 'utf8');
    if (!content.includes(needle)) continue;
    fs.writeFileSync(skillMd, content.split(needle).join(replacement), 'utf8');
  }
}

function buildConsumer(runDir: string, seeds: TraceSeeds): string {
  const consumer = path.join(runDir, 'consumer');
  fs.mkdirSync(consumer, { recursive: true });
  execFileSync('cp', ['-a', '.claude', consumer + '/.claude'], { cwd: ROOT });
  rewriteInjectors(consumer);
  execFileSync('cp', ['-a', 'integrations', consumer + '/integrations'], { cwd: ROOT });
  // Gate scripts import third-party deps (js-yaml default import); install
  // them in the consumer so consumer-side bun runs resolve like the worktree.
  for (const file of ['package.json', 'bun.lock']) {
    fs.copyFileSync(path.join(ROOT, file), path.join(consumer, file));
  }
  const install = Bun.spawnSync(['bun', 'install', '--silent'], { cwd: consumer, stdout: 'pipe', stderr: 'pipe' });
  if (install.exitCode !== 0) fail('consumer bun install failed: ' + install.stderr.toString().slice(0, 2000));
  for (const [rel, content] of Object.entries(seeds.files)) {
    writeText(path.join(consumer, rel), content);
  }
  runGit(['init', '-q'], consumer);
  return consumer;
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function baseHandoff(over: Record<string, unknown>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    blueprint: BLUEPRINT,
    session_run: { model: MODEL, effort: EFFORT },
    ...over,
  };
}

interface DispatchRecord { skill: string; handoff_path: string }

// Declared pins come from the consumer's SKILL.md frontmatter, so the checker
// compares transcripts against committed skill files rather than hook-observed
// values: direct dispatches pin to their own skill, slot dispatches pin to the
// worker named in the handoff (write-batch).
const DECLARED_PIN_SKILLS = ['write-content', 'write-batch'];

function readSkillPin(consumer: string, skill: string): { model: string; effort: string; source: string } {
  const file = path.join(consumer, '.claude', 'skills', skill, 'SKILL.md');
  if (!fs.existsSync(file)) fail('missing skill for declared pin: ' + file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const end = lines.findIndex((line, i) => i > 0 && line === '---');
  const head = lines[0] === '---' && end > 0 ? lines.slice(1, end) : [];
  const frontmatterValue = (key: string): string => {
    const line = head.find((l) => l.startsWith(key + ':'));
    const value = line?.slice(key.length + 1).trim();
    if (!value) fail('skill frontmatter missing ' + key + ': ' + file);
    return value;
  };
  return { model: frontmatterValue('model'), effort: frontmatterValue('effort'), source: file };
}

function readDeclaredPins(consumer: string): Record<string, { model: string; effort: string; source: string }> {
  const pins: Record<string, { model: string; effort: string; source: string }> = {};
  for (const skill of DECLARED_PIN_SKILLS) {
    pins[skill] = readSkillPin(consumer, skill);
  }
  return pins;
}

// The session lease survives its owning session, so each subsequent
// orchestration session needs an explicit release before it can dispatch.
function releaseSessionLease(consumer: string): void {
  const out = runBun(['.claude/workflow/scripts/release-session-lease.ts'], consumer).trim();
  console.log('[run-batch-lane-trace] ' + out);
}

function findDispatch(record: SessionRecord, predicate: (d: DispatchRecord) => boolean, label: string) {
  const found = record.dispatches.find(predicate);
  if (!found) {
    fail(label + ': no matching Skill dispatch captured. dispatches=' + JSON.stringify(record.dispatches.map((d) => ({ skill: d.skill, handoff: d.handoff_path }))));
  }
  return found;
}

// The retained consumer set is exactly what check-batch-lane-trace
// dereferences from the receipt: every artifact_sha256 key, manifest_path,
// assignments_path, batches[].handoff_path, repair_handoff_path, and
// gates[].repairs_path. child_transcript_path lives in the Claude project
// store outside consumer/, so the consumer-prefix filter excludes it (it
// stays an artifact_sha256 key, never a pruned or copied file).
export function pruneConsumerToReceipt(consumer: string, receipt: TraceReceipt<BatchLaneTraceExtension>): number {
  const kept = new Set<string>([
    ...Object.keys(receipt.extension.artifact_sha256),
    receipt.extension.manifest_path,
    receipt.extension.assignments_path,
    receipt.extension.repair_handoff_path,
    ...receipt.extension.batches.map((batch) => batch.handoff_path),
    ...receipt.gates.map((gate) => gate.repairs_path),
    ...receipt.sessions.flatMap((session) => session.dispatches.map((dispatch) => dispatch.child_transcript_path)),
  ].map((p) => path.resolve(p)).filter((p) => p.startsWith(consumer + path.sep)));

  const prune = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        prune(entryPath);
        if (fs.readdirSync(entryPath).length === 0) fs.rmdirSync(entryPath);
      } else if (!kept.has(entryPath)) {
        fs.unlinkSync(entryPath);
      }
    }
  };
  prune(consumer);
  return kept.size;
}

interface GateRun { status: 'pass' | 'fail'; report_json_path: string }
interface RepairsEnvelope { repairs?: Array<{ unit_id?: string }> }

async function main(): Promise<void> {
  // Scrub launcher-affecting vars so every spawned child inherits a clean env.
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;

  const args = process.argv.slice(2);
  const owned = argValue(args, '--out-dir') === null && argValue(args, '--scratch-root') === null;
  const runRoot = path.resolve(
    owned
      ? fs.mkdtempSync(path.join(os.tmpdir(), 'batch-lane-trace-'))
      : (argValue(args, '--out-dir') ?? argValue(args, '--scratch-root'))!
  );

  // Self-created scratch produces nothing a caller can name: once a
  // trace-receipt.json exists anywhere under it the root is the named
  // evidence, on every other exit (dirty-tree refusal, fail(), throw) it is
  // removed. Fires on the 'exit' event so process.exit paths are covered too.
  const removeOwnedRoot = (): void => {
    if (!fs.existsSync(runRoot)) return;
    const producedReceipt = fs.readdirSync(runRoot, { withFileTypes: true }).some((entry) => (
      entry.isDirectory() && fs.existsSync(path.join(runRoot, entry.name, 'trace-receipt.json'))
    ));
    if (!producedReceipt) fs.rmSync(runRoot, { recursive: true, force: true });
  };
  if (owned) {
    console.log('run root: ' + runRoot);
    process.on('exit', removeOwnedRoot);
  }

  assertCleanTree();
  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  const head7 = head.slice(0, 7);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const runId = head7 + '-' + stamp;
  const runDir = path.join(runRoot, runId);
  fs.mkdirSync(runDir, { recursive: true });
  const receiptPath: string = path.join(runDir, 'trace-receipt.json');
  if (!owned) {
    process.on('exit', (exitCode: number): void => {
      if (exitCode === 0 || fs.existsSync(receiptPath)) return;
      const failedConsumer: string = path.join(runDir, 'consumer');
      for (const [source, destination] of [
        ['.spec', 'failure-state'],
        ['.temp', 'failure-captures'],
      ] as const) {
        const sourcePath: string = path.join(failedConsumer, source);
        if (fs.existsSync(sourcePath)) fs.renameSync(sourcePath, path.join(runDir, destination));
      }
      writeJson(path.join(runDir, 'failure.json'), { exit_code: exitCode, source_revision: head });
      fs.rmSync(failedConsumer, { recursive: true, force: true });
    });
  }

  const nowIso = new Date().toISOString();
  const seeds = generateTraceSeeds(nowIso);
  const consumer = buildConsumer(runDir, seeds);
  const declaredPins = readDeclaredPins(consumer);
  const batchPool = JSON.parse(
    fs.readFileSync(path.join(consumer, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'), 'utf8'),
  ) as SlotPool;
  const batchSlots = slotGroupMembers(batchPool, declaredPins['write-batch']);
  const sessions: SessionRecord[] = [];
  const gates: GateRecord[] = [];

  const outputPath = '/' + WS_REL + '/deliverables/writing/pages/' + PROJECT;
  const manifestRel = outputPath + '/manifest.yaml';
  const manifestPath = path.join(consumer, manifestRel.slice(1));
  const specDirRel = '/' + WS_REL + '/context/writing/' + PROJECT + '/unit-specs';
  const assignmentsRel = specDirRel + '/_batch-assignments.yaml';
  const logDirWriting = '/' + WS_REL + '/logs/writing';
  const logDirBatch = logDirWriting + '/write-batch';
  const today = nowIso.slice(0, 10);
  const prepLogRel = logDirWriting + '/write-content/' + today + '-trace-prep.md';
  const finLogRel = logDirWriting + '/write-content/' + today + '-trace-finalize.md';

  // --- Session 1: prep (extract-unit-specs + init-manifest) -----------------
  const prepHandoffRel = '/' + HANDOFF_DIR_REL + '/trace-prep-001.json';
  writeJson(path.join(consumer, prepHandoffRel.slice(1)), baseHandoff({
    id: 'trace-prep-001',
    mode: 'direct',
    skill: 'write-content',
    route: 'prep',
    phase: 'content-writing-prep',
    scope: 'prep',
    inputs: {
      project: PROJECT,
      ia_path: '/' + WS_REL + '/deliverables/architecture/local-business-ia/ia.md',
      page_plan_path: '/' + WS_REL + '/deliverables/architecture/local-business-ia/page-plan.yaml',
      business_data_path: '/.spec/shared/business',
      spec_output_path: specDirRel,
      spec_path: specDirRel,
      batch_assignments_path: assignmentsRel,
      output_path: outputPath,
      meta_mapping_path: '/' + WS_REL + '/deliverables/testing/meta-mapping.md',
      wireframes_path: '/' + WS_REL + '/deliverables/architecture/trace-wireframes',
      business_name: BUSINESS,
      business_type: 'SAB',
      business_scope: 'LOCAL',
      brand_voice_path: '/.spec/shared/business/brand/voice.md',
    },
    verified_inputs: ['ia_path', 'page_plan_path', 'business_data_path', 'spec_output_path', 'spec_path', 'batch_assignments_path', 'output_path', 'meta_mapping_path', 'wireframes_path', 'brand_voice_path'],
    outputs: {
      deliverable_dir: outputPath,
      log_path: prepLogRel,
    },
  }));

  seedHookState(consumer);
  const prep = await launchSkillSession({
    consumer,
    prompt: 'Invoke the Skill tool with skill "write-content" and args "' + prepHandoffRel + '". Then stop.',
    model: MODEL,
    effort: EFFORT,
  });
  sessions.push(prep);
  findDispatch(prep, (d) => d.handoff_path === prepHandoffRel, 'prep');

  const specDir = path.join(consumer, specDirRel.slice(1));
  const specFiles = fs.existsSync(specDir) ? fs.readdirSync(specDir).filter((f) => /\.ya?ml$/.test(f) && !f.startsWith('_') && f !== 'internal-links.yaml') : [];
  if (!fs.existsSync(manifestPath)) fail('prep session did not write manifest.yaml at ' + manifestRel);
  if (!fs.existsSync(path.join(consumer, assignmentsRel.slice(1)))) fail('prep session did not write ' + assignmentsRel);
  if (specFiles.length !== seeds.unitIds.length) {
    fail('expected ' + seeds.unitIds.length + ' unit spec files, found ' + specFiles.length + ': ' + specFiles.join(', '));
  }

  // --- batch-lane create ----------------------------------------------------
  const createOut = runBun([
    BATCH_LANE, 'create', manifestRel, assignmentsRel, '/' + HANDOFF_DIR_REL, 'trace-content-writing', '1',
    '/' + WS_REL + '/context/writing/' + PROJECT + '/objective.md', logDirBatch, prepHandoffRel, 'write-batch',
  ], consumer);
  const batchFiles = createOut.split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'))
    .sort();
  if (batchFiles.length !== 5) fail('batch-lane create emitted ' + batchFiles.length + ' handoffs, expected 5:\n' + createOut);

  const batches = batchFiles.map((absPath) => {
    const json = JSON.parse(fs.readFileSync(absPath, 'utf8')) as {
      inputs?: { batch_id?: unknown };
      work?: { items?: Array<{ unit_id?: unknown }> };
      outputs?: { log_path?: unknown };
    };
    const rawId = json.inputs?.batch_id;
    const batchId = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : null;
    const unitIds = (json.work?.items ?? []).map((u) => String(u.unit_id));
    const logPath = typeof json.outputs?.log_path === 'string' ? json.outputs.log_path : null;
    if (!batchId || unitIds.length === 0 || !logPath) fail('batch handoff missing inputs.batch_id/work.items/outputs.log_path: ' + absPath);
    return { batch_id: batchId, handoff_path: absPath, handoff_rel: repoRel(consumer, absPath), unit_ids: unitIds, slot: '', log_path: logPath };
  });
  if (batchSlots.length < batches.length) {
    fail('write-batch slot group has ' + batchSlots.length + ' members, need ' + batches.length);
  }

  // --- Sessions 2-6: execution (5 sequential single-slot sessions) --------
  // One slot session runs per batch through a member of the worker's pool
  // group; the session lease survives its owner, so each session releases it
  // before dispatching. Overlap is still recorded from dispatch/stop
  // timestamps but is no longer required.
  const slotSessions: SessionRecord[] = [];
  for (const [i, batch] of batches.entries()) {
    const slotSkill = batchSlots[i];
    seedHookState(consumer);
    releaseSessionLease(consumer);
    const session = await launchSkillSession({
      consumer,
      prompt: 'Invoke the Skill tool with skill "' + slotSkill + '" and args "' + batch.handoff_rel + '". Then stop.',
      model: MODEL,
      effort: EFFORT,
    });
    slotSessions.push(session);
  }
  sessions.push(...slotSessions);

  const slotEvents = batches.map((batch, i) => {
    const slotSkill = batchSlots[i];
    const session = slotSessions[i];
    if (session.dispatches.length !== 1) {
      fail(slotSkill + ' session captured ' + session.dispatches.length + ' dispatches, expected 1');
    }
    const d = findDispatch(session, (e) => e.skill === slotSkill && e.handoff_path === batch.handoff_rel, slotSkill);
    batch.slot = slotSkill;
    return { slot: slotSkill, session_id: d.session_id, agent_id: d.agent_id, dispatched_at: d.dispatched_at, stopped_at: d.stopped_at };
  });
  const overlap = computeOverlap(slotEvents);

  // --- Session 7: finalize (sync-manifest) ----------------------------------
  const finHandoffRel = '/' + HANDOFF_DIR_REL + '/trace-finalize-001.json';
  writeJson(path.join(consumer, finHandoffRel.slice(1)), baseHandoff({
    id: 'trace-finalize-001',
    mode: 'direct',
    skill: 'write-content',
    route: 'finalize',
    phase: 'content-writing-finalize',
    scope: 'finalize',
    inputs: {
      manifest_path: manifestRel,
      project: PROJECT,
    },
    verified_inputs: ['manifest_path'],
    outputs: {
      deliverable_dir: outputPath,
      log_path: finLogRel,
    },
  }));
  seedHookState(consumer);
  releaseSessionLease(consumer);
  const finalize = await launchSkillSession({
    consumer,
    prompt: 'Invoke the Skill tool with skill "write-content" and args "' + finHandoffRel + '". Then stop.',
    model: MODEL,
    effort: EFFORT,
  });
  sessions.push(finalize);
  findDispatch(finalize, (d) => d.handoff_path === finHandoffRel, 'finalize');

  const manifestYaml = fs.readFileSync(manifestPath, 'utf8');
  const pendingUnits = manifestYaml.split('\n').filter((line) => line.trim() === 'status: pending').length;
  if (pendingUnits !== 0) fail('manifest still lists ' + pendingUnits + ' pending units after finalize');
  const pagesDir = path.join(consumer, outputPath.slice(1), 'service-pages');
  const writtenPages = fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter((f) => f.endsWith('.md')) : [];
  if (writtenPages.length !== seeds.unitIds.length) {
    fail('expected ' + seeds.unitIds.length + ' written pages, found ' + writtenPages.length + ': ' + writtenPages.join(', '));
  }
  // --- Gate helper ----------------------------------------------------------
  const runGate = (id: string, label: string): { run: GateRun; repairsPath: string; logPath: string; handoffPath: string } => {
    const reportDirRel = '/' + WS_REL + '/deliverables/testing/' + PROJECT + '-' + id;
    const gateHandoffRel = '/' + HANDOFF_DIR_REL + '/' + id + '.json';
    const gateLogRel = '/' + WS_REL + '/logs/testing/test-verify/' + today + '-' + id + '.md';
    const properNounEvidenceRel = '/.spec/shared/business/team/overview.md';
    writeJson(path.join(consumer, gateHandoffRel.slice(1)), baseHandoff({
      id,
      mode: 'direct',
      skill: 'test-verify',
      route: 'writing',
      phase: GATE_ROUTE,
      inputs: {
        output_path: outputPath,
        manifest_path: manifestRel,
        proper_noun_evidence_path: properNounEvidenceRel,
      },
      verified_inputs: ['output_path', 'manifest_path', 'proper_noun_evidence_path'],
      outputs: {
        log_path: gateLogRel,
        report_dir: reportDirRel,
      },
    }));
    const checkAbs = path.join(consumer, GATE_CHECK);
    const gateCode =
      "const m=await import(" + JSON.stringify('file://' + checkAbs) + ");" +
      "console.log(JSON.stringify(m.checkWritingPages(" + JSON.stringify({
        contentRoot: path.join(consumer, outputPath.slice(1)),
        manifestPath,
        properNounEvidencePath: path.join(consumer, properNounEvidenceRel.slice(1)),
      }) + ")));";
    const out = runBun(['-e', gateCode], consumer);
    // The gate consumer runs the manifest input shape above, so its findings
    // always carry unit_id; the union's landing member is unreachable here.
    const pageFindings = JSON.parse(out.trim().split('\n').pop()!) as Array<WritingPageFinding & { unit_id: string }>;
    const manifestUnits = (yaml.load(fs.readFileSync(manifestPath, 'utf8')) as { units: Array<{ unit_id: string; spec_path: string }> }).units;
    const specPaths = new Map(manifestUnits.map((u) => [u.unit_id, u.spec_path]));
    const pages = [...new Set(pageFindings.map((f) => f.page))];
    const status: GateRun['status'] = pages.length === 0 ? 'pass' : 'fail';
    const envelope = mapFindings(GATE_ROUTE, {
      gate_handoff_id: id,
      blueprint: BLUEPRINT,
      route: GATE_ROUTE,
      verdict: status,
      output_dir: outputPath,
      units_per_batch: 8,
      findings: pages.map((page) => {
        const onPage = pageFindings.filter((f) => f.page === page);
        return {
          unit_id: onPage[0].unit_id,
          kind: onPage[0].kind,
          path: page,
          spec_path: specPaths.get(onPage[0].unit_id),
          items: onPage.map((f) => f.check + ':' + f.detail),
        };
      }),
    });
    const reportDir = path.join(consumer, reportDirRel.slice(1));
    const run: GateRun = { status, report_json_path: path.join(reportDir, 'findings.json') };
    writeJson(run.report_json_path, pageFindings);
    const repairsPath = path.join(reportDir, 'repairs.json');
    writeJson(repairsPath, envelope);
    const logPath = path.join(consumer, gateLogRel.slice(1));
    writeText(logPath, '# ' + label + ' gate ' + id + '\n\nverdict: ' + status + '\nfindings: ' + pageFindings.length + '\n');
    return { run, repairsPath, logPath, handoffPath: path.join(consumer, gateHandoffRel.slice(1)) };
  };

  const gateRecord = (id: string, repairsPath: string, accepted: boolean, unitIds: string[]): GateRecord => ({
    gate_handoff_id: id,
    repairs_path: repairsPath,
    repairs_sha256: sha256File(repairsPath),
    repair_unit_ids: unitIds,
    accepted,
  });

  const readEnvelope = (repairsPath: string): RepairsEnvelope =>
    JSON.parse(fs.readFileSync(repairsPath, 'utf8')) as RepairsEnvelope;

  // --- Clean gate -----------------------------------------------------------
  const clean = runGate('trace-gate-clean-001', 'clean');
  if (clean.run.status !== 'pass') fail('clean gate expected pass, got ' + clean.run.status + ' (report: ' + clean.run.report_json_path + ')');
  if ((readEnvelope(clean.repairsPath).repairs ?? []).length !== 0) fail('clean gate repairs.json is not empty');
  gates.push(gateRecord('trace-gate-clean-001', clean.repairsPath, true, []));

  // --- Scripted mutation ----------------------------------------------------
  const targetUnit = batches[0].unit_ids.includes('trace-svc01-loc1') ? 'trace-svc01-loc1' : batches[0].unit_ids[0];
  const manifestDoc = yaml.load(fs.readFileSync(manifestPath, 'utf8')) as { units?: Array<{ unit_id?: unknown; path?: unknown }> };
  const targetEntry = (manifestDoc.units ?? []).find((u) => u.unit_id === targetUnit);
  const targetFile = typeof targetEntry?.path === 'string' && targetEntry.path !== '' ? targetEntry.path : 'service-pages/' + targetUnit + '.md';
  const targetRel = outputPath + '/' + targetFile;
  const targetAbs = path.join(consumer, targetRel.slice(1));
  if (!fs.existsSync(targetAbs)) fail('mutation target missing: ' + targetRel);
  const before = fs.readFileSync(targetAbs, 'utf8');
  const mutated = before.includes('<!-- METADATA -->')
    ? before.replace('<!-- METADATA -->', '\n' + MUTATION_LINE + '\n\n<!-- METADATA -->')
    : before + '\n' + MUTATION_LINE + '\n';
  fs.writeFileSync(targetAbs, mutated);
  const mutation = {
    unit_id: targetUnit,
    path: targetRel,
    description: 'Planted a leaked authoring label heading (## TODO: confirm pricing) before the metadata block.',
    before_sha256: sha256Text(before),
    after_sha256: sha256Text(mutated),
  };

  // --- Mutated gate ---------------------------------------------------------
  const mutatedGate = runGate('trace-gate-mutated-001', 'mutated');
  if (mutatedGate.run.status !== 'fail') fail('mutated gate expected fail, got ' + mutatedGate.run.status);
  const repairUnitIds = (readEnvelope(mutatedGate.repairsPath).repairs ?? []).map((r) => String(r.unit_id));
  if (repairUnitIds.length !== 1 || repairUnitIds[0] !== targetUnit) {
    fail('mutated gate expected exactly one repair for ' + targetUnit + ', got ' + JSON.stringify(repairUnitIds));
  }
  gates.push(gateRecord('trace-gate-mutated-001', mutatedGate.repairsPath, false, repairUnitIds));

  // --- batch-lane repair ----------------------------------------------------
  const mutatedGateHandoffRel = '/' + HANDOFF_DIR_REL + '/trace-gate-mutated-001.json';
  const repairOut = runBun([
    BATCH_LANE, 'repair', repoRel(consumer, mutatedGate.repairsPath), '/' + HANDOFF_DIR_REL, 'trace-content-writing', '2',
    '/' + WS_REL + '/context/writing/' + PROJECT + '/objective.md', logDirBatch, prepHandoffRel, 'write-batch', mutatedGateHandoffRel,
  ], consumer);
  const repairFiles = repairOut.split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'));
  if (repairFiles.length !== 1) fail('batch-lane repair emitted ' + repairFiles.length + ' handoffs, expected 1:\n' + repairOut);
  const repairHandoffRel = repoRel(consumer, repairFiles[0]);
  const repairHandoffAbs = repairFiles[0];
  const repairHandoffJson = JSON.parse(fs.readFileSync(repairHandoffAbs, 'utf8')) as { outputs?: { log_path?: unknown } };
  const repairLogRel = typeof repairHandoffJson.outputs?.log_path === 'string' ? repairHandoffJson.outputs.log_path : null;
  if (!repairLogRel) fail('repair handoff missing outputs.log_path: ' + repairHandoffAbs);

  // --- Session 8: repair dispatch -------------------------------------------
  const repairSlot = batchSlots[0];
  seedHookState(consumer);
  releaseSessionLease(consumer);
  const repairSession = await launchSkillSession({
    consumer,
    prompt: 'Invoke the Skill tool with skill "' + repairSlot + '" and args "' + repairHandoffRel + '". Then stop.',
    model: MODEL,
    effort: EFFORT,
  });
  sessions.push(repairSession);
  findDispatch(repairSession, (d) => d.skill === repairSlot && d.handoff_path === repairHandoffRel, 'repair');

  // --- Rerun gate -----------------------------------------------------------
  const rerun = runGate('trace-gate-rerun-001', 'rerun');
  if (rerun.run.status !== 'pass') fail('rerun gate expected pass, got ' + rerun.run.status + ' (report: ' + rerun.run.report_json_path + ')');
  if ((readEnvelope(rerun.repairsPath).repairs ?? []).length !== 0) fail('rerun gate repairs.json is not empty');
  gates.push(gateRecord('trace-gate-rerun-001', rerun.repairsPath, true, []));

  // --- Receipt --------------------------------------------------------------
  const gateRuns = [clean, mutatedGate, rerun];
  const artifactPaths = [
    manifestPath,
    path.join(consumer, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'),
    path.join(consumer, assignmentsRel.slice(1)),
    ...batchFiles,
    repairFiles[0],
    path.join(consumer, prepHandoffRel.slice(1)),
    path.join(consumer, finHandoffRel.slice(1)),
    ...gateRuns.map((g) => g.handoffPath),
    ...batches.map((b) => path.join(consumer, b.log_path.slice(1))),
    path.join(consumer, repairLogRel.slice(1)),
    path.join(consumer, prepLogRel.slice(1)),
    path.join(consumer, finLogRel.slice(1)),
    ...gateRuns.map((g) => g.logPath),
    ...gateRuns.map((g) => g.run.report_json_path),
    ...gates.map((g) => g.repairs_path),
    ...sessions.flatMap((s) => s.dispatches.map((d) => d.child_transcript_path)),
    targetAbs,
  ];
  for (const p of artifactPaths) {
    if (!fs.existsSync(p)) fail('bound artifact missing: ' + p);
  }
  const artifactSha256: Record<string, string> = {};
  for (const p of artifactPaths) artifactSha256[p] = sha256File(p);

  const extension: BatchLaneTraceExtension = {
    workspace: WS_REL,
    manifest_path: manifestPath,
    assignments_path: path.join(consumer, assignmentsRel.slice(1)),
    units: seeds.unitIds,
    batches: batches.map((b) => ({ batch_id: b.batch_id, handoff_path: b.handoff_path, unit_ids: b.unit_ids, slot: b.slot })),
    slot_events: slotEvents,
    overlap,
    declared_pins: declaredPins,
    mutation,
    repair_handoff_path: repairHandoffAbs,
    artifact_sha256: artifactSha256,
  };

  const receipt: TraceReceipt<BatchLaneTraceExtension> = {
    label: 'live',
    source_revision: head,
    sessions,
    gates,
    extension,
  };
  writeJson(receiptPath, receipt);
  // The consumer is owned scratch under runDir whether the root is the
  // default mkdtemp or caller-named; once the receipt exists, the run's
  // named evidence is the receipt plus the receipt-bound files only.
  console.log('consumer pruned to ' + pruneConsumerToReceipt(consumer, receipt) + ' kept files');
  console.log('run-id: ' + runId);
  console.log('consumer: ' + consumer);
  console.log('receipt: ' + receiptPath);
  console.log('sessions: ' + sessions.length + ' overlap=' + overlap.overlap_start + '..' + overlap.overlap_end);
  console.log('gates: clean=pass mutated=fail(' + targetUnit + ') rerun=pass');
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('[run-batch-lane-trace] FAILED: ' + ((error as Error).stack ?? String(error)));
    process.exit(1);
  });
}
