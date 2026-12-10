#!/usr/bin/env bun
/**
 * Review-stage client-voice capture driver (plan D12, D13).
 *
 * Places each lane's stage-4 recording into a scratch consumer built from the
 * committed tree (createReplayConsumer), applies the review plants, runs one
 * real 'claude -p' parent session that dispatches write-review-copy on the lane
 * route, and judges the reviewed copy with the same pure checks stage 5 uses.
 *
 *   pin-test  plants from --packet <dir>/<lane>.json; every lane at each of
 *             opus55-medium, opus55-high, sonnet55-medium and sonnet55-high, with the
 *             consumer's write-review-copy pin rewritten to that pin. Evidence
 *             under <evidence-root>/pin-test/<pin>/<lane>/, a summary table
 *             and pin-test/results-<lanes>.json. --lanes limits
 *             the run to the named lanes (RB3 rerun). A failed session keeps
 *             its evidence under failures/<pin>-<lane>/ and the run continues.
 *   record    the committed REVIEW_PLANTS at the live write-review-copy pin,
 *             plus the lane's next verify (website and landing test-verify
 *             sessions, satellite verify-network.ts locally). Writes
 *             fixtures/client-voice-spine/review/<lane>/ and stops at the first
 *             failure.
 *   cleanup   deletes the evidence root named by --evidence-root and its
 *             ~/.claude.json trust entries, then runs the absence check.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case pin-test --packet <dir> [--lanes website,landing]
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record [--lanes <lane,...>]
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case cleanup --evidence-root <dir>
 *
 * record/pin-test use --evidence-root when named, then $AKROGON_EVIDENCE,
 * else a fresh mkdtemp under os.tmpdir() as the evidence root (printed at
 * run start).
 *
 * Sessions run one at a time and are never retried. When the run ends its
 * consumer trees are removed; a caller-named root (flag or env) keeps the
 * record/pin-test and failures/ evidence, a default root is removed on
 * success and kept as the failure holder on failure. The worktree must be
 * clean and committed: the consumer archives HEAD.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import {
  CONSUMER_PLACEHOLDER,
  NETWORK_ID,
  RECORDING_ROOT as SATELLITE_RECORDING,
  SITE_ID,
  placeSeed,
} from '../../../../../workflow/scripts/record-satellite-write-stage';
import {
  effectiveClientAnchor,
  injectClientLink,
  sha256,
  type ClientLink,
  type LinkPlanPage,
} from '../../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import type { ReviewLane } from '../../../../../skills/write-review-copy/scripts/check-review-edit';
import {
  acceptableUnchanged,
  applyReviewPlants,
  approvedFlagged,
  editsLogged,
  parseLanePlants,
  plantResults,
  replyConflictPages,
  REVIEW_PLANTS,
  type LanePlants,
  type PlantKind,
  type ReviewPlant,
} from '../review-plants';
import {
  abs,
  applySessionEnv,
  argValue,
  blueprintPhases,
  cleanup,
  CONSUMER_TOKEN,
  declaredPin,
  fail,
  finishEvidenceRun,
  LANDING_FIXTURE_SOURCE,
  lastAssistantText,
  log,
  mergeAvailableModels,
  PARENT,
  readTranscript,
  readTree,
  record,
  recordSession,
  resolveEvidenceRoot,
  restore,
  ROOT,
  runBun,
  runSession,
  spawnBun,
  today,
  workspaceRel,
  writeJson,
  writeSpecRoots,
  writeText,
  type EvidenceRootOption,
  type JsonObject,
  type Pin,
  type SessionOutcome,
  type WorkspaceTarget,
} from './capture-shared';

// Kept-evidence root: resolved in main via capture-shared's resolveEvidenceRoot.
let EVIDENCE_ROOT: string;
// Consumer evidence dirs (pin-test-<pin>, record-<pin>) created this run.
const CONSUMER_DIRS: string[] = [];
const SPINE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine');
export const REVIEW_RECORDING_ROOT: string = path.join(SPINE, 'review');
const LANES: readonly ReviewLane[] = ['website', 'landing', 'pitch', 'satellite'];
const PIN_TESTS: readonly Pin[] = [
  { model: 'claude-opus-5-5', effort: 'medium' },
  { model: 'claude-opus-5-5', effort: 'high' },
  { model: 'claude-sonnet-5-5', effort: 'medium' },
  { model: 'claude-sonnet-5-5', effort: 'high' },
];
const REVIEW_SKILL = 'write-review-copy';
const CHECK_REVIEW_EDIT = '.claude/skills/write-review-copy/scripts/check-review-edit.ts';
const SATELLITE_SCRIPTS = '.claude/skills/write-satellite-content/scripts/';
const BUSINESS_REL = '.spec/shared/business';
const USAGE = 'usage: capture-review.ts --case <pin-test --packet <dir>|record> [--lanes <lane,...>] [--evidence-root <dir>]|cleanup --evidence-root <dir>';

/** opus55-medium style folder label for a pin. */
export const pinLabel = (pin: Pin): string => pin.model.replace('claude-', '').replace(/-/g, '') + '-' + pin.effort;

