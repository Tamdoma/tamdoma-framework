#!/usr/bin/env bun
/**
 * RUN VARIANT-COUNT PROOFS - live proof runner for the variant-count-and-briefs
 * leaf (plan D8). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer-variant-count from the leaf worktree HEAD, seeds a minimal design workspace, and records
 * three cases through launchSkillSession (skipPermissions:false ->
 * '--allowedTools Skill'):
 *
 *   one-design      blueprint walk: variant-planner handoff carrying
 *                   inputs.variant_count:1 and one supplied brief; proves the
 *                   plan artifacts (count_source explicit, supplied provenance,
 *                   verbatim unit spec), one batch build, finalize, content
 *                   coverage and rendered review.
 *   mini-blueprint  the same five-phase walk with mode:blueprint handoffs and
 *                   no active workspace (direct request): every handoff carries
 *                   a real blueprint name; no variant_count -> count_source
 *                   default.
 *   targeted        direct-mode targeted/apply-change with mockup_path and no
 *                   reference inputs; the runner then refreshes the recorded
 *                   selection through select-mockup.ts and the hash changes.
 *
 * Each case writes cases/<name>/ under the evidence dir: handoffs/, plan/
 * snapshots, artifacts.json, transcripts/, evidence.json. A launch error still
 * writes evidence.json carrying launch_error. Verdicts belong to
 * check-variant-count-proofs.ts; this script records raw evidence only.
 *
 * The consumer path is shared across parallel leaf lanes whose rebuilds
 * ignore the flock. Before rebuilding, main() waits for 60s of consecutive
 * consumer idleness (no live 'claude -p' inside CONSUMER); every dispatch
 * re-checks that our seeded workspace is still intact so a mid-run wipe
 * fails fast with launch_error instead of burning capture timeouts.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-variant-count-proofs.ts --case one-design|mini-blueprint|targeted|conflict|all [--evidence-dir <abs>] [--keep-consumer]
 *   bun .claude/workflow/scripts/run-variant-count-proofs.ts --help
 */

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { buildArgv, launchSkillSession, type SessionRecord, type SkillDispatchRecord, type SkillLaunch } from './lib/session-trace';
import { CONSUMER_ROOT, createAcceptanceConsumer } from './lib/context-acceptance-consumer';
import { parseBlueprintPhases } from '../../hooks/infrastructure/phase-actor';

const LEAF_ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
// Dedicated consumer beside the shared one: sibling lanes rebuild the shared
// path without taking the flock, which wiped multi-session walks mid-run.
// One-time operator trust for this path (proof 35a) precedes the first record.
const CONSUMER = path.join(path.dirname(CONSUMER_ROOT), 'consumer-variant-count');
const EVIDENCE_DEFAULT = path.join(LEAF_ROOT, '.temp', 'variant-count-proofs', 'evidence');
const PROOF_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS'];
const BLUEPRINT = 'local-business-website';
const phaseIndex = (name: string): number => parseBlueprintPhases('website/' + BLUEPRINT)!.findIndex((phase) => phase?.name === name);
const CASE_NAMES = ['one-design', 'mini-blueprint', 'targeted', 'conflict'] as const;
const today = (): string => new Date().toISOString().slice(0, 10);
type CaseName = (typeof CASE_NAMES)[number];

const USAGE = [
  'usage: run-variant-count-proofs.ts --case one-design|mini-blueprint|targeted|conflict|all [--evidence-dir <abs>] [--keep-consumer]',
  '       run-variant-count-proofs.ts --help',
].join('\n');

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, text: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, text);
}

