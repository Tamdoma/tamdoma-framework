#!/usr/bin/env bun

import { runExecFileSync } from '../../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { IssuePhase, IssuesConfig, RunStatusSlot, RunStatusToken } from '../lifecycle-model';
import type { RunStatusRecordKey, RunStatusRecordValue } from '../run-status-model';
import { branchForSlug, isAllowedTransition, parseIssueRootName } from '../run-status-protocol';
import { parseIssuesConfig, parseSeriesState, seriesStateToYamlMap, writeYaml } from '../config-state-codec';
import { assert } from '../repository-discovery';
import type { RunStatusCurrentToken } from '../run-status-transitions';
import { execGit } from '../run-status-blocks';

export function execGitText(root: string, args: string[], env: NodeJS.ProcessEnv = process.env): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8', env }).trim();
}

export function writeFixtureFile(root: string, repoPath: string, content: string): void {
  const absolutePath = path.join(root, repoPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, content, 'utf8');
}

export function addUntrackedSeriesSibling(root: string, created: string): void {
  const approvalStatePath = path.join(root, 'issues', 'open', 'series', 'state.yaml');
  const approvalState = parseSeriesState(fs.readFileSync(approvalStatePath, 'utf8'), 'issues/open/series/state.yaml');
  writeYaml(
    approvalStatePath,
    seriesStateToYamlMap({
      series: approvalState.series,
      created: approvalState.created,
      leaves: {
        ...approvalState.leaves,
        untracked: { phase: 'P-draft', created }
      }
    })
  );
  fs.appendFileSync(
    path.join(root, 'issues', 'open', 'series', 'SERIES.md'),
    '| 03    | s    | untracked | `03-untracked/03s-untracked.md` |\n',
    'utf8'
  );
  writeFixtureFile(root, 'issues/open/series/03-untracked/03s-untracked.md', '# Untracked\n');
}

export const fixtureConfigYaml = [
  'issues_root: issues',
  'scripts_dir: issues/.scripts',
  'worktree_root: issues/worktrees',
  'branch_prefix: worktree-',
  'broadcast:',
  '  discord:',
  '    webhook_env:',
  '      - DISCORD_WEBHOOK_URL',
  'grounding:',
  '  index: .claude/docs/reference-index.md',
  '  docs:',
  '    - .claude/docs/llm-context.md',
  '    - .claude/docs/project-overview.md',
  '  surfaces:',
  '    - issues/.scripts/lifecycle.ts',
  '    - issues/config.yaml',
  'orchestrator:',
  '  enabled: true',
  '  drill:',
  '    enabled: false',
  '    window: 20',
  '    floor: 0.8',
  '  house_rules:',
  '    pre-existing-quality-failure: record-debt-and-proceed',
  '  rebuttal_rounds: auto',
  '  gates:',
  '    park_after_scaffold: operator',
  '    planning_synth: auto',
  '    implementation_synth: auto',
  '    merge: operator-release',
  '  prompts:',
  '    seed_import: "{skill} {target_path} slot {slot}"',
  '    planning_position: "{skill} {phase_folder}"',
  '  grammar:',
  '    claude:',
  '      invocation: "/{skill}"',
  '      clear_command: "/clear"',
  '      model_command: "/model {model}"',
  '      effort_command: "/effort {effort}"',
  '      model_flag: "--model"',
  '      effort_flag: "--effort"',
  '    pi:',
  '      invocation: "skill:{skill}"',
  '      clear_command: "/clear"',
  '      model_command: "/model {model}"',
  '      effort_command: "/effort {effort}"',
  '      model_flag: "--model"',
  '      effort_flag: "--thinking"',
  '  slots:',
  '    a:',
  '      runtime: claude',
  '    b:',
  '      runtime: pi',
  '  model_roles:',
  '    claude:',
  '      judge:',
  '        model: "claude-opus-5[1m]"',
  '      consultant:',
  '        model: "claude-opus-5[1m]"',
  '        effort: medium',
  '      implementer:',
  '        model: "claude-opus-5[1m]"',
  '    pi:',
  '      judge:',
  '        model: openai-codex/gpt-5.6-sol',
  '        effort: high',
  '      consultant:',
  '        model: openai-codex/gpt-5.6-sol',
  '        effort: medium',
  '      implementer:',
  '        model: openai-codex/gpt-5.6-luna',
  '        effort: max',
  '  issue_master_context_threshold: 150000',
  '  checkpoint_context_threshold:',
  '    claude: 120000',
  '  context_ceiling:',
  '    claude: 150000',
  '    pi: 150000',
  '  context_policy: per-phase',
  '  c_fix_loop_cap: 3',
  '  board_push:',
  '    threshold: 6',
  '    age_floor_minutes: 45',
  '    phase_weight: 3',
  '    next_step_weight: 2',
  '    slot_weight: 1',
  '    queue_weight: 1',
  ''
].join('\n');

