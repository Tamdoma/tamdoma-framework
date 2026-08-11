#!/usr/bin/env bun

import * as path from 'path';
import {
  MERGER_TAB_LABEL,
  parseHerdrSnapshot,
  renderDrainTemplate,
  validateDrainTemplates,
  validateMerger
} from '../herdr-boundaries';
import {
  assert,
  assertThrows,
  fixtureConfig,
  parseDrainSelector,
  renderHelp,
  renderNarrationEvent,
  resolveHerdrBinaryPath,
  resolveHerdrWorkspaceId
} from '../repository-effects';

function runTemplateCliSelfTests(): void {
  const templatesConfig = fixtureConfig({
    'merge.execute': '/merge-issue {target}',
    'merge.shared-logic-hold': 'Target held; continuing drain for {target}: {reason}'
  });

  const templates = validateDrainTemplates(templatesConfig);

  assert(
    renderDrainTemplate(templates.mergeExecute, { target: 'issues/open/alpha', reason: '' }).includes(
      'issues/open/alpha'
    ),
    'expected closed template rendering'
  );

  assertThrows(
    () =>
      validateDrainTemplates(
        fixtureConfig({
          'merge.execute': 'Run merge-issue for {target} and {target}.',
          'merge.shared-logic-hold': 'Target held for {target}: {reason}'
        })
      ),
    'exactly one {target}'
  );

  assertThrows(
    () =>
      validateDrainTemplates(
        fixtureConfig({
          'merge.execute': 'Run merge-issue for {target} {other}.',
          'merge.shared-logic-hold': 'Target held for {target}: {reason}'
        })
      ),
    'Unsupported placeholder'
  );
}

function runHerdrEnvironmentSelfTests(): void {
  assert(
    resolveHerdrBinaryPath({ HERDR_BIN_PATH: 'C:\\Tools\\herdr-preview.exe' }) === 'C:\\Tools\\herdr-preview.exe',
    'expected drain connector to use injected Herdr binary path'
  );

  assert(
    resolveHerdrBinaryPath({}) === 'herdr',
    'expected drain connector to preserve the default Herdr command outside plugin launches'
  );

  assert(
    resolveHerdrWorkspaceId({ HERDR_WORKSPACE_ID: 'workspace-merge' }) === 'workspace-merge',
    'expected dedicated merger to use the calling Herdr workspace'
  );

  assertThrows(() => resolveHerdrWorkspaceId({}), 'Expected HERDR_WORKSPACE_ID');

  assert(
    renderHelp().includes('release') && renderHelp().includes('Low-level diagnostic'),
    'expected help to lead with canonical release and diagnostic drain'
  );

  assert(parseDrainSelector(['drain']).kind === 'auto', 'expected bare drain to select the canonical auto resolver');

  const explicitSelector = parseDrainSelector(['drain', '--merger', 'm']);

  assert(
    explicitSelector.kind === 'explicit' && explicitSelector.paneId === 'm',
    'expected diagnostic drain to preserve its explicit pane selector'
  );

  assertThrows(() => parseDrainSelector(['drain', '--merger', '']), 'drain [--merger <id>]');
}

function parsedSnapshotFixture(): string {
  return JSON.stringify({
    id: 'fixture',
    result: {
      type: 'session_snapshot',
      snapshot: {
        protocol: 17,
        version: 'fixture',
        agents: [
          {
            agent: 'claude',
            agent_session: { value: 'fixture-session' },
            name: 'launch-m',
            pane_id: 'm',
            tab_id: 'tab-merge',
            workspace_id: 'workspace-merge',
            cwd: path.resolve('/fixture'),
            agent_status: 'idle'
          },
          {
            agent: 'pi',
            agent_session: null,
            pane_id: 'p',
            tab_id: 'tab-pair',
            workspace_id: 'workspace-merge',
            cwd: path.resolve('/fixture'),
            agent_status: 'working'
          }
        ],
        panes: [{ pane_id: 'm', tab_id: 'tab-merge', workspace_id: 'workspace-merge', cwd: path.resolve('/fixture') }],
        tabs: [{ tab_id: 'tab-merge', workspace_id: 'workspace-merge', label: MERGER_TAB_LABEL }],
        layouts: [{ tab_id: 'tab-merge', workspace_id: 'workspace-merge', panes: [{ pane_id: 'm' }] }]
      }
    }
  });
}

function runSnapshotCodecSelfTests(): void {
  const parsedSnapshotRaw = parsedSnapshotFixture();
  const parsedSnapshot = parseHerdrSnapshot(parsedSnapshotRaw);

  assert(
    validateMerger(parsedSnapshot, 'm', path.resolve('/fixture'), 'workspace-merge').runtime === 'claude',
    'expected merger validation by designation, pane id, workspace, runtime, and cwd regardless of launcher name'
  );

  assert(
    parsedSnapshot.agents.length === 1,
    'expected agents without an agent_session to be excluded from the parsed snapshot'
  );

  assertThrows(
    () => parseHerdrSnapshot(parsedSnapshotRaw.replace('fixture-session', '')),
    'agent_session.value to be non-empty'
  );

  assertThrows(
    () => validateMerger(parsedSnapshot, 'missing', path.resolve('/fixture'), 'workspace-merge'),
    'not the designated control-root pane'
  );

  assertThrows(
    () => validateMerger(parsedSnapshot, 'm', path.resolve('/other'), 'workspace-merge'),
    'not in the designated control-root tab'
  );

  assertThrows(
    () =>
      parseHerdrSnapshot(
        JSON.stringify({
          id: 'fixture',
          result: {
            type: 'session_snapshot',
            snapshot: { protocol: 17, version: 'fixture', agents: [], panes: [], tabs: [] }
          }
        })
      ),
    'layouts'
  );
}

function runNarrationSelfTest(): void {
  assert(
    renderNarrationEvent({
      event: 'final-report',
      releaseId: 'release-1',
      outcomes: [
        { outcome: 'merged', target: 'issue:alpha', reason: 'standalone' },
        { outcome: 'absorbed', target: 'issue:beta', reason: 'standalone' }
      ]
    }).includes('merged:issue:alpha, absorbed:issue:beta'),
    'expected human final report rendering'
  );
}

export function runCliSelfTests(): void {
  runTemplateCliSelfTests();
  runHerdrEnvironmentSelfTests();
  runSnapshotCodecSelfTests();
  runNarrationSelfTest();
}