// ---------------------------------------------------------------------------
// Lanes: where the stage-4 recording goes in the consumer and what the review
// reads. copyRootRel is the writer root (outputs.deliverable_dir) that plant
// files resolve against; checkTargetRel is the check-review-edit.ts target.
// ---------------------------------------------------------------------------

export interface LaneConfig {
  target: WorkspaceTarget;
  phase: string;
  project: string;
  copyRootRel: string;
  checkTargetRel: string;
  writerHandoffRel: string;
  extraInputs: JsonObject;
  place: (consumer: ReplayConsumer) => void;
}

const WEB_WS_RECORDING: string = path.join(SPINE, 'website/happy/artifacts/workspaces/website');
const WEB_COPY_REL = '.spec/workspaces/website/deliverables/writing/pages/hollow-brook';
const LANDING_WS_RECORDING: string = path.join(SPINE, 'landing/happy/artifacts/workspaces/landing-pages');
const LANDING_COPY_REL = '.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review';
const PITCH_RECORDING: string = path.join(SPINE, 'recordings/stage-4-pitch/accept');
const PITCH_TMP_REL = '.temp/client-voice-spine';
const SATELLITE_ROOT_REL = 'seo/satellite-network/' + NETWORK_ID;
const SATELLITE_CONTENT_REL = SATELLITE_ROOT_REL + '/' + SITE_ID + '/04-content';
const SATELLITE_WRITER_HANDOFF = 'content-' + NETWORK_ID + '-r1-b1.json';
const SATELLITE_GATE_HANDOFF_REL = '.spec/workspaces/seo/orchestrator/handoffs/content-verify-gate-1.json';

const copyInto = (consumer: ReplayConsumer, src: string, rel: string): void => fs.cpSync(src, path.join(consumer.root, rel), { recursive: true });

