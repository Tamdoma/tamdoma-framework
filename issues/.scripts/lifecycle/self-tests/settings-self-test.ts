#!/usr/bin/env bun

import * as fs from 'fs';
import { assert } from '../repository-discovery';
import {
  ISSUE_MASTER_SETTINGS_ENTRIES,
  isJsonYamlMap,
  issueMasterSettingsPath,
  jsonValuesEqual
} from '../lifecycle-repository';
import {
  assertThrows,
  issueMasterEventHooks,
  issueMasterHookContainer,
  stampIssueMasterSettings
} from '../self-test-support';
import {
  createSettingsFixtureRoot,
  readSettingsFixture,
  runIssueMasterSettingsCreateSelfTests,
  seedSettingsFixture
} from './run-status-fixtures';
import type { JsonYamlMap } from '../run-status-model';

export function runIssueMasterSettingsPreservationSelfTests(): void {
  const root = createSettingsFixtureRoot();
  const settingsPath = seedSettingsFixture(
    root,
    [
      '{',
      '    "model": "operator-choice",',
      '    "hooks": {',
      '        "SessionStart": [',
      '            { "matcher": "startup", "hooks": [] }',
      '        ],',
      '        "Stop": [',
      `            ${JSON.stringify(ISSUE_MASTER_SETTINGS_ENTRIES.Stop)}`,
      '        ]',
      '    }',
      '}',
      ''
    ].join('\n')
  );
  const partial = stampIssueMasterSettings(root);
  assert(partial.status === 'updated', 'Expected a partial settings file to report updated');
  assert(
    partial.added.join('|') === 'statusLine|hooks.SessionStart[matcher=""]',
    `Unexpected added entry keys ${partial.added.join('|')}`
  );
  const written = readSettingsFixture(root);
  assert(written.model === 'operator-choice', 'Expected unmanaged operator keys to survive the stamp');
  const sessionStart = issueMasterEventHooks(
    issueMasterHookContainer(written, settingsPath),
    settingsPath,
    'SessionStart'
  );
  assert(
    sessionStart.length === 2,
    'Expected the operator SessionStart element to be preserved beside the managed one'
  );
  assert(
    isJsonYamlMap(sessionStart[0]) && sessionStart[0].matcher === 'startup',
    'Expected the operator-owned matcher element to stay verbatim'
  );
  assert(
    jsonValuesEqual(sessionStart[1], ISSUE_MASTER_SETTINGS_ENTRIES.SessionStart),
    'Expected the managed SessionStart element to be appended'
  );
}

function runSessionStartMigrationSelfTests(): void {
  const root = createSettingsFixtureRoot();
  const legacy: JsonYamlMap = { ...ISSUE_MASTER_SETTINGS_ENTRIES.SessionStart, matcher: 'clear' };
  const operatorEntry = { matcher: 'startup', hooks: [] };
  const settingsPath = seedSettingsFixture(
    root,
    JSON.stringify({
      hooks: {
        SessionStart: [operatorEntry, legacy, ISSUE_MASTER_SETTINGS_ENTRIES.SessionStart, legacy]
      }
    })
  );
  const migrated = stampIssueMasterSettings(root);
  assert(migrated.status === 'updated', 'Expected legacy SessionStart entries to migrate in place');
  const entries = issueMasterEventHooks(
    issueMasterHookContainer(readSettingsFixture(root), settingsPath),
    settingsPath,
    'SessionStart'
  );
  assert(entries.length === 2, 'Expected duplicate managed SessionStart entries to converge');
  assert(jsonValuesEqual(entries[0], operatorEntry), 'Expected operator SessionStart entry to survive migration');
  assert(
    jsonValuesEqual(entries[1], ISSUE_MASTER_SETTINGS_ENTRIES.SessionStart),
    'Expected one all-source managed SessionStart entry after migration'
  );
  assert(stampIssueMasterSettings(root).status === 'unchanged', 'Expected SessionStart migration to be idempotent');

  const divergentRoot = createSettingsFixtureRoot();
  const legacyHooks = legacy.hooks;
  if (!Array.isArray(legacyHooks)) throw new Error('Expected managed SessionStart hooks fixture');
  const legacyHook = legacyHooks[0];
  if (!isJsonYamlMap(legacyHook)) throw new Error('Expected managed SessionStart hook fixture');
  seedSettingsFixture(
    divergentRoot,
    JSON.stringify({
      hooks: {
        SessionStart: [
          {
            ...legacy,
            hooks: [
              {
                ...legacyHook,
                timeout: 9_999
              }
            ]
          }
        ]
      }
    })
  );
  assertThrows(
    () => stampIssueMasterSettings(divergentRoot),
    'Refusing to overwrite a divergent issue-master settings entry'
  );
}

export function runIssueMasterSettingsRefusalSelfTests(): void {
  const divergentRoot = createSettingsFixtureRoot();
  const divergentRaw = JSON.stringify(
    { statusLine: { type: 'command', command: 'bun ./my-own-statusline.ts' } },
    null,
    2
  );
  seedSettingsFixture(divergentRoot, divergentRaw);
  assertThrows(
    () => stampIssueMasterSettings(divergentRoot),
    'Refusing to overwrite a divergent issue-master settings entry'
  );
  assertThrows(() => stampIssueMasterSettings(divergentRoot), 'statusLine');
  assert(
    fs.readFileSync(issueMasterSettingsPath(divergentRoot), 'utf8') === divergentRaw,
    'Expected a divergent refusal to perform zero writes'
  );

  const unparseableRoot = createSettingsFixtureRoot();
  seedSettingsFixture(unparseableRoot, '{ "statusLine": ');
  assertThrows(() => stampIssueMasterSettings(unparseableRoot), 'Unable to parse');
  assert(
    fs.readFileSync(issueMasterSettingsPath(unparseableRoot), 'utf8') === '{ "statusLine": ',
    'Expected an unparseable refusal to perform zero writes'
  );

  const malformedRoot = createSettingsFixtureRoot();
  seedSettingsFixture(malformedRoot, JSON.stringify({ hooks: { Stop: 'not-an-array' } }));
  assertThrows(() => stampIssueMasterSettings(malformedRoot), 'Expected an array at hooks.Stop');
}

export function runIssueMasterSettingsCanonicalValueSelfTests(): void {
  const serialized = JSON.stringify(ISSUE_MASTER_SETTINGS_ENTRIES);
  assert(serialized.includes('${CLAUDE_PROJECT_DIR}'), 'Expected canonical entries to use the CLAUDE_PROJECT_DIR form');
  assert(
    !/[A-Za-z]:[\\/]/.test(serialized) && !serialized.includes('"/'),
    `Expected no absolute path in canonical entries ${serialized}`
  );
}

export function runIssueMasterSettingsSelfTests(): void {
  runIssueMasterSettingsCanonicalValueSelfTests();
  runIssueMasterSettingsCreateSelfTests();
  runIssueMasterSettingsPreservationSelfTests();
  runSessionStartMigrationSelfTests();
  runIssueMasterSettingsRefusalSelfTests();
}
