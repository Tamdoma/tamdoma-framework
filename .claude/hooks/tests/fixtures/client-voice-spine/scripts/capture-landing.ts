#!/usr/bin/env bun
/**
 * Landing client-voice recording driver.
 *
 * Runs one case of the landing walk on a scratch consumer built from the
 * committed tree (createReplayConsumer). Every stage's handoff is drafted by
 * the real handoff-resolver inside the consumer with the case's recorded
 * operator values (scripts/operator-values/<case>/<stage>.json) as its
 * --overlay, and a session runs through launchSkillSession only when the
 * draft is RESOLVED; a MISSING or AMBIGUOUS draft stops the case and the
 * draft report is recorded instead of a session
 * (.claude/workflow/scripts/lib/phase-capture.ts).
 *
 *   research   info-gathering-research (write-research-voc): the known-good
 *              resolver-draft capture of a real session
 *   execution-missing
 *              copy-execution drafted with the business folder present but no
 *              prep packet: the resolver reports section_sequence_path
 *              MISSING and the case records the stop with no session
 *   wireframe  a direct wireframe-mode call: a mode:direct handoff-resolver
 *              draft on the recorded operator values, then a real session
 *              drafting from the committed scripts/fixtures/wireframe.md
 *   happy      research, copy-prep, copy-execution, copy-verify in order;
 *              copy-execution resolves section_sequence_path from the
 *              write-draft-landing-copy producer declaration
 *   stop       copy-prep without any voice source (expects MISSING_VOICE_SOURCE)
 *   neutral    copy-prep without a voice source, with neutral_draft_approval
 *   no-voc     copy-prep with an empty voc/research.md (expects NO_CUSTOMER_WORDS)
 *   no-voc-approved
 *              copy-prep with an empty voc/research.md, with no_customer_words_approval
 *   verify     one fresh copy-verify session on the deliverables recorded under
 *              landing/happy: the recorded deliverables and handoffs are staged
 *              before the draft, so nothing is rewritten
 *
 * stop, neutral and execution-missing stage voc/research.md from the committed
 * landing/happy/01-research/research-after.md before the draft.
 * no-voc cases stage the committed research/empty/01-research/research-after.md.
 * stop and neutral also remove the fixture's brand/approved-copy.md so the
 * voice-source gate still refuses.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <research|execution-missing|wireframe|happy|stop|neutral|no-voc|no-voc-approved|verify>[+<case>...]
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir() (the grant marker)
 *
 * Cases joined with + run in order in one consumer. Each case reseeds the
 * business folder, the campaign brief and the workspace before it runs, so
 * each records only its own work.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 * Cleanup removes the consumer and its ~/.claude.json trust entries on success
 * and on failure, then runs the absence check. Failure evidence lands under
 * <evidence-root>/failure-<case>-<stamp>, keeping the evidence root alive;
 * an empty root is removed.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  applySessionEnv,
  argValue,
  captureStage,
  claudeResultFor,
  CONSUMER_TOKEN,
  copyReplacing,
  declaredPin,
  fail,
  frontmatterFile,
  LANDING_FIXTURE_SOURCE as FIXTURE_SOURCE,
  loadOperatorValues,
  log,
  mergeAvailableModels,
  operatorValuesPath,
  PARENT,
  record,
  recordSession,
  releaseSessionLease,
  seedHookState,
  spawnBun,
  today,
  validateHandoff,
  writeJson,
  writeSpecRoots,
  writeText,
  type CaptureStageResult,
  type JsonObject,
  type SessionOutcome,
  type StageSpec,
  type UserOverlay,
} from './capture-shared';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { checkChildTier, launchSkillSession, type TierCheck } from '../../../../../workflow/scripts/lib/session-trace';
import { readTranscript } from '../../../../../workflow/scripts/lib/phase-capture';
import type { ResolverReport } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Failure evidence lands inside the caller's evidence root, so a caller-named
// holder collects it and a default root stays alive until it is removed.
export function failureDir(evidenceRoot: string, caseName: string): string {
  return path.join(evidenceRoot, 'failure-' + caseName + '-' + new Date().toISOString().replace(/[:.]/g, '-'));
}
const RECORDING_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/landing');
const RESEARCH_SOURCE: string = path.join(RECORDING_ROOT, 'happy', '01-research', 'research-after.md');
const EMPTY_RESEARCH_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/research/empty/01-research/research-after.md');

const CASES = ['research', 'execution-missing', 'wireframe', 'happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved', 'verify'] as const;
type CaseName = (typeof CASES)[number];

// Evidence folder pin per case: the pin of the case's first dispatched skill.
const CASE_PIN: Record<CaseName, string> = {
  research: 'opus-5-5-medium',
  'execution-missing': 'sonnet-5-5-high',
  wireframe: 'sonnet-5-5-high',
  happy: 'opus-5-5-medium',
  stop: 'sonnet-5-5-high',
  neutral: 'sonnet-5-5-high',
  'no-voc': 'sonnet-5-5-high',
  'no-voc-approved': 'sonnet-5-5-high',
  verify: 'opus-5-5-medium',
};

// Cases that consume an earlier case's recording name it in meta.json.
const CONSUMED_RECORDING: Partial<Record<CaseName, string>> = { verify: 'landing/happy' };

const BLUEPRINT = 'advertising-landing-page';
const TARGET = { workspace: 'landing-pages', blueprint: BLUEPRINT, bindings: { offer_slug: 'month-end-close-review' } } as const;
const WORKSPACE = 'landing-pages';
const PROJECT = 'month-end-close-review';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const WORKSPACE_PARTS: readonly string[] = ['deliverables', 'context', 'user', 'logs', 'orchestrator/handoffs'];
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const COPY_DIR_REL = WS_REL + '/deliverables/writing/landing-page-copy/' + PROJECT;
const BUSINESS_REL = '.spec/shared/business';
const CAMPAIGN_BRIEF_REL = BUSINESS_REL + '/campaigns/brief.md';
const APPROVED_COPY_REL = BUSINESS_REL + '/brand/approved-copy.md';
const CONVERSION_REL = BUSINESS_REL + '/goals/conversion.md';
const WIREFRAME_SOURCE: string = path.join(import.meta.dir, 'fixtures', 'wireframe.md');
const WIREFRAME_REL = WS_REL + '/user/' + PROJECT + '/wireframe.md';
const CONVERSION_MD = `# Conversion goal\n\n- cta_goal: form submit (name, restaurant, POS system, email).\n- commitment: Low. The review is free and the form is the only ask.\n- friction: the owner hands over one month of books to a stranger; the page must make the free review feel safe before the form.\n`;
const RESEARCH_REL = BUSINESS_REL + '/voc/research.md';
const RESEARCH_SKILL = 'write-research-voc';
const REPLAY_TEST_RELS: readonly string[] = [
  '.claude/hooks/tests/client-voice-spine.test.ts',
  '.claude/hooks/tests/website-writer-voice.test.ts',
  '.claude/hooks/tests/website-writer-context.test.ts',
  '.claude/hooks/tests/research-voc-context.test.ts',
  '.claude/hooks/tests/voc-research-check.test.ts',
  '.claude/hooks/tests/landing-writer-voice.test.ts',
  '.claude/hooks/tests/landing-writer-context.test.ts',
  '.claude/hooks/tests/fixtures/client-voice-spine',
];

interface SessionStageOutcome {
  kind: 'session';
  label: string;
  skill: string;
  phase: string;
  handoff_rel: string;
  expected_child: SessionOutcome['expected_child'];
  wall_ms: number;
  total_cost_usd: number | null;
  model_usage: SessionOutcome['model_usage'];
  claude_result: string;
  record: SessionOutcome['record'];
  tier: TierCheck;
  report: ResolverReport;
  operatorValues: UserOverlay;
  research_after: string | null;
}

interface StoppedStageOutcome {
  kind: 'stopped';
  label: string;
  skill: string;
  phase: string;
  handoff_rel: string;
  report: ResolverReport;
  operatorValues: UserOverlay;
}

type StageOutcome = SessionStageOutcome | StoppedStageOutcome;

interface CaseRun {
  consumer: ReplayConsumer;
  outcomes: StageOutcome[];
}

// ---------------------------------------------------------------------------
// Stage specs: the walk's phases through the resolver draft.
// ---------------------------------------------------------------------------

function operatorValues(caseName: CaseName, label: string): UserOverlay {
  return loadOperatorValues(operatorValuesPath(import.meta.dir, caseName, label), {
    date: today(),
    case: caseName,
  });
}

const handoffRelFor = (caseName: CaseName, phase: string): string =>
  HANDOFF_DIR_REL + '/landing-' + caseName + '-' + phase + '-001.json';

function stageSpec(caseName: CaseName, label: string, skill: string, phase: string): StageSpec {
  return {
    label,
    skill,
    phase,
    project: PROJECT,
    handoffRel: handoffRelFor(caseName, phase),
    operatorValues: operatorValues(caseName, label),
    stageArtifacts: [],
  };
}

function copyPrepSpec(caseName: CaseName): StageSpec {
  const spec = stageSpec(caseName, 'copy-prep', 'write-draft-landing-copy', 'copy-prep');
  // stop/neutral stage a recorded research file; the no-voc cases stage the
  // committed empty research.
  if (caseName === 'stop' || caseName === 'neutral') {
    if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture happy first');
    spec.stageArtifacts = [{ from: RESEARCH_SOURCE, to: RESEARCH_REL }];
  }
  if (caseName === 'no-voc' || caseName === 'no-voc-approved') {
    if (!fs.existsSync(EMPTY_RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, EMPTY_RESEARCH_SOURCE) + '; capture research empty first');
    spec.stageArtifacts = [{ from: EMPTY_RESEARCH_SOURCE, to: RESEARCH_REL }];
  }
  return spec;
}

function stageSpecs(caseName: CaseName): StageSpec[] {
  const research = (): StageSpec => stageSpec(caseName, 'research', RESEARCH_SKILL, 'info-gathering-research');
  const execution = (): StageSpec => stageSpec(caseName, 'copy-execution', 'write-draft-landing-copy', 'copy-execution');
  const verify = (): StageSpec => stageSpec(caseName, 'copy-verify', 'test-verify', 'copy-verify');
  switch (caseName) {
    case 'research':
      return [research()];
    case 'execution-missing': {
      // The business folder has the research; nothing wrote the prep packet,
      // so section_sequence_path reports MISSING and no session launches.
      const spec = execution();
      if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture happy first');
      spec.stageArtifacts = [{ from: RESEARCH_SOURCE, to: RESEARCH_REL }];
      return [spec];
    }
    case 'happy':
      return [research(), copyPrepSpec(caseName), execution(), verify()];
    case 'verify': {
      // The recorded deliverables and their handoffs stand in for the copy
      // stages, so the verify draft resolves against real upstream files.
      const spec = verify();
      if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture happy first');
      spec.stageArtifacts = [
        { from: path.join(RECORDING_ROOT, 'happy', 'artifacts/workspaces/landing-pages/deliverables'), to: WS_REL + '/deliverables' },
        { from: path.join(RECORDING_ROOT, 'happy', 'artifacts/workspaces/landing-pages/orchestrator/handoffs'), to: HANDOFF_DIR_REL },
        { from: RESEARCH_SOURCE, to: RESEARCH_REL },
      ];
      return [spec];
    }
    default:
      return [copyPrepSpec(caseName)];
  }
}

// ---------------------------------------------------------------------------
// Consumer: seeds and per-case reset
// ---------------------------------------------------------------------------

function seedConsumer(consumer: string): void {
  for (const rel of REPLAY_TEST_RELS) fs.rmSync(path.join(consumer, rel), { recursive: true, force: true });
  writeSpecRoots(consumer, TARGET);
}

// Every case starts from the fixture business, the campaign brief and an empty
// workspace, also when chained after another case.
function resetCase(consumer: string, caseName: CaseName): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURE_SOURCE, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  writeText(path.join(consumer, CAMPAIGN_BRIEF_REL), fs.readFileSync(path.join(FIXTURE_SOURCE, 'campaign.md'), 'utf8'));
  if (caseName === 'stop' || caseName === 'neutral') fs.rmSync(path.join(consumer, APPROVED_COPY_REL));
  for (const part of WORKSPACE_PARTS) fs.rmSync(path.join(consumer, WS_REL, part), { recursive: true, force: true });
  // A copy stage's output_path overlay value must exist on disk for the
  // resolver's overlay path check; the writer's deliverable dir is operator
  // territory, so the case seeds it like the business folder. The blueprint
  // binds goals/conversion.md, which the fixture tree lacks, so the case
  // writes it like the campaign brief.
  if (caseName !== 'research') {
    fs.mkdirSync(path.join(consumer, COPY_DIR_REL), { recursive: true });
    writeText(path.join(consumer, CONVERSION_REL), CONVERSION_MD);
  }
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

function wireframeSpecRoots(consumer: string): void {
  const head = { _schema_version: '"1.0.0"', _created_with: '"phase-capture"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...head, mode: 'direct' }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...head, workspace: WORKSPACE }, 'Orchestrator State'));
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'), frontmatterFile({ ...head, workflow_state: 'ready', mode: 'direct' }, 'Workspace State - ' + WORKSPACE));
}

// A mode:direct stage: same draft-gate-launch order as captureStage, but the
// resolver runs without blueprint/phase context so the handoff is a real
// direct call.
async function runDirectStage(run: CaseRun, spec: StageSpec): Promise<StageOutcome> {
  wireframeSpecRoots(run.consumer.root);
  for (const artifact of spec.stageArtifacts) copyReplacing(artifact.from, path.join(run.consumer.root, artifact.to), CONSUMER_TOKEN, run.consumer.root);
  const overlayRel = '.temp/phase-capture/' + spec.label + '-overlay.json';
  writeJson(path.join(run.consumer.root, overlayRel), spec.operatorValues);
  const argv = [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    spec.skill,
    '--mode', 'direct',
    '--workspace', TARGET.workspace,
    '--project', spec.project ?? PROJECT,
    '--overlay', overlayRel,
  ];
  const draft = spawnBun(run.consumer, argv);
  if (draft.status !== 0) fail('handoff-resolver draft ' + spec.label + ' exited ' + draft.status + ': ' + draft.stdout + draft.stderr);
  const report = JSON.parse(draft.stdout) as ResolverReport;
  if (report.status !== 'RESOLVED') {
    log(spec.label + ': draft ' + report.status + ' - direct stage stopped, case ends');
    return {
      kind: 'stopped',
      label: spec.label,
      skill: spec.skill,
      phase: 'direct',
      handoff_rel: spec.handoffRel,
      report,
      operatorValues: spec.operatorValues,
    };
  }
  writeJson(path.join(run.consumer.root, spec.handoffRel), report.draft_handoff);
  validateHandoff(run.consumer, spec.skill, spec.handoffRel);
  seedHookState(run.consumer.root, TARGET);
  releaseSessionLease(run.consumer);

  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const started = Date.now();
  const session = await launchSkillSession({ consumer: run.consumer.root, prompt, model: PARENT.model, effort: PARENT.effort });
  const wallMs = Date.now() - started;
  const claudeResult = fs.existsSync(path.join(run.consumer.root, '.temp', 'hook-capture', 'result-' + session.session_id + '.json'))
    ? claudeResultFor(run.consumer.root, session.session_id)
    : '{}';
  const parsed = JSON.parse(claudeResult) as { total_cost_usd?: number; modelUsage?: JsonObject };
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== spec.skill) {
    fail(spec.label + ': expected exactly one ' + spec.skill + ' dispatch, got ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
  }
  const dispatch = session.dispatches[0];
  const expected = declaredPin(run.consumer.root, spec.skill);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail(spec.label + ': checkChildTier failed: ' + tier.failure + ' (transcript ' + dispatch.child_transcript_path + ')');

  return {
    kind: 'session',
    label: spec.label,
    skill: spec.skill,
    phase: 'direct',
    handoff_rel: spec.handoffRel,
    expected_child: expected,
    wall_ms: wallMs,
    total_cost_usd: parsed.total_cost_usd ?? null,
    model_usage: parsed.modelUsage ?? null,
    claude_result: claudeResult,
    record: session,
    tier,
    report,
    operatorValues: spec.operatorValues,
    research_after: null,
  };
}

async function runCase(run: CaseRun, caseName: CaseName): Promise<void> {
  resetCase(run.consumer.root, caseName);
  if (caseName === 'wireframe') {
    const spec = stageSpec(caseName, 'wireframe', 'write-draft-landing-copy', 'wireframe');
    if (!fs.existsSync(WIREFRAME_SOURCE)) fail('missing ' + path.relative(ROOT, WIREFRAME_SOURCE));
    if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture happy first');
    spec.stageArtifacts = [
      { from: WIREFRAME_SOURCE, to: WIREFRAME_REL },
      { from: RESEARCH_SOURCE, to: RESEARCH_REL },
    ];
    run.outcomes.push(await runDirectStage(run, spec));
    return;
  }
  for (const spec of stageSpecs(caseName)) {
    const result: CaptureStageResult = await captureStage(run.consumer, TARGET, spec);
    if (result.status === 'stopped') {
      run.outcomes.push({
        kind: 'stopped',
        label: spec.label,
        skill: spec.skill,
        phase: spec.phase,
        handoff_rel: spec.handoffRel,
        report: result.report,
        operatorValues: spec.operatorValues,
      });
      log(spec.label + ': draft ' + result.report.status + ' - stage stopped, case ends');
      break;
    }
    const session = result.session ?? fail(spec.label + ': resolved result without a session record');
    const researchFile = path.join(run.consumer.root, RESEARCH_REL);
    const researchAfter = spec.skill === RESEARCH_SKILL && fs.existsSync(researchFile) ? fs.readFileSync(researchFile, 'utf8') : null;
    run.outcomes.push({
      kind: 'session',
      label: spec.label,
      skill: spec.skill,
      phase: spec.phase,
      handoff_rel: spec.handoffRel,
      expected_child: session.expected_child,
      wall_ms: session.wall_ms,
      total_cost_usd: session.total_cost_usd,
      model_usage: session.model_usage,
      claude_result: session.claude_result,
      record: session.record,
      report: result.report,
      operatorValues: spec.operatorValues,
      research_after: researchAfter,
    });
    log(spec.label + ' done: wall_ms=' + session.wall_ms + ' total_cost_usd=' + session.total_cost_usd);
    if (spec.skill === RESEARCH_SKILL && researchAfter === null) fail(spec.label + ': the session saved no ' + RESEARCH_REL);
  }
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

const sessionOutcome = (outcome: SessionStageOutcome): SessionOutcome => ({
  label: outcome.label,
  skill: outcome.skill,
  handoff_rel: outcome.handoff_rel,
  expected_child: outcome.expected_child,
  wall_ms: outcome.wall_ms,
  total_cost_usd: outcome.total_cost_usd,
  model_usage: outcome.model_usage,
  claude_result: outcome.claude_result,
  record: outcome.record,
  tier: outcome.tier,
});

const stageDir = (caseDir: string, index: number, outcome: StageOutcome): string =>
  path.join(caseDir, String(index + 1).padStart(2, '0') + '-' + outcome.label);

function recordStage(consumer: string, caseDir: string, index: number, outcome: StageOutcome): void {
  const dir = stageDir(caseDir, index, outcome);
  if (outcome.kind === 'stopped') {
    writeJson(path.join(dir, 'draft-report.json'), outcome.report);
    writeJson(path.join(dir, 'operator-values.json'), outcome.operatorValues);
    writeJson(path.join(dir, 'stop.json'), {
      status: outcome.report.status,
      phase: outcome.phase,
      skill: outcome.skill,
      unresolved_fields: [...outcome.report.missing_fields, ...outcome.report.ambiguous_fields].map((f) => f.key),
    });
    return;
  }
  recordSession(consumer, caseDir, index, sessionOutcome(outcome));
  writeJson(path.join(dir, 'draft-report.json'), outcome.report);
  writeJson(path.join(dir, 'operator-values.json'), outcome.operatorValues);
  if (outcome.research_after !== null) writeText(path.join(dir, 'research-after.md'), outcome.research_after.split(consumer).join('<consumer>'));
}

// .spec is ignored by git wherever it appears, so the consumer's
// .spec/workspaces tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of WORKSPACE_PARTS) {
    if (fs.existsSync(path.join(src, part))) record(consumer, path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part));
  }
}

export function writeRecording(dir: string, run: CaseRun): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [index, outcome] of run.outcomes.entries()) recordStage(run.consumer.root, dir, index, outcome);
  recordArtifacts(run.consumer.root, dir);
}

function writeMeta(caseDir: string, caseName: CaseName, captureCases: string, run: CaseRun, caseWallMs: number): void {
  const stopped = run.outcomes.find((outcome): outcome is StoppedStageOutcome => outcome.kind === 'stopped');
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case ' + captureCases,
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    blueprint: BLUEPRINT,
    artifact_root: '.spec (recorded under artifacts/)',
    workspace: WORKSPACE,
    project: PROJECT,
    ...(CONSUMED_RECORDING[caseName] === undefined ? {} : { consumed_copy_recording: CONSUMED_RECORDING[caseName] }),
    ...(stopped
      ? {
          stopped: {
            phase: stopped.phase,
            status: stopped.report.status,
            unresolved_fields: [...stopped.report.missing_fields, ...stopped.report.ambiguous_fields].map((f) => f.key),
          },
        }
      : {}),
    case_wall_ms: caseWallMs,
    sessions: run.outcomes
      .filter((outcome): outcome is SessionStageOutcome => outcome.kind === 'session')
      .map((o) => ({
        label: o.label,
        skill: o.skill,
        phase: o.phase,
        handoff_rel: o.handoff_rel,
        operator_values: String(run.outcomes.indexOf(o) + 1).padStart(2, '0') + '-' + o.label + '/operator-values.json',
        session_id: o.record.session_id,
        wall_ms: o.wall_ms,
        total_cost_usd: o.total_cost_usd,
        expected_child: o.expected_child,
      })),
  });
}

// ---------------------------------------------------------------------------
// Cleanup and absence check
// ---------------------------------------------------------------------------

function removeTrustEntries(prefix: string): void {
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as { projects?: Record<string, object> };
  if (data.projects === undefined) return;
  for (const key of Object.keys(data.projects)) {
    if (key.startsWith(prefix)) delete data.projects[key];
  }
  fs.writeFileSync(store, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function cleanup(evidenceRoot: string, evidenceDir: string): boolean {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
  if (fs.existsSync(evidenceRoot) && fs.readdirSync(evidenceRoot).length === 0) fs.rmSync(evidenceRoot, { recursive: true });
  removeTrustEntries(evidenceRoot);
  const keys = spawnSync('jq', ['-r', '.projects | keys[]', path.join(os.homedir(), '.claude.json')], { encoding: 'utf8' });
  if (keys.status !== 0) {
    console.error('[capture-landing] absence check: jq failed: ' + keys.stderr);
    return false;
  }
  const trusted = keys.stdout.split('\n').filter((key) => key.startsWith(evidenceRoot));
  const evidenceGone = spawnSync('test', ['!', '-e', evidenceDir]).status === 0;
  const rootGone = spawnSync('test', ['!', '-e', evidenceRoot]).status === 0;
  log('absence check: case dir absent=' + evidenceGone + ' evidence root absent=' + rootGone + ' trust entries under root=' + trusted.length);
  return evidenceGone && trusted.length === 0;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function capture(caseNames: CaseName[], evidenceRoot: string, evidenceDir: string): Promise<void> {
  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root);

  for (const caseName of caseNames) {
    const started = Date.now();
    const caseDir = path.join(RECORDING_ROOT, caseName);
    const run: CaseRun = { consumer, outcomes: [] };
    try {
      await runCase(run, caseName);
    } catch (error) {
      // Cleanup deletes the consumer: keep the partial run inside the
      // evidence root, outside the absence-checked case dir.
      const dest: string = failureDir(evidenceRoot, caseName);
      writeRecording(path.join(dest, caseName), run);
      log('failure evidence kept at ' + path.join(dest, caseName));
      throw error;
    }

    writeRecording(caseDir, run);
    const caseWallMs = Date.now() - started;
    writeMeta(caseDir, caseName, caseNames.join('+'), run, caseWallMs);
    log('recorded ' + path.relative(ROOT, caseDir) + ' case_wall_ms=' + caseWallMs);
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const caseArg = argValue(args, '--case');
  const parts: string[] = caseArg === null ? [] : caseArg.split('+');
  if (parts.length === 0 || !parts.every((p) => (CASES as readonly string[]).includes(p))) {
    console.error('usage: capture-landing.ts --case <' + CASES.join('|') + '>[+<case>...] [--evidence-root <dir>]');
    return 2;
  }
  const caseNames = parts as CaseName[];
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'landing-writing-brief-')));
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, caseNames.map((c) => c + '-' + CASE_PIN[c]).join('+'));
  let status = 0;
  try {
    await capture(caseNames, evidenceRoot, evidenceDir);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