export function createFixtureRepo(): { root: string; config: IssuesConfig; created: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-lifecycle-'));
  const created = '2026-05-31T08:17:17+02:00';
  const config = parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml');
  writeFixtureFile(root, 'issues/config.yaml', fixtureConfigYaml);
  writeFixtureFile(root, 'issues/open/sample/state.yaml', `slug: sample\nphase: I-ready\ncreated: '${created}'\n`);
  writeFixtureFile(
    root,
    'issues/open/series/state.yaml',
    `series: series\ncreated: '${created}'\nleaves:\n  sample: { phase: I-ready, created: '${created}' }\n  folder: { phase: P-draft, created: '${created}' }\n  marker: { phase: P-draft, created: '${created}' }\n`
  );
  writeFixtureFile(
    root,
    'issues/open/series/SERIES.md',
    [
      '# series - Series Index',
      '',
      '| Order | Mode | Leaf   | File                         |',
      '|-------|------|--------|------------------------------|',
      '| 01    | s    | sample | `01-sample/01s-sample.md` |',
      '| 02    | p    | folder | `02-folder/02p-folder/` |',
      '| 03    | p    | marker | `03-marker/03p-marker.md` |',
      ''
    ].join('\n')
  );
  writeFixtureFile(root, 'issues/open/series/01-sample/01s-sample.md', '# Sample\n');
  writeFixtureFile(root, 'issues/open/series/02-folder/02p-folder/planning/plan.md', '# Folder\n');
  writeFixtureFile(root, 'issues/open/series/03-marker/03p-marker.md', '# Marker\n');
  writeFixtureFile(root, 'issues/open/series/03-marker/pair.yaml', 'malformed: pair record is lifecycle-opaque\n');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  fs.appendFileSync(
    path.join(root, '.git', 'config'),
    '[user]\n\tname = Fixture\n\temail = fixture@example.com\n',
    'utf8'
  );
  execGit(root, ['add', '.']);
  execGit(root, ['commit', '-m', 'fixture'], {
    ...process.env,
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.com',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.com',
    GIT_AUTHOR_DATE: created,
    GIT_COMMITTER_DATE: created
  });
  return { root, config, created };
}

export type FixtureRepo = ReturnType<typeof createFixtureRepo>;

export type FixtureRepoFactory = () => FixtureRepo;

export function createFixtureRepoFactory(): FixtureRepoFactory {
  const template = createFixtureRepo();
  return () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issues-lifecycle-'));
    fs.cpSync(template.root, root, { recursive: true });
    return { root, config: template.config, created: template.created };
  };
}

// One template per process, cloned per case. Building a fixture runs three Git subprocesses and was
// measured at 227.9 ms against 40.2 ms for a clone plus 243 ms once for the template, and lifecycle.ts
// runs every suite that calls this in a single process. A self-test whose subject is repository
// construction calls createFixtureRepo directly instead, so it keeps exercising the thing it claims.
let sharedFixtureFactory: FixtureRepoFactory | undefined;

export function clonedFixtureRepo(): FixtureRepo {
  sharedFixtureFactory ??= createFixtureRepoFactory();
  return sharedFixtureFactory();
}

export function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(
      error instanceof Error && error.message.includes(expectedMessage),
      `Expected throw containing ${expectedMessage}`
    );
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

