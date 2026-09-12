import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, SpawnSyncReturns } from 'child_process';
import { pathToFileURL } from 'url';
import { afterAll, describe, test as runTest, expect } from 'bun:test';
import { resetHookState } from './harness/index';

describe('mode-drift-pretool', () => {
  function test(name: string, fn: () => void): void {
    runTest(name, () => {
      resetRepo();
      fn();
    });
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mode-drift-pretool-'));
  const pretoolAgentPath = path.join(__dirname, '..', 'pretool', 'pretool-agent.ts');

  function writeFile(filePath: string, content: string): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
  }

  function writeState(relativePath: string, frontmatter: string): void {
    writeFile(path.join(tempRoot, relativePath), `---\n${frontmatter}\n---\n\n# State\n`);
  }

  function writeConfig(mode: 'direct' | 'blueprint'): void {
    writeFile(path.join(tempRoot, '.spec', 'config.md'), `---\nmode: ${mode}\nstarted: null\n---\n\n# Config\n`);
  }

  function resetRepo(): void {
    fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(tempRoot, '.claude'), { recursive: true, force: true });

    writeFile(path.join(tempRoot, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n');
    writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), `---
mode: direct
started: null
---

# Config
`);
    writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'), `---
last_updated: null
workspace:
---

# Root State
`);
    writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches', '.gitkeep'), '');
    writeFile(path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'), `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace State
`);
    writeFile(path.join(tempRoot, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`);
    fs.mkdirSync(path.join(tempRoot, '.claude', 'skills'), { recursive: true });
  }

  function runPretool(extraEnv: Record<string, string> = {}): SpawnSyncReturns<string> {
    return spawnSync('bun', [pretoolAgentPath], {
      cwd: tempRoot,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
        ...extraEnv
      },
      input: JSON.stringify({
        tool_name: 'Agent',
        tool_input: {
          description: 'utility task',
          prompt: 'Do a utility task'
        }
      }),
      encoding: 'utf8'
    });
  }

  console.log('\nMode Drift PreTool Tests');
  console.log('='.repeat(50));

  test('Agent prehook migrates legacy root mode before drift enforcement', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);
    writeFile(path.join(tempRoot, '.spec', 'learnings', 'patches', 'hooked.patch'), 'hooked bytes\n');

    const result = runPretool();
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');

    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(rootState.includes('mode:'), 'migration should remove root mode before enforcement').toBeFalsy();
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'learnings', 'corrections.md')), 'migration should not create a corrections file').toBe(false);
    expect(fs.readFileSync(path.join(tempRoot, '.spec', 'patches', 'hooked.patch'), 'utf8'), 'Agent prehook should migrate the patch archive').toBe('hooked bytes\n');
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'learnings')), 'Agent prehook should remove the verified legacy tree').toBe(false);
  });

  test('Agent prehook strips reintroduced root mode again', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const firstResult = runPretool();
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);

    const secondResult = runPretool();
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');

    expect(firstResult.status, firstResult.stderr || firstResult.stdout).toBe(0);
    expect(secondResult.status, secondResult.stderr || secondResult.stdout).toBe(0);
    expect(rootState.includes('mode:'), 'reintroduced root mode should be stripped again').toBeFalsy();
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'learnings', 'corrections.md')), 'repeated migration should not create a corrections file').toBe(false);
  });

  test('Agent prehook blocks legacy root mode when migration is test-disabled', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const result = runPretool({ TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION: '1' });

    expect(result.status, 'legacy root mode should block when migration is disabled').toBe(2);
    expect(result.stderr, 'stderr should include stable legacy code').toContain('MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD');
  });

  test('Agent prehook blocks workspace/config mode drift through loaded enforcement rule', () => {
    writeConfig('blueprint');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: null
active_agent: null
blocked: false
last_updated: null`);

    const result = runPretool();

    expect(result.status, 'workspace/config drift should block').toBe(2);
    expect(result.stderr, 'stderr should include stable mismatch code').toContain('MODE_DRIFT_WORKSPACE_VS_CONFIG');
  });

  afterAll(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });
});

describe('resume-state-contract', () => {
const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-state-contract-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;

fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', 'templates'), { recursive: true });
fs.mkdirSync(path.join(tempRoot, '.spec', 'orchestrator'), { recursive: true });
fs.mkdirSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs'), { recursive: true });
fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');

for (const schema of ['resume-state.schema.yaml', 'state-workspace.schema.yaml', 'operator-invariant.schema.yaml']) {
  fs.copyFileSync(
    path.join(__dirname, '..', '..', 'schemas', schema),
    path.join(tempRoot, '.claude', 'schemas', schema)
  );
}

const pathsModule = require('../infrastructure/paths') as {
  resetWorkspaceCache: () => void;
  setTestSpecRoot: (specRoot: string) => void;
};
pathsModule.setTestSpecRoot(path.join(tempRoot, '.spec'));
const { validateResumeDispatch } = require('../validation/validate-orchestrator-work') as {
  validateResumeDispatch: (handoffPath: string | null, skillName?: string | null) => { allowed: boolean; type?: string; message?: string };
};
const hookState = require('../infrastructure/hook-state') as {
  recordProvisionalSpawnAdmission: (input: { handoffId: string; source: 'explicit-proceed' }) => { outcome: string };
  finalizeProvisionalSpawnAdmission: (handoffId: string) => { outcome: string };
};
const { sha256Digest } = require('../validation/freshness-predicates') as {
  sha256Digest: (content: string) => string;
};
const { validateYamlFrontmatter } = require('../validation/validate-yaml-frontmatter') as {
  validateYamlFrontmatter: (filePath: string, content: string) => { allowed: boolean; message: string };
};
const { preWriteValidation } = require('../index') as {
  preWriteValidation: (filePath: string, content: string) => { allowed: boolean; results: Array<{ message?: string }> };
};
const { invalidateCache: invalidateSkillRegistry } = require('../infrastructure/skill-registry') as {
  invalidateCache: () => void;
};


function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetFixture();
    fn();
  }, { timeout: 120000 });
}

function assertContains(actual: string | undefined, needle: string, message: string): void {
  if (!String(actual || '').includes(needle)) {
    throw new Error(`${message}: expected ${JSON.stringify(actual)} to include ${JSON.stringify(needle)}`);
  }
}

function mentionsBlueprintMode(text: string): boolean {
  const normalized = text.toLowerCase();
  return normalized.includes('mode') && normalized.includes('blueprint');
}

function rootStatePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function workspaceStatePath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
}

function resumeStatePath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'resume-state.md');
}

function handoffPath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'next-phase.json');
}

function recoveryHandoffPath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'admin-create-resume-state.json');
}

function writeRootState(): void {
  fs.mkdirSync(path.dirname(rootStatePath()), { recursive: true });
  fs.writeFileSync(rootStatePath(), '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n', 'utf8');
  pathsModule.resetWorkspaceCache();
}

function writeWorkspaceState(
  lastUpdated = '2026-05-24T10:00:00.000Z',
  resumePath = '.spec/workspaces/website/orchestrator/resume-state.md',
  workflowState = 'awaiting_operator_resume'
): void {
  fs.mkdirSync(path.dirname(workspaceStatePath()), { recursive: true });
  fs.writeFileSync(workspaceStatePath(), `---
mode: blueprint
workspace: website
workflow_state: ${workflowState}
resume_state_path: ${resumePath}
phase: resumed-phase-startup
active_agent: null
blocked: false
last_updated: ${lastUpdated}
---

# Workspace State
`, 'utf8');
}

function writeHandoff(proceed = false): string {
  const content = `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'next-phase',
    mode: 'blueprint',
    skill: 'test-audit-deliverable',
    phase: 'next-phase-dispatch',
    inputs: {},
    outputs: {
      log_path: '.spec/workspaces/website/logs/testing/test-audit-deliverable/next-phase.md',
      deliverable_path: '.spec/workspaces/website/deliverables/testing/next-phase.md'
    },
    user_confirmation: {
      proceed
    }
  }, null, 2)}\n`;
  fs.writeFileSync(handoffPath(), content, 'utf8');
  return content;
}

function writeRecoveryHandoff(): string {
  const content = `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'admin-create-resume-state',
    mode: 'direct',
    skill: 'admin-create-resume-state',
    inputs: {
      workspace: 'website',
      next_phase_handoff_path: '.spec/workspaces/website/orchestrator/handoffs/next-phase.json'
    },
    verified_inputs: ['next_phase_handoff_path'],
    outputs: {
      log_path: '.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-05-24-recovery.md',
      deliverable_path: '.spec/workspaces/website/deliverables/admin/resume-state.md'
    },
    user_confirmation: {
      proceed: true
    }
  }, null, 2)}\n`;
  fs.writeFileSync(recoveryHandoffPath(), content, 'utf8');
  return content;
}

function yamlArrayField(field: string, yamlValue: string): string {
  if (!yamlValue.includes('\n')) {
    return `${field}: ${yamlValue}`;
  }
  return `${field}:\n${yamlValue.split('\n').map((line) => `  ${line}`).join('\n')}`;
}

function writeResumeState(
  preparedAt: string,
  digest: string,
  options: {
    schemaVersion?: string;
    parkedHandoffRole?: 'armed_gate' | 'reentry_reference' | 'empty';
    lastGreenVerdictsYaml?: string;
    openItemsYaml?: string;
    operatorAuthorizationsYaml?: string;
    decisionsRegisterYaml?: string;
    emptyShape?: boolean;
    archive?: { path: string; digest: string };
  } = {}
): void {
  const schemaVersion = options.schemaVersion || '1.0.0';
  const lastGreenVerdicts = yamlArrayField('last_green_verdicts', options.lastGreenVerdictsYaml || '[]');
  const openItems = yamlArrayField('open_items_register', options.openItemsYaml || '[]');
  const operatorAuthorizations = yamlArrayField('operator_authorizations_carried_forward', options.operatorAuthorizationsYaml || '[]');
  const archiveField = options.archive
    ? '\narchive:\n  path: ' + options.archive.path + '\n  digest: ' + options.archive.digest
    : '';
  const decisionsRegister = options.decisionsRegisterYaml === undefined
    ? ''
    : `\n${yamlArrayField('decisions_register', options.decisionsRegisterYaml)}`;
  const handoffFields = options.emptyShape
    ? ''
    : `next_phase_handoff_path: .spec/workspaces/website/orchestrator/handoffs/next-phase.json\nnext_phase_handoff_digest: ${digest}\n`;
  fs.writeFileSync(resumeStatePath(), `---