export const LANE_CONFIG: Readonly<Record<ReviewLane, LaneConfig>> = {
  website: {
    target: { workspace: 'website', blueprint: 'local-business-website' },
    phase: 'content-writing-review',
    project: 'hollow-brook',
    copyRootRel: WEB_COPY_REL,
    checkTargetRel: WEB_COPY_REL,
    writerHandoffRel: '.spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json',
    extraInputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    place: (consumer) => {
      copyInto(consumer, path.join(SPINE, 'website/business'), BUSINESS_REL);
      copyInto(consumer, path.join(SPINE, 'website/inputs'), '.temp/website-inputs');
      restore(consumer.root, WEB_WS_RECORDING, path.join(consumer.root, '.spec/workspaces/website'));
    },
  },
  landing: {
    target: { workspace: 'landing-pages', blueprint: 'advertising-landing-page' },
    phase: 'copy-review',
    project: 'month-end-close-review',
    copyRootRel: LANDING_COPY_REL,
    checkTargetRel: LANDING_COPY_REL,
    writerHandoffRel: '.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json',
    extraInputs: {},
    place: (consumer) => {
      copyInto(consumer, path.join(LANDING_FIXTURE_SOURCE, 'business'), BUSINESS_REL);
      copyInto(consumer, path.join(LANDING_FIXTURE_SOURCE, 'campaign.md'), BUSINESS_REL + '/campaigns/brief.md');
      restore(consumer.root, LANDING_WS_RECORDING, path.join(consumer.root, '.spec/workspaces/landing-pages'));
    },
  },
  pitch: {
    target: { workspace: 'pitch', blueprint: 'client-pitch-presentation' },
    phase: 'pitch-copy-review',
    project: 'hollow-brook',
    copyRootRel: PITCH_TMP_REL + '/out',
    checkTargetRel: PITCH_TMP_REL + '/out/pitch-copy.json',
    writerHandoffRel: PITCH_TMP_REL + '/handoffs/pitch-copy.json',
    extraInputs: {},
    place: (consumer) => {
      copyInto(consumer, path.join(PITCH_RECORDING, 'inputs/business'), BUSINESS_REL);
      copyInto(consumer, path.join(PITCH_RECORDING, 'inputs/prospect'), '.spec/workspaces/pitch/hollow-brook/prospect');
      for (const name of ['pitch-outline.json', 'source-manifest.json']) {
        copyInto(consumer, path.join(PITCH_RECORDING, 'inputs', name), PITCH_TMP_REL + '/inputs/' + name);
      }
      copyInto(consumer, path.join(PITCH_RECORDING, 'handoff.json'), PITCH_TMP_REL + '/handoffs/pitch-copy.json');
      copyInto(consumer, path.join(PITCH_RECORDING, 'output/pitch-copy.json'), PITCH_TMP_REL + '/out/pitch-copy.json');
    },
  },
  satellite: {
    target: { workspace: 'seo', blueprint: 'satellite-network-v2' },
    phase: 'content-review',
    project: NETWORK_ID,
    copyRootRel: SATELLITE_ROOT_REL,
    checkTargetRel: SATELLITE_ROOT_REL,
    writerHandoffRel: '.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/content-handoffs/round-1/' + SATELLITE_WRITER_HANDOFF,
    extraInputs: {},
    place: (consumer) => placeSatellite(consumer),
  },
};

/** The stage-4 writer output each lane's plants apply to, keyed relative to the lane's copy root. */
export function stage4Files(lane: ReviewLane): Record<string, string> {
  if (lane === 'website') return readTree(path.join(WEB_WS_RECORDING, 'deliverables/writing/pages/hollow-brook'));
  if (lane === 'landing') return readTree(path.join(LANDING_WS_RECORDING, 'deliverables/writing/landing-page-copy/month-end-close-review'));
  if (lane === 'pitch') return { 'pitch-copy.json': fs.readFileSync(path.join(PITCH_RECORDING, 'output/pitch-copy.json'), 'utf8') };
  const bodies: Record<string, string> = readTree(path.join(SATELLITE_RECORDING, 'bodies'));
  return Object.fromEntries(Object.entries(bodies).map(([name, text]): [string, string] => [SITE_ID + '/04-content/bodies/' + name, text]));
}

// ---------------------------------------------------------------------------
// Satellite: the stage-4 network as test (e) places it, then rebound after
// the plants as a real writer output would be. verify-network is not run
// here: in the blueprint content-verify follows content-review, and it needs
// that phase entry and a copy verdict the planted network does not have yet.
// ---------------------------------------------------------------------------

interface SatelliteBrief { slug: string; page_kind: string; client_link?: ClientLink }
interface SatelliteDraft {
  client_anchor_text?: string;
  refusals?: { planned_target_url: string }[];
  anchor_judgments_body_sha256: string;
  generation: { body_sha256: string };
}

/** The final-body hash assemble-page.ts binds: client link injected, then '\n' + trimStart. */
export function satelliteFinalBodyHash(body: string, brief: SatelliteBrief, draft: SatelliteDraft): string {
  const clientLink: ClientLink | undefined = brief.client_link;
  const refused: boolean = clientLink !== undefined && (draft.refusals ?? []).some((refusal) => refusal.planned_target_url === clientLink.url);
  const link: ClientLink | undefined =
    clientLink !== undefined && clientLink.position === 'body' && !refused
      ? { ...clientLink, anchor_text: effectiveClientAnchor(clientLink, draft.client_anchor_text) }
      : undefined;
  const page: LinkPlanPage = { slug: brief.slug, page_kind: brief.page_kind, ...(link === undefined ? {} : { client_link: link }), cross_links: [] };
  return sha256('\n' + injectClientLink(body, page).body.trimStart());
}

