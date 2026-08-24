#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { MergeCandidateEvidence, RunStatusBlockedLedger, RunStatusToken } from '../lifecycle-model';
import {
  RUN_STATUS_PREDECESSOR_PROTOCOL,
  RUN_STATUS_PROTOCOL,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6,
  RUN_STATUS_PROTOCOL_V7,
  RUN_STATUS_PROTOCOL_V8
} from '../lifecycle-model';
import type { JsonYamlMap, RunStatusMergeVerdicts, RunStatusRecords, VersionedRunStatus } from '../run-status-model';
import { RUN_STATUS_SENTENCES } from '../run-status-model';
import { loadYamlMap } from '../run-status-protocol';
import { writeYaml } from '../config-state-codec';
import type { RunStatusMigrateResult } from '../repository-discovery';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import {
  copyRunStatusBlockedLedger,
  copyRunStatusMergeVerdicts,
  copyRunStatusRecords,
  isVersionedRunStatus,
  runStatusBlockedLedger
} from '../run-status-boundaries';
import { createVersionedRunStatus, issueStateToYamlMap, readRunStatus } from '../run-status-store';
import { asPresentRunStatusRead, classifyCommitContainment } from '../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { execGit } from '../run-status-blocks';
import {
  ISSUE_MASTER_HOOK_EVENTS,
  ISSUE_MASTER_SETTINGS_ENTRIES,
  issueMasterSettingsPath,
  jsonValuesEqual,
  parseIssueMasterSettings
} from '../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import {
  execGitText,
  issueMasterEventHooks,
  issueMasterHookContainer,
  stampIssueMasterSettings,
  writeFixtureFile
} from '../self-test-support';
import { asNonCurrentRunStatusRead, writeRunStatusFixture } from './model-codec-self-test';

export function assertVersionedStatus(
  ...[status, nextStep, records, mergeVerdicts, blocked]: [
    VersionedRunStatus,
    RunStatusToken,
    RunStatusRecords,
    RunStatusMergeVerdicts?,
    RunStatusBlockedLedger?
  ]
): void {
  assert(isVersionedRunStatus(status), 'expected a versioned run status');
  // The written version is a property of the records, so the expectation is derived from them rather
  // than restated: a case that records a newer vocabulary asserts that version without editing here.
  assert(
    status.protocol === createVersionedRunStatus(nextStep, records, mergeVerdicts, blocked).protocol,
    'expected the versioned protocol marker'
  );
  assert(status.next_step === nextStep, `expected next step ${nextStep}`);
  assert(
    JSON.stringify(copyRunStatusRecords(status.records)) === JSON.stringify(copyRunStatusRecords(records)),
    `expected records ${JSON.stringify(records)}`
  );
  assert(
    JSON.stringify(status.merge_verdicts) === JSON.stringify(copyRunStatusMergeVerdicts(mergeVerdicts)),
    `expected merge verdicts ${JSON.stringify(mergeVerdicts)}`
  );
  assert(
    JSON.stringify(runStatusBlockedLedger(status)) === JSON.stringify(copyRunStatusBlockedLedger(blocked)),
    `expected blocked ledger ${JSON.stringify(blocked)}`
  );
}

export function frozenPredecessorReaderVerdict(
  raw: string,
  runStatusFilePath: string
): 'current-or-legacy' | 'unsupported-future' {
  const record = loadYamlMap(raw, runStatusFilePath);
  const protocol = record.protocol;
  return typeof protocol === 'string' && protocol !== RUN_STATUS_PREDECESSOR_PROTOCOL
    ? 'unsupported-future'
    : 'current-or-legacy';
}

export function frozenScalarV2ReaderVerdict(raw: string, runStatusFilePath: string): 'current' | 'unsupported-future' {
  return loadYamlMap(raw, runStatusFilePath).protocol === RUN_STATUS_PROTOCOL_V2 ? 'current' : 'unsupported-future';
}

const FROZEN_V5_PROTOCOLS: readonly string[] = [
  RUN_STATUS_PREDECESSOR_PROTOCOL,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5
];

export function frozenV5ReaderVerdict(
  raw: string,
  runStatusFilePath: string
): 'current-or-legacy' | 'unsupported-future' {
  const protocol = loadYamlMap(raw, runStatusFilePath).protocol;
  return typeof protocol === 'string' && !FROZEN_V5_PROTOCOLS.includes(protocol)
    ? 'unsupported-future'
    : 'current-or-legacy';
}

const FROZEN_V6_PROTOCOLS: readonly string[] = [...FROZEN_V5_PROTOCOLS, RUN_STATUS_PROTOCOL_V6];

export function frozenV6ReaderVerdict(
  raw: string,
  runStatusFilePath: string
): 'current-or-legacy' | 'unsupported-future' {
  const protocol = loadYamlMap(raw, runStatusFilePath).protocol;
  return typeof protocol === 'string' && !FROZEN_V6_PROTOCOLS.includes(protocol)
    ? 'unsupported-future'
    : 'current-or-legacy';
}

const FROZEN_V8_PROTOCOLS: readonly string[] = [...FROZEN_V6_PROTOCOLS, RUN_STATUS_PROTOCOL_V7, RUN_STATUS_PROTOCOL_V8];