_schema_version: "${schemaVersion}"
${options.parkedHandoffRole ? `parked_handoff_role: ${options.parkedHandoffRole}\n` : ''}prepared_at: ${preparedAt}
session_id_at_prep: null
source_state_evidence:
  state_last_updated: "2026-05-24T10:00:00.000Z"
${lastGreenVerdicts}
${handoffFields}next_phase_dispatch_cue: "Ask operator to authorize next-phase-dispatch."
${openItems}
${operatorAuthorizations}
mini_blueprints_completed: []${decisionsRegister}${archiveField}
---

# Workspace Resume State
`, 'utf8');
}

function writeWorkspaceStateWithMalformedResumePath(): void {
  fs.mkdirSync(path.dirname(workspaceStatePath()), { recursive: true });
  fs.writeFileSync(workspaceStatePath(), `---
mode: blueprint
workspace: website
workflow_state: awaiting_operator_resume
resume_state_path:
  nested: value
phase: resumed-phase-startup
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`, 'utf8');
}

function writeResumeStateWithoutSchemaVersion(preparedAt: string, digest: string): void {
  fs.writeFileSync(resumeStatePath(), `---
prepared_at: ${preparedAt}
session_id_at_prep: null
source_state_evidence:
  state_last_updated: "2026-05-24T10:00:00.000Z"
last_green_verdicts: []
next_phase_handoff_path: .spec/workspaces/website/orchestrator/handoffs/next-phase.json
next_phase_handoff_digest: ${digest}
next_phase_dispatch_cue: "Ask operator to authorize next-phase-dispatch."
open_items_register: []
operator_authorizations_carried_forward: []
mini_blueprints_completed: []
---