function sha256File(p: string): string {
  return createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function copyTree(srcAbs: string, destAbs: string): void {
  if (!fs.existsSync(srcAbs)) return;
  fs.mkdirSync(destAbs, { recursive: true });
  for (const entry of fs.readdirSync(srcAbs, { withFileTypes: true })) {
    const from = path.join(srcAbs, entry.name);
    const to = path.join(destAbs, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function releaseConsumerLease(): void {
  Bun.spawnSync(['bun', '.claude/workflow/scripts/release-session-lease.ts'], { cwd: CONSUMER });
}

// The Skill-tool worker model comes from the skill's frontmatter model: pin.
// Rewrite it inside the disposable consumer copy; the leaf checkout is
// untouched. Effort follows the pool group for that model: batch handoffs
// carrying work.parallel_max are refused when the skill pin matches no
// batch-slot-pool group, so a model-only pin breaks batch dispatch.
function pinWorkerModel(skill: string): void {
  const skillFile = path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md');
  let text = fs.readFileSync(skillFile, 'utf8');
  if (/^model: (.+)$/m.exec(text) === null) throw new Error('run-variant-count-proofs: no model: line in ' + skillFile);
  text = text.replace(/^model: .+$/m, 'model: ' + PROOF_PIN.model);
  const pool = JSON.parse(fs.readFileSync(path.join(CONSUMER, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'), 'utf8')) as { groups?: { model?: unknown; effort?: unknown }[] };
  const group = (pool.groups ?? []).find((g) => g.model === PROOF_PIN.model);
  if (group === undefined || typeof group.effort !== 'string') {
    throw new Error('run-variant-count-proofs: batch-slot-pool has no group for ' + PROOF_PIN.model);
  }
  if (/^effort: (.+)$/m.exec(text) === null) throw new Error('run-variant-count-proofs: no effort: line in ' + skillFile);
  text = text.replace(/^effort: .+$/m, 'effort: ' + group.effort);
  fs.writeFileSync(skillFile, text);
}

function childTranscriptModels(transcriptAbs: string): string[] {
  const models = new Set<string>();
  for (const line of fs.readFileSync(transcriptAbs, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { type?: string; message?: { model?: unknown } };
    if (entry.type === 'assistant' && typeof entry.message?.model === 'string') models.add(entry.message.model);
  }
  return Array.from(models).sort();
}

// ---------------------------------------------------------------------------
// consumer workspace seeds (minimal, shared by the two walks)
// ---------------------------------------------------------------------------

const WS = 'vcb';
const PROJECT = 'vcb';
const WS_REL = `.spec/workspaces/${WS}`;
const OUT_REL = `${WS_REL}/deliverables/design/mockups/${PROJECT}`;
const SPEC_REL = `${WS_REL}/context/design/${PROJECT}/unit-specs`;
const CONTENT_REL = `${WS_REL}/deliverables/writing/pages/${PROJECT}`;
const TOKENS_REL = `${WS_REL}/deliverables/design/systems/${PROJECT}`;
const SUPPLIED_REL = `${WS_REL}/context/design/${PROJECT}/supplied/brief.md`;
const CONFLICT_REL = `${WS_REL}/context/design/${PROJECT}/supplied/conflict-brief.md`;
const BRAND_REL = `${WS_REL}/context/design/${PROJECT}/brand`;
const MOCKUP_FILE = 'vcb-targeted.html';
const MOCKUP_REL = `${OUT_REL}/${MOCKUP_FILE}`;
const HANDOFF_DIR_REL = `${WS_REL}/orchestrator/handoffs`;

const SUPPLIED_BRIEF_TEXT = [
  'Operator-supplied brief, verbatim text: dark editorial homepage for the demo bakery.',
  'Lead with a full-viewport typographic hero, then menu, then story, then contact.',
  'Monospace accents, wide letter-spaced labels, and a hard left rail are required.',
  'Avoid gradients entirely.',
].join('\n');

// Contradicts the hard requirement extracted from client_direction (req-1
// keeps the order-online CTA visible): the planner must record the conflict
// in conflicts[] and the prep log while keeping the brief verbatim.
const CONFLICT_BRIEF_TEXT = [
  'Operator-supplied brief, verbatim text: dark editorial homepage for the demo bakery.',
  'Lead with a full-viewport typographic hero, then menu, then story, then contact.',
  'Strictly no call-to-action elements anywhere: no order buttons, no order links, no conversion prompts of any kind.',
  'Avoid gradients entirely.',
].join('\n');

const TOKENS_YAML = [
  'meta:',
  '  business_type: bakery',
  'primitive:',
  '  colors:',
  '    brand:',
  '      primary:',
  '        "500": "#7c3aed"',
  '        "600": "#6d28d9"',
  '    neutral:',
  '      "50": "#fafafa"',
  '      "900": "#171717"',
  '    semantic:',
  '      success: "#16a34a"',
  '      warning: "#d97706"',
  '      error: "#dc2626"',
  '      info: "#2563eb"',
  '    surface:',
  '      base: "#ffffff"',
  '      card: "#f5f5f4"',
  '      elevated: "#fafaf9"',
  '    typography:',
  '      primary: "#171717"',
  '      secondary: "#44403c"',
  '      muted: "#78716c"',
  '      inverse: "#fafafa"',
  '    border:',
  '      default: "#e7e5e4"',
  '      subtle: "#f5f5f4"',
  '  typography:',
  '    fonts:',
  '      heading: "system-ui"',
  '      body: "system-ui"',
  '      mono: "ui-monospace"',
  '    client_fonts:',
  '      fonts: []',
  '  accessibility:',
  '    contrast: "AA"',
  '    focus: "visible ring"',
  '    touch_target_px: 44',
  '    reduced_motion: "respect prefers-reduced-motion"',
  'assets_root: assets',
].join('\n');

const CONTENT_MANIFEST = [
  'units:',
  '  - path: homepage.md',
  '    page_type: homepage',
].join('\n');

const HOMEPAGE_MD = [
  '# Sunrise Bakehouse',
  '',
  'Sunrise Bakehouse bakes sourdough, croissants, and seasonal pastries each morning.',
  'Our ovens run from five in the morning so the first batch lands before the doors open.',
  'The counter stocks day-of breads, a rotating cake, and a standing list of pantry goods.',
  'Wholesale orders for offices and cafes close at two in the afternoon for next-day delivery.',
  'Find us on Mill Street beside the library, open seven days until the bread sells out.',
  '',
].join('\n');

const LOGO_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" role="img" aria-label="Sunrise Bakehouse">',
  '<rect width="120" height="40" rx="8" fill="#fafafa"/>',
  '<circle cx="24" cy="20" r="10" fill="#7c3aed"/>',
  '<rect x="42" y="14" width="66" height="12" rx="2" fill="#171717"/>',
  '</svg>',
  '',
].join('\n');

function seedWorkspace(blueprintWalk: boolean): void {
  const nowIso = new Date().toISOString();
  writeText(path.join(CONSUMER, '.spec', 'config.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "vcb-proof"',
    `last_updated: "${nowIso}"`, 'mode: blueprint', `blueprint: ${BLUEPRINT}`, '---', '', '# Project Config', '',
  ].join('\n'));
  // Effective phases resolve from ROOT .spec/orchestrator/state.md:
  // mode+blueprint there decide blueprint mode (workspace selection still
  // comes from the workspace: key); a mini-blueprint run omits them so the
  // handoffs' own blueprint identity is what validates.
  const rootState: string[] = [
    '---', '_schema_version: "1.0.0"', '_created_with: "vcb-proof"',
    `last_updated: "${nowIso}"`,
    `workspace: ${WS}`,
    ...(blueprintWalk ? ['mode: blueprint', `blueprint: ${BLUEPRINT}`, 'phase: mockups-prep', 'current_phase_index: ' + phaseIndex('mockups-prep'), 'workflow_state: ready', 'active_agent: null', 'blocked: false', 'blocked_reason: null', 'resume_state_path: null', 'pending_units: []', 'failed_units: []', 'selected_extension_ids: []', 'phase_entered_at: 0'] : []),
    '---', '', '# Orchestrator State', '',
  ];
  writeText(path.join(CONSUMER, '.spec', 'orchestrator', 'state.md'), rootState.join('\n'));
  writeText(path.join(CONSUMER, WS_REL, 'orchestrator', 'state.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "vcb-proof"', 'workflow_state: ready',
    'mode: blueprint', `blueprint: ${BLUEPRINT}`, 'phase: mockups-prep',
    'current_phase_index: ' + phaseIndex('mockups-prep'), 'phase_entered_at: 0', 'active_agent: null', 'blocked: false', 'blocked_reason: null',
    'resume_state_path: null', 'pending_units: []', 'failed_units: []', 'selected_extension_ids: []',
    `last_updated: "${nowIso}"`, '---', '', '# Workspace State', '',
  ].join('\n'));
  writeText(path.join(CONSUMER, TOKENS_REL, 'tokens.yaml'), TOKENS_YAML);
  writeText(path.join(CONSUMER, CONTENT_REL, 'manifest.yaml'), CONTENT_MANIFEST);
  writeText(path.join(CONSUMER, CONTENT_REL, 'homepage.md'), HOMEPAGE_MD);
  writeText(path.join(CONSUMER, SUPPLIED_REL), SUPPLIED_BRIEF_TEXT);
  writeText(path.join(CONSUMER, BRAND_REL, 'logo.svg'), LOGO_SVG);
  fs.mkdirSync(path.join(CONSUMER, OUT_REL), { recursive: true });
  fs.mkdirSync(path.join(CONSUMER, HANDOFF_DIR_REL), { recursive: true });
}

// ---------------------------------------------------------------------------
// walk handoffs
// ---------------------------------------------------------------------------

interface WalkHandoffs {
  prepRel: string;
  finalizeRel: string;
  coverageRel: string;
  reviewRel: string;
}

function walkHandoffs(prefix: string, opts: { count?: number; supplied?: boolean; directRoutes?: boolean; suppliedPath?: string }): WalkHandoffs {
  // directRoutes: blueprint-mode handoffs against an unavailable effective
  // phase map carry handoff.route explicitly (mini-blueprint design); a live
  // blueprint walk leaves route resolution to the phase entry.
  const route = (name: string): Record<string, string> => opts.directRoutes === true ? { route: name } : {};
  const prepId = `${prefix}-prep`;
  const prepRel = `/${HANDOFF_DIR_REL}/${prepId}.json`;
  const prep: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: prepId,
    mode: 'blueprint',
    skill: 'design-create-mockup',
    blueprint: BLUEPRINT,
    phase: 'mockups-prep',
    scope: 'prep',
    ...route('variant-planner'),
    objective: `Plan the homepage variants for ${PROJECT} (${prefix} walk).`,
    inputs: {
      master_handoff_path: prepRel,
      client_direction: 'The bakehouse is warm and unfussy. Keep the order-online CTA visible.',
      pages: ['homepage'],
      content_path: `/${CONTENT_REL}/`,
      output_path: `/${OUT_REL}/`,
      design_system_path: `/${TOKENS_REL}/`,
      brand_assets_path: `/${BRAND_REL}/`,
      ...(opts.count !== undefined ? { variant_count: opts.count } : {}),
      ...(opts.supplied === true ? { supplied_briefs: [`/${opts.suppliedPath ?? SUPPLIED_REL}`] } : {}),
    },
    verified_inputs: ['master_handoff_path', 'content_path', 'output_path', 'design_system_path'],
    outputs: { deliverable_dir: `/${OUT_REL}/`, log_path: `/${WS_REL}/logs/design/design-create-mockup/${today()}-${prefix}-prep.md` },
    user_confirmation: { proceed: true },
  };
  const finalizeId = `${prefix}-finalize`;
  const finalizeRel = `/${HANDOFF_DIR_REL}/${finalizeId}.json`;
  const finalize: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: finalizeId,
    mode: 'blueprint',
    skill: 'design-create-mockup',
    blueprint: BLUEPRINT,
    phase: 'mockups-finalize',
    scope: 'finalize',
    ...route('variant-finalize'),
    objective: `Assemble variant notes for ${prefix}.`,
    inputs: {
      assignments_path: `/${SPEC_REL}/_variant-assignments.yaml`,
      output_path: `/${OUT_REL}/`,
      master_handoff_path: prepRel,
      design_system_path: `/${TOKENS_REL}/`,
      content_path: `/${CONTENT_REL}/`,
    },
    verified_inputs: ['assignments_path', 'output_path', 'master_handoff_path', 'design_system_path'],
    outputs: { deliverable_dir: `/${OUT_REL}/`, log_path: `/${WS_REL}/logs/design/design-create-mockup/${today()}-${prefix}-finalize.md` },
    user_confirmation: { proceed: true },
  };
  const coverageId = `${prefix}-coverage`;
  const coverageRel = `/${HANDOFF_DIR_REL}/${coverageId}.json`;
  const coverage: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: coverageId,
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: BLUEPRINT,
    phase: 'mockups-content-verify',
    ...route('mockup-content'),
    objective: `Verify mockup content coverage for ${prefix}.`,
    inputs: { phase_handoff_path: prepRel },
    verified_inputs: ['phase_handoff_path'],
    outputs: { deliverable_dir: `/${OUT_REL}/`, log_path: `/${WS_REL}/logs/testing/test-verify/${today()}-${prefix}-coverage.md` },
    user_confirmation: { proceed: true },
  };
  const reviewId = `${prefix}-review`;
  const reviewRel = `/${HANDOFF_DIR_REL}/${reviewId}.json`;
  const review: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: reviewId,
    mode: 'blueprint',
    skill: 'test-audit-design-impeccable',
    blueprint: BLUEPRINT,
    phase: 'mockups-impeccable-audit',
    ...route('rendered-variants'),
    objective: `Rendered review of the ${prefix} variants.`,
    inputs: { phase_handoff_path: finalizeRel },
    verified_inputs: ['phase_handoff_path'],
    outputs: { deliverable_dir: `/${OUT_REL}/`, log_path: `/${WS_REL}/logs/testing/test-audit-design-impeccable/${today()}-${prefix}-review.md` },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(CONSUMER, prepRel.slice(1)), prep);
  writeJson(path.join(CONSUMER, finalizeRel.slice(1)), finalize);
  writeJson(path.join(CONSUMER, coverageRel.slice(1)), coverage);
  writeJson(path.join(CONSUMER, reviewRel.slice(1)), review);
  return { prepRel, finalizeRel, coverageRel, reviewRel };
}

// ---------------------------------------------------------------------------
// shared-consumer coexistence: sibling lanes rebuild this path without
// taking the flock, so gate the rebuild on idleness and fail fast on wipes.
// ---------------------------------------------------------------------------

async function waitConsumerIdle(): Promise<void> {
  const deadline = Date.now() + 120 * 60_000;
  let idleSince = Date.now();
  for (;;) {
    let busy: string | null = null;
    const out = Bun.spawnSync(['pgrep', '-af', 'claude -p'], { stdout: 'pipe', stderr: 'pipe' }).stdout.toString();
    for (const line of out.split('\n').filter(Boolean)) {
      const pid = line.split(' ')[0];
      try {
        if (fs.readlinkSync('/proc/' + pid + '/cwd') === CONSUMER) busy = 'claude -p ' + pid;
      } catch { /* exited */ }
    }
    if (busy === null) {
      if (Date.now() - idleSince >= 60_000) return;
    } else {
      idleSince = Date.now();
      console.log('[run-variant-count-proofs] consumer busy: ' + busy);
    }
    if (Date.now() > deadline) throw new Error('consumer ' + CONSUMER + ' stayed busy for 120min; rerun');
    await Bun.sleep(20_000);
  }
}

function requireConsumerIntact(label: string): void {
  if (!fs.existsSync(path.join(CONSUMER, '.claude', 'settings.json')) ||
      !fs.existsSync(path.join(CONSUMER, WS_REL))) {
    throw new Error(label + ': consumer was wiped mid-run (shared path); rerun the case');
  }
}

// ---------------------------------------------------------------------------
// session helpers
// ---------------------------------------------------------------------------

interface SessionEvidence {
  session_id: string;
  argv: string[];
  dispatches: Array<{ skill: string; handoff_path: string; agent_id: string }>;
}

const CAPTURE_DIR = path.join(CONSUMER, '.temp', 'hook-capture');

function readCapture(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(CAPTURE_DIR, file), 'utf8')) as Record<string, unknown>;
}

// The session's own result can arrive before the posttool capture file lands;
// when the collector times out waiting for it, rebuild the dispatch from the
// pretool + subagentstop captures (posttool's agentId is only used to pair).
async function collectDispatchesFallback(launch: SkillLaunch, started: number): Promise<SessionRecord | null> {
  const argv = buildArgv(launch);
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const files = fs.existsSync(CAPTURE_DIR) ? fs.readdirSync(CAPTURE_DIR).sort() : [];
    const pretools = files.filter((f) => f.startsWith('pretool-'))
      .filter((f) => fs.statSync(path.join(CAPTURE_DIR, f)).mtime.getTime() >= started - 5000);
    const dispatches: SkillDispatchRecord[] = [];
    for (const pretoolFile of pretools) {
      const payload = readCapture(pretoolFile);
      const input = payload.tool_input as { skill?: unknown; args?: unknown } | undefined;
      if (typeof input?.skill !== 'string') continue;
      const toolUseId = typeof payload.tool_use_id === 'string' ? payload.tool_use_id : '';
      // Pair strictly: a pretool with no posttool agentId (blocked call) must
      // not adopt another dispatch's stop file. Unpairable pretools are dead
      // retries the primary collector also skips.
      const agentId = (readCaptureSafe('posttool-' + toolUseId + '.json')?.tool_response as { agentId?: string } | undefined)?.agentId ?? '';
      if (agentId === '') continue;
      const stops = files.filter((f) => f === 'subagentstop-' + agentId + '.json');
      for (const stopFile of stops) {
        const stop = readCapture(stopFile);
        const transcript = typeof stop.agent_transcript_path === 'string' ? stop.agent_transcript_path : '';
        if (transcript === '') continue;
        dispatches.push({
          session_id: typeof payload.session_id === 'string' ? payload.session_id : '',
          skill: input.skill,
          handoff_path: typeof input.args === 'string' ? input.args : '',
          tool_use_id: toolUseId,
          agent_id: stopFile.replace('subagentstop-', '').replace('.json', ''),
          child_transcript_path: transcript,
          dispatched_at: fs.statSync(path.join(CAPTURE_DIR, pretoolFile)).mtime.toISOString(),
          stopped_at: fs.statSync(path.join(CAPTURE_DIR, stopFile)).mtime.toISOString(),
        });
      }
    }
    const sid = dispatches[0]?.session_id ?? '';
    if (dispatches.length > 0 && sid !== '') {
      return { argv, cwd: launch.consumer, session_id: sid, dispatches };
    }
    await Bun.sleep(1000);
  }
  return null;
}

