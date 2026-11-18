/**
 * Business Write Process Tests (U3, plan D11/C4)
 *
 * Proves the Write/Edit entry with temp project roots and real PreToolUse
 * stdin JSON:
 * - Write/Edit via .claude/hooks/index.ts
 *
 * Temp roots copy .claude/workspaces/website, landing-pages, extensions,
 * schemas like user-phase-gate.test.ts.
 *
 * Block diagnostics: hook-logger exitBlock() + emit() write to stderr with
 * exit 2. AC2 says stdout; we assert on combined stdout+stderr so the block
 * code, phase name, and window message are proven regardless of stream.
 */
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('business-write-process-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { getCurrentPhaseActor } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { closeDeclaredOutputWindow, openDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { classifyDeclaredBusinessPath } = require('../validation/business-write-gate') as typeof import('../validation/business-write-gate');
type DeclaredBusinessPathClass = import('../validation/business-write-gate').DeclaredBusinessPathClass;

const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const SPEC_ROOT = path.join(tempRoot, '.spec');

function getResolvedPhase(): string | null {
  const r = getCurrentPhaseActor();
  if (r.status !== 'resolved') return null;
  if (r.value === null) return null;
  return r.value.phase;
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: website\n---\n', 'utf8');
  resetWorkspaceCache();
}

function setPhase(blueprint: string, index: number, phase: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    WORKSPACE_STATE_PATH,
    '---\nmode: blueprint\nblueprint: ' + blueprint + '\ncurrent_phase_index: ' + index + '\nphase: ' + phase + '\n---\n',
    'utf8'
  );
  resetWorkspaceCache();
}

function businessAbs(rel: string): string {
  return path.join(tempRoot, '.spec', 'shared', 'business', rel);
}

function ensureBusinessFile(rel: string, content: string | Buffer): string {
  const abs = businessAbs(rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function ensureBusinessDir(rel: string): string {
  const abs = businessAbs(rel);
  fs.mkdirSync(abs, { recursive: true });
  return abs;
}

function removeBusinessPath(rel: string): void {
  try {
    fs.rmSync(businessAbs(rel), { recursive: true, force: true });
  } catch {
    // missing is the desired state
  }
}

function hookEnv(): Record<string, string> {
  return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function runWrite(filePath: string, content: string, agentId?: string) {
  return runCliHook(
    'index.ts',
    { tool_name: 'Write', tool_input: { file_path: filePath, content }, cwd: tempRoot, ...(agentId === undefined ? {} : { agent_id: agentId }) },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function runEdit(filePath: string, oldString: string, newString: string) {
  return runCliHook(
    'index.ts',
    { tool_name: 'Edit', tool_input: { file_path: filePath, old_string: oldString, new_string: newString }, cwd: tempRoot },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function expectAllow(result: { exitCode: number | null; stdout: string; stderr: string }, label: string): void {
  expect(result.exitCode, label + ' exit 0 got ' + result.exitCode + ' stderr=' + result.stderr.slice(0, 400)).toBe(0);
}

function expectBusinessDeny(
  result: { exitCode: number | null; stdout: string; stderr: string },
  phaseOrReason: string,
  label: string
): void {
  expect(result.exitCode, label + ' exits 2 got ' + result.exitCode).toBe(2);
  const combined = result.stdout + '\n' + result.stderr;
  expect(combined.includes('[tamdoma][BLOCK][user-phase-write]'), label + ' keeps block code in ' + combined.slice(0, 500)).toBe(true);
  expect(combined.includes(phaseOrReason), label + ' names ' + phaseOrReason).toBe(true);
  expect(combined.toLowerCase().includes('open only during info-gathering'), label + ' states window').toBe(true);
}

activateWebsiteWorkspace();
ensureBusinessDir('media/photos');

test('AC2 Write allows during info-gathering, denies in information-architecture', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
  expectAllow(runWrite('.spec/shared/business/brand/voice.md', '# hello'), 'Write info');

  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  expectBusinessDeny(
    runWrite('.spec/shared/business/brand/voice.md', '# hello'),
    'information-architecture',
    'Write later phase'
  );
});

test('AC2 Edit allows during info-gathering, denies in information-architecture', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
  ensureBusinessFile('brand/edit-probe.md', 'old content');
  expectAllow(runEdit('.spec/shared/business/brand/edit-probe.md', 'old', 'new'), 'Edit info');

  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  expect(getResolvedPhase(), 'resolved information-architecture').toBe('information-architecture');
  ensureBusinessFile('brand/edit-probe.md', 'old content');
  expectBusinessDeny(
    runEdit('.spec/shared/business/brand/edit-probe.md', 'old', 'new'),
    'information-architecture',
    'Edit later phase'
  );
});

test('AC4 project-init blank Write to missing allows', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'project-init'), 'project-init');
  expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');
  removeBusinessPath('brand/blank-allow.md');
  expectAllow(runWrite('.spec/shared/business/brand/blank-allow.md', ''), 'blank missing');
});

test('AC4 project-init populated, overwrite, Edit, and from-client deny', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'project-init'), 'project-init');
  expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');

  removeBusinessPath('brand/populated-new.md');
  expectBusinessDeny(
    runWrite('.spec/shared/business/brand/populated-new.md', '# hello'),
    'project-init',
    'populated new'
  );

  ensureBusinessFile('brand/exists.md', 'prior');
  expectBusinessDeny(runWrite('.spec/shared/business/brand/exists.md', ''), 'project-init', 'overwrite blank');
  expectBusinessDeny(runWrite('.spec/shared/business/brand/exists.md', '# hi'), 'project-init', 'overwrite populated');

  ensureBusinessFile('brand/edit-init.md', 'prior content');
  expectBusinessDeny(
    runEdit('.spec/shared/business/brand/edit-init.md', 'prior', 'next'),
    'project-init',
    'Edit init'
  );

  removeBusinessPath('from-client/new-init.txt');
  expectBusinessDeny(
    runWrite('.spec/shared/business/from-client/new-init.txt', ''),
    'project-init',
    'from-client blank'
  );
});