# Workspace Resume State
`, 'utf8');
}

function resetFixture(): void {
  resetHookState();
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  fs.mkdirSync(path.dirname(handoffPath()), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
  writeRootState();
  writeWorkspaceState();
  const content = writeHandoff(false);
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content));
}

function dispatchResult(): { allowed: boolean; type?: string; message?: string } {
  pathsModule.resetWorkspaceCache();
  return validateResumeDispatch('.spec/workspaces/website/orchestrator/handoffs/next-phase.json');
}

function finalizeNextPhaseHandoff(): void {
  hookState.recordProvisionalSpawnAdmission({ handoffId: 'next-phase', source: 'explicit-proceed' });
  hookState.finalizeProvisionalSpawnAdmission('next-phase');
}

const yaml = require('js-yaml') as {
  load: (content: string) => unknown;
  dump: (value: unknown, options?: { lineWidth?: number }) => string;
};
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils') as {
  extractFrontmatter: (content: string) => Record<string, unknown> | null;
  isFrontmatterError: (fm: Record<string, unknown> | null) => boolean;
};

const ARCHIVE_RELATIVE_PATH = '.spec/workspaces/website/orchestrator/resume-state-archive.md';

function archivePath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'resume-state-archive.md');
}

type RegisterEntry = Record<string, unknown>;

function frontmatterOf(filePath: string): Record<string, unknown> {
  const fm = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
  if (!fm || isFrontmatterError(fm)) {
    throw new Error('frontmatter could not be parsed at ' + filePath);
  }
  return fm;
}

function registerOf(fm: Record<string, unknown>, field: string): RegisterEntry[] {
  const value = fm[field];
  return Array.isArray(value) ? (value as RegisterEntry[]) : [];
}

function entryTimestamp(entry: RegisterEntry, field: string): number {
  const value = entry[field];
  return value instanceof Date ? value.getTime() : Date.parse(String(value));
}

// Mirrors admin-create-resume-state SKILL.md Step 3: merge prior live registers
// with prior archive registers, classify each entry, write the archive, pin
// archive {path, digest} in the live artifact, and bump prepared_at.
function simulatePark(closedOpenItems: string[] = []): void {
  const live = frontmatterOf(resumeStatePath());
  const priorArchivePath = live.archive && typeof live.archive === 'object'
    ? (live.archive as { path?: unknown }).path
    : undefined;
  const archive = typeof priorArchivePath === 'string'
    ? frontmatterOf(path.join(tempRoot, priorArchivePath))
    : null;

  const liveVerdicts = registerOf(live, 'last_green_verdicts');
  const liveOpenItems = registerOf(live, 'open_items_register');
  const liveAuthorizations = registerOf(live, 'operator_authorizations_carried_forward');
  const liveDecisions = registerOf(live, 'decisions_register');

  const archivedVerdicts = archive ? registerOf(archive, 'last_green_verdicts') : [];
  const archivedOpenItems = archive ? registerOf(archive, 'open_items_register') : [];
  const archivedAuthorizations = archive ? registerOf(archive, 'operator_authorizations_carried_forward') : [];
  const archivedDecisions = archive ? registerOf(archive, 'decisions_register') : [];

  const mergedVerdicts = [...liveVerdicts, ...archivedVerdicts];
  const mergedAuthorizations = [...liveAuthorizations, ...archivedAuthorizations];
  const closed = new Set(closedOpenItems);

  const retiredVerdicts = liveVerdicts.filter((entry) =>
    mergedVerdicts.some((other) =>
      other !== entry && other.phase === entry.phase && entryTimestamp(other, 'verified_at') > entryTimestamp(entry, 'verified_at')
    )
  );
  const retiredAuthorizations = liveAuthorizations.filter((entry) =>
    mergedAuthorizations.some((other) =>
      other !== entry && other.authorization === entry.authorization && entryTimestamp(other, 'authorized_at') > entryTimestamp(entry, 'authorized_at')
    )
  );
  const retiredOpenItems = liveOpenItems.filter((entry) => closed.has(String(entry.description)));
  const retiredDecisions = liveDecisions.filter((entry) => entry.touches_boundary === false);

  const retiredVerdictSet = new Set(retiredVerdicts);
  const retiredAuthorizationSet = new Set(retiredAuthorizations);
  const retiredOpenItemSet = new Set(retiredOpenItems);
  const retiredDecisionSet = new Set(retiredDecisions);

  const archiveFrontmatter = {
    _schema_version: '1.3.0',
    last_green_verdicts: [...archivedVerdicts, ...retiredVerdicts],
    open_items_register: [...archivedOpenItems, ...retiredOpenItems],
    operator_authorizations_carried_forward: [...archivedAuthorizations, ...retiredAuthorizations],
    decisions_register: [...archivedDecisions, ...retiredDecisions]
  };
  const archiveContent = '---\n' + yaml.dump(archiveFrontmatter, { lineWidth: -1 }) + '---\n\n# Resume State Archive\n';
  fs.writeFileSync(archivePath(), archiveContent, 'utf8');

  const preparedAt = new Date(entryTimestamp(live, 'prepared_at') + 1000);
  const liveFrontmatter = {
    ...live,
    _schema_version: '1.3.0',
    prepared_at: preparedAt,
    last_green_verdicts: liveVerdicts.filter((entry) => !retiredVerdictSet.has(entry)),
    open_items_register: liveOpenItems.filter((entry) => !retiredOpenItemSet.has(entry)),
    operator_authorizations_carried_forward: liveAuthorizations.filter((entry) => !retiredAuthorizationSet.has(entry)),
    decisions_register: liveDecisions.filter((entry) => !retiredDecisionSet.has(entry)),
    archive: { path: ARCHIVE_RELATIVE_PATH, digest: sha256Digest(archiveContent) }
  };
  fs.writeFileSync(resumeStatePath(), '---\n' + yaml.dump(liveFrontmatter, { lineWidth: -1 }) + '---\n\n# Workspace Resume State\n', 'utf8');
}

console.log('Resume State Contract Tests');
console.log('===========================\n');

test('frontmatter validator maps resume-state.md to resume-state schema', () => {
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(result.allowed, result.message).toBeTruthy();
});

test('finalized handoff ledger survives a separate process', () => {
  finalizeNextPhaseHandoff();
  const probe = `
