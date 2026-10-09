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

export function writeActiveWorkspaceState(rootStatePath: string, workspace: string | null): void {
  fs.mkdirSync(path.dirname(rootStatePath), { recursive: true });
  fs.writeFileSync(rootStatePath, `---\nworkspace: ${workspace ?? ''}\n---\n`, 'utf8');
  resetWorkspaceCache();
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

const restoreHandle = Symbol('restoreHandle');

type PendingBackup =
  | { kind: 'original-present'; source: string; backup: string }
  | { kind: 'original-absent'; source: string; backup: string };

type BackupLifecycle = PendingBackup | { kind: 'completed' };

export interface BackupHandle {
  readonly [restoreHandle]: () => void;
}

function runFileOperation(
  operation: string,
  paths: { source: string; backup: string },
  action: () => void
): void {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(
        `${operation} failed for source "${paths.source}" and backup "${paths.backup}": ${error.message}`
      );
    }
    throw error;
  }
}

function backupEntryExists(paths: { source: string; backup: string }): boolean {
  try {
    fs.lstatSync(paths.backup);
    return true;
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false;
    }
    if (error instanceof Error) {
      throw new Error(
        `Backup artifact check failed for source "${paths.source}" and backup "${paths.backup}": ${error.message}`
      );
    }
    throw error;
  }
}

function createHandle(initialState: PendingBackup): BackupHandle {
  let state: BackupLifecycle = initialState;

  return Object.freeze({
    [restoreHandle]: (): void => {
      if (state.kind === 'completed') {
        return;
      }

      const { source, backup } = state;
      if (state.kind === 'original-present') {
        if (!fs.existsSync(backup)) {
          throw new Error(
            `Cannot restore source "${source}": recorded backup "${backup}" is missing`
          );
        }
        runFileOperation('Restore copy', { source, backup }, () => {
          fs.mkdirSync(path.dirname(source), { recursive: true });
          fs.copyFileSync(backup, source);
        });
        runFileOperation('Backup removal', { source, backup }, () => fs.unlinkSync(backup));
      } else {
        runFileOperation('Fixture source removal', { source, backup }, () => {
          fs.rmSync(source, { force: true });
        });
      }

      state = { kind: 'completed' };
    }
  });
}

export function backupFile(source: string, backup: string): BackupHandle {
  if (backupEntryExists({ source, backup })) {
    throw new Error(
      `Cannot back up source "${source}": backup artifact "${backup}" already exists`
    );
  }

  if (!fs.existsSync(source)) {
    return createHandle({ kind: 'original-absent', source, backup });
  }

  runFileOperation('Backup copy', { source, backup }, () => {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.copyFileSync(source, backup);
  });
  return createHandle({ kind: 'original-present', source, backup });
}

export function restoreFile(handle: BackupHandle): void {
  handle[restoreHandle]();
}

function blueprintPhaseNames(blueprint: string): string[] {
  // Required at call time so the blueprint resolves under the project root
  // the test has already set, like resetWorkspaceCache below.
  const phaseActor = require('../../infrastructure/phase-actor') as typeof import('../../infrastructure/phase-actor');
  const phases = phaseActor.parseBlueprintPhases(blueprint);
  if (phases === null) {
    throw new Error(`Blueprint "${blueprint}" has no readable phases`);
  }
  return phases.map((phase) => phase.name);
}

export function blueprintPhaseCount(blueprint: string): number {
  return blueprintPhaseNames(blueprint).length;
}

export function blueprintPhaseIndex(blueprint: string, phase: string): number {
  const index = blueprintPhaseNames(blueprint).indexOf(phase);
  if (index === -1) {
    throw new Error(`Blueprint "${blueprint}" has no phase "${phase}"`);
  }
  return index;
}

export function blueprintPhaseAfter(blueprint: string, phase: string): string {
  const next = blueprintPhaseNames(blueprint)[blueprintPhaseIndex(blueprint, phase) + 1];
  if (next === undefined) {
    throw new Error(`Blueprint "${blueprint}" has no phase after "${phase}"`);
  }
  return next;
}

export function resetWorkspaceCache(): void {
  // Required at call time so cache-reset always reaches the same module
  // instance the test just exercised, even after require-cache surgery.
  const pathsModule = require('../../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}
