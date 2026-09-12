/**
 * DONE-Log Phase Advance Tests
 *
 * Validates the DONE-log escape in validate-phase-sequence.ts: requesting the
 * immediate next slot is allowed once a DONE log exists for the current phase.
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('phase-sequence-done-log-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['extensions'],
  ['schemas'],
  ['skills', 'dev-build-astro']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}


const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
const HANDOFFS_DIR = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
const LOG_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'development-data-extraction.md');
const LOG_PATH_FIELD = '/.spec/workspaces/website/logs/development-data-extraction.md';
const ORIGINAL_STATE_ENV = process.env.TAMDOMA_STATE_PATH;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: website
---
`, 'utf8');
  resetWorkspaceCache();
}

function writeWorkspaceStateMd(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function writeStateAtPhase(phase: string): void {
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: ${phase}
---
`);
}

function writeDoneHandoff(phase: string): void {
  fs.mkdirSync(HANDOFFS_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFFS_DIR, 'handoff-done.json'), JSON.stringify({
    blueprint: 'website/local-business-website',
    phase,
    outputs: { log_path: LOG_PATH_FIELD }
  }), 'utf8');
}

function writeLog(status: string): void {
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.writeFileSync(LOG_PATH, `---
status: ${status}
---

log body
`, 'utf8');
}

function removeLog(): void {
  fs.rmSync(LOG_PATH, { force: true });
}

function removeHandoffs(): void {
  fs.rmSync(HANDOFFS_DIR, { recursive: true, force: true });
}

function loadPhaseSequence(): typeof import('../validation/validate-phase-sequence') {
  delete require.cache[require.resolve('../validation/validate-phase-sequence')];
  return require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
}

activateWebsiteWorkspace();
process.env.TAMDOMA_STATE_PATH = WORKSPACE_STATE_PATH;

afterAll(() => {
  if (ORIGINAL_STATE_ENV === undefined) {
    delete process.env.TAMDOMA_STATE_PATH;
  } else {
    process.env.TAMDOMA_STATE_PATH = ORIGINAL_STATE_ENV;
  }
  cleanupFixture();
});

  test('1. Next slot allowed when current phase has a DONE log', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'Next slot should be allowed with a DONE log for the current phase').toBe(true);
  });

  test('2. Next slot blocked when the DONE log is missing', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    removeLog();

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'Next slot should stay blocked without a DONE log').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('3. Next slot blocked when the log status is failed', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('failed');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'status: failed must not count as DONE').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('4. Next slot blocked when no handoff exists for the current phase', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    removeHandoffs();
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'A DONE log without a matching handoff must not count').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('5. Next slot blocked when the handoff names a different phase', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-component-build');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'Handoff for another phase must not count').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('6. Skipping two slots stays blocked even with a DONE log', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-page-assembly'
    });
    expect(result.allowed, 'Skipping 2+ slots stays blocked').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('7. partial status counts as DONE', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('partial');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'test-verify',
      phaseName: 'development-foundation-verify'
    });
    expect(result.allowed, 'status: partial should count as DONE').toBe(true);
  });