const { getAuthorizedHandoff } = require(${JSON.stringify(path.join(__dirname, '..', 'infrastructure', 'hook-state'))});
if (!getAuthorizedHandoff('next-phase')) process.exit(1);
`;
  const result = spawnSync('bun', ['-e', probe], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    encoding: 'utf8'
  });
  expect(result.status === 0, `expected finalized handoff in separate process, got status=${result.status} stderr=${result.stderr}`).toBeTruthy();
});

test('resume-state accepts declared 1.0.0 and 1.1.0 schema versions', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  for (const schemaVersion of ['1.0.0', '1.1.0']) {
    writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion });
    const result = validateYamlFrontmatter(
      '.spec/workspaces/website/orchestrator/resume-state.md',
      fs.readFileSync(resumeStatePath(), 'utf8')
    );
    expect(result.allowed, `expected ${schemaVersion} to validate, got ${result.message}`).toBeTruthy();
  }
});

test('resume-state 1.0.0 accepts the additive parked handoff role', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.0.0',
    parkedHandoffRole: 'armed_gate'
  });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(result.allowed, result.message).toBeTruthy();
});

test('canonical resume-state artifact passes the complete Write validator', () => {
  pathsModule.resetWorkspaceCache();
  const result = preWriteValidation(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(result.allowed, `expected canonical resume-state Write to allow, got ${JSON.stringify(result.results)}`).toBeTruthy();
});

test('canonical resume-state execution log passes the complete Write validator', () => {
  const skillDir = path.join(tempRoot, '.claude', 'skills', 'admin-create-resume-state');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.copyFileSync(
    path.join(__dirname, '..', '..', 'skills', 'admin-create-resume-state', 'SKILL.md'),
    path.join(skillDir, 'SKILL.md')
  );
  invalidateSkillRegistry();
  pathsModule.resetWorkspaceCache();
  const result = preWriteValidation(
    '.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-05-24-recovery.md',
    '# Resume State Recovery\n\nRoute: whole-skill\n'
  );
  fs.rmSync(skillDir, { recursive: true, force: true });
  invalidateSkillRegistry();
  expect(result.allowed, `expected canonical log Write to allow, got ${JSON.stringify(result.results)}`).toBeTruthy();
});

test('allows dispatch when resume artifact is fresh', () => {
  const result = dispatchResult();
  expect(result.allowed, `expected allow, got ${result.message}`).toBeTruthy();
});

test('parked handoff digest remains valid when a library sidecar is present', () => {
  fs.writeFileSync(handoffPath().replace(/\.json$/i, '.libraries.md'), '<!-- BEGIN INJECTED LIBRARIES -->\nfixture\n<!-- END INJECTED LIBRARIES -->\n', 'utf8');
  const result = dispatchResult();
  expect(result.allowed, `expected sibling-present dispatch to allow, got ${result.message}`).toBeTruthy();
});

test('resume dispatch validator is inactive outside awaiting_operator_resume', () => {
  fs.unlinkSync(resumeStatePath());
  writeWorkspaceState('2026-05-24T10:00:00.000Z', '.spec/workspaces/website/orchestrator/resume-state.md', 'ready');
  const result = dispatchResult();
  expect(result.allowed, `expected non-awaiting workspace to allow, got ${result.message}`).toBeTruthy();
});

test('blocks missing resume artifact', () => {
  fs.unlinkSync(resumeStatePath());
  const result = dispatchResult();
  expect(!result.allowed, 'expected missing artifact to block').toBeTruthy();
  assertContains(result.message, 'resume_state_artifact', 'block predicate');
});

test('blocks schema-invalid resume artifact', () => {
  fs.writeFileSync(resumeStatePath(), '---\n_schema_version: "1.0.0"\n---\n', 'utf8');
  const result = dispatchResult();
  expect(!result.allowed, 'expected schema invalid artifact to block').toBeTruthy();
  assertContains(result.message, 'resume_state_artifact', 'block predicate');
});

test('blocks resume artifact missing schema version', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeStateWithoutSchemaVersion('2026-05-24T10:01:00.000Z', sha256Digest(content));
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected missing _schema_version to block').toBeTruthy();
  assertContains(result.message, 'Missing required field: _schema_version', 'schema message');
});

test('blocks resume artifact with undeclared legacy schema version', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion: '0.9.0' });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected legacy _schema_version to block').toBeTruthy();
  assertContains(result.message, '_schema_version: must be one of [1.0.0, 1.1.0, 1.2.0, 1.3.0]', 'schema message');
});

test('blocks resume artifact with undeclared future schema version', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion: '2.0.0' });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected future _schema_version to block').toBeTruthy();
  assertContains(result.message, '_schema_version: must be one of [1.0.0, 1.1.0, 1.2.0, 1.3.0]', 'schema message');
});

test('blocks unknown parked handoff role', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion: '1.1.0' });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    'prepared_at:',
    'parked_handoff_role: invented\nprepared_at:'
  ));
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected unknown role to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_role: must be one of', 'schema message');
});

test('resume-state 1.0.0 still receives full field validation', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('not-a-timestamp', sha256Digest(content), { schemaVersion: '1.0.0' });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected invalid 1.0.0 field to block').toBeTruthy();
  assertContains(result.message, 'prepared_at: must be a valid datetime', 'schema message');
});

test('legacy resume artifact still runs digest pattern validation', () => {
  writeResumeState('2026-05-24T10:01:00.000Z', 'not-a-sha256-digest');
  const result = dispatchResult();
  expect(!result.allowed, 'expected malformed legacy digest to block').toBeTruthy();
  assertContains(result.message, 'resume_state_artifact', 'block predicate');
  assertContains(result.message, 'next_phase_handoff_digest', 'schema message');
});

test('legacy resume artifact without decisions register still dispatches', () => {
  const result = dispatchResult();
  expect(result.allowed, `expected 1.0.0 artifact to dispatch, got ${result.message}`).toBeTruthy();
});

test('resume schema 1.1.0 without decisions register still dispatches', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion: '1.1.0' });
  const result = dispatchResult();
  expect(result.allowed, `expected 1.1.0 artifact to dispatch, got ${result.message}`).toBeTruthy();
});

test('resume schema 1.2.0 accepts a decisions register', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.2.0',
    decisionsRegisterYaml: '- decision: "Place the artifact here."\n  authority: framework\n  evidence: .claude/docs/framework-overview.md'
  });
  const result = dispatchResult();
  expect(result.allowed, `expected 1.2.0 artifact to dispatch, got ${result.message}`).toBeTruthy();
});

test('resume schema 1.2.0 blocks invalid decision authority', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.2.0',
    decisionsRegisterYaml: '- decision: "Place the artifact here."\n  authority: guessed\n  evidence: "Session inference."'
  });
  const result = dispatchResult();
  expect(!result.allowed, 'expected invalid decision authority to block').toBeTruthy();
  assertContains(result.message, 'decisions_register[0].authority', 'schema message');
});

test('resume schema 1.2.0 treats touches_boundary as optional', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.2.0',
    decisionsRegisterYaml: '- decision: "Continue the parked phase."\n  authority: judgment\n  evidence: "The parked handoff remains next."'
  });
  const result = dispatchResult();
  expect(result.allowed, `expected omitted touches_boundary to validate, got ${result.message}`).toBeTruthy();
});

test('resume schema 1.2.0 requires decisions register', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), { schemaVersion: '1.2.0' });
  const result = dispatchResult();
  expect(!result.allowed, 'expected missing decisions register to block').toBeTruthy();
  assertContains(result.message, 'Missing required field: decisions_register', 'schema message');
});

test('resume schema rejects unsupported versions', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.4.0',
    decisionsRegisterYaml: '[]'
  });
  const result = dispatchResult();
  expect(!result.allowed, 'expected unsupported version to block').toBeTruthy();
  assertContains(result.message, '_schema_version: must be one of', 'schema message');
});

test('resume schema 1.3.0 allows the empty park shape', () => {
  writeResumeState('2026-05-24T10:01:00.000Z', '', {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true
  });
  const result = dispatchResult();
  expect(result.allowed, `expected empty park shape to dispatch, got ${result.message}`).toBeTruthy();
  const nonCanonical = validateResumeDispatch(null);
  expect(nonCanonical.allowed, `expected empty park shape to allow non-canonical dispatch, got ${nonCanonical.message}`).toBeTruthy();
});

test('resume schema 1.3.0 still requires the handoff digest for armed_gate', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '[]'
  });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    /^next_phase_handoff_digest:.*\n/m,
    ''
  ));
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected missing digest under armed_gate to block').toBeTruthy();
  assertContains(result.message, 'next_phase_handoff_digest', 'schema message');
  assertContains(result.message, 'armed_gate', 'schema message');
});

test('resume schema 1.3.0 forbids handoff fields for the empty park shape', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]'
  });
  const withPath = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!withPath.allowed, 'expected handoff path under empty role to block').toBeTruthy();
  assertContains(withPath.message, 'next_phase_handoff_path', 'schema message');
  assertContains(withPath.message, 'empty', 'schema message');

  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true
  });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    'next_phase_dispatch_cue:',
    'next_phase_handoff_digest: sha256:' + 'a'.repeat(64) + '\nnext_phase_dispatch_cue:'
  ));
  const withDigest = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!withDigest.allowed, 'expected handoff digest under empty role to block').toBeTruthy();
  assertContains(withDigest.message, 'next_phase_handoff_digest', 'schema message');
  assertContains(withDigest.message, 'empty', 'schema message');
});

test('resume schema 1.3.0 rejects null handoff fields for the empty park shape', () => {
  writeResumeState('2026-05-24T10:01:00.000Z', '', {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true
  });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    'next_phase_dispatch_cue:',
    'next_phase_handoff_path: null\nnext_phase_handoff_digest: null\nnext_phase_dispatch_cue:'
  ));
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected null handoff fields under empty role to block').toBeTruthy();
  assertContains(result.message, 'next_phase_handoff_path', 'schema message');
  assertContains(result.message, 'next_phase_handoff_digest', 'schema message');
  assertContains(result.message, 'empty', 'schema message');
});

test('dispatch block names resume-state.md and the armed_gate role', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '[]'
  });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    /^next_phase_handoff_digest:.*\n/m,
    ''
  ));
  const result = dispatchResult();
  expect(!result.allowed, 'expected missing digest under armed_gate to block dispatch').toBeTruthy();
  assertContains(result.message, 'resume-state.md', 'block message');
  assertContains(result.message, 'armed_gate', 'block message');
});

test('parking skill authors accepted decision provenance artifacts', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', '..', 'skills', 'admin-create-resume-state', 'SKILL.md'), 'utf8');
  assertContains(skill, '_schema_version: "1.3.0"', 'parking skill version');
  assertContains(skill, 'decisions_register', 'parking skill register');
  assertContains(skill, 'Do not launder carried decisions', 'parking skill anti-laundering rule');
});

test('parking skill validates identity and role without consuming dispatch shape', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', '..', 'skills', 'admin-create-resume-state', 'SKILL.md'), 'utf8');
  const step2Start = skill.indexOf('### Step 2: Validate Parked Handoff');
  const step3Start = skill.indexOf('### Step 3: Write Resume State');
  expect(step2Start >= 0, 'expected parking skill Step 2 boundary').toBeTruthy();
  expect(step3Start > step2Start, 'expected parking skill Step 3 boundary after Step 2').toBeTruthy();

  const step2 = skill.slice(step2Start, step3Start);
  const schemaItem = step2.split('\n').find((line) => line.includes('$schema:') && line.includes('handoff-v1')) ?? '';
  assertContains(step2, 'For `armed_gate`, require `user_confirmation.proceed: false`.', 'armed gate condition');
  assertContains(step2, 'finalized `authorized_handoffs` record', 'reentry finalized-authorization condition');
  assertContains(step2, 'Omitted `user_confirmation` is valid', 'reentry omitted-confirmation condition');
  assertContains(step2, 'an explicit `user_confirmation.proceed: false` is contradictory', 'reentry false-confirmation prohibition');
  expect(!step2.split('\n').some(mentionsBlueprintMode), 'Step 2 must not require parked-candidate blueprint mode').toBeTruthy();
  assertContains(step2, 'does not dispatch', 'park boundary');
  assertContains(step2, 'must not assert, infer, or rewrite', 'dispatch-shape prohibition');
  assertContains(step2, 'routing mode, target lists, or phase identity', 'dispatch-shape non-consumption');
  expect(schemaItem.length > 0, 'expected a Step 2 item anchored by the handoff-v1 schema assertion').toBeTruthy();
  assertContains(schemaItem, 'JSON object', 'parked handoff parse requirement');
  assertContains(schemaItem, 'handoff.inputs.parked_handoff_role', 'selected role source');
  expect(!mentionsBlueprintMode(schemaItem), 'schema assertion item must not require blueprint mode').toBeTruthy();
});

test('resume runbooks carry the complete re-grounding obligation', () => {
  const runbooks = [
    path.join(__dirname, '..', '..', 'workflow', 'orchestrator', 'compact-boundary-resume.md'),
    path.join(__dirname, '..', '..', 'workflow', 'orchestrator', 'startup.md')
  ].map((file) => fs.readFileSync(file, 'utf8'));
  for (const runbook of runbooks) {
    assertContains(runbook, '`touches_boundary` is `true` or absent', 'absence means true');
    assertContains(runbook, 'the decision, the framework path consulted, and a `confirmed` or `rejected` verdict', 'report contents');
    assertContains(runbook, 'A `rejected` verdict halts dependent dispatch', 'rejected verdict consequence');
    assertContains(runbook, '`operator_authorizations_carried_forward` and `last_green_verdicts`', 'legacy exclusions');
  }
});

test('resume schema 1.3.0 still requires the dispatch cue', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true
  });
  fs.writeFileSync(resumeStatePath(), fs.readFileSync(resumeStatePath(), 'utf8').replace(
    /^next_phase_dispatch_cue:.*\n/m,
    ''
  ));
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected missing dispatch cue to block').toBeTruthy();
  assertContains(result.message, 'next_phase_dispatch_cue', 'schema message');
});

test('parking skill self-validates the written artifact', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', '..', 'skills', 'admin-create-resume-state', 'SKILL.md'), 'utf8');
  const step3Start = skill.indexOf('### Step 3: Write Resume State');
  const step4Start = skill.indexOf('### Step 4: Park Workspace State');
  expect(step3Start >= 0, 'expected parking skill Step 3 boundary').toBeTruthy();
  expect(step4Start > step3Start, 'expected parking skill Step 4 boundary after Step 3').toBeTruthy();
  const step3 = skill.slice(step3Start, step4Start);
  assertContains(step3, 'resume-state.schema.yaml', 'Step 3 schema reference');
  assertContains(step3, 'INVALID_ARTIFACT', 'Step 3 self-validation halt');
  assertContains(skill, '| `INVALID_ARTIFACT` |', 'halt table entry');
});

test('parking skill and resume runbooks name the empty park shape', () => {
  const docs = [
    path.join(__dirname, '..', '..', 'skills', 'admin-create-resume-state', 'SKILL.md'),
    path.join(__dirname, '..', '..', 'workflow', 'orchestrator', 'compact-boundary-resume.md'),
    path.join(__dirname, '..', '..', 'workflow', 'orchestrator', 'startup.md')
  ].map((file) => fs.readFileSync(file, 'utf8'));
  for (const doc of docs) {
    assertContains(doc, '`empty`', 'empty park shape');
  }
});

test('blocks resume-state nested last_green_verdicts datetime errors', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    lastGreenVerdictsYaml: '- phase: next-phase-dispatch\n  verdict: green\n  verified_at: not-a-timestamp'
  });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected invalid nested verified_at to block').toBeTruthy();
  assertContains(result.message, 'last_green_verdicts[0].verified_at', 'schema message');
});

test('blocks resume-state nested open_items_register category errors', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    openItemsYaml: '- category: not_in_enum\n  description: "Needs follow-up."'
  });
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    fs.readFileSync(resumeStatePath(), 'utf8')
  );
  expect(!result.allowed, 'expected invalid open item category to block').toBeTruthy();
  assertContains(result.message, 'open_items_register[0].category', 'schema message');
});

test('blocks stale prepared_at', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T09:59:00.000Z', sha256Digest(content));
  const result = dispatchResult();
  expect(!result.allowed, 'expected stale prepared_at to block').toBeTruthy();
  assertContains(result.message, 'prepared_at_fresh', 'block predicate');
});

test('blocks last_green_verdicts newer than workspace last_updated', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:03:00.000Z', sha256Digest(content), {
    lastGreenVerdictsYaml: '- phase: next-phase-dispatch\n  verdict: green\n  verified_at: 2026-05-24T10:02:00.000Z'
  });
  const result = dispatchResult();
  expect(!result.allowed, 'expected tampered last_green_verdicts to block').toBeTruthy();
  assertContains(result.message, 'last_green_verdicts_consistent', 'block predicate');
});

test('blocks last_green_verdicts that claim the parked handoff phase', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    lastGreenVerdictsYaml: '- phase: next-phase-dispatch\n  verdict: green\n  verified_at: 2026-05-24T09:59:00.000Z'
  });
  const result = dispatchResult();
  expect(!result.allowed, 'expected parked phase verdict to block').toBeTruthy();
  assertContains(result.message, 'last_green_verdicts_consistent', 'block predicate');
});

test('blocks missing parked handoff path', () => {
  fs.unlinkSync(handoffPath());
  const result = dispatchResult();
  expect(!result.allowed, 'expected missing parked handoff to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_path', 'block predicate');
});

test('blocks parked handoff digest mismatch', () => {
  fs.appendFileSync(handoffPath(), '\n', 'utf8');
  const result = dispatchResult();
  expect(!result.allowed, 'expected digest mismatch to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_digest', 'block predicate');
});

test('blocks parked handoff with proceed true', () => {
  const content = writeHandoff(true);
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content));
  const result = dispatchResult();
  expect(!result.allowed, 'expected proceed true to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_role', 'block predicate');
  assertContains(result.message, 'parked handoff user_confirmation.proceed must be false', 'byte-stable block message');
});

test('blocks parked handoff with malformed JSON and matching digest', () => {
  const content = '{';
  fs.writeFileSync(handoffPath(), content, 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content));
  const result = dispatchResult();
  expect(!result.allowed, 'expected malformed parked handoff to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_role', 'block predicate');
});

test('allows reentry reference with finalized handoff provenance', () => {
  const content = writeHandoff(true);
  finalizeNextPhaseHandoff();
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const result = validateResumeDispatch(null);
  expect(result.allowed, `expected reentry readiness to allow non-canonical dispatch, got ${result.message}`).toBeTruthy();
});

test('blocks reentry reference without finalized handoff provenance', () => {
  const content = writeHandoff(true);
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const result = validateResumeDispatch(null);
  expect(!result.allowed, 'expected missing finalized record to block').toBeTruthy();
  assertContains(result.message, 'no finalized authorization record', 'block message');
});

test('blocks reentry reference with provisional-only admission', () => {
  const content = writeHandoff(true);
  hookState.recordProvisionalSpawnAdmission({ handoffId: 'next-phase', source: 'explicit-proceed' });
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const result = validateResumeDispatch(null);
  expect(!result.allowed, 'expected provisional-only record to block').toBeTruthy();
  assertContains(result.message, 'only a provisional admission', 'block message');
});

test('blocks reentry reference whose parked handoff has no id', () => {
  const handoff = JSON.parse(writeHandoff(true)) as Record<string, unknown>;
  delete handoff.id;
  const content = `${JSON.stringify(handoff, null, 2)}\n`;
  fs.writeFileSync(handoffPath(), content, 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const result = validateResumeDispatch(null);
  expect(!result.allowed, 'expected missing handoff id to block').toBeTruthy();
  assertContains(result.message, 'must have an id', 'block message');
});

test('secondary assertion blocks same-path re-dispatch for reentry reference', () => {
  const content = writeHandoff(true);
  finalizeNextPhaseHandoff();
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const result = dispatchResult();
  expect(!result.allowed, 'expected same path to block').toBeTruthy();
  assertContains(result.message, 'reentry_redispatch', 'secondary assertion layer');
});

test('secondary assertion blocks copied-content re-dispatch for reentry reference', () => {
  const content = writeHandoff(true);
  finalizeNextPhaseHandoff();
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const copiedPath = path.join(path.dirname(handoffPath()), 'copied.json');
  fs.writeFileSync(copiedPath, content, 'utf8');
  const result = validateResumeDispatch('.spec/workspaces/website/orchestrator/handoffs/copied.json');
  expect(!result.allowed, 'expected copied content to block').toBeTruthy();
  assertContains(result.message, 'reentry_redispatch', 'secondary assertion layer');
});

test('allows unrelated and non-canonical dispatch under ready reentry reference', () => {
  const content = writeHandoff(true);
  finalizeNextPhaseHandoff();
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.1.0',
    parkedHandoffRole: 'reentry_reference'
  });
  const unrelatedPath = path.join(path.dirname(handoffPath()), 'unrelated.json');
  fs.writeFileSync(unrelatedPath, '{}\n', 'utf8');
  expect(validateResumeDispatch('.spec/workspaces/website/orchestrator/handoffs/unrelated.json').allowed, 'expected unrelated canonical dispatch to allow').toBeTruthy();
  expect(validateResumeDispatch(null).allowed, 'expected non-canonical dispatch to allow').toBeTruthy();
});

test('pretool Agent lane invokes resume-dispatch block end to end', () => {
  fs.unlinkSync(resumeStatePath());
  const result = spawnSync('bun', [path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/next-phase.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(result.status === 2, `expected pretool block, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
  assertContains(result.stderr, '[tamdoma][BLOCK][resume-dispatch]', 'pretool stderr');
});