export function frozenV8ReaderVerdict(
  raw: string,
  runStatusFilePath: string
): 'current-or-legacy' | 'unsupported-future' {
  const protocol = loadYamlMap(raw, runStatusFilePath).protocol;
  return typeof protocol === 'string' && !FROZEN_V8_PROTOCOLS.includes(protocol)
    ? 'unsupported-future'
    : 'current-or-legacy';
}

export const RUN_STATUS_FULL_RECORDS_FIXTURE: RunStatusRecords = {
  'planning.position.a': 'complete',
  'planning.position.b': 'complete',
  'planning.rebuttal.round1.a': 'complete',
  'planning.rebuttal.round1.b': 'complete',
  'planning.rebuttal.round2.classify': 'required',
  'planning.rebuttal.round2.a': 'complete',
  'planning.rebuttal.round2.b': 'complete',
  'planning.synthesize': 'complete',
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.rebuttal.round1.a': 'complete',
  'implementation.rebuttal.round1.b': 'complete',
  'implementation.rebuttal.round2.classify': 'required',
  'implementation.rebuttal.round2.a': 'complete',
  'implementation.rebuttal.round2.b': 'complete',
  'implementation.synthesize': 'complete',
  'fidelity.audit': 'faithful',
  'fidelity.repair': 'complete',
  'implementation.execute': 'complete',
  'repair.execute': 'complete'
};

export function runRunStatusPathSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'status-path-standalone', fixture.created);
  createIssueState(fixture.root, 'missing-status-root', fixture.created);
  const standaloneStatus = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'shorthand', slug: 'status-path-standalone' },
      nextStep: 'planning.position.a'
    })
  );
  const seriesStatus = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'shorthand', slug: 'folder' },
      nextStep: 'planning.position.b'
    })
  );
  assert(
    standaloneStatus.statusState === 'present' &&
      standaloneStatus.runStatusFilePath === 'issues/open/status-path-standalone/run-status.yaml',
    'expected standalone run status inside the issue artifact root'
  );
  assert(
    seriesStatus.statusState === 'present' &&
      seriesStatus.runStatusFilePath === 'issues/open/series/02-folder/02p-folder/run-status.yaml',
    'expected series run status inside the leaf artifact root'
  );
  assert(
    standaloneStatus.terminalSentence === RUN_STATUS_SENTENCES['planning.position.a'],
    'expected status read to expose the mapped sentence'
  );
  assertVersionedStatus(standaloneStatus.status, 'planning.position.a', {});
  assertVersionedStatus(seriesStatus.status, 'planning.position.b', {});
  const writtenStatusMap = loadYamlMap(
    fs.readFileSync(path.join(fixture.root, standaloneStatus.runStatusFilePath), 'utf8'),
    standaloneStatus.runStatusFilePath
  );
  assert(
    writtenStatusMap.protocol === RUN_STATUS_PROTOCOL &&
      JSON.stringify(writtenStatusMap.records) === JSON.stringify({}),
    'expected run status to carry the versioned protocol and empty records map'
  );
  assert(
    writtenStatusMap.version === undefined && writtenStatusMap.schema_version === undefined,
    'expected run status to carry no legacy version fields'
  );
  assert(
    fs
      .readdirSync(path.dirname(path.join(fixture.root, standaloneStatus.runStatusFilePath)))
      .every((name) => !name.includes('.tmp-')),
    'expected atomic writer to leave no sibling temporary file'
  );
  writeRunStatusFixture(fixture.root, 'issues/open/status-path-standalone/run-status.yaml', {
    next_step: 'planning.position.a'
  });
  const legacyStatus = asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-path-standalone'), 'legacy');
  assert(
    legacyStatus.status.next_step === 'planning.position.a',
    'expected status-read legacy verdict to preserve next_step'
  );
  assert(
    legacyStatus.remedy.command === 'status-migrate issue status-path-standalone',
    'expected legacy remedy to name the issue-qualified migrate command'
  );
  assert(
    JSON.stringify(readRunStatus(fixture.root, 'missing-status-root')) ===
      JSON.stringify({
        slug: 'missing-status-root',
        phase: 'P-draft',
        runStatusFilePath: 'issues/open/missing-status-root/run-status.yaml',
        statusState: 'absent',
        status: null,
        terminalSentence: null
      }),
    'expected absent status-read to return a structured absent result'
  );
}

export function migrationResultPath(result: RunStatusMigrateResult): string {
  return 'outcome' in result ? result.status.runStatusFilePath : result.runStatusFilePath;
}

export function migrationResultLabel(result: RunStatusMigrateResult): string {
  return 'outcome' in result ? result.outcome : result.verdict;
}

export function writeDMergeIssueFixture(
  root: string,
  slug: string,
  created: string,
  candidate?: MergeCandidateEvidence
): void {
  const statePath = path.join(root, 'issues', 'open', slug, 'state.yaml');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  writeYaml(
    statePath,
    issueStateToYamlMap({
      slug,
      phase: 'D-merge',
      created,
      ...(candidate === undefined ? {} : { merge_candidate: candidate })
    })
  );
  writeRunStatusFixture(
    root,
    `issues/open/${slug}/run-status.yaml`,
    createVersionedRunStatus('merge.execute', {}, { a: 'merge-ready', b: 'merge-ready' })
  );
}

