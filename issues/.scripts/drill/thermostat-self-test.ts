#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { resolveModelRole } from '../lifecycle';
import { createOperationalState } from '../pair-orchestrator/reconciliation-scheduler';
import { createTestConnector } from '../pair-orchestrator/test-harness';
import type { DrillResultEvent } from './drill-model';
import {
  DEFAULT_DRILL_CONFIG,
  refreshThermostatAtDispatch,
  readThermostatState,
  reportWindow,
  resolveDrillConfig,
  thermostatPromotion,
  thermostatReport,
  updateThermostat,
  type ResolvedDrillConfig,
  type ThermostatReport,
  type ThermostatUpdate
} from './thermostat';
import { appendDrillResult } from './drill-store';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function event(className: 'catch' | 'miss', recordedAt: string): DrillResultEvent {
  return {
    eventId: recordedAt,
    targetKey: 'issue:fixture',
    mutation: 'inverted conditional',
    actionId: `check-review-${recordedAt}`,
    slot: 'b',
    seat: 'inspector-2',
    role: 'implementer',
    class: className,
    model: 'fixture-model',
    boundModel: 'fixture-bound-model',
    effort: 'medium',
    dispatchContextTokens: 1,
    verdict: className === 'catch' ? 'not-yet-merge-ready' : 'merge-ready',
    findingCount: className === 'catch' ? 1 : 0,
    recordedAt
  };
}

function inspectorOneEvent(className: 'catch' | 'miss', recordedAt: string): DrillResultEvent {
  return {
    ...event(className, recordedAt),
    eventId: `a-${recordedAt}`,
    actionId: `check-review-a-${recordedAt}`,
    slot: 'a',
    seat: 'inspector-1',
    role: 'consultant',
    model: 'fixture-inspector-1',
    boundModel: 'fixture-inspector-1'
  };
}

function groupedEvent(
  className: 'catch' | 'miss',
  recordedAt: string,
  role: DrillResultEvent['role'],
  boundModel: string
): DrillResultEvent {
  return { ...event(className, recordedAt), role, model: `${boundModel}-resolved`, boundModel };
}

function writeConfig(root: string): void {
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    [
      'issues_root: issues',
      'scripts_dir: issues/.scripts',
      'worktree_root: issues/worktrees',
      'branch_prefix: worktree-',
      'grounding: none',
      ''
    ].join('\n'),
    'utf8'
  );
}