test('pretool Agent lane blocks non-file resume artifact end to end', () => {
  fs.rmSync(resumeStatePath(), { force: true });
  fs.mkdirSync(resumeStatePath(), { recursive: true });
  const result = spawnSync('bun', [path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/next-phase.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(result.status === 2, `expected pretool block, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
  assertContains(result.stderr, 'resume_state_artifact', 'pretool stderr');
});

test('pretool Agent lane blocks malformed workspace resume_state_path end to end', () => {
  writeWorkspaceStateWithMalformedResumePath();
  const result = spawnSync('bun', [path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/next-phase.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(result.status === 2, `expected pretool block, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
  assertContains(result.stderr, 'resume_state_artifact', 'pretool stderr');
});

test('resume readiness converts parked handoff read errors into blocks', () => {
  fs.rmSync(handoffPath(), { force: true });
  fs.mkdirSync(handoffPath(), { recursive: true });
  const result = dispatchResult();
  expect(!result.allowed, 'expected parked handoff read error to block').toBeTruthy();
  assertContains(result.message, 'parked_handoff_digest', 'block predicate');
  assertContains(result.message, 'EISDIR', 'block message');
});

test('resume readiness converts non-whitelisted fs read errors into blocks', () => {
  const probePath = path.join(tempRoot, 'busy-read-probe.ts');
  fs.writeFileSync(probePath, `
import { mock } from 'bun:test';
import * as realFs from 'node:fs';

const target = ${JSON.stringify(resumeStatePath())};
const realReadFileSync = realFs.readFileSync.bind(realFs);
mock.module('fs', () => ({
  ...realFs,
  readFileSync(filePath: string, ...args: unknown[]) {
    if (String(filePath) === target) {
      const error = new Error('busy') as NodeJS.ErrnoException;
      error.code = 'EBUSY';
      throw error;
    }
    return realReadFileSync(filePath, ...(args as [BufferEncoding]));
  }
}));

const paths = await import(${JSON.stringify(pathToFileURL(path.join(__dirname, '..', 'infrastructure', 'paths.ts')).href)});
paths.resetWorkspaceCache();
const validator = await import(${JSON.stringify(pathToFileURL(path.join(__dirname, '..', 'validation', 'validate-orchestrator-work.ts')).href)});
const result = validator.validateResumeDispatch('.spec/workspaces/website/orchestrator/handoffs/next-phase.json');
if (result.allowed) {
  console.error('expected block');
  process.exit(1);
}
const message = String(result.message || '');
console.error(message);
if (!message.includes('resume_state_artifact') || !message.includes('EBUSY')) {
  process.exit(1);
}
`, 'utf8');

  const result = spawnSync('bun', [probePath], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    encoding: 'utf8'
  });
  expect(result.status === 0, `expected busy read probe to pass, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
});

test('pretool Agent lane blocks workspace state read errors end to end', () => {
  const probePath = path.join(tempRoot, 'busy-workspace-state-pretool-probe.ts');
  fs.writeFileSync(probePath, `
import { mock } from 'bun:test';
import * as realFs from 'node:fs';

const target = ${JSON.stringify(workspaceStatePath())};
const realReadFileSync = realFs.readFileSync.bind(realFs);
mock.module('fs', () => ({
  ...realFs,
  readFileSync(filePath: string, ...args: unknown[]) {
    if (String(filePath) === target) {
      const error = new Error('busy') as NodeJS.ErrnoException;
      error.code = 'EBUSY';
      throw error;
    }
    return realReadFileSync(filePath, ...(args as [BufferEncoding]));
  }
}));

await import(${JSON.stringify(pathToFileURL(path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')).href)});
`, 'utf8');

  const result = spawnSync('bun', [probePath], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/next-phase.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(result.status === 2, `expected pretool block, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
  assertContains(result.stderr, 'workspace_state_artifact', 'pretool stderr');
  assertContains(result.stderr, 'EBUSY', 'pretool stderr');
});

test('allows admin-create-resume-state dispatch to refresh stale resume artifact', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T09:59:00.000Z', sha256Digest(content));
  writeRecoveryHandoff();

  const spawnResult = spawnSync('bun', [path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/admin-create-resume-state.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(spawnResult.status === 0, `expected admin-create-resume-state recovery spawn to allow, got status=${spawnResult.status} stdout=${spawnResult.stdout} stderr=${spawnResult.stderr}`).toBeTruthy();

  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content));
  const dispatchAfterRefresh = dispatchResult();
  expect(dispatchAfterRefresh.allowed, `expected refreshed resume artifact to pass, got ${dispatchAfterRefresh.message}`).toBeTruthy();
});

test('pretool Agent lane blocks malformed parked handoff JSON with matching digest', () => {
  const content = '{';
  fs.writeFileSync(handoffPath(), content, 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content));
  const result = spawnSync('bun', [path.join(__dirname, '..', 'pretool', 'pretool-agent.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff: .spec/workspaces/website/orchestrator/handoffs/next-phase.json',
        subagent_type: 'general-purpose'
      }
    }),
    encoding: 'utf8'
  });
  expect(result.status === 2, `expected pretool block, got status=${result.status} stdout=${result.stdout} stderr=${result.stderr}`).toBeTruthy();
  assertContains(result.stderr, 'parked_handoff_role', 'pretool stderr');
});

test('compact prompt does not warn when resume artifact is fresh', () => {
  const result = spawnSync('bun', [path.join(__dirname, '..', 'userprompt', 'userprompt-controls.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      prompt: 'compact now'
    }),
    encoding: 'utf8'
  });
  expect(result.status === 0, `expected prompt hook allow, got status=${result.status}`).toBeTruthy();
  expect(!result.stdout.includes('admin-create-resume-state'), `expected no compact warning, got stdout=${result.stdout}`).toBeTruthy();
});

test('compact prompt warns when workspace is not awaiting resume', () => {
  writeWorkspaceState('2026-05-24T10:00:00.000Z', '.spec/workspaces/website/orchestrator/resume-state.md', 'ready');
  const result = spawnSync('bun', [path.join(__dirname, '..', 'userprompt', 'userprompt-controls.ts')], {
    cwd: tempRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
    input: JSON.stringify({
      prompt: 'compact now'
    }),
    encoding: 'utf8'
  });
  expect(result.status === 0, `expected prompt hook allow, got status=${result.status}`).toBeTruthy();
  assertContains(result.stdout, 'admin-create-resume-state', 'compact warning');
});

test('simulatePark retires superseded and closed registers into a digest-pinned archive', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '- decision: "Keep the parked phase next."\n  authority: judgment\n  evidence: "The parked handoff remains next."\n  touches_boundary: true\n- decision: "Skip the retired check."\n  authority: judgment\n  evidence: "No boundary impact."\n  touches_boundary: false',
    lastGreenVerdictsYaml: '- phase: phase-a\n  verdict: green\n  verified_at: 2026-05-24T09:00:00.000Z\n- phase: phase-a\n  verdict: green\n  verified_at: 2026-05-24T09:30:00.000Z',
    openItemsYaml: '- category: followup\n  description: "Close me."\n- category: blocker\n  description: "Keep me."',
    operatorAuthorizationsYaml: '- authorization: "Dispatch phase-a."\n  authorized_at: 2026-05-24T09:00:00.000Z\n- authorization: "Dispatch phase-a."\n  authorized_at: 2026-05-24T09:30:00.000Z'
  });

  simulatePark(['Close me.']);

  const live = frontmatterOf(resumeStatePath());
  const archive = frontmatterOf(archivePath());
  const liveVerdicts = registerOf(live, 'last_green_verdicts');
  const archivedVerdicts = registerOf(archive, 'last_green_verdicts');
  const liveAuthorizations = registerOf(live, 'operator_authorizations_carried_forward');
  const archivedAuthorizations = registerOf(archive, 'operator_authorizations_carried_forward');
  const liveOpenItems = registerOf(live, 'open_items_register');
  const archivedOpenItems = registerOf(archive, 'open_items_register');
  const liveDecisions = registerOf(live, 'decisions_register');
  const archivedDecisions = registerOf(archive, 'decisions_register');

  expect(live._schema_version, 'live artifact should declare 1.3.0').toBe('1.3.0');
  expect(liveVerdicts.length, 'live verdicts should drop the superseded entry').toBe(1);
  expect(entryTimestamp(liveVerdicts[0], 'verified_at'), 'live verdict should be the later one').toBe(Date.parse('2026-05-24T09:30:00.000Z'));
  expect(archivedVerdicts.length, 'archive should hold exactly the superseded verdict').toBe(1);
  expect(entryTimestamp(archivedVerdicts[0], 'verified_at'), 'archived verdict should be the earlier one').toBe(Date.parse('2026-05-24T09:00:00.000Z'));
  expect(liveAuthorizations.length, 'live authorizations should drop the superseded entry').toBe(1);
  expect(archivedAuthorizations.length, 'archive should hold exactly the superseded authorization').toBe(1);
  expect(archivedAuthorizations[0].authorization, 'archived authorization text should be byte-identical').toBe('Dispatch phase-a.');
  expect(liveOpenItems.map((entry) => entry.description), 'closed item should retire, open item should stay live').toEqual(['Keep me.']);
  expect(archivedOpenItems.map((entry) => entry.description), 'archive should hold exactly the closed item').toEqual(['Close me.']);
  expect(liveDecisions.map((entry) => entry.decision), 'boundary decision should stay live').toEqual(['Keep the parked phase next.']);
  expect(archivedDecisions.length, 'archive should hold exactly the retired decision').toBe(1);
  expect(archivedDecisions[0].decision, 'archived decision text should be byte-identical').toBe('Skip the retired check.');
  expect(archivedDecisions[0].authority, 'archived decision authority should be byte-identical').toBe('judgment');
  expect(archivedDecisions[0].evidence, 'archived decision evidence should be byte-identical').toBe('No boundary impact.');

  const pointer = live.archive as { path: string; digest: string };
  expect(pointer.path, 'live artifact should pin the archive path').toBe(ARCHIVE_RELATIVE_PATH);
  expect(pointer.digest, 'live artifact should pin the archive digest').toBe(sha256Digest(fs.readFileSync(archivePath(), 'utf8')));

  const result = dispatchResult();
  expect(result.allowed, 'expected parked artifact with pinned archive to dispatch, got ' + result.message).toBeTruthy();

  const archiveBytes = fs.readFileSync(archivePath(), 'utf8');
  fs.appendFileSync(archivePath(), 'x', 'utf8');
  const tampered = dispatchResult();
  expect(!tampered.allowed, 'expected tampered archive to block').toBeTruthy();
  assertContains(tampered.message, 'archive_digest', 'block predicate');
  fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
});

