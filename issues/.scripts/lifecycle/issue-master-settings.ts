#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renameAtomicSync } from '../atomic-rename';
import type { JsonYamlMap, JsonYamlValue } from './run-status-model';
import { normalizeAbsolutePath } from './config-state-codec';
import type { IssueMasterHookEvent, IssueMasterSettingsPlan, IssueMasterSettingsStamp } from './lifecycle-repository';
import {
  ISSUE_MASTER_HOOK_EVENTS,
  ISSUE_MASTER_SETTINGS_ENTRIES,
  IssueMasterSettingsError,
  assertIssueMasterEntryMatches,
  isJsonYamlMap,
  issueMasterSettingsPath,
  jsonValuesEqual,
  readIssueMasterSettings
} from './lifecycle-repository';

export function writeIssueMasterSettings(settingsPath: string, settings: JsonYamlMap): void {
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  const temporaryPath = `${settingsPath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
  renameAtomicSync(temporaryPath, settingsPath);
}

export function planIssueMasterStatusLine(settings: JsonYamlMap, settingsPath: string): IssueMasterSettingsPlan {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES.statusLine;
  const actual = settings.statusLine;
  if (actual === undefined) return { settings: { ...settings, statusLine: expected }, added: ['statusLine'] };
  assertIssueMasterEntryMatches({ settingsPath, entryKey: 'statusLine', expected, actual });
  return { settings, added: [] };
}

export function issueMasterHookContainer(settings: JsonYamlMap, settingsPath: string): JsonYamlMap {
  const hooks = settings.hooks;
  if (hooks === undefined) return {};
  if (isJsonYamlMap(hooks)) return hooks;
  throw new IssueMasterSettingsError(`Expected an object at hooks in ${normalizeAbsolutePath(settingsPath)}`);
}

export function issueMasterEventHooks(
  hooks: JsonYamlMap,
  settingsPath: string,
  event: IssueMasterHookEvent
): JsonYamlValue[] {
  const entries = hooks[event];
  if (entries === undefined) return [];
  if (Array.isArray(entries)) return entries;
  throw new IssueMasterSettingsError(`Expected an array at hooks.${event} in ${normalizeAbsolutePath(settingsPath)}`);
}

export function planIssueMasterHookEntry(
  settings: JsonYamlMap,
  settingsPath: string,
  event: IssueMasterHookEvent
): IssueMasterSettingsPlan {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES[event];
  const entryKey = `hooks.${event}[matcher=${JSON.stringify(expected.matcher)}]`;
  const hooks = issueMasterHookContainer(settings, settingsPath);
  const eventHooks = issueMasterEventHooks(hooks, settingsPath, event);
  const matching = eventHooks.filter((element) => isJsonYamlMap(element) && element.matcher === expected.matcher);
  if (event !== 'SessionStart') {
    const actual = matching[0];
    if (actual === undefined)
      return { settings: { ...settings, hooks: { ...hooks, [event]: [...eventHooks, expected] } }, added: [entryKey] };
    assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
    return { settings, added: [] };
  }
  for (const actual of matching) assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
  const legacy = eventHooks.filter((element): element is JsonYamlMap => {
    if (!isJsonYamlMap(element) || element.matcher !== 'clear') return false;
    const migrated = { ...element, matcher: expected.matcher };
    if (jsonValuesEqual(expected, migrated)) return true;
    const hooksValue = element.hooks;
    const managedLookalike =
      Array.isArray(hooksValue) &&
      hooksValue.some(
        (hook) =>
          isJsonYamlMap(hook) &&
          Array.isArray(hook.args) &&
          hook.args.some(
            (argument) => typeof argument === 'string' && argument.includes('issue-master-session-start.ts')
          )
      );
    if (managedLookalike) assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual: migrated });
    return false;
  });
  if (matching.length === 1 && legacy.length === 0) return { settings, added: [] };
  const managed = matching.length > 0 ? matching[0] : expected;
  const retained = eventHooks.filter(
    (element) => !matching.includes(element) && !legacy.some((legacyEntry) => legacyEntry === element)
  );
  const next = [...retained, managed];
  return { settings: { ...settings, hooks: { ...hooks, [event]: next } }, added: [entryKey] };
}

export function stampIssueMasterSettings(repoRoot: string): IssueMasterSettingsStamp {
  const settingsPath = issueMasterSettingsPath(repoRoot);
  const existing = readIssueMasterSettings(settingsPath);
  const plan = ISSUE_MASTER_HOOK_EVENTS.reduce<IssueMasterSettingsPlan>(
    (current, event) => {
      const next = planIssueMasterHookEntry(current.settings, settingsPath, event);
      return { settings: next.settings, added: [...current.added, ...next.added] };
    },
    planIssueMasterStatusLine(existing ?? {}, settingsPath)
  );
  if (plan.added.length === 0) return { status: 'unchanged', added: [] };
  writeIssueMasterSettings(settingsPath, plan.settings);
  return { status: existing === null ? 'created' : 'updated', added: plan.added };
}
