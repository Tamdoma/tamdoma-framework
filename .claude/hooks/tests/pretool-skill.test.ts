import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, describe, test as runTest, expect } from 'bun:test';
import { resetHookState } from './harness/index';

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
argument-kind: handoff
output-type: log
---

# test-resume-gate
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
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md'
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
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md'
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
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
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
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', fixture);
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
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
skill: test-resume-gate
status: partial
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
  });

  test('allows Skill dispatch when log_path holds a failed log', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
skill: test-resume-gate
status: failed
result: FAILED
---

# Execution Log
`);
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

  afterAll(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });
});