test('repeat parks with no new entries leave the live artifact size unchanged', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '- decision: "Keep the parked phase next."\n  authority: judgment\n  evidence: "The parked handoff remains next."\n  touches_boundary: true',
    openItemsYaml: '- category: blocker\n  description: "Keep me."'
  });

  simulatePark();
  const sizeAfterFirstPark = fs.statSync(resumeStatePath()).size;
  simulatePark();
  simulatePark();
  expect(fs.statSync(resumeStatePath()).size, 'live artifact size should be unchanged after repeat parks').toBe(sizeAfterFirstPark);

  const archiveBytes = fs.readFileSync(archivePath(), 'utf8');
  fs.appendFileSync(archivePath(), 'x', 'utf8');
  const tampered = dispatchResult();
  expect(!tampered.allowed, 'expected tampered archive to block').toBeTruthy();
  assertContains(tampered.message, 'archive_digest', 'block predicate');
  fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
});

test('archive tamper blocks dispatch and a missing archive pointer allows it', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '[]',
    openItemsYaml: '- category: followup\n  description: "Close me."'
  });
  simulatePark(['Close me.']);

  fs.appendFileSync(archivePath(), 'x', 'utf8');
  const tampered = dispatchResult();
  expect(!tampered.allowed, 'expected one-byte archive tamper to block').toBeTruthy();
  assertContains(tampered.message, 'archive_digest', 'block predicate');

  writeResumeState('2026-05-24T10:02:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '[]'
  });
  const unpinned = dispatchResult();
  expect(unpinned.allowed, 'expected artifact without archive pointer to allow, got ' + unpinned.message).toBeTruthy();
});