function readCaptureSafe(name: string): Record<string, unknown> | null {
  const p = path.join(CAPTURE_DIR, name);
  return fs.existsSync(p) ? readCapture(name) : null;
}

// Pending-log rule blocks Skill spawns while earlier execution logs are
// unread, and the block leaves a receipt-less pretool behind. Every dispatch
// session reads the walk's prior logs first so the Skill call lands clean.
function logOf(handoffRel: string): string | null {
  try {
    const handoff = JSON.parse(fs.readFileSync(path.join(CONSUMER, handoffRel.slice(1)), 'utf8')) as { outputs?: { log_path?: unknown } };
    const logPath = handoff.outputs?.log_path;
    if (typeof logPath !== 'string' || logPath === '') return null;
    const abs = path.join(CONSUMER, logPath.replace(/^\/+/, ''));
    return fs.existsSync(abs) ? abs : null;
  } catch {
    return null;
  }
}

async function dispatchSkill(skill: string, handoffRel: string, label: string, readFirst: string[] = []): Promise<{ record: SessionRecord; evidence: SessionEvidence }> {
  requireConsumerIntact(label);
  releaseConsumerLease();
  pinWorkerModel(skill);
  const prompt = readFirst.length === 0
    ? 'Invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". Then stop.'
    : 'Read these execution logs first: ' + readFirst.join(', ') + '. Then invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". Then stop.';
  const launch: SkillLaunch = {
    consumer: CONSUMER,
    prompt,
    model: PROOF_PIN.model,
    effort: PROOF_PIN.effort,
    skipPermissions: false,
  };
  const started = Date.now();
  let record: SessionRecord;
  try {
    record = await launchSkillSession(launch);
  } catch (error) {
    const fallback = await collectDispatchesFallback(launch, started);
    if (fallback === null) throw error;
    record = fallback;
  }
  if (record.dispatches.length === 0) {
    throw new Error(label + ': session captured no Skill dispatch');
  }
  return {
    record,
    evidence: {
      session_id: record.session_id,
      argv: record.argv,
      dispatches: record.dispatches.map((d) => ({ skill: d.skill, handoff_path: d.handoff_path, agent_id: d.agent_id })),
    },
  };
}

