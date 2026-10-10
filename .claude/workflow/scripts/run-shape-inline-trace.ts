#!/usr/bin/env bun
/**
 * RUN SHAPE INLINE TRACE - records one real design-create-components
 * default-route run on the stem-sampling L04 fixture inside the trusted
 * consumer (plan D8/D9). createAcceptanceConsumer() refuses a dirty worktree
 * before anything is built, rebuilds the consumer-site-review lane from this
 * worktree's HEAD (emptied by consumer.dispose() at run end), then this
 * script materializes the fixture (content/ plus a
 * minimal chosen-variant.html and tokens.yaml under
 * .spec/workspaces/trace/deliverables/), writes one route:"default" handoff,
 * launches 'claude -p' via launchSkillSession with skipPermissions:false on
 * the claude-sonnet-5-5/high parent pin, copies the written artifacts into the
 * run dir, and emits TraceReceipt<ShapeInlineExtension> with receipt-relative
 * paths so the recorded run dir is replay-portable. check-shape-inline-trace
 * evaluates; this script only records and refuses malformed observations.
 *
 * Usage: bun .claude/workflow/scripts/run-shape-inline-trace.ts [--out-dir <dir>]
 * Default run root: .temp/shape-inline-trace; run dir = <root>/<head7>-<timestamp>.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  launchSkillSession,
  type SessionRecord,
  type TraceReceipt,
  type TranscriptEntry,
} from './lib/session-trace';
import { createAcceptanceConsumer } from './lib/context-acceptance-consumer';
import {
  EXPECTED_SAMPLES,
  collectToolUses,
  completedUnitCount,
  countWritesToPath,
  readTranscriptEntries,
  skillPinFromFile,
  skillSourceTree,
  summarizeSampleList,
  type ShapeInlineExtension,
} from './check-shape-inline-trace';

const ROOT = path.resolve(__dirname, '../../..');
const WORKSPACE = 'trace';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const DELIVERABLES_REL = WS_REL + '/deliverables/trace';
const CONTENT_REL = DELIVERABLES_REL + '/content';
const DESIGN_REL = DELIVERABLES_REL + '/design';
// deliverables/[agent]/[skill-dir]/[project]/... — the folder after
// deliverables/ must be a known agent ('design'), not the workspace name.
const OUTPUT_REL = WS_REL + '/deliverables/design/components/trace';
const HANDOFFS_REL = WS_REL + '/orchestrator/handoffs';
function logRel(date: string): string {
  // logs/[category]/[skill]/[YYYY-MM-DD]-[task].md
  return '/' + WS_REL + '/logs/design/' + SKILL_NAME + '/' + date + '-shape-inline.md';
}
const FIXTURE_ROOT = path.join(ROOT, '.claude', 'skills', 'design-create-components', 'kit', 'fixtures', 'stem-sampling');
const SKILL_NAME = 'design-create-components';
const HANDOFF_REL = '/' + HANDOFFS_REL + '/shape-inline-001.json';
const MODEL = 'claude-sonnet-5-5';
const EFFORT = 'high';
const DEFAULT_RUN_ROOT = path.join('.temp', 'shape-inline-trace');

// ---------------------------------------------------------------------------
// Exported helpers (pure; reusable by the checker or tests without sessions)
// ---------------------------------------------------------------------------

interface FixtureHandoff {
  skill?: unknown;
  inputs?: { pages?: unknown };
}

export function generateInlineTraceSeeds(nowIso: string): Record<string, string> {
  const files: Record<string, string> = {};

  files['.spec/config.md'] = [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "shape-inline-trace"',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Project Config',
    '',
    'Trace consumer for the shape-inline live trace run.',
    '',
  ].join('\n');

  // Root sentinel: paths.activeWorkspace() reads .spec/orchestrator/state.md
  // frontmatter; without it every runtime-path write is refused.
  files['.spec/orchestrator/state.md'] = [
    '---',
    '_schema_version: "1.0.0"',
    'workspace: ' + WORKSPACE,
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Root Orchestrator State',
    '',
  ].join('\n');

  files[WS_REL + '/orchestrator/state.md'] = [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "shape-inline-trace"',
    'workflow_state: ready',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Workspace State - ' + WORKSPACE,
    '',
  ].join('\n');

  files[DESIGN_REL + '/chosen-variant.html'] = [
    '<!doctype html>',
    '<html>',
    '<head><style>.hero{background:#123;color:#fff}.cards{display:grid}</style></head>',
    '<body>',
    '<section data-section="hero"><h1>Hero</h1><p>Lead line.</p></section>',
    '<section data-section="cards"><div class="cards"><article>Card</article></div></section>',
    '</body>',
    '</html>',
    '',
  ].join('\n');

  files[DESIGN_REL + '/tokens.yaml'] = [
    'colors:',
    '  primary: "#112233"',
    '  surface: "#ffffff"',
    '  text: "#1a1a1a"',
    'typography:',
    '  body: system-ui',
    '  heading: system-ui',
    '',
  ].join('\n');

  return files;
}

function fail(message: string): never {
  console.error('[run-shape-inline-trace] ' + message);
  process.exit(1);
}

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function copyDir(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

// Locate one file by basename: the output dir first, then the whole workspace
// tree so a child writing beside it instead of inside it is still recorded.
function findByBasename(consumer: string, outputAbs: string, basename: string): string {
  const scopes = [outputAbs, path.join(consumer, WS_REL)];
  for (const scope of scopes) {
    if (!fs.existsSync(scope)) continue;
    const stack = [scope];
    while (stack.length > 0) {
      const dir = stack.pop() as string;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.name === basename) return full;
      }
    }
  }
  fail('child did not write ' + basename + ' under ' + outputAbs + ' or the workspace tree');
}

// The handoff is written verbatim except inputs.* paths, which are rooted at
// the consumer workspace layout.
function writeHandoff(consumer: string, nowIso: string): void {
  const fixtureHandoff = JSON.parse(
    fs.readFileSync(path.join(FIXTURE_ROOT, 'handoff.json'), 'utf8'),
  ) as FixtureHandoff;
  if (fixtureHandoff.skill !== SKILL_NAME || !Array.isArray(fixtureHandoff.inputs?.pages)) {
    fail('fixture handoff.json is not a design-create-components pages handoff');
  }
  writeJson(path.join(consumer, HANDOFF_REL.slice(1)), {
    $schema: 'handoff-v1',
    id: 'shape-inline-001',
    mode: 'direct',
    skill: SKILL_NAME,
    route: 'default',
    inputs: {
      output_path: '/' + OUTPUT_REL,
      chosen_variant_path: '/' + DESIGN_REL + '/chosen-variant.html',
      design_system_path: '/' + DESIGN_REL,
      content_path: '/' + CONTENT_REL,
      pages: fixtureHandoff.inputs.pages,
    },
    verified_inputs: ['output_path', 'chosen_variant_path', 'design_system_path', 'content_path', 'pages'],
    outputs: { log_path: logRel(nowIso.slice(0, 10)), deliverable_dir: '/' + OUTPUT_REL },
  });
}

function materializeFixture(consumer: string, nowIso: string): void {
  for (const [rel, content] of Object.entries(generateInlineTraceSeeds(nowIso))) {
    const abs = path.join(consumer, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  copyDir(path.join(FIXTURE_ROOT, 'content'), path.join(consumer, CONTENT_REL));
  // output_path must exist on disk or handoff validation refuses it.
  fs.mkdirSync(path.join(consumer, OUTPUT_REL), { recursive: true });
  writeHandoff(consumer, nowIso);
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

// Copy one consumer artifact into <runDir>/artifacts/<destRel> and hash it;
// the receipt records the receipt-relative destRel, never the consumer path.
function recordArtifact(consumer: string, runDir: string, srcAbs: string, destRel: string, hashes: Record<string, string>): string {
  const dest = path.join(runDir, 'artifacts', destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(srcAbs, dest);
  hashes[path.join('artifacts', destRel).split(path.sep).join('/')] = sha256File(dest);
  return path.join('artifacts', destRel).split(path.sep).join('/');
}

async function main(): Promise<void> {
  // Scrub launcher-affecting vars so every spawned child inherits a clean env.
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;

  const args = process.argv.slice(2);
  const runRoot = path.resolve(argValue(args, '--out-dir') ?? DEFAULT_RUN_ROOT);

  // DirtyWorktreeError/ConsumerTrustError propagate: the run must not build a
  // consumer from uncommitted work. A dedicated trusted root is used because
  // the shared CONSUMER_ROOT can be rebuilt mid-run by a parallel session,
  // wiping this run's seeded .spec (observed 2026-10-08).
  const consumerRoot = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review';
  const consumer = await createAcceptanceConsumer({ consumerRoot });
  try {
    for (const key of ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL']) {
      delete process.env[key];
    }
    for (const [key, value] of Object.entries(consumer.env)) process.env[key] = value;
    delete process.env.BUN_OPTIONS;

    const head = consumer.revision;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const runId = head.slice(0, 7) + '-' + stamp;
    const runDir = path.join(runRoot, runId);
    fs.mkdirSync(runDir, { recursive: true });

    const nowIso = new Date().toISOString();
    materializeFixture(consumer.root, nowIso);

    const claudeVersion = execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();

    const prompt = 'Invoke the Skill tool with skill "' + SKILL_NAME + '" and args "' + HANDOFF_REL + '". Then stop.';
    const session: SessionRecord = await launchSkillSession({
      consumer: consumerRoot,
      prompt,
      model: MODEL,
      effort: EFFORT,
      skipPermissions: false,
    });

    if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL_NAME) {
      fail('expected exactly one ' + SKILL_NAME + ' dispatch, got ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
    }
    const dispatch = session.dispatches[0];
    if (dispatch.handoff_path !== HANDOFF_REL) {
      fail('dispatch handoff_path ' + dispatch.handoff_path + ' != ' + HANDOFF_REL);
    }

    const outputAbs = path.join(consumer.root, OUTPUT_REL);
    const sampleListAbs = findByBasename(consumer.root, outputAbs, '_sample-list.yaml');
    const inventoryAbs = findByBasename(consumer.root, outputAbs, '_section-inventory.yaml');
    const shapeDirAbs = path.join(outputAbs, 'shape-manifests');
    const shapeManifestAbs = fs.existsSync(shapeDirAbs)
      ? fs.readdirSync(shapeDirAbs).filter((f) => f.endsWith('.yaml') || f.endsWith('.yml')).sort()
      : [];
    if (shapeManifestAbs.length !== EXPECTED_SAMPLES.length) {
      fail('expected ' + EXPECTED_SAMPLES.length + ' shape-manifests/*.yaml, found ' + shapeManifestAbs.length);
    }

    const manifestAbs = path.join(consumer.root, CONTENT_REL, 'manifest.yaml');
    let sampleSummary: { sampledUnitIds: string[]; stemTotals: Record<string, number> };
    try {
      sampleSummary = summarizeSampleList(sampleListAbs);
    } catch (error) {
      fail('child wrote an unreadable _sample-list.yaml: ' + (error as Error).message);
    }
    if (JSON.stringify(sampleSummary.sampledUnitIds) !== JSON.stringify(EXPECTED_SAMPLES)) {
      fail('sampled units ' + JSON.stringify(sampleSummary.sampledUnitIds) + ' != expected ' + JSON.stringify(EXPECTED_SAMPLES));
    }
    const totals = Object.values(sampleSummary.stemTotals).reduce((sum, count) => sum + count, 0);
    if (totals !== completedUnitCount(manifestAbs)) {
      fail('stem_totals sum ' + totals + ' != completed units ' + completedUnitCount(manifestAbs));
    }

    const transcriptDest = path.join(runDir, 'child-transcript.jsonl');
    fs.copyFileSync(dispatch.child_transcript_path, transcriptDest);
    const transcriptEntries: TranscriptEntry[] = readTranscriptEntries(transcriptDest);
    const inventoryWrites = countWritesToPath(collectToolUses(transcriptEntries), path.basename(inventoryAbs));

    const hashes: Record<string, string> = {};
    hashes['child-transcript.jsonl'] = sha256File(transcriptDest);
    recordArtifact(consumer.root, runDir, sampleListAbs, '_sample-list.yaml', hashes);
    const inventoryRel = recordArtifact(consumer.root, runDir, inventoryAbs, '_section-inventory.yaml', hashes);
    recordArtifact(consumer.root, runDir, manifestAbs, 'content/manifest.yaml', hashes);
    recordArtifact(consumer.root, runDir, path.join(consumer.root, HANDOFF_REL.slice(1)), 'handoff.json', hashes);
    const shapeManifestRels = shapeManifestAbs.map((file) =>
      recordArtifact(consumer.root, runDir, path.join(shapeDirAbs, file), 'shape-manifests/' + file, hashes),
    );

    const pin = skillPinFromFile(path.join(consumer.root, '.claude', 'skills', SKILL_NAME, 'SKILL.md'));

    const extension: ShapeInlineExtension = {
      fixture: 'stem-sampling',
      source_skill_tree: skillSourceTree(head),
      capture_command: session.argv,
      claude_version: claudeVersion,
      captured_at: nowIso,
      handoff_path: HANDOFF_REL,
      expected_samples: [...EXPECTED_SAMPLES],
      sampled_unit_ids: sampleSummary.sampledUnitIds,
      stem_totals: sampleSummary.stemTotals,
      shape_manifest_paths: shapeManifestRels,
      section_inventory_path: inventoryRel,
      section_inventory_write_count: inventoryWrites,
      child_tier: { model: pin.model, effort: pin.effort, source: 'frontmatter-pin' },
      artifact_sha256: hashes,
    };

    // The dispatch record is rewritten to the receipt-relative transcript copy
    // before the receipt is written; nothing else carries a consumer path.
    dispatch.child_transcript_path = 'child-transcript.jsonl';

    const receipt: TraceReceipt<ShapeInlineExtension> = {
      label: 'live',
      source_revision: head,
      sessions: [session],
      gates: [],
      extension,
    };

    writeJson(path.join(runDir, 'trace-receipt.json'), receipt);
    writeJson(path.join(runDir, 'evidence.json'), {
      run_id: runId,
      consumer: consumer.root,
      captured_at: nowIso,
      claude_version: claudeVersion,
      session_id: session.session_id,
      dispatch: { tool_use_id: dispatch.tool_use_id, agent_id: dispatch.agent_id },
      sampled_unit_ids: sampleSummary.sampledUnitIds,
      stem_totals: sampleSummary.stemTotals,
      section_inventory_write_count: inventoryWrites,
      artifact_sha256: hashes,
    });

    console.log('run-id: ' + runId);
    console.log('consumer: ' + consumer.root + ' @ ' + head.slice(0, 7));
    console.log('receipt: ' + path.join(runDir, 'trace-receipt.json'));
    console.log('samples: ' + sampleSummary.sampledUnitIds.join(', '));
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('[run-shape-inline-trace] FAILED: ' + ((error as Error).stack ?? String(error)));
    process.exit(1);
  });
}