test('a 1.2.0 artifact reparks into 1.3.0 with every boundary judgment decision still live', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.2.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '- decision: "Boundary decision explicit."\n  authority: judgment\n  evidence: "Touches the resumed boundary."\n  touches_boundary: true\n- decision: "Boundary decision implicit."\n  authority: judgment\n  evidence: "Absence means true."\n- decision: "Non-boundary decision."\n  authority: judgment\n  evidence: "No boundary impact."\n  touches_boundary: false'
  });

  simulatePark();

  const live = frontmatterOf(resumeStatePath());
  expect(live._schema_version, 'reparked artifact should declare 1.3.0').toBe('1.3.0');
  expect(fs.existsSync(archivePath()), 'repark should write the archive').toBeTruthy();

  const regrounding = registerOf(live, 'decisions_register').filter((entry) =>
    entry.authority === 'judgment' && entry.touches_boundary !== false
  );
  expect(regrounding.map((entry) => entry.decision), 're-grounding selection should find every boundary judgment decision').toEqual([
    'Boundary decision explicit.',
    'Boundary decision implicit.'
  ]);

  const archiveBytes = fs.readFileSync(archivePath(), 'utf8');
  fs.appendFileSync(archivePath(), 'x', 'utf8');
  const tampered = dispatchResult();
  expect(!tampered.allowed, 'expected tampered archive to block').toBeTruthy();
  assertContains(tampered.message, 'archive_digest', 'block predicate');
  fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
});