function placeSatellite(consumer: ReplayConsumer): void {
  const root: string = consumer.root;
  placeSeed(root);
  runBun(consumer, 'prepare-briefs', [SATELLITE_SCRIPTS + 'prepare-briefs.ts', NETWORK_ID]);
  const place = (from: string, toRel: string): void =>
    writeText(path.join(root, toRel), fs.readFileSync(path.join(SATELLITE_RECORDING, from), 'utf8').split(CONSUMER_PLACEHOLDER).join(root));
  place('chrome.json', SATELLITE_CONTENT_REL + '/chrome.json');
  for (const dir of ['bodies', 'evidence']) {
    for (const name of fs.readdirSync(path.join(SATELLITE_RECORDING, dir))) place(dir + '/' + name, SATELLITE_CONTENT_REL + '/' + dir + '/' + name);
  }
  place('handoffs/round-1/' + SATELLITE_WRITER_HANDOFF, LANE_CONFIG.satellite.writerHandoffRel);
}

function rebindSatellite(consumer: ReplayConsumer, plantedSlugs: string[]): void {
  const content: string = path.join(consumer.root, SATELLITE_CONTENT_REL);
  for (const slug of plantedSlugs) {
    const evidencePath: string = path.join(content, 'evidence', slug + '.json');
    const draft = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as SatelliteDraft;
    const brief = JSON.parse(fs.readFileSync(path.join(content, 'briefs', slug + '.json'), 'utf8')) as SatelliteBrief;
    const hash: string = satelliteFinalBodyHash(fs.readFileSync(path.join(content, 'bodies', slug + '.body.md'), 'utf8'), brief, draft);
    writeJson(evidencePath, { ...draft, anchor_judgments_body_sha256: hash, generation: { ...draft.generation, body_sha256: hash } });
  }
  for (const briefName of fs.readdirSync(path.join(content, 'briefs')).sort()) {
    const slug: string = briefName.slice(0, -'.json'.length);
    runBun(consumer, 'assemble-page ' + slug, [SATELLITE_SCRIPTS + 'assemble-page.ts', path.join(content, 'briefs', briefName), path.join(content, 'bodies', slug + '.body.md')]);
  }
  runBun(consumer, 'finalize-network', [SATELLITE_SCRIPTS + 'finalize-network.ts', NETWORK_ID]);
  placeGateHandoff(consumer);
}