async function runNotificationFixture(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'drill-thermostat-'));
  try {
    writeConfig(root);
    const target = { target: 'issue' as const, slug: 'fixture' };
    appendDrillResult({
      controlRoot: root,
      target,
      event: event('miss', '2026-08-14T00:00:00.000Z')
    });
    const notifications: string[] = [];
    const connector = createTestConnector({
      notify: (title: string, body: string): Promise<void> => {
        notifications.push(`${title}:${body}`);
        return Promise.resolve();
      }
    });
    const effects = { log: (): void => undefined, warn: (): void => undefined };
    const operational = createOperationalState();
    const notificationCount = (): number => notifications.length;
    const request = {
      controlRoot: root,
      config: { ...DEFAULT_DRILL_CONFIG, enabled: true, window: 4, floor: 0.8 },
      operational,
      connector,
      effects,
      pairLabel: 'fixture'
    };
    const failing = createTestConnector({
      notify: (): Promise<void> => Promise.reject(new Error('fixture notification failure'))
    });
    try {
      await refreshThermostatAtDispatch({ ...request, connector: failing });
      throw new Error('expected notification failure');
    } catch (error) {
      assert(
        error instanceof Error && error.message === 'fixture notification failure',
        'expected notification failure'
      );
    }
    assert(readThermostatState(root)?.notifiedFlip === 0, 'expected failed notification to leave the flip pending');
    const down = await refreshThermostatAtDispatch(request);
    assert(down.narration !== undefined, 'expected one delivered down flip narration');
    if (notificationCount() !== 1) throw new Error('expected one delivered down flip');
    await refreshThermostatAtDispatch(request);
    if (notificationCount() !== 1) throw new Error('expected report or poll refresh to deduplicate down flip');
    for (const [index, className] of (['catch', 'catch', 'catch', 'catch'] as const).entries())
      appendDrillResult({
        controlRoot: root,
        target,
        event: event(className, `2026-08-14T00:0${index + 1}:00.000Z`)
      });
    const up = await refreshThermostatAtDispatch(request);
    assert(up.narration !== undefined, 'expected one delivered up flip narration');
    if (notificationCount() !== 2) throw new Error('expected one delivered up flip');
    await refreshThermostatAtDispatch(request);
    if (notificationCount() !== 2) throw new Error('expected no duplicate up flip delivery');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function defaultAndDown(): { config: ResolvedDrillConfig; down: ThermostatUpdate } {
  const defaults = resolveDrillConfig({ orchestrator: undefined });
  assert(
    defaults.enabled === false && defaults.window === 20 && defaults.floor === 0.8,
    'expected shipped thermostat defaults'
  );
  const config = { ...DEFAULT_DRILL_CONFIG, enabled: true, window: 4, floor: 0.8 };
  const down = updateThermostat(config, [
    event('miss', '2026-08-14T00:00:00.000Z'),
    event('catch', '2026-08-14T00:01:00.000Z')
  ]);
  assert(down.state.forcedInspector2 && down.state.catchRate === 0.5, 'expected a below-floor thermostat flip down');
  assert(down.narration !== undefined, 'expected one downward thermostat narration');
  return { config, down };
}

function mixedReport(): ThermostatReport {
  return thermostatReportForTest([
    ...Array.from({ length: 2 }, (_, index) => inspectorOneEvent('catch', `2026-08-14T00:0${index}:00.000Z`)),
    groupedEvent('miss', '2026-08-14T00:03:00.000Z', 'implementer', 'fixture-implementer'),
    groupedEvent('catch', '2026-08-14T00:04:00.000Z', 'judge', 'fixture-judge')
  ]);
}

function assertOverallIsolation(mixed: ThermostatReport): void {
  assert(
    mixed.overall.total === 2 &&
      mixed.overall.catches === 1 &&
      mixed.overall.misses === 1 &&
      mixed.overall.rate === 0.5,
    'expected inspector-2-only promotion sample'
  );
}

function assertSeatIsolation(mixed: ThermostatReport): void {
  assert(
    mixed.bySeat['inspector-2']?.total === 2 &&
      mixed.bySeat['inspector-2']?.catches === 1 &&
      mixed.bySeat['inspector-2']?.rate === 0.5 &&
      mixed.bySeat['inspector-1'] === undefined,
    'expected inspector-2 reporting window isolation'
  );
}

function assertRoleIsolation(mixed: ThermostatReport): void {
  assert(
    mixed.byRole.implementer?.total === 1 &&
      mixed.byRole.implementer.misses === 1 &&
      mixed.byRole.implementer.rate === 0 &&
      mixed.byRole.judge?.total === 1 &&
      mixed.byRole.judge.catches === 1 &&
      mixed.byRole.judge.rate === 1,
    'expected role confidence isolation'
  );
}

function assertModelIsolation(mixed: ThermostatReport): void {
  assert(
    mixed.byModel['fixture-implementer']?.total === 1 &&
      mixed.byModel['fixture-implementer'].misses === 1 &&
      mixed.byModel['fixture-judge']?.total === 1 &&
      mixed.byModel['fixture-judge'].catches === 1,
    'expected bound-model confidence isolation'
  );
}

function assertGroupIsolation(): void {
  const mixed = mixedReport();
  assertOverallIsolation(mixed);
  assertSeatIsolation(mixed);
  assertRoleIsolation(mixed);
  assertModelIsolation(mixed);
}

function assertRoundWindowUsesOneSample(): void {
  const rounds = Array.from({ length: 5 }, (_, index) => {
    const recordedAt = `2026-08-14T01:0${index}:00.000Z`;
    const targetKey = `issue:round-${index}`;
    return [
      { ...inspectorOneEvent(index < 3 ? 'catch' : 'miss', recordedAt), targetKey },
      {
        ...groupedEvent(
          index < 3 ? 'miss' : 'catch',
          recordedAt.replace('00.000Z', '01.000Z'),
          'implementer',
          'round-model'
        ),
        targetKey
      }
    ];
  }).flat();
  const window = reportWindow(rounds, 2);
  const promotion = thermostatReport(rounds, 2);
  assert(
    window.overall.total === 4 &&
      window.bySeat['inspector-2']?.total === 2 &&
      promotion.overall.total === 2 &&
      promotion.overall.catches === 2,
    'expected the last two paired rounds to be the exact report and inspector-2 promotion sample'
  );
  const update = updateThermostat({ ...DEFAULT_DRILL_CONFIG, enabled: true, window: 2, floor: 0.8 }, rounds);
  assert(!update.state.forcedInspector2, 'expected inspector-2 promotion to use the same last-two-round sample');
}

function assertPromotion(config: ResolvedDrillConfig, down: ThermostatUpdate): void {
  const forced = thermostatPromotion({
    config,
    state: down.state,
    semanticKey: 'check_review',
    slot: 'b',
    inspector2Slot: 'b'
  });
  assert(forced === 'judge', 'expected the thermostat to promote inspector 2 to judge');
  assert(
    resolveModelRole({ key: 'check_review', slot: 'b', postureRole: 'implementer', promotedTo: forced }).modelRole ===
      'judge',
    'expected the next inspector 2 dispatch to resolve judge over implementer posture'
  );
  assert(
    thermostatPromotion({ config, state: down.state, semanticKey: 'check_review', slot: 'a', inspector2Slot: 'b' }) ===
      undefined,
    'expected inspector 1 to remain untouched'
  );
}

function assertTightenOnly(config: ResolvedDrillConfig, down: ThermostatUpdate): void {
  const repeated = updateThermostat(
    config,
    [event('miss', '2026-08-14T00:00:00.000Z'), event('catch', '2026-08-14T00:01:00.000Z')],
    { ...down.state, notifiedFlip: down.state.flip }
  );
  assert(
    repeated.narration === undefined && repeated.state.notifiedFlip === down.state.flip,
    'expected no duplicate downward narration'
  );
  const recovery = updateThermostat(
    config,
    [
      event('miss', '2026-08-14T00:00:00.000Z'),
      event('catch', '2026-08-14T00:01:00.000Z'),
      event('catch', '2026-08-14T00:02:00.000Z'),
      event('catch', '2026-08-14T00:03:00.000Z'),
      event('catch', '2026-08-14T00:04:00.000Z')
    ],
    { ...down.state, notifiedFlip: down.state.flip }
  );
  assert(!recovery.state.forcedInspector2 && recovery.narration !== undefined, 'expected recovery above the floor');
  const repeatedRecovery = updateThermostat(
    config,
    [
      event('miss', '2026-08-14T00:00:00.000Z'),
      event('catch', '2026-08-14T00:01:00.000Z'),
      event('catch', '2026-08-14T00:02:00.000Z'),
      event('catch', '2026-08-14T00:03:00.000Z'),
      event('catch', '2026-08-14T00:04:00.000Z')
    ],
    { ...recovery.state, notifiedFlip: recovery.state.flip }
  );
  assert(repeatedRecovery.narration === undefined, 'expected no duplicate recovery narration');
  const disabled = updateThermostat(
    { ...config, enabled: false },
    [event('miss', '2026-08-14T00:00:00.000Z')],
    undefined
  );
  assert(!disabled.state.forcedInspector2, 'expected disabled thermostat to leave promotion off');
}

export async function runThermostatSelfTest(): Promise<void> {
  const { config, down } = defaultAndDown();
  assertGroupIsolation();
  assertRoundWindowUsesOneSample();
  assertPromotion(config, down);
  assertTightenOnly(config, down);
  await runNotificationFixture();
}

function thermostatReportForTest(events: readonly DrillResultEvent[]) {
  return thermostatReport(events, 20);
}