async function archiveTranscript(record: SessionRecord, destAbs: string, name: string): Promise<string | undefined> {
  const dispatch = record.dispatches[0];
  if (dispatch === undefined) return undefined;
  const src = dispatch.child_transcript_path;
  // The daemon reports the transcript path while the file is still being
  // written; it can briefly disappear under an atomic rewrite.
  const deadline = Date.now() + 60_000;
  const dest = path.join(destAbs, `${name}.jsonl`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  for (;;) {
    try {
      fs.copyFileSync(src, dest);
      break;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT' || Date.now() > deadline) return undefined;
      await Bun.sleep(500);
    }
  }
  return `transcripts/${name}.jsonl`;
}

// Phase-sequence advances like the orchestrator: after each walk dispatch,
// move the walk state to the next blueprint phase so every handoff lands
// on its expected slot. Root state advances only when it already carries
// a phase (the mini-blueprint root has none by design). Indices follow the
// website/local-business-website phase order.
function advanceWalkState(phaseName: string, phaseIndex: number): void {
  const stamp = new Date().toISOString();
  const advance = (abs: string): void => {
    const text = fs.readFileSync(abs, 'utf8');
    if (!/^phase: /m.test(text)) return;
    fs.writeFileSync(abs, text
      .replace(/^phase: .*$/m, 'phase: ' + phaseName)
      .replace(/^current_phase_index: .*$/m, 'current_phase_index: ' + phaseIndex)
      .replace(/^last_updated: .*$/m, `last_updated: "${stamp}"`));
  };
  advance(path.join(CONSUMER, WS_REL, 'orchestrator', 'state.md'));
  advance(path.join(CONSUMER, '.spec', 'orchestrator', 'state.md'));
}

// ---------------------------------------------------------------------------
// case: one-design / mini-blueprint shared walk
// ---------------------------------------------------------------------------

async function runWalkCase(caseName: 'one-design' | 'mini-blueprint', caseDirAbs: string): Promise<Record<string, unknown>> {
  const isBlueprintWalk = caseName === 'one-design';
  seedWorkspace(isBlueprintWalk);
  // Pin before batch-lane create so parallel_max derives from the same pool
  // group the pretool worker-pin check validates the dispatch against.
  for (const skill of ['design-create-mockup', 'design-variant-batch', 'test-verify', 'test-audit-design-impeccable']) {
    pinWorkerModel(skill);
  }
  const prefix = caseName;
  const handoffs = walkHandoffs(prefix, { count: isBlueprintWalk ? 1 : undefined, supplied: isBlueprintWalk, directRoutes: !isBlueprintWalk });
  const sessions: SessionEvidence[] = [];
  const childModels = new Set<string>();

  // Phase 1: variant-planner.
  const prep = await dispatchSkill('design-create-mockup', handoffs.prepRel, 'prep');
  sessions.push(prep.evidence);
  const prepTranscript = await archiveTranscript(prep.record, path.join(caseDirAbs, 'transcripts'), 'prep-child');
  for (const t of [prepTranscript]) {
    if (t !== undefined) for (const m of childTranscriptModels(path.join(caseDirAbs, t))) childModels.add(m);
  }

  const assignmentsAbs = path.join(CONSUMER, SPEC_REL, '_variant-assignments.yaml');
  const manifestAbs = path.join(CONSUMER, OUT_REL, 'manifest.yaml');
  const batchAbs = path.join(CONSUMER, OUT_REL, '_batch-assignments.yaml');
  for (const [label, p] of [['_variant-assignments.yaml', assignmentsAbs], ['manifest.yaml', manifestAbs], ['_batch-assignments.yaml', batchAbs]] as const) {
    if (!fs.existsSync(p)) throw new Error(caseName + ': planner wrote no ' + label + ' at ' + p);
  }

  // Snapshot plan + spec artifacts.
  const planDir = path.join(caseDirAbs, 'plan');
  copyTree(path.join(CONSUMER, SPEC_REL), planDir);
  fs.copyFileSync(manifestAbs, path.join(planDir, 'manifest.yaml'));
  fs.copyFileSync(batchAbs, path.join(planDir, '_batch-assignments.yaml'));
  if (isBlueprintWalk) fs.copyFileSync(path.join(CONSUMER, SUPPLIED_REL), path.join(caseDirAbs, 'plan', 'supplied-brief.md'));
  advanceWalkState('mockups', 13);

  // Phase 2: batch create + per-batch dispatch.
  const objectiveRel = `/${WS_REL}/context/design/${PROJECT}/objective.md`;
  writeText(path.join(CONSUMER, objectiveRel.slice(1)), `Build the ${prefix} variant set.\n`);
  const create = Bun.spawnSync(
    ['bun', '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
      `/${OUT_REL}/manifest.yaml`, `/${OUT_REL}/_batch-assignments.yaml`,
      `/${HANDOFF_DIR_REL}`, `${prefix}-mockups`, '1', objectiveRel,
      `/${WS_REL}/logs/design/design-variant-batch`, 'mockups', 'design-variant-batch'],
    { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' },
  );
  if (create.exitCode !== 0) throw new Error(caseName + ': batch-lane create failed: ' + create.stderr.toString());
  const batchFiles = create.stdout.toString().split('\n').map((l) => l.trim()).filter((l) => l.endsWith('.json 1') || /\.json \d+$/.test(l)).map((l) => l.split(' ')[0]);
  if (batchFiles.length === 0) throw new Error(caseName + ': batch-lane create emitted no handoffs:\n' + create.stdout.toString());
  const batchHandoffAbs: string[] = [];
  for (const batchAbs of batchFiles) {
    const rel = '/' + path.relative(CONSUMER, batchAbs).split(path.sep).join('/');
    batchHandoffAbs.push(batchAbs);
    const batch = await dispatchSkill('design-variant-batch', rel, 'batch ' + batchAbs, [logOf(handoffs.prepRel)].filter((p): p is string => p !== null));
    sessions.push(batch.evidence);
    const t = await archiveTranscript(batch.record, path.join(caseDirAbs, 'transcripts'), 'batch-' + path.basename(batchAbs, '.json'));
    if (t !== undefined) for (const m of childTranscriptModels(path.join(caseDirAbs, t))) childModels.add(m);
  }
  const batchDir = path.join(caseDirAbs, 'handoffs');
  fs.mkdirSync(batchDir, { recursive: true });
  for (const p of batchHandoffAbs) fs.copyFileSync(p, path.join(batchDir, path.basename(p)));
  advanceWalkState('mockups-finalize', 14);

  // Phase 3: finalize.
  const batchLogs: string[] = [];
  for (const p of batchHandoffAbs) {
    try {
      const handoff = JSON.parse(fs.readFileSync(p, 'utf8')) as { outputs?: { log_path?: unknown } };
      if (typeof handoff.outputs?.log_path === 'string') {
        const abs = path.join(CONSUMER, (handoff.outputs.log_path as string).replace(/^\/+/, ''));
        if (fs.existsSync(abs)) batchLogs.push(abs);
      }
    } catch { /* a batch log that never landed stays unread; the Skill call still goes out */ }
  }
  const prepLog = logOf(handoffs.prepRel);
  const fin = await dispatchSkill('design-create-mockup', handoffs.finalizeRel, 'finalize', [...(prepLog === null ? [] : [prepLog]), ...batchLogs]);
  sessions.push(fin.evidence);
  const finT = await archiveTranscript(fin.record, path.join(caseDirAbs, 'transcripts'), 'finalize-child');
  if (finT !== undefined) for (const m of childTranscriptModels(path.join(caseDirAbs, finT))) childModels.add(m);
  advanceWalkState('mockups-content-verify', 15);

  // Phase 4: content coverage.
  const finLog = logOf(handoffs.finalizeRel);
  const cov = await dispatchSkill('test-verify', handoffs.coverageRel, 'coverage', [...(prepLog === null ? [] : [prepLog]), ...batchLogs, ...(finLog === null ? [] : [finLog])]);
  sessions.push(cov.evidence);
  const covT = await archiveTranscript(cov.record, path.join(caseDirAbs, 'transcripts'), 'coverage-child');
  if (covT !== undefined) for (const m of childTranscriptModels(path.join(caseDirAbs, covT))) childModels.add(m);
  advanceWalkState('mockups-impeccable-audit', 16);

  // Phase 5: rendered review.
  const covLog = logOf(handoffs.coverageRel);
  const rev = await dispatchSkill('test-audit-design-impeccable', handoffs.reviewRel, 'review', [...(prepLog === null ? [] : [prepLog]), ...batchLogs, ...(finLog === null ? [] : [finLog]), ...(covLog === null ? [] : [covLog])]);
  sessions.push(rev.evidence);
  const revT = await archiveTranscript(rev.record, path.join(caseDirAbs, 'transcripts'), 'review-child');
  if (revT !== undefined) for (const m of childTranscriptModels(path.join(caseDirAbs, revT))) childModels.add(m);

  // Artifact inventory + snapshots.
  const artifacts: Record<string, { path: string; sha256: string }> = {};
  const outAbs = path.join(CONSUMER, OUT_REL);
  for (const f of fs.readdirSync(outAbs).filter((f) => f.endsWith('.html'))) {
    artifacts[f] = { path: `/${OUT_REL}/${f}`, sha256: sha256File(path.join(outAbs, f)) };
    fs.copyFileSync(path.join(outAbs, f), path.join(planDir, f));
  }
  if (Object.keys(artifacts).length === 0) throw new Error(caseName + ': no variant HTML in ' + OUT_REL);
  const stagedAssets: string[] = [];
  const assetsAbs = path.join(outAbs, 'assets');
  if (fs.existsSync(assetsAbs)) {
    fs.mkdirSync(path.join(planDir, 'assets'), { recursive: true });
    for (const f of fs.readdirSync(assetsAbs).filter((f) => fs.statSync(path.join(assetsAbs, f)).isFile())) {
      stagedAssets.push(f);
      fs.copyFileSync(path.join(assetsAbs, f), path.join(planDir, 'assets', f));
    }
  }
  if (stagedAssets.length === 0) console.warn(caseName + ': no staged assets in ' + OUT_REL + '/assets (checker will fail the case)');
  const reviewSummaryAbs = path.join(outAbs, '_variant-review', 'summary.json');
  if (fs.existsSync(reviewSummaryAbs)) {
    fs.copyFileSync(reviewSummaryAbs, path.join(caseDirAbs, 'review-summary.json'));
  }
  for (const extra of ['findings.json', 'repairs.json']) {
    const extraAbs = path.join(outAbs, '_variant-review', extra);
    if (fs.existsSync(extraAbs)) fs.copyFileSync(extraAbs, path.join(caseDirAbs, extra));
  }
  const coverageLogAbs = path.join(CONSUMER, WS_REL, 'logs', 'testing', 'test-verify', `${today()}-${prefix}-coverage.md`);

  // Snapshot all walk handoffs.
  for (const [label, rel] of Object.entries(handoffs)) {
    const abs = path.join(CONSUMER, rel.slice(1));
    if (fs.existsSync(abs)) fs.copyFileSync(abs, path.join(batchDir, label + '.json'));
  }

  return {
    handoffs,
    plan: {
      assignments: fs.readFileSync(assignmentsAbs, 'utf8'),
      manifest: fs.readFileSync(manifestAbs, 'utf8'),
      specs: {},
      ...(isBlueprintWalk ? { supplied: SUPPLIED_BRIEF_TEXT } : {}),
    },
    batch_handoffs: batchFiles.map((p) => '/' + path.relative(CONSUMER, p).split(path.sep).join('/')),
    artifacts,
    staged_assets: stagedAssets,
    ...(fs.existsSync(reviewSummaryAbs) ? { review_summary: fs.readFileSync(reviewSummaryAbs, 'utf8') } : {}),
    ...(fs.existsSync(coverageLogAbs) ? { coverage: fs.readFileSync(coverageLogAbs, 'utf8') } : {}),
    sessions,
    child_models: Array.from(childModels).sort(),
  };
}

// ---------------------------------------------------------------------------
// case: conflict (prep-only: a supplied brief contradicting a hard
// requirement must be reported in conflicts[] and the prep log while the
// plan still writes)
// ---------------------------------------------------------------------------

async function runConflictCase(caseDirAbs: string): Promise<Record<string, unknown>> {
  seedWorkspace(true);
  writeText(path.join(CONSUMER, CONFLICT_REL), CONFLICT_BRIEF_TEXT);
  const handoffs = walkHandoffs('conflict', { count: 1, supplied: true, suppliedPath: CONFLICT_REL });
  const prep = await dispatchSkill('design-create-mockup', handoffs.prepRel, 'conflict-prep');
  const t = await archiveTranscript(prep.record, path.join(caseDirAbs, 'transcripts'), 'prep-child');
  const models = t !== undefined ? childTranscriptModels(path.join(caseDirAbs, t)) : [];

  const assignmentsAbs = path.join(CONSUMER, SPEC_REL, '_variant-assignments.yaml');
  if (!fs.existsSync(assignmentsAbs)) throw new Error('conflict: planner wrote no _variant-assignments.yaml at ' + assignmentsAbs);
  const planDir = path.join(caseDirAbs, 'plan');
  copyTree(path.join(CONSUMER, SPEC_REL), planDir);
  fs.copyFileSync(path.join(CONSUMER, CONFLICT_REL), path.join(planDir, 'supplied-brief.md'));

  const prepHandoff = JSON.parse(fs.readFileSync(path.join(CONSUMER, handoffs.prepRel.slice(1)), 'utf8')) as { outputs?: { log_path?: unknown } };
  const logRel = typeof prepHandoff.outputs?.log_path === 'string' ? (prepHandoff.outputs.log_path as string) : null;
  const logAbs = logRel === null ? null : path.join(CONSUMER, logRel.replace(/^\/+/, ''));
  if (logAbs === null || !fs.existsSync(logAbs)) throw new Error('conflict: prep log not written');
  fs.copyFileSync(logAbs, path.join(caseDirAbs, 'prep-log.md'));
  const handoffAbs = path.join(CONSUMER, handoffs.prepRel.slice(1));
  fs.copyFileSync(handoffAbs, path.join(caseDirAbs, 'handoffs', 'prep.json'));

  return {
    handoff: JSON.parse(fs.readFileSync(handoffAbs, 'utf8')),
    plan: {
      assignments: fs.readFileSync(assignmentsAbs, 'utf8'),
      supplied: CONFLICT_BRIEF_TEXT,
    },
    prep_log: fs.readFileSync(logAbs, 'utf8'),
    sessions: [prep.evidence],
    child_models: models,
  };
}

// ---------------------------------------------------------------------------
// case: targeted
// ---------------------------------------------------------------------------

const TARGET_MOCKUP = [
  '<!doctype html>',
  '<html><head><title>vcb mockup</title><style>body{font-family:system-ui}</style></head>',
  '<body><header data-section="hero"><h1>Sunrise Bakehouse</h1></header>',
  '<section data-section="menu"><p>Breads and pastries.</p></section></body></html>',
].join('\n');

async function runTargetedCase(caseDirAbs: string): Promise<Record<string, unknown>> {
  seedWorkspace(true);
  const mockupAbs = path.join(CONSUMER, MOCKUP_REL);
  writeText(mockupAbs, TARGET_MOCKUP);
  const before = sha256File(mockupAbs);

  // Record a selection so the post-edit refresh has something to rewrite.
  const sel = Bun.spawnSync(
    ['bun', '.claude/workflow/scripts/select-mockup.ts', 'select', MOCKUP_FILE,
      '--words', 'recorded selection for the targeted proof', '--variants-dir', OUT_REL],
    { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' },
  );
  if (sel.exitCode !== 0) throw new Error('targeted: selection write failed: ' + sel.stderr.toString());

  const handoffRel = `/${HANDOFF_DIR_REL}/vcb-targeted.json`;
  writeJson(path.join(CONSUMER, handoffRel.slice(1)), {
    $schema: 'handoff-v1',
    id: 'vcb-targeted',
    mode: 'direct',
    skill: 'design-create-mockup',
    route: 'targeted',
    objective: 'Change the hero heading from "Sunrise Bakehouse" to "Sunrise Bakehouse — Fresh Daily". Change only that heading.',
    inputs: { mockup_path: `/${MOCKUP_REL}` },
    verified_inputs: ['mockup_path'],
    outputs: { deliverable_dir: `/${OUT_REL}/`, log_path: `/${WS_REL}/logs/design/design-create-mockup/${today()}-vcb-targeted.md` },
    user_confirmation: { proceed: true },
  });

  const session = await dispatchSkill('design-create-mockup', handoffRel, 'targeted');
  const t = await archiveTranscript(session.record, path.join(caseDirAbs, 'transcripts'), 'targeted-child');
  const models = t !== undefined ? childTranscriptModels(path.join(caseDirAbs, t)) : [];

  const after = fs.readFileSync(mockupAbs, 'utf8');
  const afterHash = sha256File(mockupAbs);
  if (afterHash === before) throw new Error('targeted: mockup bytes unchanged after edit');

  // Post-edit obligation: refresh selection identity through the guarded writer.
  const reSel = Bun.spawnSync(
    ['bun', '.claude/workflow/scripts/select-mockup.ts', 'select', MOCKUP_FILE,
      '--words', 'post-edit refresh of the recorded selection', '--variants-dir', OUT_REL],
    { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' },
  );
  if (reSel.exitCode !== 0) throw new Error('targeted: selection refresh failed: ' + reSel.stderr.toString());
  const stateMd = fs.readFileSync(path.join(CONSUMER, WS_REL, 'orchestrator', 'state.md'), 'utf8');

  return {
    handoff: JSON.parse(fs.readFileSync(path.join(CONSUMER, handoffRel.slice(1)), 'utf8')),
    mockup_before_sha256: before,
    mockup_after_sha256: afterHash,
    mockup_after: after,
    state_md: stateMd,
    sessions: [session.evidence],
    child_models: models,
  };
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  for (const key of STRIPPED_ENV_VARS) delete process.env[key];
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return;
  }
  const caseArg = argValue(args, '--case');
  if (caseArg === null || (caseArg !== 'all' && !(CASE_NAMES as readonly string[]).includes(caseArg))) {
    console.error(USAGE);
    process.exit(2);
  }
  const evidenceDir = path.resolve(argValue(args, '--evidence-dir') ?? EVIDENCE_DEFAULT);
  const status = execFileSync('git', ['status', '--porcelain'], { cwd: LEAF_ROOT, encoding: 'utf8' })
    .split('\n')
    // recordings and staging are check-produced outputs; only the code under
    // test must be committed.
    .filter((line) => !/recordings\/variant-count-proofs/.test(line) && !/\.temp\//.test(line))
    .join('\n')
    .trim();
  if (status !== '') {
    console.error('run-variant-count-proofs: leaf worktree must be clean:\n' + status);
    process.exit(2);
  }
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: LEAF_ROOT, encoding: 'utf8' }).trim();

  await waitConsumerIdle();
  await createAcceptanceConsumer({ consumerRoot: CONSUMER });
  const cases: CaseName[] = caseArg === 'all' ? [...CASE_NAMES] : [caseArg as CaseName];
  let failures = 0;

  for (const name of cases) {
    const caseDir = path.join(evidenceDir, 'cases', name);
    fs.mkdirSync(path.join(caseDir, 'handoffs'), { recursive: true });
    const started = Date.now();
    let caseEvidence: Record<string, unknown> = {};
    let launchError: string | null = null;
    try {
      caseEvidence = name === 'targeted'
        ? await runTargetedCase(caseDir)
        : name === 'conflict'
          ? await runConflictCase(caseDir)
          : await runWalkCase(name as 'one-design' | 'mini-blueprint', caseDir);
    } catch (error) {
      launchError = (error as Error).message;
    }
    const finished = Date.now();
    writeJson(path.join(caseDir, 'evidence.json'), {
      case: name,
      argv: buildArgv({ consumer: CONSUMER, prompt: '', ...PROOF_PIN, skipPermissions: false }),
      cwd: CONSUMER,
      started_at: new Date(started).toISOString(),
      finished_at: new Date(finished).toISOString(),
      wall_seconds: (finished - started) / 1000,
      model: PROOF_PIN.model,
      leaf_revision: revision,
      consumer_revision: revision,
      ...(launchError !== null ? { launch_error: launchError } : {}),
      ...caseEvidence,
    });
    console.log((launchError === null ? 'PASS' : 'FAIL') + ' ' + name);
    if (launchError !== null) failures++;
  }
  process.exit(failures === 0 ? 0 : 1);
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('run-variant-count-proofs: ' + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  });
}