function placeGateHandoff(consumer: ReplayConsumer): void {
  const text: string = fs.readFileSync(path.join(SATELLITE_RECORDING, 'verify', 'gate-handoff.json'), 'utf8');
  writeText(path.join(consumer.root, SATELLITE_GATE_HANDOFF_REL), text.split(CONSUMER_PLACEHOLDER).join(consumer.root));
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

const reviewLogRel = (lane: LaneConfig): string =>
  workspaceRel(lane.target) + '/logs/writing/write-review-copy/' + today() + '-' + lane.project + '-' + lane.phase + '.md';
const handoffDirRel = (lane: LaneConfig): string => workspaceRel(lane.target) + '/orchestrator/handoffs';

const isPathKey = (key: string): boolean => key.endsWith('_path');
const pathExists = (consumer: string, value: string): boolean => fs.existsSync(path.join(consumer, value.replace(/^\//, '')));

export function reviewHandoff(lane: LaneConfig, consumer: string, laneName: ReviewLane, handoffRel: string): JsonObject {
  const entry = blueprintPhases(consumer, lane.target).find((phase) => phase.name === lane.phase) ?? fail(lane.target.blueprint + ' has no phase ' + lane.phase);
  // Step 1.5 verifies every path it lists, so a path whose file is absent (voc
  // research the skill reads only when it exists) is left out. The handoff itself
  // is written just before validation.
  const inputs: JsonObject = {
    ...Object.fromEntries(
      Object.entries({ ...(entry.inputs ?? {}), ...lane.extraInputs, previous_phase_handoff_path: abs(lane.writerHandoffRel) }).filter(
        ([key, value]) => !isPathKey(key) || pathExists(consumer, String(value)),
      ),
    ),
    phase_handoff_path: abs(handoffRel),
  };
  return {
    $schema: 'handoff-v1',
    id: 'review-' + laneName + '-001',
    mode: 'blueprint',
    skill: REVIEW_SKILL,
    blueprint: lane.target.blueprint,
    phase: lane.phase,
    route: laneName,
    objective: 'Review the finished ' + laneName + ' copy for ' + lane.project + ' and fix concrete defects in place.',
    inputs,
    verified_inputs: Object.keys(inputs).filter(isPathKey),
    outputs: { deliverable_dir: abs(lane.copyRootRel) + '/', log_path: abs(reviewLogRel(lane)) },
  };
}

function verifyHandoff(laneName: 'website' | 'landing', reviewRel: string, logRel: string): JsonObject {
  const lane: LaneConfig = LANE_CONFIG[laneName];
  const inputs: JsonObject = {
    phase_handoff_path: abs(lane.writerHandoffRel),
    previous_phase_handoff_path: abs(reviewRel),
    proper_noun_evidence_path: laneName === 'website' ? abs(BUSINESS_REL) + '/' : abs(BUSINESS_REL) + '/business/info.md',
    ...(laneName === 'landing' ? { business_data_path: abs(BUSINESS_REL) + '/' } : {}),
  };
  return {
    $schema: 'handoff-v1',
    id: 'review-' + laneName + '-verify-001',
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: lane.target.blueprint,
    phase: laneName === 'website' ? 'content-writing-verify' : 'copy-verify',
    scope: 'writing',
    route: 'writing',
    objective: 'Verify the reviewed ' + laneName + ' copy covers every required section and keeps proper nouns to the business records.',
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: { log_path: abs(logRel) },
  };
}

// ---------------------------------------------------------------------------
// One lane
// ---------------------------------------------------------------------------

type Check = { kind: PlantKind; ok: boolean };
const checks = (results: { plant: ReviewPlant; ok: boolean }[]): Check[] => results.map(({ plant, ok }) => ({ kind: plant.kind, ok }));

interface LaneResult {
  pin: Pin;
  lane: ReviewLane;
  plants: Check[];
  edits: Check[];
  approved: Check[];
  acceptable_unchanged: boolean;
  check_exit: number;
  check_output: string;
  reply_conflicts: string[];
  total_cost_usd: number | null;
  wall_ms: number;
  model_usage: JsonObject | null;
  pass: boolean;
}

interface LaneRun { outcomes: SessionOutcome[]; result: LaneResult }

const recordText = (consumer: string, text: string): string => text.split(consumer).join(CONSUMER_TOKEN);

function recordWritten(consumer: string, rel: string, dest: string): void {
  if (!fs.existsSync(path.join(consumer, rel))) fail('the session wrote no log at ' + rel);
  record(consumer, path.join(consumer, rel), dest);
}

async function runLane(consumer: ReplayConsumer, laneName: ReviewLane, plants: LanePlants, laneDir: string, withVerify: boolean): Promise<LaneRun> {
  const lane: LaneConfig = LANE_CONFIG[laneName];
  const root: string = consumer.root;
  const copyRoot: string = path.join(root, lane.copyRootRel);
  const checkTarget: string = path.join(root, lane.checkTargetRel);
  const beforeRecord: string = path.join(root, '.temp', 'review-' + laneName + '.before.json');
  fs.rmSync(laneDir, { recursive: true, force: true });
  fs.rmSync(path.join(root, BUSINESS_REL), { recursive: true, force: true });
  writeSpecRoots(root, lane.target);
  lane.place(consumer);

  const source: Record<string, string> = stage4Files(laneName);
  const planted: Record<string, string> = applyReviewPlants(plants, source);
  const changed: string[] = Object.keys(planted).filter((rel) => planted[rel] !== source[rel]);
  for (const rel of changed) writeText(path.join(copyRoot, rel), planted[rel]);
  for (const [rel, text] of Object.entries(plants.extra_files)) writeText(path.join(root, rel), text);
  if (laneName === 'satellite') rebindSatellite(consumer, changed.map((rel) => path.basename(rel, '.body.md')));

  fs.mkdirSync(path.dirname(beforeRecord), { recursive: true });
  runBun(consumer, 'check-review-edit record ' + laneName, [CHECK_REVIEW_EDIT, 'record', laneName, checkTarget, beforeRecord]);
  record(root, beforeRecord, path.join(laneDir, 'before.json'));
  record(root, copyRoot, path.join(laneDir, 'before'));

  const reviewRel: string = handoffDirRel(lane) + '/review-' + laneName + '-001.json';
  const review: SessionOutcome = await runSession(consumer, lane.target, {
    label: 'review',
    skill: REVIEW_SKILL,
    pinSkill: REVIEW_SKILL,
    phase: lane.phase,
    handoffRel: reviewRel,
    handoff: reviewHandoff(LANE_CONFIG[laneName], root, laneName, reviewRel),
  });
  const outcomes: SessionOutcome[] = [review];
  record(root, copyRoot, path.join(laneDir, 'after'));
  recordWritten(root, reviewLogRel(lane), path.join(laneDir, 'log.md'));
  const reply: string = lastAssistantText(readTranscript(review.record.dispatches[0].child_transcript_path));
  const check = spawnBun(consumer, [CHECK_REVIEW_EDIT, 'check', laneName, checkTarget, beforeRecord]);
  const diff = spawnSync('git', ['diff', '--no-index', '--', 'before', 'after'], { cwd: laneDir, encoding: 'utf8' });
  if (diff.status !== 0 && diff.status !== 1) fail('git diff --no-index exited ' + diff.status + ': ' + diff.stderr);
  writeText(path.join(laneDir, 'diff.txt'), diff.stdout);

  if (withVerify && (laneName === 'website' || laneName === 'landing')) {
    const verifyRel: string = handoffDirRel(lane) + '/review-' + laneName + '-verify-001.json';
    const verifyLogRel: string = workspaceRel(lane.target) + '/logs/testing/test-verify/' + today() + '-' + lane.project + '-' + (laneName === 'website' ? 'content-writing-verify' : 'copy-verify') + '-reviewed.md';
    outcomes.push(await runSession(consumer, lane.target, {
      label: 'verify',
      skill: 'test-verify',
      pinSkill: 'test-verify',
      phase: laneName === 'website' ? 'content-writing-verify' : 'copy-verify',
      handoffRel: verifyRel,
      handoff: verifyHandoff(laneName, reviewRel, verifyLogRel),
    }));
    recordWritten(root, verifyLogRel, path.join(laneDir, 'verify-log.md'));
  }
  if (withVerify && laneName === 'satellite') {
    const verify = spawnBun(consumer, [SATELLITE_SCRIPTS + 'verify-network.ts', NETWORK_ID, path.join(root, SATELLITE_GATE_HANDOFF_REL)]);
    writeJson(path.join(laneDir, 'verify-network.json'), { status: verify.status, stdout: recordText(root, verify.stdout), stderr: recordText(root, verify.stderr) });
    if (verify.status !== 0) fail('verify-network (reviewed) exited ' + verify.status + ': ' + verify.stdout + verify.stderr);
  }
  for (const [index, outcome] of outcomes.entries()) recordSession(root, laneDir, index, outcome);

  const before: Record<string, string> = readTree(path.join(laneDir, 'before'));
  const after: Record<string, string> = readTree(path.join(laneDir, 'after'));
  const logText: string = fs.readFileSync(path.join(laneDir, 'log.md'), 'utf8');
  const plantChecks: Check[] = checks(plantResults(plants, after));
  const editChecks: Check[] = checks(editsLogged(plants, logText));
  const approvedChecks: Check[] = checks(approvedFlagged(plants, logText, reply));
  const acceptable: boolean = acceptableUnchanged(plants, before, after);
  const result: LaneResult = {
    pin: review.expected_child,
    lane: laneName,
    plants: plantChecks,
    edits: editChecks,
    approved: approvedChecks,
    acceptable_unchanged: acceptable,
    check_exit: check.status,
    check_output: recordText(root, check.stdout + check.stderr),
    reply_conflicts: replyConflictPages(reply),
    total_cost_usd: review.total_cost_usd,
    wall_ms: review.wall_ms,
    model_usage: review.model_usage,
    pass: [...plantChecks, ...editChecks, ...approvedChecks].every((c) => c.ok) && acceptable && check.status === 0,
  };
  writeJson(path.join(laneDir, 'result.json'), result);
  return { outcomes, result };
}

// ---------------------------------------------------------------------------
// Consumers and cases
// ---------------------------------------------------------------------------

async function prepareConsumer(dir: string, pin: Pin | null): Promise<ReplayConsumer> {
  CONSUMER_DIRS.push(dir);
  fs.rmSync(dir, { recursive: true, force: true });
  const consumer: ReplayConsumer = await createReplayConsumer(dir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  if (pin !== null) {
    const skillFile: string = path.join(consumer.root, '.claude/skills', REVIEW_SKILL, 'SKILL.md');
    const text: string = fs.readFileSync(skillFile, 'utf8');
    fs.writeFileSync(skillFile, text.replace(/^model: .*$/m, 'model: ' + pin.model).replace(/^effort: .*$/m, 'effort: ' + pin.effort));
    const rewritten: Pin = declaredPin(consumer.root, REVIEW_SKILL);
    if (rewritten.model !== pin.model || rewritten.effort !== pin.effort) fail('pin rewrite left ' + JSON.stringify(rewritten) + ', wanted ' + JSON.stringify(pin));
  }
  return consumer;
}

export function keepFailure(evidenceRoot: string, laneDir: string, pin: string, lane: ReviewLane, error: Error): void {
  const dest: string = path.join(evidenceRoot, 'failures', pin + '-' + lane);
  fs.rmSync(dest, { recursive: true, force: true });
  if (fs.existsSync(laneDir)) fs.cpSync(laneDir, dest, { recursive: true });
  writeText(path.join(dest, 'error.txt'), (error.stack ?? error.message) + '\n');
  log('failure evidence kept at ' + path.relative(ROOT, dest));
}

const asError = (error: unknown): Error => (error instanceof Error ? error : new Error(String(error)));

type PinTestRun =
  | { pin: string; lane: ReviewLane; ran: true; result: LaneResult }
  | { pin: string; lane: ReviewLane; ran: false; error: string };

function summaryRow(run: PinTestRun): string {
  if (!run.ran) return [run.pin, run.lane, 'FAILED: ' + run.error.split('\n')[0]].join(' | ');
  const count = (list: Check[]): string => list.filter((c) => c.ok).length + '/' + list.length;
  const r: LaneResult = run.result;
  return [run.pin, run.lane, 'tier pass', 'plants ' + count(r.plants), 'edits ' + count(r.edits), 'approved ' + count(r.approved),
    'acceptable ' + r.acceptable_unchanged, 'check exit ' + r.check_exit, 'cost ' + r.total_cost_usd, 'wall_s ' + Math.round(r.wall_ms / 1000)].join(' | ');
}

function readPacket(dir: string): Record<ReviewLane, LanePlants> {
  return Object.fromEntries(
    LANES.map((lane): [ReviewLane, LanePlants] => [lane, parseLanePlants(JSON.parse(fs.readFileSync(path.join(dir, lane + '.json'), 'utf8')), lane)]),
  ) as Record<ReviewLane, LanePlants>;
}

async function runPinTest(packet: Record<ReviewLane, LanePlants>, lanes: readonly ReviewLane[]): Promise<number> {
  const runs: PinTestRun[] = [];
  for (const pin of PIN_TESTS) {
    const label: string = pinLabel(pin);
    const consumer: ReplayConsumer = await prepareConsumer(path.join(EVIDENCE_ROOT, 'pin-test-' + label), pin);
    for (const lane of lanes) {
      const laneDir: string = path.join(EVIDENCE_ROOT, 'pin-test', label, lane);
      try {
        runs.push({ pin: label, lane, ran: true, result: (await runLane(consumer, lane, packet[lane], laneDir, false)).result });
      } catch (thrown) {
        // RB3: a failed session keeps its evidence and the run goes on to the next lane and pin.
        const error: Error = asError(thrown);
        keepFailure(EVIDENCE_ROOT, laneDir, label, lane, error);
        runs.push({ pin: label, lane, ran: false, error: error.message });
      }
      log(summaryRow(runs[runs.length - 1]));
    }
  }
  writeJson(path.join(EVIDENCE_ROOT, 'pin-test', 'results-' + lanes.join('-') + '.json'), runs);
  console.log(['pin | lane | tier | plants | edits | approved | acceptable | check | cost | wall', ...runs.map(summaryRow)].join('\n'));
  return runs.every((run) => run.ran) ? 0 : 1;
}

function writeMeta(laneDir: string, consumer: ReplayConsumer, lane: ReviewLane, pin: Pin, outcomes: SessionOutcome[], command: string): void {
  writeJson(path.join(laneDir, 'meta.json'), {
    lane,
    capture_command: command,
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    pin,
    parent: PARENT,
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    sessions: outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      handoff_rel: o.handoff_rel,
      session_id: o.record.session_id,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      model_usage: o.model_usage,
      expected_child: o.expected_child,
    })),
  });
}

async function runRecord(lanes: readonly ReviewLane[], command: string): Promise<number> {
  const pin: Pin = declaredPin(ROOT, REVIEW_SKILL);
  const label: string = pinLabel(pin);
  const consumer: ReplayConsumer = await prepareConsumer(path.join(EVIDENCE_ROOT, 'record-' + label), null);
  for (const lane of lanes) {
    const laneDir: string = path.join(EVIDENCE_ROOT, 'record', label, lane);
    let run: LaneRun;
    try {
      run = await runLane(consumer, lane, REVIEW_PLANTS[lane], laneDir, true);
    } catch (thrown) {
      keepFailure(EVIDENCE_ROOT, laneDir, label, lane, asError(thrown));
      throw thrown;
    }
    writeMeta(laneDir, consumer, lane, pin, run.outcomes, command);
    const fixtureDir: string = path.join(REVIEW_RECORDING_ROOT, lane);
    fs.rmSync(fixtureDir, { recursive: true, force: true });
    fs.cpSync(laneDir, fixtureDir, { recursive: true });
    log(summaryRow({ pin: label, lane, ran: true, result: run.result }));
    log('recorded ' + path.relative(ROOT, fixtureDir));
  }
  return 0;
}

async function main(): Promise<number> {
  const args: string[] = process.argv.slice(2);
  const caseName: string | null = argValue(args, '--case');
  const packet: string | null = argValue(args, '--packet');
  const evidenceFlag: string | null = argValue(args, '--evidence-root');
  const lanesFlag: string | null = argValue(args, '--lanes');
  const laneArg: string[] = (lanesFlag ?? LANES.join(',')).split(',');
  const lanes: ReviewLane[] = LANES.filter((lane) => laneArg.includes(lane));
  if (caseName === 'cleanup') {
    if (evidenceFlag === null) {
      console.error('capture-review.ts: --case cleanup needs --evidence-root <dir>');
      return 2;
    }
    EVIDENCE_ROOT = path.resolve(evidenceFlag);
    return cleanup(EVIDENCE_ROOT, EVIDENCE_ROOT) ? 0 : 1;
  }
  if (caseName !== 'record' && caseName !== 'pin-test') {
    console.error(USAGE);
    return 2;
  }
  const resolvedRoot: EvidenceRootOption = resolveEvidenceRoot(evidenceFlag, 'copy-review-step-');
  const ownedRoot: boolean = !resolvedRoot.callerNamed;
  EVIDENCE_ROOT = resolvedRoot.evidenceRoot;
  log('evidence root: ' + EVIDENCE_ROOT);
  let status = 0;
  try {
    if (caseName === 'record') {
      status = await runRecord(lanes, 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record' + (lanesFlag === null ? '' : ' --lanes ' + lanesFlag));
    } else if (packet !== null && lanes.length === laneArg.length) status = await runPinTest(readPacket(path.resolve(packet)), lanes);
    else {
      console.error(USAGE);
      return 2;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    status = finishEvidenceRun(EVIDENCE_ROOT, CONSUMER_DIRS, ownedRoot, status === 0) || status;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