test('an open item survives ten parks without retiring', () => {
  const content = fs.readFileSync(handoffPath(), 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', sha256Digest(content), {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'armed_gate',
    decisionsRegisterYaml: '[]',
    openItemsYaml: '- category: blocker\n  description: "Keep me."'
  });

  for (let i = 0; i < 10; i++) {
    simulatePark();
  }

  const live = frontmatterOf(resumeStatePath());
  expect(registerOf(live, 'open_items_register').map((entry) => entry.description), 'open item should stay live after ten parks').toEqual(['Keep me.']);

  const archiveBytes = fs.readFileSync(archivePath(), 'utf8');
  fs.appendFileSync(archivePath(), 'x', 'utf8');
  const tampered = dispatchResult();
  expect(!tampered.allowed, 'expected tampered archive to block').toBeTruthy();
  assertContains(tampered.message, 'archive_digest', 'block predicate');
  fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
});

test('unparsable archive bytes pass with a correct digest and block with a wrong one', () => {
  const garbage = 'this is not frontmatter at all\n';
  fs.writeFileSync(archivePath(), garbage, 'utf8');
  writeResumeState('2026-05-24T10:01:00.000Z', '', {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true,
    archive: { path: ARCHIVE_RELATIVE_PATH, digest: sha256Digest(garbage) }
  });
  const pinned = dispatchResult();
  expect(pinned.allowed, 'expected correctly pinned unparsable archive to allow, got ' + pinned.message).toBeTruthy();

  writeResumeState('2026-05-24T10:01:00.000Z', '', {
    schemaVersion: '1.3.0',
    parkedHandoffRole: 'empty',
    decisionsRegisterYaml: '[]',
    emptyShape: true,
    archive: { path: ARCHIVE_RELATIVE_PATH, digest: sha256Digest('other bytes') }
  });
  const wrong = dispatchResult();
  expect(!wrong.allowed, 'expected wrong digest to block').toBeTruthy();
  assertContains(wrong.message, 'archive_digest', 'block predicate');
});

afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

});
