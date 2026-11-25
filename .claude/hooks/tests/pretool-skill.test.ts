import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, describe, test as runTest, expect } from 'bun:test';
import { resetHookState } from './harness/index';
import { copySkillDefinitions } from './harness/skill-definitions';

const { sha256Digest } = require('../validation/freshness-predicates') as {
  sha256Digest: (content: string) => string;
};
const yaml = require('js-yaml') as {
  load: (content: string) => unknown;
  dump: (value: unknown, options?: { lineWidth?: number }) => string;
};
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils') as {
  extractFrontmatter: (content: string) => Record<string, unknown> | null;
  isFrontmatterError: (fm: Record<string, unknown> | null) => boolean;
};
const { evaluateHostVersion } = require('../infrastructure/effort-guard') as {
  evaluateHostVersion: (stamp: string | null, source: string, floor?: string) => { allow: true } | { allow: false; reason: string; detail: string };
};

describe('pretool-skill-resume-gate', () => {
  const sourceRoot = path.resolve(__dirname, '..', '..', '..');
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-skill-resume-gate-'));
  const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

  const HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/next-phase.json';
  const RECOVERY_HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/admin-create-resume-state.json';
  const RESUME_STATE_REL = '.spec/workspaces/website/orchestrator/resume-state.md';
  const WORKSPACE_STATE_REL = '.spec/workspaces/website/orchestrator/state.md';
  const ARCHIVE_RELATIVE_PATH = '.spec/workspaces/website/orchestrator/resume-state-archive.md';

  function test(name: string, fn: () => void): void {
    runTest(name, () => {
      resetFixture();
      fn();
    }, { timeout: 120000 });
  }

  function writeFile(relativePath: string, content: string): void {
    const fullPath = path.join(tempRoot, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
  }

  function writeSkillFixtures(): void {
    writeFile('.claude/skills/test-resume-gate/SKILL.md', `---
name: test-resume-gate
version: "1.0.0"
description: "Fixture skill for resume gate tests"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# test-resume-gate
`);
    writeFile('.claude/skills/meta-batch-slot-9/SKILL.md', `---
name: meta-batch-slot-9
version: "1.0.0"
description: "Fixture slot for effort guard tests"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# meta-batch-slot-9
`);
    writeFile('.claude/skills/test-worker-low/SKILL.md', `---
name: test-worker-low
version: "1.0.0"
description: "Fixture worker pinned low for slot mismatch tests"
model: claude-opus-5-5
effort: low
context: fork
argument-kind: handoff
output-type: log
---

# test-worker-low
`);
    writeFile('.claude/skills/test-positional-pinned/SKILL.md', `---
name: test-positional-pinned
version: "1.0.0"
description: "Fixture positional skill with an effort pin"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: positional
output-type: log
---

# test-positional-pinned
`);
    writeFile('.claude/skills/cast-draft-changelog/SKILL.md', `---
name: cast-draft-changelog
version: "1.0.0"
description: "Fixture broadcasting skill for the log-path dispatch judge"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# cast-draft-changelog
`);
    const adminSkillDir = path.join(tempRoot, '.claude', 'skills', 'admin-create-resume-state');
    fs.mkdirSync(adminSkillDir, { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'skills', 'admin-create-resume-state', 'SKILL.md'),
      path.join(adminSkillDir, 'SKILL.md')
    );
    for (const schema of ['resume-state.schema.yaml', 'state-workspace.schema.yaml', 'operator-invariant.schema.yaml']) {
      fs.copyFileSync(
        path.join(sourceRoot, '.claude', 'schemas', schema),
        path.join(tempRoot, '.claude', 'schemas', schema)
      );
    }
    const connectorSchemaDir = path.join(tempRoot, '.claude', 'skills', 'dev-lens-connector', 'data');
    fs.mkdirSync(connectorSchemaDir, { recursive: true });
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
      path.join(connectorSchemaDir, 'lens-connector-handoff.schema.json')
    );
  }

  function writeRootState(): void {
    writeFile('.spec/orchestrator/state.md', '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n');
  }

  function writeWorkspaceState(workflowState = 'awaiting_operator_resume'): void {
    writeFile(WORKSPACE_STATE_REL, `---
mode: direct
workspace: website
workflow_state: ${workflowState}
resume_state_path: .spec/workspaces/website/orchestrator/resume-state.md
phase: resumed-phase-startup
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`);
  }

  function writeHandoff(): string {
    const content = `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'next-phase',
      mode: 'direct',
      skill: 'test-resume-gate',
      inputs: {},
      outputs: {
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md'
      },
      user_confirmation: {
        proceed: false
      }
    }, null, 2)}\n`;
    writeFile(HANDOFF_REL, content);
    return content;
  }

  function writeHandoffWithDeliverableDir(): string {
    const deliverableDir = '.spec/workspaces/website/deliverables/testing/next-phase/';
    const content = `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'next-phase',
      mode: 'direct',
      skill: 'test-resume-gate',
      inputs: {},
      outputs: {
        deliverable_dir: deliverableDir,
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md'
      },
      user_confirmation: {
        proceed: false
      }
    }, null, 2)}\n`;
    writeFile(HANDOFF_REL, content);
    writeResumeState(sha256Digest(content));
    return deliverableDir;
  }

  function writeRecoveryHandoff(): void {
    writeFile(RECOVERY_HANDOFF_REL, `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'admin-create-resume-state',
      mode: 'direct',
      skill: 'admin-create-resume-state',
      inputs: {
        workspace: 'website',
        next_phase_handoff_path: HANDOFF_REL,
        parked_handoff_role: 'armed_gate'
      },
      verified_inputs: ['workspace', 'next_phase_handoff_path', 'parked_handoff_role'],
      outputs: {
        log_path: '.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-05-24-recovery.md'
      },
      user_confirmation: {
        proceed: true
      }
    }, null, 2)}\n`);
  }

  function yamlArrayField(field: string, yamlValue: string): string {
    if (!yamlValue.includes('\n')) {
      return `${field}: ${yamlValue}`;
    }
    return `${field}:\n${yamlValue.split('\n').map((line) => `  ${line}`).join('\n')}`;
  }

  function writeResumeState(
    digest: string,
    options: {
      schemaVersion?: string;
      parkedHandoffRole?: 'armed_gate' | 'empty';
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
    writeFile(RESUME_STATE_REL, `---
_schema_version: "${schemaVersion}"
${options.parkedHandoffRole ? `parked_handoff_role: ${options.parkedHandoffRole}\n` : ''}prepared_at: 2026-05-24T10:01:00.000Z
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
`);
  }

  function resetFixture(): void {
    resetHookState();
    fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(tempRoot, '.claude'), { recursive: true, force: true });
    writeSkillFixtures();
    writeFile('.spec/config.md', '---\nmode: direct\n---\n\n# Config\n');
    writeRootState();
    writeWorkspaceState();
    const handoffContent = writeHandoff();
    writeResumeState(sha256Digest(handoffContent));
  }

  function resumeStatePath(): string {
    return path.join(tempRoot, RESUME_STATE_REL);
  }

  function archivePath(): string {
    return path.join(tempRoot, ARCHIVE_RELATIVE_PATH);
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

  function runSkill(skill: string, handoffPath: string): SpawnSyncReturns<string> {
    return spawnSync('bun', [pretoolSkillPath], {
      cwd: tempRoot,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill, args: handoffPath }
      }),
      encoding: 'utf8',
      timeout: 15000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      }
    });
  }

  function expectResumeBlock(result: SpawnSyncReturns<string>, predicate: string): void {
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][resume-dispatch]');
    expect(result.stderr).toContain(`predicate=${predicate}`);
  }

  const SLOT_SKILL = 'meta-batch-slot-9';
  const LOW_WORKER = 'test-worker-low';
  const SLOT_HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/slot-effort.json';
  const WORKSPACE_STATE_DIR = '.spec/workspaces/website/orchestrator';

  // The guard never reads the transcript; fixtures only model a transcript
  // whose entries may or may not hold this tool_use_id.
  function writeTranscriptFixture(relativePath: string, sessionId: string, toolUseId: string, version: string): void {
    writeFile(relativePath, JSON.stringify({
      type: 'assistant',
      sessionId,
      version,
      message: {
        role: 'assistant',
        content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }]
      }
    }) + '\n');
  }

  function writeSlotHandoff(worker: string): void {
    writeFile(SLOT_HANDOFF_REL, `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'slot-effort',
      mode: 'direct',
      skill: worker,
      inputs: {},
      outputs: {
        log_path: '.spec/workspaces/website/logs/testing/slot-effort/2026-05-24-run.md',
        deliverable_dir: '.spec/workspaces/website/deliverables/testing/slot-effort'
      },
      work: { items: [{ unit_id: 'u1', unit_type: 'service-page' }] },
      user_confirmation: { proceed: true }
    }, null, 2)}\n`);
  }

  function runGuardedSkill(
    skill: string,
    handoffPath: string,
    opts: { sessionId?: string; toolUseId?: string; transcriptPath?: string; env?: Record<string, string> } = {}
  ): SpawnSyncReturns<string> {
    const sessionId = opts.sessionId ?? 'sess-guard';
    const toolUseId = opts.toolUseId ?? 'tu-guard';
    const transcriptPath = opts.transcriptPath ?? path.join(tempRoot, '.temp', 'transcripts', sessionId + '-' + toolUseId + '.jsonl');
    return spawnSync('bun', [pretoolSkillPath], {
      cwd: tempRoot,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill, args: handoffPath },
        session_id: sessionId,
        tool_use_id: toolUseId,
        transcript_path: transcriptPath
      }),
      encoding: 'utf8',
      timeout: 15000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
        TAMDOMA_TEST_MODE: 'true',
        ...opts.env
      }
    });
  }

  function readGuardDecisions(): Array<Record<string, unknown>> {
    const filePath = path.join(tempRoot, WORKSPACE_STATE_DIR, 'effort-guard-decisions.jsonl');
    if (!fs.existsSync(filePath)) return [];
    return fs.readFileSync(filePath, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as Record<string, unknown>);
  }

  function readSlotDispatches(): Record<string, unknown> {
    const statePath = path.join(tempRoot, WORKSPACE_STATE_DIR, '.hook-state.json');
    if (!fs.existsSync(statePath)) return {};
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8')) as Record<string, unknown>;
    return (state.slot_dispatches ?? {}) as Record<string, unknown>;
  }

  function expectGuardBlock(result: SpawnSyncReturns<string>, reason: string, sessionId: string, toolUseId: string): void {
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain(`[tamdoma][BLOCK][${reason}]`);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record per blocked dispatch').toBe(1);
    const record = decisions[0];
    expect(record.schema).toBe('effort-guard-decision/v1');
    expect(record.decision).toBe('block');
    expect(record.reason).toBe(reason);
    expect(record.session_id).toBe(sessionId);
    expect(record.tool_use_id).toBe(toolUseId);
    expect(record.slot_claimed).toBe(false);
    expect(Object.keys(readSlotDispatches()), 'blocked dispatch leaves no SlotDispatch').toEqual([]);
  }

  test('blocks Skill dispatch when the resume-state artifact is missing', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'resume_state_artifact');
    expect(
      fs.existsSync(path.join(tempRoot, '.spec/workspaces/website/logs')),
      'blocked dispatch must not create declared output directories'
    ).toBe(false);
  });

  test('blocks Skill dispatch when the resume-state artifact is schema-invalid', () => {
    writeFile(RESUME_STATE_REL, '---\n_schema_version: "1.0.0"\n---\n');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'resume_state_artifact');
  });

  test('blocks Skill dispatch when the parked handoff digest mismatches', () => {
    fs.appendFileSync(path.join(tempRoot, HANDOFF_REL), '\n', 'utf8');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'parked_handoff_digest');
  });

  test('allows Skill dispatch with a fresh valid resume-state artifact', () => {
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('allows admin-create-resume-state regardless of artifact state', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    writeRecoveryHandoff();
    const result = runSkill('admin-create-resume-state', RECOVERY_HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('gate is inactive when workflow_state is not awaiting_operator_resume', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    writeWorkspaceState('ready');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('blocks Skill dispatch when log_path already holds a DONE log', () => {
    const deliverableDir = writeHandoffWithDeliverableDir();
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', `---
skill: test-resume-gate
status: success
result: DONE
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
    expect(result.stderr).toContain('next-phase.md');
    expect(
      fs.existsSync(path.join(tempRoot, deliverableDir)),
      'blocked dispatch must not create declared output directories'
    ).toBe(false);
  });

  test('blocks Skill dispatch when log_path holds the complete batch-log fixture', () => {
    const deliverableDir = writeHandoffWithDeliverableDir();
    const fixture = fs.readFileSync(path.join(sourceRoot, '.claude', 'hooks', 'tests', 'fixtures', 'batch-logs', 'complete.md'), 'utf8');
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', fixture);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
    expect(result.stderr).toContain('next-phase.md');
    expect(
      fs.existsSync(path.join(tempRoot, deliverableDir)),
      'blocked dispatch must not create declared output directories'
    ).toBe(false);
  });

  test('blocks Skill dispatch when log_path holds a legacy partial-status log', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', `---
skill: test-resume-gate
status: partial
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
  });

  test('allows Skill dispatch when the DONE log owner completed blocked', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', `---
skill: test-resume-gate
status: success
result: DONE
---

# Execution Log
`);
    const hookStateRel = path.join(WORKSPACE_STATE_DIR, '.hook-state.json');
    writeFile(hookStateRel, `${JSON.stringify({
      skill_dispatches: {
        'sess:tool': {
          session_id: 'sess',
          tool_use_id: 'tool',
          log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md',
          completed_at: 1,
          completion_outcome: 'blocked'
        }
      }
    }, null, 2)}\n`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('allows Skill dispatch when log_path holds a failed log', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', `---
skill: test-resume-gate
status: failed
result: FAILED
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('sidecar: blocks Skill dispatch when a DONE sidecar sits beside the frontmatter-less log', () => {
    writeHandoffWithDeliverableDir();
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', '# content-verify\n\nverdict: pass\n');
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md.facts.yaml',
      'skill: test-resume-gate\nresult: DONE\ncoverage: complete\nhandoff_id: earlier-dispatch\n');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
    expect(result.stderr).toContain('next-phase.md');
  });

  test('sidecar: allows Skill dispatch when the sidecar result is FAILED', () => {
    writeHandoffWithDeliverableDir();
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', '# content-verify\n\nhalt_detail: VERIFY_INPUT_FAILURE\n');
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md.facts.yaml',
      'skill: test-resume-gate\nresult: FAILED\ncoverage: complete\nhandoff_id: earlier-dispatch\n');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('sidecar: allows Skill dispatch when the sidecar is malformed', () => {
    writeHandoffWithDeliverableDir();
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md', '# content-verify\n');
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/2026-05-24-next-phase.md.facts.yaml',
      'skill: test-resume-gate\nresult: BOGUS\ncoverage: complete\nhandoff_id: earlier-dispatch\n');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('simulatePark retires superseded and closed registers into a digest-pinned archive', () => {
    const content = fs.readFileSync(path.join(tempRoot, HANDOFF_REL), 'utf8');
    writeResumeState(sha256Digest(content), {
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

    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected parked artifact with pinned archive to dispatch, got status=${result.status} stderr=${result.stderr}`).toBe(0);

    const archiveBytes = fs.readFileSync(archivePath(), 'utf8');
    fs.appendFileSync(archivePath(), 'x', 'utf8');
    const tampered = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(tampered, 'archive_digest');
    fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
  });

  test('repeat parks with no new entries leave the live artifact size unchanged', () => {
    const content = fs.readFileSync(path.join(tempRoot, HANDOFF_REL), 'utf8');
    writeResumeState(sha256Digest(content), {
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
    const tampered = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(tampered, 'archive_digest');
    fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
  });

  test('archive tamper blocks dispatch and a missing archive pointer allows it', () => {
    const content = fs.readFileSync(path.join(tempRoot, HANDOFF_REL), 'utf8');
    writeResumeState(sha256Digest(content), {
      schemaVersion: '1.3.0',
      parkedHandoffRole: 'armed_gate',
      decisionsRegisterYaml: '[]',
      openItemsYaml: '- category: followup\n  description: "Close me."'
    });
    simulatePark(['Close me.']);

    fs.appendFileSync(archivePath(), 'x', 'utf8');
    const tampered = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(tampered, 'archive_digest');

    writeResumeState(sha256Digest(content), {
      schemaVersion: '1.3.0',
      parkedHandoffRole: 'armed_gate',
      decisionsRegisterYaml: '[]'
    });
    const unpinned = runSkill('test-resume-gate', HANDOFF_REL);
    expect(unpinned.status, `expected artifact without archive pointer to allow, got status=${unpinned.status} stderr=${unpinned.stderr}`).toBe(0);
  });

  test('a 1.2.0 artifact reparks into 1.3.0 with every boundary judgment decision still live', () => {
    const content = fs.readFileSync(path.join(tempRoot, HANDOFF_REL), 'utf8');
    writeResumeState(sha256Digest(content), {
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
    const tampered = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(tampered, 'archive_digest');
    fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
  });

  test('an open item survives ten parks without retiring', () => {
    const content = fs.readFileSync(path.join(tempRoot, HANDOFF_REL), 'utf8');
    writeResumeState(sha256Digest(content), {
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
    const tampered = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(tampered, 'archive_digest');
    fs.writeFileSync(archivePath(), archiveBytes, 'utf8');
  });

  test('unparsable archive bytes pass with a correct digest and block with a wrong one', () => {
    const garbage = 'this is not frontmatter at all\n';
    fs.writeFileSync(archivePath(), garbage, 'utf8');
    writeResumeState('', {
      schemaVersion: '1.3.0',
      parkedHandoffRole: 'empty',
      decisionsRegisterYaml: '[]',
      emptyShape: true,
      archive: { path: ARCHIVE_RELATIVE_PATH, digest: sha256Digest(garbage) }
    });
    const pinned = runSkill('test-resume-gate', HANDOFF_REL);
    expect(pinned.status, `expected correctly pinned unparsable archive to allow, got status=${pinned.status} stderr=${pinned.stderr}`).toBe(0);

    writeResumeState('', {
      schemaVersion: '1.3.0',
      parkedHandoffRole: 'empty',
      decisionsRegisterYaml: '[]',
      emptyShape: true,
      archive: { path: ARCHIVE_RELATIVE_PATH, digest: sha256Digest('other bytes') }
    });
    const wrong = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(wrong, 'archive_digest');
  });

  test('effort guard blocks env override mismatch and records the decision', () => {
    const sessionId = 'sess-guard-env';
    const toolUseId = 'tu-guard-env';
    const transcript = '.temp/transcripts/guard-env.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript),
      env: { CLAUDE_CODE_EFFORT_LEVEL: 'high' }
    });
    expectGuardBlock(result, 'effort-override-mismatch', sessionId, toolUseId);
    expect(result.stderr).toContain('CLAUDE_CODE_EFFORT_LEVEL=high');
    expect(result.stderr).toContain('unset CLAUDE_CODE_EFFORT_LEVEL or match the pinned effort');
  });

  test('effort guard blocks when a settings cap sits below the pin', () => {
    const sessionId = 'sess-guard-cap';
    const toolUseId = 'tu-guard-cap';
    const transcript = '.temp/transcripts/guard-cap.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeFile('.claude/settings.local.json', JSON.stringify({ maxEffortLevel: 'low' }) + '\n');
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expectGuardBlock(result, 'effort-cap-below-pin', sessionId, toolUseId);
    expect(result.stderr).toContain('caps effort at low');
  });

  test('effort guard allows when the transcript holds no entry for the gated call', () => {
    const sessionId = 'sess-guard-noentry';
    const toolUseId = 'tu-guard-noentry';
    const transcript = '.temp/transcripts/guard-noentry.jsonl';
    writeTranscriptFixture(transcript, sessionId, 'tu-other-call', '2.1.295');
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record for the allowed dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].reason).toBe(null);
  });

  test('host-version floor refuses a dispatch when the transcript file does not exist', () => {
    const sessionId = 'sess-guard-notranscript';
    const toolUseId = 'tu-guard-notranscript';
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, '.temp', 'transcripts', 'missing.jsonl')
    });
    expectGuardBlock(result, 'host-version-unreadable', sessionId, toolUseId);
    expect(result.stderr).toContain('could not be read');
  });

  test('effort guard blocks a slot dispatch whose worker pin differs from the slot pin', () => {
    const sessionId = 'sess-guard-slot';
    const toolUseId = 'tu-guard-slot';
    const transcript = '.temp/transcripts/guard-slot.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeSlotHandoff(LOW_WORKER);
    const result = runGuardedSkill(SLOT_SKILL, SLOT_HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expectGuardBlock(result, 'slot-worker-pin-mismatch', sessionId, toolUseId);
    expect(result.stderr).toContain('claude-opus-5-5/low');
    expect(result.stderr).toContain('claude-opus-5-5/medium');
    const decisions = readGuardDecisions();
    expect(decisions[0].skill).toBe(SLOT_SKILL);
    expect(decisions[0].worker).toBe(LOW_WORKER);
  });

  test('effort guard allows a matching pinned dispatch and records the allow', () => {
    const sessionId = 'sess-guard-allow';
    const toolUseId = 'tu-guard-allow';
    const transcript = '.temp/transcripts/guard-allow.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record per allowed dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].reason).toBe(null);
    expect(decisions[0].detail).toBe('claude-opus-5-5/medium');
    expect(decisions[0].slot_claimed).toBe(false);
  });

  test('effort guard allows a slot dispatch when worker and slot pins match', () => {
    const sessionId = 'sess-guard-slot-ok';
    const toolUseId = 'tu-guard-slot-ok';
    const transcript = '.temp/transcripts/guard-slot-ok.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeSlotHandoff('test-resume-gate');
    const result = runGuardedSkill(SLOT_SKILL, SLOT_HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record for the allowed slot dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].worker).toBe('test-resume-gate');
    expect(decisions[0].slot_claimed).toBe(true);
    const slots = readSlotDispatches();
    expect(slots[sessionId + ':' + SLOT_SKILL] !== undefined, 'slot record written').toBe(true);
  });

  // The committed pool, generated slot files and worker pin, not fixtures.
  function copyCommittedSlotPins(slot: string): void {
    for (const rel of [
      '.claude/skills/_shared/constants/batch-slot-pool.json',
      '.claude/skills/' + slot + '/SKILL.md',
      '.claude/skills/design-variant-batch/SKILL.md'
    ]) {
      fs.mkdirSync(path.dirname(path.join(tempRoot, rel)), { recursive: true });
      fs.copyFileSync(path.join(sourceRoot, rel), path.join(tempRoot, rel));
    }
  }

  test('design-variant-batch dispatches on the committed fable slot meta-batch-slot-11', () => {
    const sessionId = 'sess-guard-fable-slot';
    const toolUseId = 'tu-guard-fable-slot';
    const transcript = '.temp/transcripts/guard-fable-slot.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    copyCommittedSlotPins('meta-batch-slot-11');
    writeSlotHandoff('design-variant-batch');
    const result = runGuardedSkill('meta-batch-slot-11', SLOT_HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    expect(result.stderr).not.toContain('slot-worker-pin-mismatch');
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record for the fable slot dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].skill).toBe('meta-batch-slot-11');
    expect(decisions[0].worker).toBe('design-variant-batch');
    expect(decisions[0].detail).toBe('claude-fable-5-2/medium');
  });

  test('design-variant-batch is refused on the committed opus slot meta-batch-slot-1', () => {
    const sessionId = 'sess-guard-fable-opus';
    const toolUseId = 'tu-guard-fable-opus';
    const transcript = '.temp/transcripts/guard-fable-opus.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    copyCommittedSlotPins('meta-batch-slot-1');
    writeSlotHandoff('design-variant-batch');
    const result = runGuardedSkill('meta-batch-slot-1', SLOT_HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expectGuardBlock(result, 'slot-worker-pin-mismatch', sessionId, toolUseId);
    expect(result.stderr).toContain('claude-fable-5-2/medium');
    expect(result.stderr).toContain('claude-opus-5-5/medium');
  });

  function shippedInlineSkill(): string {
    return fs.readFileSync(path.join(sourceRoot, '.claude', 'skills', 'admin-factory-update', 'SKILL.md'), 'utf8');
  }

  test('effort guard admits a shipped inline skill that has no effort pin', () => {
    const sessionId = 'sess-guard-inline';
    const toolUseId = 'tu-guard-inline';
    const transcript = '.temp/transcripts/guard-inline.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeFile('.claude/skills/admin-factory-update/SKILL.md', shippedInlineSkill());
    const result = runGuardedSkill('admin-factory-update', '--check', {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record for the inline dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].reason).toBe(null);
    expect(decisions[0].detail).toBe('');
  });

  test('effort guard refuses the same skill made a fork with no effort pin', () => {
    const sessionId = 'sess-guard-fork-unpinned';
    const toolUseId = 'tu-guard-fork-unpinned';
    const transcript = '.temp/transcripts/guard-fork-unpinned.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeFile('.claude/skills/admin-factory-update/SKILL.md', shippedInlineSkill().replace(/^model: /m, 'context: fork\nmodel: '));
    const result = runGuardedSkill('admin-factory-update', '--check', {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expectGuardBlock(result, 'effort-pin-missing', sessionId, toolUseId);
  });

  test('effort guard refuses a slot dispatch whose worker is inline with no effort pin', () => {
    const sessionId = 'sess-guard-slot-inline';
    const toolUseId = 'tu-guard-slot-inline';
    const transcript = '.temp/transcripts/guard-slot-inline.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeFile('.claude/skills/test-worker-inline/SKILL.md', `---
name: test-worker-inline
version: "1.0.0"
description: "Inline fixture worker with no effort pin"
model: claude-opus-5-5
argument-kind: handoff
output-type: log
---

# test-worker-inline
`);
    writeSlotHandoff('test-worker-inline');
    const result = runGuardedSkill(SLOT_SKILL, SLOT_HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript)
    });
    expectGuardBlock(result, 'effort-pin-missing', sessionId, toolUseId);
    expect(readGuardDecisions()[0].worker).toBe('test-worker-inline');
  });

  test('effort guard ignores a stray effort on an inline skill', () => {
    const sessionId = 'sess-guard-inline-stray';
    const toolUseId = 'tu-guard-inline-stray';
    const transcript = '.temp/transcripts/guard-inline-stray.jsonl';
    writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
    writeFile('.claude/skills/test-resume-gate/SKILL.md', `---
name: test-resume-gate
version: "1.0.0"
description: "Inline fixture skill with a stray effort"
model: claude-opus-5-5
effort: medium
argument-kind: handoff
output-type: log
---

# test-resume-gate
`);
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, transcript),
      env: { CLAUDE_CODE_EFFORT_LEVEL: 'high' }
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const decisions = readGuardDecisions();
    expect(decisions.length, 'one decision record for the inline dispatch').toBe(1);
    expect(decisions[0].decision).toBe('allow');
    expect(decisions[0].detail).toBe('');
  });

  test('effort guard does not run for non-framework skills', () => {
    const sessionId = 'sess-guard-foreign';
    const toolUseId = 'tu-guard-foreign';
    const result = runGuardedSkill('some-other-skill', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: path.join(tempRoot, '.temp', 'transcripts', 'nonexistent.jsonl')
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    expect(readGuardDecisions(), 'no decision record for non-framework skill').toEqual([]);
  });

  const HOST_FLOOR_FIXTURE = path.join(sourceRoot, '.claude', 'hooks', 'tests', 'fixtures', 'host-version-floor', 'parent-transcript.jsonl');

  // Writes a tempRoot copy of the checked-in real transcript; the fixture is
  // never mutated. 'verbatim' copies bytes, a version string restamps every
  // line that carries a version field, and null deletes every version field.
  function writeHostFloorTranscript(name: string, stamp: string | 'verbatim' | null): string {
    const content = fs.readFileSync(HOST_FLOOR_FIXTURE, 'utf8');
    const relativePath = '.temp/transcripts/host-floor-' + name + '.jsonl';
    if (stamp === 'verbatim') {
      writeFile(relativePath, content + JSON.stringify({ type: 'queue-operation' }) + '\n');
      return path.join(tempRoot, relativePath);
    }
    const lines = content.split('\n').filter((line) => line.trim() !== '').map((line) => {
      const entry = JSON.parse(line) as Record<string, unknown>;
      if ('version' in entry) {
        if (stamp === null) {
          delete entry.version;
        } else {
          entry.version = stamp;
        }
      }
      return JSON.stringify(entry);
    });
    writeFile(relativePath, lines.join('\n') + '\n');
    return path.join(tempRoot, relativePath);
  }

  test('live Skill dispatch requires the host version that supports fail-closed hooks', () => {
    const sessionId: string = 'sess-host-live-cutoff';
    const toolUseId: string = 'tu-host-live-cutoff';
    const denied: SpawnSyncReturns<string> = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: writeHostFloorTranscript('live-below', '2.1.294')
    });
    expectGuardBlock(denied, 'host-version-below-floor', sessionId, toolUseId);
    expect(denied.stderr).toContain('2.1.295');

    const admitted: SpawnSyncReturns<string> = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId: 'tu-host-live-at-cutoff',
      transcriptPath: writeHostFloorTranscript('live-at', '2.1.295')
    });
    expect(admitted.status, admitted.stderr).toBe(0);
  });

  test('host-version floor refuses a below-floor stamp and names both versions', () => {
    const sessionId = 'sess-host-below';
    const toolUseId = 'tu-host-below';
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: writeHostFloorTranscript('below', '2.1.279')
    });
    expectGuardBlock(result, 'host-version-below-floor', sessionId, toolUseId);
    expect(result.stderr).toContain('2.1.279');
    expect(result.stderr).toContain('2.1.295');
  });

  for (const stamp of ['2.1.295', '2.1.296']) {
    test('host-version floor admits a transcript stamped ' + stamp, () => {
      const sessionId = 'sess-host-' + stamp;
      const toolUseId = 'tu-host-' + stamp;
      const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
        sessionId,
        toolUseId,
        transcriptPath: writeHostFloorTranscript('at-' + stamp, stamp)
      });
      expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    });
  }

  test('host-version floor skips unstamped lines and reads the latest stamp', () => {
    const sessionId = 'sess-host-verbatim';
    const toolUseId = 'tu-host-verbatim';
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: writeHostFloorTranscript('verbatim', 'verbatim')
    });
    expectGuardBlock(result, 'host-version-below-floor', sessionId, toolUseId);
    expect(result.stderr).toContain('running version 2.1.289');
  });

  test('host-version floor refuses a transcript with every version field deleted', () => {
    const sessionId = 'sess-host-nostamp';
    const toolUseId = 'tu-host-nostamp';
    const result = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
      sessionId,
      toolUseId,
      transcriptPath: writeHostFloorTranscript('nostamp', null)
    });
    expectGuardBlock(result, 'host-version-unreadable', sessionId, toolUseId);
    expect(result.stderr).toContain('could not be read');
  });

  const conflictingStamps: readonly { earlier: string; latest: string; allowed: boolean }[] = [
    { earlier: '2.1.294', latest: '2.1.295', allowed: true },
    { earlier: '2.1.295', latest: '2.1.294', allowed: false }
  ];
  for (const { earlier, latest, allowed } of conflictingStamps) {
    test('host-version floor uses latest stamp ' + latest + ' over earlier stamp ' + earlier, () => {
      const sessionId = 'sess-host-latest-' + latest;
      const toolUseId = 'tu-host-latest-' + latest;
      const transcriptPath: string = writeHostFloorTranscript('latest-' + latest, earlier);
      const lines: string[] = fs.readFileSync(transcriptPath, 'utf8').trimEnd().split('\n');
      const transcript: string = lines.map((line: string, index: number): string => index === lines.length - 1
        ? JSON.stringify({ ...JSON.parse(line) as Record<string, unknown>, version: latest })
        : line).join('\n');
      fs.writeFileSync(transcriptPath, transcript + '\n' + JSON.stringify({ type: 'queue-operation' }) + '\n');
      const result: SpawnSyncReturns<string> = runGuardedSkill('test-resume-gate', HANDOFF_REL, {
        sessionId,
        toolUseId,
        transcriptPath
      });
      if (allowed) {
        expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
      } else {
        expectGuardBlock(result, 'host-version-below-floor', sessionId, toolUseId);
        expect(result.stderr).toContain('running version ' + latest);
        expect(result.stderr).toContain('2.1.295');
      }
    });
  }

  test('evaluateHostVersion allows a stamp at a lowered floor (deliberate break)', () => {
    const decision = evaluateHostVersion('2.1.279', 'fixture', '2.1.279');
    expect(decision.allow).toBe(true);
  });

  test('allows an unrelated Skill spawn when the only effort failure mismatch is unpinned', () => {
    const HEAL_SKILL = 'test-heal-free';
    const DISPATCH_ID = 'sess-heal:tu-heal';
    writeFile(`.claude/skills/${HEAL_SKILL}/SKILL.md`, `---
name: ${HEAL_SKILL}
version: "1.0.0"
description: "Fixture skill with no effort pin"
model: claude-opus-5-5
argument-kind: handoff
output-type: log
---

# ${HEAL_SKILL}
`);
    const hookStateRel = path.join(WORKSPACE_STATE_DIR, '.hook-state.json');
    writeFile(hookStateRel, `${JSON.stringify({
      effort_failures: {
        [DISPATCH_ID]: {
          skill: HEAL_SKILL,
          phase: 'direct-mode',
          handoff_path: HANDOFF_REL,
          status: 'mismatch',
          record_id: 'rec-heal-e2e'
        }
      }
    }, null, 2)}\n`);
    const hookStatePath = path.join(tempRoot, hookStateRel);
    const failureBefore = JSON.parse(fs.readFileSync(hookStatePath, 'utf8')) as { effort_failures: Record<string, unknown> };
    const evidenceRel = path.join(WORKSPACE_STATE_DIR, 'effort-evidence.jsonl');
    writeFile(evidenceRel, '{"schema":"effort-evidence/v1","record_id":"rec-heal-e2e","status":"mismatch"}\n');
    const evidencePath = path.join(tempRoot, evidenceRel);
    const evidenceBefore = fs.readFileSync(evidencePath, 'utf8');

    const result = runSkill('test-resume-gate', HANDOFF_REL);

    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const failureAfter = JSON.parse(fs.readFileSync(hookStatePath, 'utf8')) as { effort_failures?: Record<string, unknown> };
    expect(
      JSON.stringify(failureAfter.effort_failures?.[DISPATCH_ID]),
      'effort_failures entry still exists with identical bytes'
    ).toBe(JSON.stringify(failureBefore.effort_failures[DISPATCH_ID]));
    expect(fs.readFileSync(evidencePath, 'utf8'), 'effort-evidence.jsonl unchanged').toBe(evidenceBefore);
  });

  test('a verified record-less inline rerun of a positional skill clears its open effort failure', () => {
    writeWorkspaceState('ready');
    const POS = 'test-positional-pinned';
    const sessionId = 'sess-pos';
    // The completed positional run's transcript: its tool_result opens the
    // interval, a matching-effort assistant reply carries the observed
    // effort, and a Skill tool_use closes it.
    const transcriptRel = '.temp/transcripts/pos-old.jsonl';
    writeFile(transcriptRel, [
      JSON.stringify({
        type: 'user', sessionId, isSidechain: false,
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-pos-old', content: 'ok' }] }
      }),
      JSON.stringify({
        type: 'assistant', sessionId, version: '2.1.295', effort: 'medium',
        message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
      }),
      JSON.stringify({
        type: 'assistant', sessionId, version: '2.1.295',
        message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu-pos-close', name: 'Skill', input: {} }] }
      })
    ].join('\n') + '\n');
    const hookStateRel = path.join(WORKSPACE_STATE_DIR, '.hook-state.json');
    writeFile(hookStateRel, `${JSON.stringify({
      effort_failures: {
        'sess-pos:tu-pos-old': {
          skill: POS,
          phase: 'direct-mode',
          handoff_path: '--partner acme',
          status: 'mismatch',
          record_id: 'rec-pos-old'
        }
      },
      pending_inline_completions: {
        'sess-pos:tu-pos-old': {
          session_id: sessionId,
          skill: POS,
          start_tool_use_id: 'tu-pos-old',
          transcript_path: path.join(tempRoot, transcriptRel),
          expected: { model: 'claude-opus-5-5', effort: 'medium' },
          ctx: { skillName: POS, argsPath: '--partner acme', toolOutput: 'done' }
        }
      }
    }, null, 2)}\n`);
    // The next Skill call reconciles the pending entry; the record-less
    // verified branch is what must clear the positional failure.
    const callTranscript = '.temp/transcripts/pos-next.jsonl';
    writeTranscriptFixture(callTranscript, sessionId, 'tu-pos-next', '2.1.295');
    const result = runGuardedSkill(POS, '--partner acme', {
      sessionId,
      toolUseId: 'tu-pos-next',
      transcriptPath: path.join(tempRoot, callTranscript)
    });

    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const after = JSON.parse(fs.readFileSync(path.join(tempRoot, hookStateRel), 'utf8')) as {
      effort_failures?: Record<string, unknown>;
      pending_inline_completions?: Record<string, unknown>;
    };
    expect(Object.keys(after.effort_failures ?? {}), 'positional failure cleared by the verified rerun').toEqual([]);
    expect(Object.keys(after.pending_inline_completions ?? {}), 'pending entry consumed').toEqual([]);
  });

  test('a verified record-less inline rerun of a handoff skill with a claimed dispatch clears the older matching failure only', () => {
    writeWorkspaceState('ready');
    const SKILL_NAME = 'test-resume-gate';
    const sessionId = 'sess-hclaim';
    const handoffRel = '.spec/workspaces/website/orchestrator/handoffs/next-phase.json';
    const otherRel = '.spec/workspaces/website/orchestrator/handoffs/other-handoff.json';
    // The completed handoff run's transcript: its tool_result opens the
    // interval, a matching-effort assistant reply carries the observed
    // effort, and a Skill tool_use closes it.
    const transcriptRel = '.temp/transcripts/hclaim-old.jsonl';
    writeFile(transcriptRel, [
      JSON.stringify({
        type: 'user', sessionId, isSidechain: false,
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-hc-old', content: 'ok' }] }
      }),
      JSON.stringify({
        type: 'assistant', sessionId, version: '2.1.295', effort: 'medium',
        message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] }
      }),
      JSON.stringify({
        type: 'assistant', sessionId, version: '2.1.295',
        message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu-hc-close', name: 'Skill', input: {} }] }
      })
    ].join('\n') + '\n');
    const hookStateRel = path.join(WORKSPACE_STATE_DIR, '.hook-state.json');
    writeFile(hookStateRel, `${JSON.stringify({
      skill_dispatches: {
        // The rerun's dispatch record: already claimed by its own
        // completion, so the pending entry reconciles record-less.
        [handoffRel]: {
          session_id: sessionId,
          tool_use_id: 'tu-hc-old',
          skill: SKILL_NAME,
          handoff_path: handoffRel,
          window_key: handoffRel,
          claimed_at: Date.now(),
          completed_at: Date.now()
        }
      },
      effort_failures: {
        'sess-hclaim:tu-older': {
          skill: SKILL_NAME,
          phase: 'direct-mode',
          handoff_path: handoffRel,
          status: 'mismatch',
          record_id: 'rec-hc-older'
        },
        'sess-hclaim:tu-other': {
          skill: SKILL_NAME,
          phase: 'direct-mode',
          handoff_path: otherRel,
          status: 'mismatch',
          record_id: 'rec-hc-other'
        }
      },
      pending_inline_completions: {
        'sess-hclaim:tu-hc-old': {
          session_id: sessionId,
          skill: SKILL_NAME,
          start_tool_use_id: 'tu-hc-old',
          transcript_path: path.join(tempRoot, transcriptRel),
          expected: { model: 'claude-opus-5-5', effort: 'medium' },
          ctx: { skillName: SKILL_NAME, argsPath: handoffRel, toolOutput: 'done' }
        }
      }
    }, null, 2)}\n`);
    // The next Skill call reconciles the pending entry first (record-less
    // verified clear). Effort failures no longer gate spawns
    // (effort-from-transcript), so the call proceeds and the unmatched
    // failure simply stays open for the reconciler.
    const callTranscript = '.temp/transcripts/hclaim-next.jsonl';
    writeTranscriptFixture(callTranscript, sessionId, 'tu-hc-next', '2.1.295');
    const result = runGuardedSkill(SKILL_NAME, handoffRel, {
      sessionId,
      toolUseId: 'tu-hc-next',
      transcriptPath: path.join(tempRoot, callTranscript)
    });

    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const after = JSON.parse(fs.readFileSync(path.join(tempRoot, hookStateRel), 'utf8')) as {
      effort_failures?: Record<string, unknown>;
      pending_inline_completions?: Record<string, unknown>;
    };
    expect(Object.keys(after.effort_failures ?? {}), 'only the unmatched failure remains').toEqual(['sess-hclaim:tu-other']);
    expect(Object.keys(after.pending_inline_completions ?? {}), 'pending entry consumed').toEqual([]);
  });

  describe('declared output directories after admission', () => {
    const OUT_HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/output-dirs.json';
    const OUT_ROOT = '.spec/workspaces/website/output-dirs';
    const OUT_DELIVERABLE = OUT_ROOT + '/deliverables/run';
    const OUT_LOG_DIR = '.spec/workspaces/website/logs/testing/output-dirs';
    const OUT_LOG = OUT_LOG_DIR + '/2026-05-24-run.md';

    interface OutputHookState {
      slot_dispatches?: Record<string, unknown>;
      active_declared_output_windows?: Record<string, { directory_roots: string[]; exact_paths: string[] }>;
      skill_dispatches?: Record<string, unknown>;
    }

    function writeOutputDirsHandoff(skill: string, outputs: Record<string, string>, overrides: Record<string, unknown> = {}): void {
      writeFile(OUT_HANDOFF_REL, JSON.stringify({
        $schema: 'handoff-v1',
        id: 'output-dirs',
        mode: 'direct',
        skill,
        inputs: {},
        outputs,
        user_confirmation: { proceed: true },
        ...overrides
      }, null, 2) + '\n');
    }

    function readOutputHookState(): OutputHookState {
      const statePath = path.join(tempRoot, WORKSPACE_STATE_DIR, '.hook-state.json');
      return fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) as OutputHookState : {};
    }

    function exists(relativePath: string): boolean {
      return fs.existsSync(path.join(tempRoot, relativePath));
    }

    function guardedRun(skill: string, tag: string, env: Record<string, string> = {}): SpawnSyncReturns<string> {
      const sessionId = 'sess-out-' + tag;
      const toolUseId = 'tu-out-' + tag;
      const transcript = '.temp/transcripts/out-' + tag + '.jsonl';
      writeTranscriptFixture(transcript, sessionId, toolUseId, '2.1.295');
      return runGuardedSkill(skill, OUT_HANDOFF_REL, {
        sessionId,
        toolUseId,
        transcriptPath: path.join(tempRoot, transcript),
        env
      });
    }

    test('an enforcement-blocked dispatch creates no output directory and keeps an existing one', () => {
      writeWorkspaceState('ready');
      writeFile(OUT_LOG_DIR + '/kept.txt', 'kept\n');
      writeOutputDirsHandoff('test-resume-gate', { deliverable_dir: OUT_DELIVERABLE, log_path: OUT_LOG }, { id: undefined });
      const result = runSkill('test-resume-gate', OUT_HANDOFF_REL);
      expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
      expect(result.stderr).toContain('[tamdoma][BLOCK]');
      expect(exists(OUT_DELIVERABLE), 'enforcement-blocked dispatch must not create the deliverable directory').toBe(false);
      expect(exists(OUT_LOG_DIR + '/kept.txt'), 'existing log parent keeps its contents').toBe(true);
    });

    test('an effort-guard-blocked dispatch creates no output directory', () => {
      writeWorkspaceState('ready');
      writeOutputDirsHandoff('test-resume-gate', { deliverable_dir: OUT_DELIVERABLE, log_path: OUT_LOG });
      const result = guardedRun('test-resume-gate', 'guard', { CLAUDE_CODE_EFFORT_LEVEL: 'high' });
      expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
      expect(result.stderr).toContain('[tamdoma][BLOCK][effort-override-mismatch]');
      expect(exists(OUT_DELIVERABLE), 'guard-blocked dispatch must not create the deliverable directory').toBe(false);
      expect(exists(OUT_LOG_DIR), 'guard-blocked dispatch must not create the log parent').toBe(false);
    });

    test('an admitted dispatch has its output directories inside the open window and keeps existing contents', () => {
      writeWorkspaceState('ready');
      writeFile(OUT_DELIVERABLE + '/kept.txt', 'kept\n');
      writeOutputDirsHandoff('test-resume-gate', { deliverable_dir: OUT_DELIVERABLE, log_path: OUT_LOG });
      const result = runSkill('test-resume-gate', OUT_HANDOFF_REL);
      expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
      expect(exists(OUT_LOG_DIR), 'log parent present when the hook allows').toBe(true);
      expect(exists(OUT_DELIVERABLE + '/kept.txt'), 'existing deliverable directory keeps its contents').toBe(true);
      const windows = Object.values(readOutputHookState().active_declared_output_windows ?? {});
      expect(windows.length, 'one declared-output window is open').toBe(1);
      expect(windows[0].directory_roots).toContain(OUT_DELIVERABLE);
      expect(windows[0].exact_paths).toContain(OUT_LOG);
    });

    test('a directory that cannot be created refuses the dispatch and releases its slot claim and window', () => {
      writeWorkspaceState('ready');
      writeFile(OUT_ROOT + '/blocker', 'a file where a directory is declared\n');
      writeOutputDirsHandoff('test-resume-gate', { deliverable_dir: OUT_ROOT + '/blocker/run', log_path: OUT_LOG });
      const refused = guardedRun(SLOT_SKILL, 'mkdir-fail');
      expect(refused.status, `expected exit 2, got ${refused.status} stderr=${refused.stderr}`).toBe(2);
      expect(refused.stderr).toContain(OUT_ROOT + '/blocker/run');
      expect(refused.stderr).toContain('ENOTDIR');
      const state = readOutputHookState();
      expect(Object.keys(state.slot_dispatches ?? {}), 'failed attempt leaves no slot claim').toEqual([]);
      expect(Object.keys(state.active_declared_output_windows ?? {}), 'failed attempt leaves no declared-output window').toEqual([]);
      expect(Object.keys(state.skill_dispatches ?? {}), 'failed attempt leaves no dispatch record').toEqual([]);
      expect(exists(OUT_ROOT + '/blocker'), 'existing path survives the failed dispatch').toBe(true);

      fs.rmSync(path.join(tempRoot, OUT_ROOT, 'blocker'));
      const retryTranscript = '.temp/transcripts/out-mkdir-retry.jsonl';
      writeTranscriptFixture(retryTranscript, 'sess-out-mkdir-fail', 'tu-out-mkdir-retry', '2.1.295');
      const retried = runGuardedSkill(SLOT_SKILL, OUT_HANDOFF_REL, {
        sessionId: 'sess-out-mkdir-fail',
        toolUseId: 'tu-out-mkdir-retry',
        transcriptPath: path.join(tempRoot, retryTranscript),
        env: {}
      });
      expect(retried.status, `expected exit 0, got ${retried.status} stderr=${retried.stderr}`).toBe(0);
      expect(exists(OUT_ROOT + '/blocker/run'), 'retry creates the deliverable directory').toBe(true);
    });

    test('a malformed .spec .md log_path is refused naming the builder path, and no folder is created', () => {
      writeWorkspaceState('ready');
      const badLog = '.spec/workspaces/website/logs/broadcasting/client-changelog/changelog-malformed.md';
      writeOutputDirsHandoff('cast-draft-changelog', { log_path: badLog });
      const result = runSkill('cast-draft-changelog', OUT_HANDOFF_REL);
      expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
      expect(result.stderr).toContain('[tamdoma][BLOCK]');
      expect(result.stderr).toContain('Malformed structured logs path');
      expect(result.stderr).toContain('logs/broadcasting/cast-draft-changelog/');
      expect(result.stderr).toContain('changelog-malformed');
      expect(
        exists('.spec/workspaces/website/logs/broadcasting'),
        'refused dispatch creates no folder anywhere under the malformed log path'
      ).toBe(false);
    });

    test('an output directory outside the repository is never created', () => {
      writeWorkspaceState('ready');
      const outsideDir = tempRoot + '-outside';
      writeOutputDirsHandoff('test-resume-gate', { deliverable_dir: outsideDir, log_path: OUT_LOG });
      const result = runSkill('test-resume-gate', OUT_HANDOFF_REL);
      expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
      expect(result.stderr).toContain('[tamdoma][BLOCK]');
      const outsideCreated = fs.existsSync(outsideDir);
      fs.rmSync(outsideDir, { recursive: true, force: true });
      expect(outsideCreated, 'outside-repo directory is not created').toBe(false);
      expect(exists(OUT_LOG_DIR), 'refused dispatch creates no in-repo log parent').toBe(false);
    });
  });

  afterAll(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });
});

describe('pretool-skill-write-destination', () => {
  const sourceRoot = path.resolve(__dirname, '..', '..', '..');
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-skill-write-destination-'));
  const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

  const FIXTURE_ROOT = '.spec/_test-write-destination';
  const INVENTORY_PATH = FIXTURE_ROOT + '/existing-url-inventory.json';
  const DECISIONS_PATH = FIXTURE_ROOT + '/mapping-decisions.json';
  const DECISIONS_AUTHORING_PATH = FIXTURE_ROOT + '/mapping-decisions.yaml';
  const PROPOSED_PATH = FIXTURE_ROOT + '/proposed-redirect-map.json';
  const APPROVED_PATH = FIXTURE_ROOT + '/approved-redirect-map.json';
  const PAGES_ROOT = FIXTURE_ROOT + '/pages';
  const PUBLIC_REDIRECTS_PATH = FIXTURE_ROOT + '/public-redirects.txt';
  const DIST_ROOT = FIXTURE_ROOT + '/dist';
  const COVERAGE_PATH = FIXTURE_ROOT + '/coverage-report.json';
  const WRANGLER_PATH = FIXTURE_ROOT + '/wrangler.jsonc';

  function writeFile(relativePath: string, content: string): void {
    const fullPath = path.join(tempRoot, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
  }

  function writeDir(relativePath: string): void {
    fs.mkdirSync(path.join(tempRoot, relativePath), { recursive: true });
  }

  function addFixtureRoutes(skillName: string, routes: Record<string, string[]>): void {
    const skillPath = path.join(tempRoot, '.claude', 'skills', skillName, 'SKILL.md');
    const content = fs.readFileSync(skillPath, 'utf8');
    const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    expect(match !== null, 'fixture route target has frontmatter: ' + skillName).toBe(true);
    const frontmatter = yaml.load(match![1]) as Record<string, unknown>;
    frontmatter.routes = { ...(frontmatter.routes as Record<string, unknown>), ...routes };
    fs.writeFileSync(skillPath, '---\n' + yaml.dump(frontmatter, { lineWidth: -1 }) + '---\n' + match![2], 'utf8');
  }

  copySkillDefinitions(sourceRoot, tempRoot);
  for (const subtree of ['schemas', 'workflow']) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', subtree),
      path.join(tempRoot, '.claude', subtree),
      { recursive: true }
    );
  }
  addFixtureRoutes('dev-build-redirects', {
    'propose-only': ['phases/propose-map'],
    'review-only': ['phases/review-and-freeze'],
    'emit-only': ['phases/emit-map']
  });
  addFixtureRoutes('test-audit-technical-seo', {
    'inventory-only': ['prep/redirect-inventory']
  });

  function writeHandoff(
    name: string,
    skill: string,
    route: string,
    inputs: Record<string, unknown>,
    verifiedInputs: string[],
    outputType: 'artifact' | 'log'
  ): string {
    const rel = '.spec/_test-write-destination/handoffs/' + name + '.json';
    const outputs: Record<string, unknown> = {
      log_path: '.temp/write-destination/logs/' + name + '.md'
    };
    if (outputType === 'artifact') {
      outputs.deliverable_dir = '.spec/_test-write-destination/deliverables/' + name;
    }
    writeFile(rel, JSON.stringify({
      $schema: 'handoff-v1',
      id: 'write-destination-' + name,
      mode: 'direct',
      skill,
      route,
      inputs,
      outputs,
      verified_inputs: verifiedInputs,
      user_confirmation: { proceed: true }
    }, null, 2) + '\n');
    return rel;
  }

  const HANDOFFS: Array<{ name: string; skill: string; rel: string }> = [];

  function inventoryHandoff(): string {
    return writeHandoff('inventory', 'test-audit-technical-seo', 'inventory-only', {
      scope: 'crawl',
      target_url: 'https://old.example.com',
      existing_url_inventory_path: INVENTORY_PATH
    }, ['existing_url_inventory_path'], 'artifact');
  }

  function proposeHandoff(omitKey?: string): string {
    const inputs: Record<string, unknown> = {
      existing_url_inventory_path: INVENTORY_PATH,
      mapping_decisions_path: DECISIONS_PATH,
      mapping_decisions_authoring_path: DECISIONS_AUTHORING_PATH,
      pages_root: PAGES_ROOT,
      proposed_redirect_map_path: PROPOSED_PATH
    };
    if (omitKey !== undefined) {
      delete inputs[omitKey];
    }
    const pathKeys = ['existing_url_inventory_path', 'mapping_decisions_path',
      'mapping_decisions_authoring_path', 'pages_root', 'proposed_redirect_map_path'];
    return writeHandoff('propose', 'dev-build-redirects', 'propose-only', inputs,
      pathKeys.filter((key) => key !== omitKey), 'artifact');
  }

  function reviewHandoff(): string {
    return writeHandoff('review', 'dev-build-redirects', 'review-only', {
      existing_url_inventory_path: INVENTORY_PATH,
      mapping_decisions_path: DECISIONS_PATH,
      mapping_decisions_authoring_path: DECISIONS_AUTHORING_PATH,
      pages_root: PAGES_ROOT,
      proposed_redirect_map_path: PROPOSED_PATH,
      approved_redirect_map_path: APPROVED_PATH
    }, ['existing_url_inventory_path', 'mapping_decisions_path', 'mapping_decisions_authoring_path',
      'pages_root', 'proposed_redirect_map_path', 'approved_redirect_map_path'], 'artifact');
  }

  function emitHandoff(): string {
    return writeHandoff('emit', 'dev-build-redirects', 'emit-only', {
      approved_redirect_map_path: APPROVED_PATH,
      public_redirects_path: PUBLIC_REDIRECTS_PATH,
      pages_root: PAGES_ROOT
    }, ['approved_redirect_map_path', 'public_redirects_path', 'pages_root'], 'artifact');
  }

  function verifyHandoff(): string {
    return writeHandoff('verify', 'test-verify', 'redirect-continuity', {
      existing_url_inventory_path: INVENTORY_PATH,
      approved_redirect_map_path: APPROVED_PATH,
      public_redirects_path: PUBLIC_REDIRECTS_PATH,
      dist_root: DIST_ROOT,
      redirect_coverage_report_path: COVERAGE_PATH,
      wrangler_config_path: WRANGLER_PATH
    }, ['existing_url_inventory_path', 'approved_redirect_map_path', 'public_redirects_path',
      'dist_root', 'redirect_coverage_report_path', 'wrangler_config_path'], 'log');
  }

  // Predecessor outputs created in extension order; each handoff sees only the
  // earlier phases' outputs it reads as ordinary inputs. Destinations stay absent.
  function createPredecessors(name: string): void {
    if (name === 'propose' || name === 'review' || name === 'emit' || name === 'verify') {
      writeFile(INVENTORY_PATH, JSON.stringify({ urls: ['https://old.example.com/a'] }) + '\n');
      writeFile(DECISIONS_AUTHORING_PATH, 'decisions: []\n');
      writeDir(PAGES_ROOT);
    }
    if (name === 'review' || name === 'emit' || name === 'verify') {
      writeFile(DECISIONS_PATH, JSON.stringify({ decisions: [] }) + '\n');
      writeFile(PROPOSED_PATH, JSON.stringify({ entries: [] }) + '\n');
    }
    if (name === 'emit' || name === 'verify') {
      writeFile(APPROVED_PATH, JSON.stringify({ entries: [] }) + '\n');
    }
    if (name === 'verify') {
      writeFile(PUBLIC_REDIRECTS_PATH, '/a /b 301\n');
      writeDir(DIST_ROOT);
      writeFile(WRANGLER_PATH, '{ "name": "test" }\n');
    }
  }

  function runSkill(skill: string, handoffPath: string): SpawnSyncReturns<string> {
    return spawnSync('bun', [pretoolSkillPath], {
      cwd: tempRoot,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill, args: handoffPath }
      }),
      encoding: 'utf8',
      timeout: 15000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      }
    });
  }

  function dispatch(name: string, skill: string, handoffRel: string): SpawnSyncReturns<string> {
    return runSkill(skill, handoffRel);
  }

  runTest('dispatches all 5 redirect-continuity handoffs through real pretool-skill', () => {
    const writers: Array<() => string> = [inventoryHandoff, () => proposeHandoff(), reviewHandoff, emitHandoff, verifyHandoff];
    const names = ['inventory', 'propose', 'review', 'emit', 'verify'];
    const skills = ['test-audit-technical-seo', 'dev-build-redirects', 'dev-build-redirects', 'dev-build-redirects', 'test-verify'];
    const destinations: Record<string, string[]> = {
      inventory: [INVENTORY_PATH],
      propose: [DECISIONS_PATH, PROPOSED_PATH],
      review: [APPROVED_PATH],
      emit: [PUBLIC_REDIRECTS_PATH],
      verify: [COVERAGE_PATH]
    };
    for (let i = 0; i < names.length; i++) {
      createPredecessors(names[i]);
      for (const dest of destinations[names[i]]) {
        expect(fs.existsSync(path.join(tempRoot, dest)), names[i] + ': destination must stay absent before dispatch: ' + dest).toBe(false);
      }
      const rel = writers[i]();
      HANDOFFS.push({ name: names[i], skill: skills[i], rel });
      const record = dispatch(names[i], skills[i], rel);
      expect(record.status, names[i] + ' expected exit 0, got ' + record.status + ' stderr=' + record.stderr).toBe(0);
      expect(record.stderr).not.toContain('[tamdoma][BLOCK]');
    }
  }, { timeout: 120000 });

  runTest('refuses a propose handoff missing ordinary required input pages_root', () => {
    const rel = proposeHandoff('pages_root');
    const record = dispatch('propose-missing-pages_root', 'dev-build-redirects', rel);
    expect(record.status !== 0, 'expected nonzero exit, got ' + record.status + ' stderr=' + record.stderr).toBe(true);
    expect(record.stderr).toContain('[tamdoma][BLOCK]');
    expect(record.stderr).toContain('pages_root');
  }, { timeout: 120000 });

  afterAll(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });
});


describe('scan-kind-warning', () => {
  const sourceRoot2 = path.resolve(__dirname, '..', '..', '..');
  const tempRoot2 = fs.mkdtempSync(path.join(os.tmpdir(), 'scan-kind-warning-'));
  const pretoolSkillPath2 = path.join(sourceRoot2, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

  copySkillDefinitions(sourceRoot2, tempRoot2);
  for (const subtree of [['schemas'], ['workflow'], ['workspaces'], ['extensions']]) {
    fs.cpSync(
      path.join(sourceRoot2, '.claude', ...subtree),
      path.join(tempRoot2, '.claude', ...subtree),
      { recursive: true }
    );
  }
  const missingDir = path.join(tempRoot2, '.claude', 'skills', 'test-kind-missing');
  fs.mkdirSync(missingDir, { recursive: true });
  fs.writeFileSync(path.join(missingDir, 'SKILL.md'), `---\nname: test-kind-missing\ndescription: Fixture missing kind.\n---\n\n# Fixture\n`, 'utf8');
  const invalidDir = path.join(tempRoot2, '.claude', 'skills', 'test-kind-invalid');
  fs.mkdirSync(invalidDir, { recursive: true });
  fs.writeFileSync(path.join(invalidDir, 'SKILL.md'), `---\nname: test-kind-invalid\ndescription: Fixture invalid kind.\nargument-kind: bogus\n---\n\n# Fixture\n`, 'utf8');

  runTest('Skill dispatch of a valid skill over folders missing argument-kind prints no registry-argument-kind-invalid warning', () => {
    const result = spawnSync('bun', [pretoolSkillPath2], {
      cwd: tempRoot2,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'admin-project-init' }
      }),
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot2,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot2, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      }
    });
    expect(result.status, 'expected exit 0, got ' + result.status + ' stderr=' + result.stderr).toBe(0);
    expect(result.stderr).not.toContain('registry-argument-kind-invalid');
  }, { timeout: 120000 });

  afterAll(() => {
    fs.rmSync(tempRoot2, { recursive: true, force: true });
  });
});