export function runCommitContainmentSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  const base = execGitText(fixture.root, ['rev-parse', 'HEAD']);
  writeFixtureFile(fixture.root, 'containment.txt', 'contained\n');
  execGit(fixture.root, ['add', 'containment.txt']);
  execGit(fixture.root, ['commit', '-m', 'containment head'], {
    ...process.env,
    GIT_AUTHOR_DATE: fixture.created,
    GIT_COMMITTER_DATE: fixture.created
  });
  const contained = classifyCommitContainment({
    controlRoot: fixture.root,
    target: 'containment-contained',
    candidate: base,
    descendant: 'HEAD'
  });
  assert(
    contained.outcome === 'contained' && contained.status === 0 && contained.signal === null,
    'expected contained ancestry to be exact'
  );
  const notContained = classifyCommitContainment({
    controlRoot: fixture.root,
    target: 'containment-not-contained',
    candidate: 'HEAD',
    descendant: base
  });
  assert(
    notContained.outcome === 'not-contained' && notContained.status === 1 && notContained.signal === null,
    'expected non-ancestry to be exact'
  );
  const commandError = classifyCommitContainment({
    controlRoot: fixture.root,
    target: 'containment-error',
    candidate: '0'.repeat(40),
    descendant: 'HEAD'
  });
  assert(
    commandError.outcome === 'command-error' &&
      commandError.status !== 0 &&
      commandError.status !== 1 &&
      commandError.command.includes('merge-base') &&
      commandError.stderr.length > 0,
    'expected containment command errors to stay distinct'
  );
}

export interface SeriesFixtureRequest {
  root: string;
  series: string;
  leaf: string;
  created: string;
}

export function createSeriesFixture(request: SeriesFixtureRequest): void {
  writeFixtureFile(
    request.root,
    `issues/open/${request.series}/state.yaml`,
    `series: ${request.series}\ncreated: '${request.created}'\nleaves:\n  ${request.leaf}: { phase: P-draft, created: '${request.created}' }\n`
  );
  writeFixtureFile(
    request.root,
    `issues/open/${request.series}/SERIES.md`,
    [
      '# series - Series Index',
      '',
      '| Order | Mode | Leaf   | File                         |',
      '|-------|------|--------|------------------------------|',
      `| 01    | p    | ${request.leaf} | \`01-${request.leaf}/01p-${request.leaf}/\` |`,
      ''
    ].join('\n')
  );
  writeFixtureFile(
    request.root,
    `issues/open/${request.series}/01-${request.leaf}/01p-${request.leaf}/planning/plan.md`,
    '# Fixture\n'
  );
}

export function advanceIssueToReady(root: string, slug: string): void {
  writeIssuePhase(root, slug, 'P-synth');
  writeIssuePhase(root, slug, 'I-draft');
  writeIssuePhase(root, slug, 'I-synth');
  writeIssuePhase(root, slug, 'I-ready');
}

export function createSettingsFixtureRoot(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'issues-settings-'));
}

export function seedSettingsFixture(repoRoot: string, raw: string): string {
  const settingsPath = issueMasterSettingsPath(repoRoot);
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, raw, 'utf8');
  return settingsPath;
}

export function readSettingsFixture(repoRoot: string): JsonYamlMap {
  return parseIssueMasterSettings(fs.readFileSync(issueMasterSettingsPath(repoRoot), 'utf8'), 'fixture');
}

export function runIssueMasterSettingsCreateSelfTests(): void {
  const root = createSettingsFixtureRoot();
  const created = stampIssueMasterSettings(root);
  assert(created.status === 'created', 'Expected an absent settings file to be created');
  assert(
    created.added.join('|') === 'statusLine|hooks.SessionStart[matcher=""]|hooks.Stop[matcher=""]',
    `Unexpected created entry keys ${created.added.join('|')}`
  );
  const written = readSettingsFixture(root);
  assert(
    jsonValuesEqual(written.statusLine, ISSUE_MASTER_SETTINGS_ENTRIES.statusLine),
    'Expected the canonical statusLine entry'
  );
  for (const event of ISSUE_MASTER_HOOK_EVENTS) {
    const entries = issueMasterEventHooks(issueMasterHookContainer(written, 'fixture'), 'fixture', event);
    assert(
      entries.length === 1 && jsonValuesEqual(entries[0], ISSUE_MASTER_SETTINGS_ENTRIES[event]),
      `Expected the canonical ${event} hook entry`
    );
  }
  const rerunBefore = fs.readFileSync(issueMasterSettingsPath(root), 'utf8');
  const rerun = stampIssueMasterSettings(root);
  assert(
    rerun.status === 'unchanged' && rerun.added.length === 0,
    'Expected a current settings file to report unchanged'
  );
  assert(
    fs.readFileSync(issueMasterSettingsPath(root), 'utf8') === rerunBefore,
    'Expected an unchanged stamp to perform zero writes'
  );
}
