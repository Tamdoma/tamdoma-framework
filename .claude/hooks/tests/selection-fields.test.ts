import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import { createHash } from 'node:crypto';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';

/**
 * Selection-record coverage: the Write/Edit field guard on
 * selected_artifact_path / selected_artifact_hash / selection_log (root and
 * workspace orchestrator/state.md, ahead of the orchestrator-owned
 * allowance), the Bash pretool refusal of forked select-mockup.ts callers,
 * and the writer's select path.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'selection-fields-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const INDEX_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/index.ts');
const PRETOOL_BASH = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-bash-lease.ts');
const SELECT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts');

const ROOT_STATE = path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md');
const WS_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');
const MOCKUPS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'deliverables', 'design', 'mockups', 'fixture-site');
const UNIT_SPECS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'context', 'design', 'fixture-site', 'unit-specs');

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT
  };
}

function runHook(script: string, payload: Record<string, unknown>, timeout = 30000) {
  return spawnSync('bun', [script], {
    input: JSON.stringify(payload),
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runScript(script: string, args: string[], timeout = 30000) {
  return spawnSync('bun', [script, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

const BASE_FRONTMATTER = [
  'mode: blueprint',
  'blueprint: local-business-website',
  'phase: mockups',
  'current_phase_index: 4',
  'phase_entered_at: 1000',
  'selected_artifact_path: null',
  'selected_artifact_hash: null',
  'selection_log: []'
].join(String.fromCharCode(10));

function seedConfigAndWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join(String.fromCharCode(10)));
  fs.writeFileSync(ROOT_STATE, '---' + String.fromCharCode(10) + 'workspace: website' + String.fromCharCode(10) + '---' + String.fromCharCode(10));
  fs.mkdirSync(path.dirname(WS_STATE), { recursive: true });
  fs.writeFileSync(WS_STATE, '---' + String.fromCharCode(10) + BASE_FRONTMATTER + String.fromCharCode(10) + '---' + String.fromCharCode(10) + '# state' + String.fromCharCode(10));
}

function seedMockups(): void {
  fs.mkdirSync(MOCKUPS_DIR, { recursive: true });
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-01-warm.html'), '<html><body>warm</body></html>');
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-02-cold.html'), '<html><body>cold</body></html>');
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'operator.html'), '<html><body>operator</body></html>');
  fs.mkdirSync(UNIT_SPECS_DIR, { recursive: true });
  fs.writeFileSync(path.join(UNIT_SPECS_DIR, '_variant-assignments.yaml'), [
    'meta:',
    '  project: "fixture-site"',
    'variants:',
    '  - id: variant-01',
    '    path: variant-01-warm.html',
    '  - id: variant-02',
    '    path: variant-02-cold.html',
    ''
  ].join(String.fromCharCode(10)));
}

interface SelectionLogEntry { words?: string; source?: string; date?: string }

interface StateFrontmatter extends Record<string, unknown> {
  selection_log: SelectionLogEntry[];
}

function stateFrontmatter(statePath = WS_STATE): StateFrontmatter {
  const content = fs.readFileSync(statePath, 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  return loadYaml(match![1]) as StateFrontmatter;
}

function guardResult(filePath: string, content: string): { allowed: boolean; reason?: string } {
  const { validateSelectionFields } = require('../validation/validate-selection-fields');
  const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
  const { resetWorkspaceCache } = require('../infrastructure/paths');
  resetRepoRootCache();
  resetWorkspaceCache();
  return validateSelectionFields(filePath, content);
}

function writeHook(filePath: string, content: string, extra: Record<string, unknown> = {}) {
  return runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: 'session-selection-fields',
    tool_name: 'Write',
    tool_input: { file_path: filePath, content: content },
    ...extra
  });
}

function editHook(filePath: string, oldString: string, newString: string, extra: Record<string, unknown> = {}) {
  return runHook(INDEX_HOOK, {
    hook_event_name: 'PreToolUse',
    session_id: 'session-selection-fields',
    tool_name: 'Edit',
    tool_input: { file_path: filePath, old_string: oldString, new_string: newString },
    ...extra
  });
}

function bashHook(command: string, extra: Record<string, unknown> = {}) {
  return runHook(PRETOOL_BASH, {
    hook_event_name: 'PreToolUse',
    session_id: 'session-selection-fields',
    tool_name: 'Bash',
    tool_input: { command: command },
    ...extra
  });
}

beforeAll(() => {
  // Enforcement rules load .claude/schemas at module scope; copy them into the
  // temp repo root (same pattern as phase-advance-replays.test.ts).
  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  const lensDir = path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data');
  fs.mkdirSync(lensDir, { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
    path.join(lensDir, 'lens-connector-handoff.schema.json')
  );
  seedConfigAndWorkspace();
  seedMockups();
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('guard: workspace state.md write adding selected_artifact_path is blocked as selection-fields', () => {
  const content = fs.readFileSync(WS_STATE, 'utf8');
  const changed = content.replace('selected_artifact_path: null', 'selected_artifact_path: ".spec/x.html"');
  const r = writeHook(WS_STATE, changed);
  expect(r.status).not.toBe(0);
  expect(r.stderr + r.stdout).toContain('selection-fields');
  expect(stateFrontmatter().selected_artifact_path).toBeNull();
});

test('guard: root state.md write touching a selection field is blocked', () => {
  const rootContent = fs.readFileSync(ROOT_STATE, 'utf8');
  const changed = rootContent.replace('workspace: website', 'workspace: website' + String.fromCharCode(10) + 'selection_log: [{words: "x"}]');
  const r = writeHook(ROOT_STATE, changed);
  expect(r.status).not.toBe(0);
  expect(r.stderr + r.stdout).toContain('selection-fields');
});

test('guard: write changing only other fields is allowed', () => {
  const content = fs.readFileSync(WS_STATE, 'utf8');
  const changed = content.replace('# state', '# state' + String.fromCharCode(10) + 'notes');
  const r = writeHook(WS_STATE, changed);
  expect(r.status).toBe(0);
});

test('guard: Edit appending a selection_log row is blocked for a forked caller too', () => {
  const r = editHook(WS_STATE, 'selection_log: []', 'selection_log: [{words: "a", date: "d", source: "operator"}]', {
    agent_id: 'agent-fork-1'
  });
  expect(r.status).not.toBe(0);
  expect(r.stderr + r.stdout).toContain('selection-fields');
});

test('guard: write to a new orchestrator/state.md is allowed; hash change is blocked', () => {
  const fresh = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'fresh', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(fresh), { recursive: true });
  const withSelection = '---' + String.fromCharCode(10) + 'selected_artifact_path: "x"' + String.fromCharCode(10) + '---' + String.fromCharCode(10);
  expect(guardResult(fresh, withSelection).allowed).toBe(true);

  const content = fs.readFileSync(WS_STATE, 'utf8');
  const changed = content.replace('selected_artifact_hash: null', 'selected_artifact_hash: "deadbeef"');
  const blocked = guardResult(WS_STATE, changed);
  expect(blocked.allowed).toBe(false);
  expect(blocked.reason).toContain('selection-fields');
});

test('pretool: select-mockup.ts bash call is blocked when agent_id is present', () => {
  const r = bashHook('bun .claude/workflow/scripts/select-mockup.ts select variant-01-warm.html --words "pick" --variants-dir ' + MOCKUPS_DIR, {
    agent_id: 'agent-fork-1'
  });
  expect(r.status).not.toBe(0);
  const out = r.stderr + r.stdout;
  expect(out).toContain('[tamdoma][BLOCK][selection-writer]');
  expect(out).toMatch(/\bRead\b/);
  expect(out).toMatch(/\bGrep\b/);
  const message = out.split('\n').filter((l) => l.includes('[tamdoma][BLOCK][selection-writer]')).join('\n');
  expect(message).not.toMatch(/copy|rename|\bmove\b|\bcp\b|\bmv\b|\brun\b|running|execute|launch/i);
});

test('pretool: a helper bash call that does not name select-mockup.ts passes', () => {
  const r = bashHook('ls ' + MOCKUPS_DIR, { agent_id: 'agent-fork-1' });
  expect(r.status).toBe(0);
});

test('pretool: the same command without agent_id passes the fork check', () => {
  const r = bashHook('bun .claude/workflow/scripts/select-mockup.ts select variant-01-warm.html --words "pick" --variants-dir ' + MOCKUPS_DIR);
  expect(r.status).toBe(0);
});

test('writer: select records path, hash and a planned log row; second select appends', () => {
  const artifact = path.join(MOCKUPS_DIR, 'variant-01-warm.html');
  const first = runScript(SELECT_CLI, ['select', artifact, '--words', 'warm one', '--variants-dir', MOCKUPS_DIR]);
  expect(first.status).toBe(0);

  const fm = stateFrontmatter();
  expect(fm.selected_artifact_path).toBe('.spec/workspaces/website/deliverables/design/mockups/fixture-site/variant-01-warm.html');
  const { createHash } = require('crypto');
  const expected = createHash('sha256').update(fs.readFileSync(artifact)).digest('hex');
  expect(fm.selected_artifact_hash).toBe(expected);
  expect(Array.isArray(fm.selection_log)).toBe(true);
  expect(fm.selection_log.length).toBe(1);
  expect(fm.selection_log[0].words).toBe('warm one');
  expect(fm.selection_log[0].source).toBe('planned');
  expect(typeof fm.selection_log[0].date).toBe('string');
  // other frontmatter bytes preserved
  expect(fm.phase).toBe('mockups');

  const second = runScript(SELECT_CLI, ['select', 'operator.html', '--words', 'operator pick', '--variants-dir', MOCKUPS_DIR]);
  expect(second.status).toBe(0);
  const fm2 = stateFrontmatter();
  expect(fm2.selected_artifact_path).toBe('.spec/workspaces/website/deliverables/design/mockups/fixture-site/operator.html');
  expect(fm2.selection_log.length).toBe(2);
  expect(fm2.selection_log[1].source).toBe('operator');
  // fixture rows end with the refusal-test count assertion below

  // No --variants-dir: the default is the workspace deliverables/design/mockups
  // dir; the workspace-derived unit-specs plan still marks the entry planned.
  const third = runScript(SELECT_CLI, ['select', 'fixture-site/variant-02-cold.html', '--words', 'cold pick']);
  expect(third.status).toBe(0);
  const fm3 = stateFrontmatter();
  expect(fm3.selection_log.length).toBe(3);
  expect(fm3.selection_log[2].source).toBe('planned');
});

test('writer: refusals - missing words, outside path, missing artifact, import skeleton', () => {
  const noWords = runScript(SELECT_CLI, ['select', 'variant-01-warm.html', '--variants-dir', MOCKUPS_DIR]);
  expect(noWords.status).toBe(1);
  expect(noWords.stderr).toContain('SELECT_MOCKUP_WORDS_REQUIRED');

  const outside = runScript(SELECT_CLI, ['select', path.join(TEMP_ROOT, 'outside.html'), '--words', 'x', '--variants-dir', MOCKUPS_DIR]);
  expect(outside.status).toBe(1);
  expect(outside.stderr).toContain('SELECT_MOCKUP_ARTIFACT_OUTSIDE');

  const missing = runScript(SELECT_CLI, ['select', 'nope.html', '--words', 'x', '--variants-dir', MOCKUPS_DIR]);
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('SELECT_MOCKUP_ARTIFACT_MISSING');

  const badSource = runScript(SELECT_CLI, ['select', 'variant-01-warm.html', '--words', 'x', '--source', 'bogus', '--variants-dir', MOCKUPS_DIR]);
  expect(badSource.status).toBe(2);

  const noArgs = runScript(SELECT_CLI, []);
  expect(noArgs.status).toBe(2);

  const missingImportSource = runScript(SELECT_CLI, ['import', '/tmp/outside-select-mockup-nonexistent.html', '--source-root', '/tmp', '--words', 'x', '--variants-dir', MOCKUPS_DIR]);
  expect(missingImportSource.status).toBe(1);
  expect(missingImportSource.stderr).toContain('SELECT_MOCKUP_ARTIFACT_MISSING');

  // state.md untouched by the refusals
  expect(stateFrontmatter().selection_log.length).toBe(3);
});

test('writer: operator admission refuses a missing transitive asset without changing the selection', (): void => {
  const artifact: string = path.join(MOCKUPS_DIR, 'operator.html');
  const css: string = path.join(MOCKUPS_DIR, 'operator.css');
  fs.writeFileSync(artifact, '<html><link href="operator.css"><body>operator design</body></html>');
  fs.writeFileSync(css, 'body{background:url(missing-operator.svg)}');
  const before: string = fs.readFileSync(WS_STATE, 'utf8');
  const result: ReturnType<typeof spawnSync> = runScript(SELECT_CLI, ['select', 'operator.html', '--words', 'this one', '--variants-dir', MOCKUPS_DIR]);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('missing-operator.svg');
  expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(before);
});

test('coverage: a real admitted operator filename pairs with the real writer content', (): void => {
  const artifact: string = path.join(MOCKUPS_DIR, 'operator.html');
  const content: string = path.join(TEMP_ROOT, 'coverage-content');
  const handoff: string = path.join(TEMP_ROOT, 'coverage-handoff.json');
  fs.writeFileSync(artifact, '<html><body><p>This is approved client content.</p></body></html>');
  fs.mkdirSync(content, { recursive: true });
  fs.writeFileSync(path.join(content, 'manifest.yaml'), 'units:\n  - {path: home.md, page_type: homepage}\n');
  fs.writeFileSync(path.join(content, 'home.md'), 'This is approved client content.');
  fs.writeFileSync(handoff, JSON.stringify({ subroutines: ['prep/variant-planner'], inputs: { content_path: content, output_path: MOCKUPS_DIR, state_path: WS_STATE }, outputs: { deliverable_dir: MOCKUPS_DIR } }));
  expect(runScript(SELECT_CLI, ['select', 'operator.html', '--words', 'this one', '--variants-dir', MOCKUPS_DIR]).status).toBe(0);
  const result: ReturnType<typeof spawnSync> = runScript(path.join(SOURCE_ROOT, '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts'), ['--handoff', handoff]);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('COVERAGE pass matched=1 missing=0');
});

test('publication: evidence accepts the real selection writer path and unchanged staged bytes', (): void => {
  const artifact: string = path.join(MOCKUPS_DIR, 'operator.html');
  const summary: string = path.join(MOCKUPS_DIR, '_variant-review', 'summary.json');
  const published: string = path.join(TEMP_ROOT, 'published');
  fs.writeFileSync(artifact, '<html><body>operator design</body></html>');
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'index.html'), '<html>gallery</html>');
  fs.mkdirSync(path.dirname(summary), { recursive: true });
  const hash: string = createHash('sha256').update(fs.readFileSync(artifact)).digest('hex');
  fs.writeFileSync(summary, JSON.stringify({ accepted: true, variants: [{ files: [{ path: 'operator.html', sha256: hash }] }] }));
  expect(runScript(SELECT_CLI, ['select', 'operator.html', '--words', 'this one', '--variants-dir', MOCKUPS_DIR]).status).toBe(0);
  expect(runScript(path.join(SOURCE_ROOT, '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts'), ['--variants-dir', MOCKUPS_DIR, '--round', '1', '--out', published, '--state', WS_STATE]).status).toBe(0);
  const result: ReturnType<typeof spawnSync> = runScript(path.join(SOURCE_ROOT, '.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts'), ['--variants-dir', MOCKUPS_DIR, '--publish-dir', published, '--summary', summary, '--round', '1', '--state', WS_STATE]);
  expect(result.status).toBe(0);
});

test('writer: keeping several planned variants retires the rest, publishes exactly the kept set, and a later single pick still records', (): void => {
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-03-plain.html'), '<html><body>plain</body></html>');
  fs.writeFileSync(path.join(UNIT_SPECS_DIR, '_variant-assignments.yaml'), [
    'meta:',
    '  project: "fixture-site"',
    'variants:',
    '  - id: variant-01',
    '    path: variant-01-warm.html',
    '  - id: variant-02',
    '    path: variant-02-cold.html',
    '  - id: variant-03',
    '    path: variant-03-plain.html',
    ''
  ].join(String.fromCharCode(10)));

  const repeatBefore: string = fs.readFileSync(WS_STATE, 'utf8');
  const repeated = runScript(SELECT_CLI, ['select', 'variant-01-warm.html', './variant-01-warm.html', '--words', 'keep', '--variants-dir', MOCKUPS_DIR]);
  expect(repeated.status).toBe(1);
  expect(repeated.stderr + repeated.stdout).toContain('variant-01-warm.html');
  expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(repeatBefore);

  fs.mkdirSync(path.join(MOCKUPS_DIR, 'other'), { recursive: true });
  fs.copyFileSync(path.join(MOCKUPS_DIR, 'variant-01-warm.html'), path.join(MOCKUPS_DIR, 'other', 'variant-01-warm.html'));
  try {
    const copyBefore: string = fs.readFileSync(WS_STATE, 'utf8');
    const copy = runScript(SELECT_CLI, ['select', 'other/variant-01-warm.html', 'variant-03-plain.html', '--words', 'keep', '--variants-dir', MOCKUPS_DIR]);
    expect(copy.status).toBe(1);
    expect(copy.stderr + copy.stdout).toContain('other/variant-01-warm.html');
    expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(copyBefore);
  } finally {
    fs.rmSync(path.join(MOCKUPS_DIR, 'other'), { recursive: true, force: true });
  }

  const kept = runScript(SELECT_CLI, ['select', 'variant-01-warm.html', 'variant-03-plain.html', '--words', 'keep 1 and 3', '--variants-dir', MOCKUPS_DIR]);
  expect(kept.status, kept.stderr + kept.stdout).toBe(0);
  const fmAfterKeep = stateFrontmatter();
  expect(fmAfterKeep.selected_artifact_path).toBeNull();
  expect(fmAfterKeep.selected_artifact_hash).toBeNull();
  expect(fmAfterKeep.selection_log[fmAfterKeep.selection_log.length - 1].words).toBe('keep 1 and 3');
  const retiredPaths = ((fmAfterKeep.retired_designs ?? []) as Array<{ path: string }>).map((row): string => row.path);
  expect(retiredPaths.length).toBe(1);
  expect(retiredPaths[0]).toContain('variant-02-cold.html');

  fs.writeFileSync(path.join(MOCKUPS_DIR, 'final.html'), '<html><body>old refined page</body></html>');
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'index.html'), '<html>gallery</html>');
  const published: string = path.join(TEMP_ROOT, 'published-kept');
  expect(runScript(path.join(SOURCE_ROOT, '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts'), ['--variants-dir', MOCKUPS_DIR, '--round', '2', '--out', published, '--state', WS_STATE]).status).toBe(0);
  const staged: string[] = fs.readdirSync(published);
  expect(staged).toContain('variant-01-warm.html');
  expect(staged).toContain('variant-03-plain.html');
  expect(staged).not.toContain('variant-02-cold.html');
  expect(staged).not.toContain('final.html');

  const summary: string = path.join(MOCKUPS_DIR, '_variant-review', 'summary.json');
  fs.mkdirSync(path.dirname(summary), { recursive: true });
  const keptFiles: Array<{ path: string; sha256: string }> = ['variant-01-warm.html', 'variant-03-plain.html'].map((name): { path: string; sha256: string } => ({
    path: name,
    sha256: createHash('sha256').update(fs.readFileSync(path.join(MOCKUPS_DIR, name))).digest('hex')
  }));
  fs.writeFileSync(summary, JSON.stringify({ accepted: true, variants: [{ files: keptFiles }] }));
  const evidence = runScript(path.join(SOURCE_ROOT, '.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts'), ['--variants-dir', MOCKUPS_DIR, '--publish-dir', published, '--summary', summary, '--round', '2', '--state', WS_STATE]);
  expect(evidence.status, evidence.stderr + evidence.stdout).toBe(0);

  const single = runScript(SELECT_CLI, ['select', 'variant-01-warm.html', '--words', 'just 1', '--variants-dir', MOCKUPS_DIR]);
  expect(single.status, single.stderr + single.stdout).toBe(0);
  const fmAfterPick = stateFrontmatter();
  expect(String(fmAfterPick.selected_artifact_path)).toContain('variant-01-warm.html');
  expect(fmAfterPick.selected_artifact_hash).toBe(createHash('sha256').update(fs.readFileSync(path.join(MOCKUPS_DIR, 'variant-01-warm.html'))).digest('hex'));
});

test('writer: a flat-placed artifact with no plan halts naming mockups/<project>/ and leaves the selection unchanged', (): void => {
  const flatDir: string = path.dirname(MOCKUPS_DIR);
  const flatArtifact: string = path.join(flatDir, 'flat-pick.html');
  fs.writeFileSync(flatArtifact, '<html><body>flat</body></html>');
  try {
    for (const extra of [[], ['--source', 'operator']]) {
      const before: string = fs.readFileSync(WS_STATE, 'utf8');
      const result: ReturnType<typeof spawnSync> = runScript(SELECT_CLI, ['select', 'flat-pick.html', '--words', 'flat pick', '--variants-dir', flatDir, ...extra]);
      expect(result.status).not.toBe(0);
      expect(String(result.stderr)).toContain('deliverables/design/mockups/<project>/');
      expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(before);
    }
  } finally {
    fs.rmSync(flatArtifact, { force: true });
  }
});
