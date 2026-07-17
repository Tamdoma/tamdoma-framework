/**
 * Shared state-fixture helpers for hook test files.
 *
 * All helpers are pure functions taking explicit paths: they resolve
 * nothing at module scope (no cwd/env capture), so import order can
 * never redirect which files a fixture touches.
 */

import * as fs from 'fs';
import * as path from 'path';
import type {
  EffectivePhasesResult,
  InvalidSelectionFailure,
  ParsedPhase
} from '../../infrastructure/phase-actor';
import { rootSpecDir } from '../../infrastructure/paths';

export interface WorkspaceStateFixture {
  workspace: string | null;
  mode: 'blueprint' | 'direct';
  blueprint: string | null;
  phase: string | null;
  currentPhaseIndex: number | null;
  selectedExtensionIds: string[];
}

export interface SeededWorkspaceState {
  rootStatePath: string;
  workspaceStatePath: string;
}

function stateFrontmatter(fixture: WorkspaceStateFixture): string {
  const blueprint = fixture.blueprint === null ? '' : `blueprint: ${fixture.blueprint}\n`;
  const phase = fixture.phase === null ? '' : `phase: ${fixture.phase}\n`;
  const phaseIndex = fixture.currentPhaseIndex === null
    ? ''
    : `current_phase_index: ${fixture.currentPhaseIndex}\n`;
  return `---\nmode: ${fixture.mode}\n${blueprint}${phase}${phaseIndex}selected_extension_ids: [${fixture.selectedExtensionIds.join(', ')}]\n---\n`;
}

export function seedWorkspaceState(fixture: WorkspaceStateFixture): SeededWorkspaceState {
  const rootStatePath = path.join(rootSpecDir(), 'orchestrator', 'state.md');
  const workspaceStatePath = fixture.workspace === null
    ? rootStatePath
    : path.join(rootSpecDir(), 'workspaces', fixture.workspace, 'orchestrator', 'state.md');
  const rootContent = fixture.workspace === null
    ? stateFrontmatter(fixture)
    : `---\nworkspace: ${fixture.workspace}\n---\n`;

  fs.mkdirSync(path.dirname(rootStatePath), { recursive: true });
  fs.writeFileSync(rootStatePath, rootContent, 'utf8');
  fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
  fs.writeFileSync(workspaceStatePath, stateFrontmatter(fixture), 'utf8');
  resetWorkspaceCache();

  return { rootStatePath, workspaceStatePath };
}

export function resolvedEffectivePhases(
  blueprint: string,
  phases: ParsedPhase[]
): Extract<EffectivePhasesResult, { status: 'resolved' }> {
  return {
    status: 'resolved',
    blueprint,
    phases,
    selectionFingerprint: 'fixture'
  };
}

export function invalidSelectionEffectivePhases(
  blueprint: string,
  failures: InvalidSelectionFailure[]
): Extract<EffectivePhasesResult, { status: 'invalid-selection' }> {
  return { status: 'invalid-selection', blueprint, failures };
}

export function backupFile(source: string, backup: string): void {
  if (!fs.existsSync(source)) {
    return;
  }
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  fs.copyFileSync(source, backup);
}

export function restoreFile(source: string, backup: string): void {
  if (fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(backup, source);
    fs.unlinkSync(backup);
    return;
  }
  if (fs.existsSync(source)) {
    fs.rmSync(source, { force: true });
  }
}

export function resetWorkspaceCache(): void {
  // Required at call time so cache-reset always reaches the same module
  // instance the test just exercised, even after require-cache surgery.
  const pathsModule = require('../../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}