export function assertThrowsContaining(callback: () => void, expectedMessages: readonly string[]): void {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error, 'Expected an Error');
    for (const expectedMessage of expectedMessages) {
      assert(error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    }
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessages.join(', ')}`);
}

export interface RunStatusRecordSuccessorErrorAssertion {
  target: string;
  phase: IssuePhase;
  current_token: RunStatusCurrentToken;
  record_key: RunStatusRecordKey;
  record_value: RunStatusRecordValue;
  requested_next_step: RunStatusToken;
  slot?: RunStatusSlot;
  allowed_next_steps?: readonly RunStatusToken[];
  canonical_next_step?: RunStatusToken;
}

export function assertRunStatusRecordSuccessorError(
  callback: () => void,
  expected: RunStatusRecordSuccessorErrorAssertion
): void {
  const prefix = 'Illegal run-status record successor ';
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.startsWith(prefix), `Expected throw starting with ${prefix}`);
    const actual = JSON.parse(error.message.slice(prefix.length)) as RunStatusRecordSuccessorErrorAssertion;
    assert(actual.target === expected.target, `Expected successor error target ${expected.target}`);
    assert(actual.phase === expected.phase, `Expected successor error phase ${expected.phase}`);
    assert(
      actual.current_token === expected.current_token,
      `Expected successor error current token ${expected.current_token}`
    );
    assert(actual.record_key === expected.record_key, `Expected successor error record key ${expected.record_key}`);
    assert(
      actual.record_value === expected.record_value,
      `Expected successor error record value ${expected.record_value}`
    );
    assert(
      actual.requested_next_step === expected.requested_next_step,
      `Expected successor error requested next step ${expected.requested_next_step}`
    );
    assert(actual.slot === expected.slot, `Expected successor error slot ${expected.slot ?? 'undefined'}`);
    assert(
      JSON.stringify(actual.allowed_next_steps) === JSON.stringify(expected.allowed_next_steps),
      `Expected successor error allowed next steps ${JSON.stringify(expected.allowed_next_steps)}`
    );
    assert(
      actual.canonical_next_step === expected.canonical_next_step,
      `Expected successor error canonical next step ${expected.canonical_next_step ?? 'undefined'}`
    );
    return;
  }
  throw new Error(`Expected throw starting with ${prefix}`);
}

export function runIssueParsingCoreSelfTests(): void {
  const parsed = parseIssueRootName('D-merge-01p-foo');
  assert(
    parsed !== null && parsed.state === 'D-merge' && parsed.slug === '01p-foo',
    'expected D-merge prefix stripped to marker slug'
  );
  assert(parseIssueRootName('pr-blueprint-phasing') === null, 'expected non-prefixed name to parse to null');
  const parsedMarkdown = parseIssueRootName('P-draft-02s-read-cutover.md');
  assert(
    parsedMarkdown !== null && parsedMarkdown.slug === '02s-read-cutover',
    'expected .md suffix stripped before parsing'
  );
  assert(isAllowedTransition('P-draft', 'P-synth'), 'expected P-draft to advance to P-synth');
  assert(isAllowedTransition('C-ready', 'C-fix'), 'expected C-ready repair transition to C-fix');
  assert(isAllowedTransition('C-fix', 'C-ready'), 'expected C-fix to return to C-ready');
  assert(isAllowedTransition('C-fix', 'D-merge'), 'expected C-fix to advance to D-merge on approval');
  assert(isAllowedTransition('C-ready', 'D-merge'), 'expected C-ready to stay mergeable');
  assert(!isAllowedTransition('P-draft', 'I-ready'), 'expected P-draft to reject skipped transition');
  assert(!isAllowedTransition('I-ready', 'D-merge'), 'expected I-ready to reject skipped merge');
  assert(isAllowedTransition('D-merge', 'C-fix'), 'expected a merge-blocked target to route back to C-fix');
  assert(!isAllowedTransition('D-merge', 'C-ready'), 'expected D-merge to reject any route-back except C-fix');
  const config = parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml');
  assert(
    branchForSlug('state-foundation', config) === 'worktree-state-foundation',
    'expected branch derivation from slug'
  );
}