const BUSINESS_SKILL = 'test-business-research';
const BUSINESS_HANDOFF_PATH = '/.spec/orchestrator/handoffs/business-research.json';
const BUSINESS_LOG_PATH = '/.spec/testing/logs/test-business-research/2026-10-08-research.md';
const DECLARED_BUSINESS_PATH = '.spec/shared/business/voc/research.md';
const DECLARED_PRODUCES = [
  { key: 'voc_research', output_path_pattern: '/.spec/shared/business/voc/research.md' },
  { key: 'local_facts', output_path_pattern: '/.spec/shared/business/facts/local.md' },
];

function writeTempFile(rel: string, content: string): void {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

writeTempFile(
  '.claude/skills/' + BUSINESS_SKILL + '/SKILL.md',
  '---\nname: ' + BUSINESS_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
    + DECLARED_PRODUCES.map((e) => '  - key: ' + e.key + '\n    output_path_pattern: "' + e.output_path_pattern + '"\n    format: markdown\n').join('')
    + '---\n# Fixture\n'
);

function dispatchBusinessSkill(): void {
  writeTempFile(BUSINESS_HANDOFF_PATH.slice(1), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'business-research',
    mode: 'direct',
    skill: BUSINESS_SKILL,
    objective: 'Exercise the declared business output window',
    inputs: {},
    verified_inputs: [],
    outputs: { log_path: BUSINESS_LOG_PATH, business_paths: ['/' + DECLARED_BUSINESS_PATH] },
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
  const dispatch = runCliHook(
    'pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill: BUSINESS_SKILL, args: BUSINESS_HANDOFF_PATH } },
    { cwd: tempRoot, env: hookEnv() }
  );
  expect(dispatch.exitCode, 'business skill dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
}


function withDeclaredWindow(body: () => void): void {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  dispatchBusinessSkill();
  try {
    body();
  } finally {
    closeDeclaredOutputWindow(normalizeRepoRelative(BUSINESS_HANDOFF_PATH));
  }
}

test('declared business output: live window allows the exact declared Write with agent_id', () => {
  withDeclaredWindow(() => {
    expectAllow(runWrite('.spec/shared/business/voc/research.md', '# research', 'test-agent-1'), 'declared Write');
  });
}, { timeout: 60000 });

test('declared business output: undeclared sibling path, missing agent_id and closed window still refuse', () => {
  withDeclaredWindow(() => {
    expectBusinessDeny(
      runWrite('.spec/shared/business/brand/voice.md', '# hello', 'test-agent-1'),
      'information-architecture',
      'undeclared sibling'
    );
    expectBusinessDeny(runWrite('.spec/shared/business/voc/research.md', '# research'), 'information-architecture', 'no agent_id');
  });
  expectBusinessDeny(
    runWrite('.spec/shared/business/voc/research.md', '# research', 'test-agent-1'),
    'information-architecture',
    'closed window'
  );
}, { timeout: 60000 });

test('declared business output: a symlinked parent created after dispatch is refused', () => {
  const linkTarget = path.join(tempRoot, 'symlink-target');
  fs.mkdirSync(linkTarget, { recursive: true });
  withDeclaredWindow(() => {
    removeBusinessPath('voc');
    fs.mkdirSync(path.dirname(businessAbs('voc')), { recursive: true });
    fs.symlinkSync(linkTarget, businessAbs('voc'));
    try {
      expectBusinessDeny(runWrite('.spec/shared/business/voc/research.md', '# research', 'test-agent-1'), 'symlink-component', 'symlinked parent');
    } finally {
      fs.unlinkSync(businessAbs('voc'));
    }
  });
});

test('declared business output: from-client stays refused even when the window lists it', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  const key = 'business-from-client';
  openDeclaredOutputWindow(key, {
    handoff_path: '/.spec/orchestrator/handoffs/from-client.json',
    exact_paths: [],
    directory_roots: [],
    business_paths: ['.spec/shared/business/from-client/x.md'],
  });
  try {
    expectBusinessDeny(runWrite('.spec/shared/business/from-client/x.md', '# x', 'test-agent-1'), 'does not allow writes to from-client', 'from-client listed');
  } finally {
    closeDeclaredOutputWindow(key);
  }
});

test('classifyDeclaredBusinessPath classifies declared, undeclared and invalid paths', () => {
  const produces = [
    ...DECLARED_PRODUCES,
    { key: 'from_client', output_path_pattern: '/.spec/shared/business/from-client/x.md' },
  ];
  const table: Array<[string, DeclaredBusinessPathClass]> = [
    ['/.spec/shared/business/voc/research.md', 'declared'],
    ['.spec/shared/business/voc/research.md', 'declared'],
    ['/.spec/shared/business/brand/voice.md', 'undeclared'],
    ['/.spec/shared/business', 'invalid'],
    ['/.spec/shared/business/', 'invalid'],
    ['/.spec/shared/business/voc/', 'invalid'],
    ['/.spec/shared/business/from-client/x.md', 'invalid'],
    ['/.spec/shared/business/voc/../brand/voice.md', 'invalid'],
    ['/.spec/orchestrator/state.md', 'invalid'],
  ];
  for (const [rawPath, expected] of table) {
    expect(classifyDeclaredBusinessPath(rawPath, produces), rawPath).toBe(expected);
  }
  expect(classifyDeclaredBusinessPath('/.spec/shared/business/voc/research.md', null), 'null produces').toBe('undeclared');
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});

const PHOTO_SKILL = 'test-photo-intake';
const PHOTO_HANDOFF_PATH = '/.spec/orchestrator/handoffs/photo-intake.json';
const PHOTO_LOG_PATH = '/.spec/testing/logs/test-photo-intake/2026-10-08-intake.md';
const PHOTO_TREE_ROOT = '.spec/shared/business/media/web/photos';
const PHOTO_MAP = '.spec/shared/business/media/web/photo-map.json';

writeTempFile(
  '.claude/skills/' + PHOTO_SKILL + '/SKILL.md',
  '---\nname: ' + PHOTO_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
    + '  - key: photo_map\n    output_path_pattern: "/' + PHOTO_MAP + '"\n    format: json\n'
    + '  - key: photo_tree\n    output_path_pattern: "/' + PHOTO_TREE_ROOT + '"\n    format: directory\n'
    + '---\n# Fixture\n'
);

function dispatchPhotoSkill(): void {
  writeTempFile(PHOTO_HANDOFF_PATH.slice(1), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'photo-intake',
    mode: 'direct',
    skill: PHOTO_SKILL,
    objective: 'Exercise the photo intake narrow write entry',
    inputs: {},
    verified_inputs: [],
    outputs: { log_path: PHOTO_LOG_PATH, business_paths: ['/' + PHOTO_MAP, '/' + PHOTO_TREE_ROOT] },
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
  const dispatch = runCliHook(
    'pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill: PHOTO_SKILL, args: PHOTO_HANDOFF_PATH } },
    { cwd: tempRoot, env: hookEnv() }
  );
  expect(dispatch.exitCode, 'photo skill dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
}

function withPhotoWindow(body: () => void): void {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  dispatchPhotoSkill();
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  try {
    body();
  } finally {
    closeDeclaredOutputWindow(normalizeRepoRelative(PHOTO_HANDOFF_PATH));
  }
}

test('photo intake: optimizer window allows tree and map writes during info-gathering', () => {
  withPhotoWindow(() => {
    expectAllow(runWrite('.spec/shared/business/media/web/photos/team/a.webp', 'bytes', 'photo-agent-1'), 'optimizer tree Write');
    expectAllow(runWrite('.spec/shared/business/media/web/photo-map.json', '{}', 'photo-agent-1'), 'optimizer map Write');
  });
}, { timeout: 60000 });

test('photo intake: optimizer window refuses optimizer writes outside tree and map', () => {
  withPhotoWindow(() => {
    expectBusinessDeny(runWrite('.spec/shared/business/brand/voice.md', '# hello', 'photo-agent-1'), 'photo-intake-optimizer', 'optimizer sibling');
    expectBusinessDeny(runWrite('.spec/shared/business/media/photos/a.jpg', 'bytes', 'photo-agent-1'), 'photo-intake-optimizer', 'optimizer original');
  });
}, { timeout: 60000 });

test('photo intake: unattributed writes unchanged during optimizer window', () => {
  withPhotoWindow(() => {
    expectAllow(runWrite('.spec/shared/business/brand/voice.md', '# hello'), 'unattributed Write');
  });
}, { timeout: 60000 });

const VIDEO_SKILL = 'test-video-intake';
const VIDEO_HANDOFF_PATH = '/.spec/orchestrator/handoffs/video-intake.json';
const VIDEO_LOG_PATH = '/.spec/testing/logs/test-video-intake/2026-10-08-intake.md';
const VIDEO_TREE_ROOT = '.spec/shared/business/media/web/videos';
const VIDEO_MAP = '.spec/shared/business/media/web/video-map.json';
const VIDEO_USES = '.spec/shared/business/media/video-uses.json';

writeTempFile(
  '.claude/skills/' + VIDEO_SKILL + '/SKILL.md',
  '---\nname: ' + VIDEO_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
    + '  - key: video_map\n    output_path_pattern: "/' + VIDEO_MAP + '"\n    format: json\n'
    + '  - key: video_tree\n    output_path_pattern: "/' + VIDEO_TREE_ROOT + '"\n    format: directory\n'
    + '  - key: video_uses\n    output_path_pattern: "/' + VIDEO_USES + '"\n    format: json\n'
    + '---\n# Fixture\n'
);

function dispatchVideoSkill(): void {
  writeTempFile(VIDEO_HANDOFF_PATH.slice(1), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'video-intake',
    mode: 'direct',
    skill: VIDEO_SKILL,
    objective: 'Exercise the video intake narrow write entry',
    inputs: {},
    verified_inputs: [],
    outputs: { log_path: VIDEO_LOG_PATH, business_paths: ['/' + VIDEO_MAP, '/' + VIDEO_TREE_ROOT, '/' + VIDEO_USES] },
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
  const dispatch = runCliHook(
    'pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill: VIDEO_SKILL, args: VIDEO_HANDOFF_PATH } },
    { cwd: tempRoot, env: hookEnv() }
  );
  expect(dispatch.exitCode, 'video skill dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
}

function withVideoWindow(body: () => void): void {
  setPhase('local-business-website', 2, 'information-architecture');
  dispatchVideoSkill();
  setPhase('local-business-website', 1, 'info-gathering');
  try {
    body();
  } finally {
    closeDeclaredOutputWindow(normalizeRepoRelative(VIDEO_HANDOFF_PATH));
  }
}

test('video intake: optimizer window allows tree, map and uses writes during info-gathering', () => {
  withVideoWindow(() => {
    expectAllow(runWrite('.spec/shared/business/media/web/videos/hero/a.mp4', 'bytes', 'video-agent-1'), 'optimizer tree Write');
    expectAllow(runWrite('.spec/shared/business/media/web/video-map.json', '{}', 'video-agent-1'), 'optimizer map Write');
    expectAllow(runWrite('.spec/shared/business/media/video-uses.json', '{}', 'video-agent-1'), 'optimizer uses Write');
  });
}, { timeout: 60000 });

test('video intake: optimizer window refuses optimizer writes outside tree, map and uses', () => {
  withVideoWindow(() => {
    expectBusinessDeny(runWrite('.spec/shared/business/brand/voice.md', '# hello', 'video-agent-1'), 'video-intake-optimizer', 'optimizer sibling');
    expectBusinessDeny(runWrite('.spec/shared/business/media/videos/a.mp4', 'bytes', 'video-agent-1'), 'video-intake-optimizer', 'optimizer original');
  });
}, { timeout: 60000 });

test('video intake: unattributed writes unchanged during optimizer window', () => {
  withVideoWindow(() => {
    expectAllow(runWrite('.spec/shared/business/brand/voice.md', '# hello'), 'unattributed Write');
  });
}, { timeout: 60000 });

// U2 (plan D5): inside a live declared output window a worker may write text
// deliverables but never binary bundle payload; bytes arrive via prep staging.
const WORKER_DELIVERABLE_ROOT = '.spec/testing/deliverables/test-mockup';
const WORKER_WINDOW_KEY = 'worker-binary-write';

function withWorkerDeliverableWindow(body: () => void): void {
  setPhase('local-business-website', 2, 'information-architecture');
  openDeclaredOutputWindow(WORKER_WINDOW_KEY, {
    handoff_path: '/.spec/orchestrator/handoffs/mockup-worker.json',
    exact_paths: [],
    directory_roots: [WORKER_DELIVERABLE_ROOT],
    business_paths: [],
  });
  try {
    body();
  } finally {
    closeDeclaredOutputWindow(WORKER_WINDOW_KEY);
  }
}

function expectWorkerBinaryDeny(
  result: { exitCode: number | null; stdout: string; stderr: string },
  filePath: string,
  label: string
): void {
  const combined = result.stdout + '\n' + result.stderr;
  expect(result.exitCode, label + ' exits 2 got ' + result.exitCode).toBe(2);
  expect(combined.includes('[tamdoma][BLOCK][worker-binary-write]'), label + ' names worker-binary-write in ' + combined.slice(0, 500)).toBe(true);
  expect(combined.includes('path=' + filePath), label + ' names path=' + filePath).toBe(true);
}

function expectOrchestratorWriteDeny(
  result: { exitCode: number | null; stdout: string; stderr: string },
  label: string
): void {
  const combined = result.stdout + '\n' + result.stderr;
  expect(result.exitCode, label + ' exits 2 got ' + result.exitCode).toBe(2);
  expect(combined.includes('[tamdoma][BLOCK][orchestrator-write]'), label + ' keeps orchestrator-write in ' + combined.slice(0, 500)).toBe(true);
  expect(combined.includes('worker-binary-write'), label + ' is not worker-binary-write').toBe(false);
}

test('worker binary write: live window refuses binary payload, text passes', () => {
  withWorkerDeliverableWindow(() => {
    expectWorkerBinaryDeny(
      runWrite(WORKER_DELIVERABLE_ROOT + '/assets/photos/hero-x1.webp', 'bytes', 'worker-agent-1'),
      WORKER_DELIVERABLE_ROOT + '/assets/photos/hero-x1.webp',
      'binary under window'
    );
    expectWorkerBinaryDeny(
      runWrite(WORKER_DELIVERABLE_ROOT + '/assets/logo.svg', '<svg/>', 'worker-agent-1'),
      WORKER_DELIVERABLE_ROOT + '/assets/logo.svg',
      'svg under window'
    );
    for (const ext of ['.html', '.css', '.js', '.mjs', '.json', '.md', '.vtt', '.txt', '.yaml']) {
      expectAllow(runWrite(WORKER_DELIVERABLE_ROOT + '/variant-01' + ext, 'content', 'worker-agent-1'), 'worker text ' + ext);
    }
  });
}, { timeout: 120000 });

test('worker binary write: outside live windows keeps orchestrator-write block', () => {
  withWorkerDeliverableWindow(() => {
    expectOrchestratorWriteDeny(
      runWrite('.spec/testing/deliverables/test-mockup-b/hero.webp', 'bytes', 'worker-agent-1'),
      'sibling root not covered'
    );
  });
  expectOrchestratorWriteDeny(
    runWrite(WORKER_DELIVERABLE_ROOT + '/assets/photos/hero-x1.webp', 'bytes', 'worker-agent-1'),
    'closed window'
  );
  expectAllow(runWrite('site-assets/hero.webp', 'bytes', 'worker-agent-1'), 'non-spec worker binary');
});
