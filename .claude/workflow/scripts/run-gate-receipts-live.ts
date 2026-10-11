#!/usr/bin/env bun
/**
 * RUN GATE RECEIPTS LIVE - records one real test-verify repairs-gate epilogue
 * inside a disposable consumer, then freezes the produced receipt files into
 * the committed fixture dir the checker replays (brief-4 / plan D7).
 *
 *   consumer: $TMPDIR/gate-run-receipts-live/<HEAD>/consumer
 *     (git archive HEAD + bun install; a dirty worktree aborts before the
 *     expensive session via DirtyWorktreeError)
 *   receipt:  .claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json
 *   Usage: bun run-gate-receipts-live.ts [--evidence-dir <dir>]
 *
 * The consumer fixture is one fabricated blueprint at the
 * content-writing-verify gate phase: the verified write-content handoff
 * declares a deliverable dir whose page-1.md omits the wireframe-required
 * FAQ section, so the writing route fails deterministically with a
 * missing_sections unit. The verifier writes findings.json, emit writes
 * repairs.json, and a seeded prior-run receipt pair in the sibling <id> dir
 * proves non-clobbering.
 *
 * The gate handoff's outputs.log_path sits on the canonical guarded root log
 * lane (.spec/testing/logs/test-verify/) so the recorded epilogue exercises
 * the write-findings trusted-adapter path under the real Bash/Write
 * constraints, not an unguarded stand-in.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { launchSkillSession, type SessionRecord } from './lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from './lib/satellite-replay-consumer';
import { defaultRoot } from './shared-utils';

// ---------------------------------------------------------------------------
// Fixture constants
// ---------------------------------------------------------------------------

const BLUEPRINT = 'gate-receipts-live';
const VERIFY_PHASE = 'content-writing';
const GATE_PHASE = 'content-writing-verify';
const GATE_ROUTE = 'writing';
const REPAIR_WORKER = 'write-batch';
const GATE_ID = 'gate-live-1';
const PRIOR_ID = 'prior-run-1';
const PAGE_PATH = 'page-1.md';
const UNIT_ID = 'unit-page-1';
const MODEL = 'claude-sonnet-4-5';
const EFFORT = 'medium';

const FIXTURE_REL = path.join('.claude', 'workflow', 'scripts', 'fixtures', 'gate-run-receipts');
const EPILOGUE_SOURCE = path.join('.claude', 'skills', 'test-verify', 'SKILL.md');
const LOG_REL = '/.spec/testing/logs/test-verify/2026-10-07-' + GATE_ID + '.md';
const RUN_DIR_REL = '/.spec/testing/logs/test-verify/' + GATE_ID;
const PRIOR_DIR_REL = '/.spec/testing/logs/test-verify/' + PRIOR_ID;
const PHASE_HANDOFF_REL = '/.spec/orchestrator/handoffs/' + VERIFY_PHASE + '.json';
const PREV_HANDOFF_REL = '/.spec/orchestrator/handoffs/composition.json';
const MANIFEST_REL = '/.spec/testing/gate-live/manifest.yaml';
const SPEC_REL = '/.spec/testing/gate-live/specs/' + PAGE_PATH;
const EVIDENCE_REL = '/.spec/testing/gate-live/proper-noun-evidence.json';
const WIREFRAME_REL = '/.spec/testing/gate-live/wireframe.md';
const DELIVERABLE_REL = '/.spec/testing/gate-live/deliverables';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sha256Text(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

function writeText(abs: string, text: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

// sha256 of the SKILL.md epilogue section text: '#### Repairs epilogue'
// through the next '### ' heading. Same rule the checker applies, so a SKILL.md
// epilogue edit trips epilogue-changed and forces a re-record.
export function epilogueSectionSha(skillMdAbs: string): string {
  const src = fs.readFileSync(skillMdAbs, 'utf8');
  const start = src.indexOf('#### Repairs epilogue');
  if (start < 0) throw new Error('epilogue section start not found in ' + skillMdAbs);
  const rest = src.slice(start);
  const next = rest.indexOf('\n### ');
  const section = next < 0 ? rest : rest.slice(0, next + 1);
  return sha256Text(section);
}

function skillPrompt(skill: string, args: string): string {
  return 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
}

const BLOCKED_DISPATCH_HINT =
  ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript under ~/.claude/projects/)';

// ---------------------------------------------------------------------------
// Consumer fixture
// ---------------------------------------------------------------------------

function seedBlueprint(consumer: string): void {
  const bp = path.join(consumer, '.claude', 'workspaces', 'global', 'blueprints', BLUEPRINT + '.md');
  writeText(bp, [
    '---',
    'blueprint: ' + BLUEPRINT,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: ' + VERIFY_PHASE,
    '    skill: write-content',
    '  - name: ' + GATE_PHASE,
    '    skill: test-verify',
    '    scope: fixture',
    '    route: ' + GATE_ROUTE,
    '    repairs_with: ' + REPAIR_WORKER,
    '---',
    '',
    '# ' + BLUEPRINT,
    '',
  ].join('\n'));
}

function seedState(consumer: string): void {
  const nowIso = new Date().toISOString();
  writeText(path.join(consumer, '.spec', 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "gate-run-receipts-live"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Live-replay consumer for the gate-run-receipts proof.',
    '',
  ].join('\n'));
  writeText(path.join(consumer, '.spec', 'orchestrator', 'state.md'), [
    '---',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    'phase: ' + GATE_PHASE,
    'current_phase_index: 1',
    'phase_entered_at: ' + Date.now(),
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  writeText(
    path.join(consumer, '.spec', 'orchestrator', 'git-config.yaml'),
    'git_automation:\n  enabled: false\n'
  );
}

function seedVerifiedPhase(consumer: string): void {
  // The verified write-content phase: one page unit, one required-sections
  // wireframe carrying FAQ, a deliverable that omits it.
  writeJson(path.join(consumer, PHASE_HANDOFF_REL.slice(1)), {
    $schema: 'handoff-v1',
    id: 'h-' + VERIFY_PHASE,
    mode: 'blueprint',
    skill: 'write-content',
    blueprint: BLUEPRINT,
    phase: VERIFY_PHASE,
    objective: 'Write every page unit the manifest carries.',
    inputs: {
      manifest_path: MANIFEST_REL,
      wireframe_path: WIREFRAME_REL,
      business_data_path: '/.spec/shared/business/',
    },
    outputs: {
      deliverable_dir: DELIVERABLE_REL + '/',
      log_path: '/.spec/testing/gate-runs/2026-10-07-' + VERIFY_PHASE + '.md',
    },
    work: { items: [{ unit_id: UNIT_ID }] },
  });
  writeJson(path.join(consumer, PREV_HANDOFF_REL.slice(1)), {
    $schema: 'handoff-v1',
    id: 'h-composition',
    mode: 'blueprint',
    skill: 'design-create-compositions',
    blueprint: BLUEPRINT,
    phase: 'composition',
    objective: 'Approve composition maps for the writing phase.',
    inputs: { business_data_path: '/.spec/shared/business/' },
    outputs: { log_path: '/.spec/testing/gate-runs/2026-10-07-composition.md' },
  });
  writeText(
    path.join(consumer, MANIFEST_REL.slice(1)),
    [
      'blueprint: ' + BLUEPRINT,
      'output_dir: ' + DELIVERABLE_REL,
      'units:',
      '  - unit_id: ' + UNIT_ID,
      '    path: ' + PAGE_PATH,
      '    spec_path: ' + SPEC_REL,
      '',
    ].join('\n')
  );
  writeText(path.join(consumer, SPEC_REL.slice(1)), [
    '# page-1 spec',
    '',
    'Route: /page-1/',
    'Sections: intro, faq',
    '',
  ].join('\n'));
  writeText(path.join(consumer, WIREFRAME_REL.slice(1)), [
    '# Wireframe /page-1/',
    '',
    'Required sections:',
    '- intro',
    '- faq',
    '',
  ].join('\n'));
  writeText(
    path.join(consumer, DELIVERABLE_REL.slice(1), PAGE_PATH),
    ['# Page One', '', '## intro', '', 'Written body for the intro section.', ''].join('\n')
  );
  writeJson(path.join(consumer, EVIDENCE_REL.slice(1)), { records: [] });
  fs.mkdirSync(path.join(consumer, '.spec', 'shared', 'business'), { recursive: true });
}

function seedGateHandoff(consumer: string): Record<string, unknown> {
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: GATE_ID,
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: BLUEPRINT,
    phase: GATE_PHASE,
    scope: 'fixture',
    delta: {
      enabled: true,
      reason: 'revision',
      base_handoff_id: GATE_ID + '-base',
      revision_id: 'r1',
      items_in_scope: [UNIT_ID],
      apply_to: 'phase',
      selection_reason: 'recorded run exercises the revision receipt field',
      generated_at: new Date().toISOString(),
    },
    objective: 'Verify the ' + VERIFY_PHASE + ' phase output against its wireframe contract.',
    inputs: {
      phase_handoff_path: PHASE_HANDOFF_REL,
      previous_phase_handoff_path: PREV_HANDOFF_REL,
      proper_noun_evidence_path: EVIDENCE_REL,
      business_data_path: '/.spec/shared/business/',
    },
    verified_inputs: [
      'phase_handoff_path',
      'previous_phase_handoff_path',
      'proper_noun_evidence_path',
      'business_data_path',
    ],
    outputs: { log_path: LOG_REL },
  };
  writeJson(path.join(consumer, '.spec', 'orchestrator', 'handoffs', GATE_ID + '.json'), handoff);
  return handoff;
}

function seedPriorReceipt(consumer: string): { findings: string; repairs: string } {
  const findings = JSON.stringify(
    {
      gate_handoff_id: PRIOR_ID,
      blueprint: BLUEPRINT,
      route: GATE_PHASE,
      phase: GATE_PHASE,
      scope: 'fixture',
      artifact_revision: 'r0',
      output_dir: DELIVERABLE_REL,
      verdict: 'pass',
      findings: [],
    },
    null,
    2
  ) + '\n';
  const repairs = JSON.stringify(
    {
      blueprint: BLUEPRINT,
      output_dir: DELIVERABLE_REL,
      gate_handoff_id: PRIOR_ID,
      phase: GATE_PHASE,
      scope: 'fixture',
      artifact_revision: 'r0',
      repairs: [],
    },
    null,
    2
  ) + '\n';
  const dir = path.join(consumer, PRIOR_DIR_REL.slice(1));
  writeText(path.join(dir, 'findings.json'), findings);
  writeText(path.join(dir, 'repairs.json'), repairs);
  return { findings, repairs };
}

// ---------------------------------------------------------------------------
// Post-run assertions
// ---------------------------------------------------------------------------

function assertPostRun(consumer: string, record: SessionRecord): {
  findingsAbs: string;
  repairsAbs: string;
  runDirRel: string;
} {
  const dispatch = record.dispatches.find((d) => d.skill === 'test-verify');
  if (!dispatch) {
    throw new Error('session ' + record.session_id + ' captured no test-verify dispatch' + BLOCKED_DISPATCH_HINT);
  }
  const runDirAbs = path.join(consumer, RUN_DIR_REL.slice(1));
  const findingsAbs = path.join(runDirAbs, 'findings.json');
  const repairsAbs = path.join(runDirAbs, 'repairs.json');
  if (!fs.existsSync(findingsAbs)) {
    throw new Error('epilogue wrote no findings.json at ' + RUN_DIR_REL + ' (run-dir derivation or write failed)');
  }
  if (!fs.existsSync(repairsAbs)) {
    throw new Error('epilogue wrote no repairs.json at ' + RUN_DIR_REL + ' (emit did not run)');
  }
  const findings = JSON.parse(fs.readFileSync(findingsAbs, 'utf8')) as Record<string, unknown>;
  for (const key of ['gate_handoff_id', 'phase', 'scope', 'artifact_revision'] as const) {
    if (!(key in findings)) throw new Error('findings.json missing receipt field ' + key);
  }
  if (findings.gate_handoff_id !== GATE_ID) {
    throw new Error('findings.json gate_handoff_id ' + JSON.stringify(findings.gate_handoff_id) + ' !== ' + GATE_ID);
  }
  if (findings.verdict !== 'fail') {
    throw new Error('expected fail verdict (seeded missing FAQ section), got ' + JSON.stringify(findings.verdict));
  }
  const repairs = JSON.parse(fs.readFileSync(repairsAbs, 'utf8')) as Record<string, unknown>;
  if (!Array.isArray(repairs.repairs) || repairs.repairs.length === 0) {
    throw new Error('repairs.json carries no repair units: ' + repairsAbs);
  }
  return { findingsAbs, repairsAbs, runDirRel: RUN_DIR_REL };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let evidenceDir: string | null = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--evidence-dir' && i + 1 < args.length) {
      evidenceDir = path.resolve(args[++i]!);
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log('usage: bun run-gate-receipts-live.ts [--evidence-dir <dir>]');
      process.exit(0);
    } else {
      console.error('usage: bun run-gate-receipts-live.ts [--evidence-dir <dir>]');
      process.exit(2);
    }
  }
  evidenceDir = evidenceDir ?? path.join(defaultRoot(), FIXTURE_REL);

  const root = defaultRoot();
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  // Consumers live under TMPDIR, not the worktree's .temp: the git-archive
  // clone carries its own biome.json, which the repo lint flags as a nested
  // root configuration.
  const consumerBase = path.join(process.env.TMPDIR ?? os.tmpdir(), 'gate-run-receipts-live', head);
  const consumer: ReplayConsumer = await createReplayConsumer(consumerBase);

  // The session inherits process.env; consumer.env carries the stripped set.
  Object.assign(process.env, consumer.env);

  seedBlueprint(consumer.root);
  seedState(consumer.root);
  seedVerifiedPhase(consumer.root);
  const handoff = seedGateHandoff(consumer.root);
  const prior = seedPriorReceipt(consumer.root);
  const priorFindingsAbs = path.join(consumer.root, PRIOR_DIR_REL.slice(1), 'findings.json');
  const priorRepairsAbs = path.join(consumer.root, PRIOR_DIR_REL.slice(1), 'repairs.json');

  const epilogueSha = epilogueSectionSha(path.join(consumer.root, EPILOGUE_SOURCE));

  const record: SessionRecord = await launchSkillSession({
    consumer: consumer.root,
    prompt: skillPrompt('test-verify', '/.spec/orchestrator/handoffs/' + GATE_ID + '.json'),
    model: MODEL,
    effort: EFFORT,
    skipPermissions: false,
  });

  const { findingsAbs, repairsAbs, runDirRel } = assertPostRun(consumer.root, record);

  if (fs.readFileSync(priorFindingsAbs, 'utf8') !== prior.findings) {
    throw new Error('prior findings.json mutated under ' + PRIOR_DIR_REL);
  }
  if (fs.readFileSync(priorRepairsAbs, 'utf8') !== prior.repairs) {
    throw new Error('prior repairs.json mutated under ' + PRIOR_DIR_REL);
  }

  // Epilogue-call proof: the child transcript must show the adapter calls.
  const dispatch = record.dispatches.find((d) => d.skill === 'test-verify');
  const transcriptAbs = dispatch!.child_transcript_path;
  const transcriptBytes = fs.readFileSync(transcriptAbs);
  const transcriptText = transcriptBytes.toString('utf8');
  for (const needle of ['gate-repairs.ts run-dir', 'gate-repairs.ts write-findings', 'gate-repairs.ts emit'] as const) {
    if (!transcriptText.includes(needle)) {
      throw new Error('child transcript missing epilogue call ' + needle + ': ' + transcriptAbs);
    }
  }

  // Gate log: the agent must have written outputs.log_path itself; a missing
  // or verdict-less log means the recorded run did not complete the epilogue.
  const logAbs = path.join(consumer.root, LOG_REL.slice(1));
  if (!fs.existsSync(logAbs)) {
    throw new Error('epilogue wrote no gate log at ' + LOG_REL);
  }
  const logBytes = fs.readFileSync(logAbs);
  if (!logBytes.toString('utf8').includes('FAIL')) {
    throw new Error('gate log at ' + LOG_REL + ' carries no FAIL verdict line');
  }

  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(path.join(evidenceDir, 'session.jsonl'), transcriptBytes);

  const receipt = {
    label: 'live',
    source_revision: consumer.revision,
    date: new Date().toISOString(),
    model: MODEL,
    effort: EFFORT,
    argv: record.argv,
    session_id: record.session_id,
    handoff,
    phase_handoff: JSON.parse(
      fs.readFileSync(path.join(consumer.root, PHASE_HANDOFF_REL.slice(1)), 'utf8')
    ),
    run_dir_rel: runDirRel,
    files: {
      findings: fs.readFileSync(findingsAbs, 'utf8'),
      repairs: fs.readFileSync(repairsAbs, 'utf8'),
      prior_findings: prior.findings,
      prior_repairs: prior.repairs,
      log: logBytes.toString('utf8'),
      phase_handoff: JSON.stringify(
        JSON.parse(fs.readFileSync(path.join(consumer.root, PHASE_HANDOFF_REL.slice(1)), 'utf8')),
        null,
        2
      ) + '\n',
    },
    seeded_files: [
      {
        path: '/.claude/workspaces/global/blueprints/' + BLUEPRINT + '.md',
        content: fs.readFileSync(
          path.join(consumer.root, '.claude', 'workspaces', 'global', 'blueprints', BLUEPRINT + '.md'),
          'utf8'
        ),
      },
      {
        path: '/.claude/workspaces/global/manifest.yaml',
        content: fs.readFileSync(
          path.join(consumer.root, '.claude', 'workspaces', 'global', 'manifest.yaml'),
          'utf8'
        ),
      },
      { path: MANIFEST_REL, content: fs.readFileSync(path.join(consumer.root, MANIFEST_REL.slice(1)), 'utf8') },
      { path: SPEC_REL, content: fs.readFileSync(path.join(consumer.root, SPEC_REL.slice(1)), 'utf8') },
      { path: EVIDENCE_REL, content: fs.readFileSync(path.join(consumer.root, EVIDENCE_REL.slice(1)), 'utf8') },
      { path: WIREFRAME_REL, content: fs.readFileSync(path.join(consumer.root, WIREFRAME_REL.slice(1)), 'utf8') },
      {
        path: DELIVERABLE_REL + '/' + PAGE_PATH,
        content: fs.readFileSync(path.join(consumer.root, DELIVERABLE_REL.slice(1), PAGE_PATH), 'utf8'),
      },
    ],
    transcript_path: 'session.jsonl',
    epilogue_sha256: epilogueSha,
    repair_worker: REPAIR_WORKER,
  };
  writeJson(path.join(evidenceDir, 'receipt.json'), receipt);
  console.log('consumer: ' + consumer.root);
  console.log('receipt: ' + path.join(evidenceDir, 'receipt.json'));
  console.log('run_dir: ' + runDirRel + ' verdict=fail repairs=' +
    (JSON.parse(fs.readFileSync(repairsAbs, 'utf8')) as { repairs: unknown[] }).repairs.length);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
