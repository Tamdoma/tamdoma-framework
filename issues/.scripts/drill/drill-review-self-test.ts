#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  artifactTargetKey,
  listActivePairTargets,
  parseIssueState,
  readConfig,
  readRunStatus,
  type IssuesOrchestrator,
  type VersionedRunStatus
} from '../lifecycle';
import { runCliCore } from '../lifecycle/cli/cli-core';
import { actionTelemetryPaths } from '../pair-orchestrator/action-telemetry-store';
import { memoryLockEffects, type MemoryLockStore } from '../pair-orchestrator/adoption-self-test';
import { REQUIRED_SKILLS } from '../pair-orchestrator/adoption-lock-policy';
import { claudeTranscriptFixture } from '../pair-orchestrator/pair-binding-self-test';
import type { HerdrConnector, HostEffects } from '../pair-orchestrator/connector-contract';
import { createOperationalState } from '../pair-orchestrator/reconciliation-scheduler';
import { runPairBindWithConnector } from '../pair-orchestrator/pair-binding';
import { runIteration } from '../pair-orchestrator/reconciliation-contract';
import { createTestConnector } from '../pair-orchestrator/test-harness';
import type {
  AgentStatus,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from '../pair-orchestrator/command-boundaries';
import { templateConfig } from '../pair-orchestrator/self-test-fixtures';
import type { CommandResult } from '../pair-orchestrator/diagnostics-rendering';
import type { PairPane } from '../pair-orchestrator/pair-discovery';
import type { StartedDelivery, SubmittedPrompt } from '../pair-orchestrator/postcondition-policy';
import { normalizedPromptHead } from '../pair-orchestrator/prompt-templates';
import { piTranscriptFixture } from '../pair-orchestrator/historical-bootstrap-fixtures';
import { PACKET_CLUE_PATTERN } from './drill';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function dispatchConfig(): IssuesOrchestrator {
  const base = templateConfig();
  return {
    ...base,
    drill: { enabled: true, window: 20, floor: 0.8 },
    model_routing: 'all',
    model_roles: {
      claude: {
        judge: { model: 'fixture-claude-judge', effort: 'high' },
        consultant: { model: 'fixture-claude-consultant', effort: 'medium' },
        implementer: { model: 'fixture-claude-implementer', effort: 'medium' }
      },
      pi: {
        judge: { model: 'fixture-pi-judge', effort: 'high' },
        consultant: { model: 'fixture-pi-consultant', effort: 'medium' },
        implementer: { model: 'fixture-pi-implementer', effort: 'medium' }
      }
    },
    grammar: {
      claude: {
        invocation: '/{skill}',
        clear_command: '/clear',
        model_command: '/model {model}',
        effort_command: '/effort {effort}'
      },
      pi: {
        invocation: '/{skill}',
        clear_command: '/clear',
        model_command: '/model {model}',
        effort_command: '/effort {effort}'
      }
    }
  };
}

interface RealReviewFixture {
  root: string;
  slug: string;
  status: () => VersionedRunStatus;
  prompts: string[];
  enroll(): Promise<void>;
  dispatch(): Promise<void>;
}

const REVIEW_FIXTURES = new Map<string, RealReviewFixture>();

function canonicalReview(slot: 'a' | 'b'): string {
  const reference = slot === 'a' ? 'src/feature.ts:1' : 'src/not-feature.ts:1';
  return `
## Review Addendum
### Review - ${slot.toUpperCase()}
#### Fix Checklist
- [x] \`${reference}\` is covered by this review.
`;
}

function reviewPairPanes(
  root: string,
  slug: string
): {
  panes: readonly PaneListEntry[];
  layout: PaneLayoutObservation;
  snapshot: SessionSnapshot;
} {
  const tabId = `${slug}-tab`;
  const workspaceId = 'fixture';
  const panes: readonly PaneListEntry[] = (['a', 'b'] as const).map((slot) => ({
    paneId: `${slug}-pane-${slot}`,
    tabId,
    workspaceId,
    cwd: root,
    runtime: slot === 'a' ? 'claude' : 'pi',
    sessionId: `${slug}-${slot}`,
    status: 'idle' as const
  }));
  const layout: PaneLayoutObservation = {
    tabId,
    workspaceId,
    panes: panes.map((pane, index) => ({
      paneId: pane.paneId,
      rect: { x: index * 50, y: 0, width: 50, height: 30 }
    }))
  };
  const snapshot: SessionSnapshot = {
    id: `${slug}-snapshot`,
    agents: panes.map((pane, index) => ({
      agent: pane.runtime ?? 'fixture',
      sessionId: pane.sessionId ?? `${slug}-${index}`,
      status: pane.status,
      cwd: pane.cwd,
      paneId: pane.paneId,
      tabId: pane.tabId,
      workspaceId: pane.workspaceId,
      revision: index + 1,
      stateChangeSeq: index + 1
    })),
    layouts: [layout],
    tabs: [{ tabId, workspaceId, label: slug }],
    paneIds: panes.map((pane) => pane.paneId),
    protocol: 17,
    version: 'fixture-version'
  };
  return { panes, layout, snapshot };
}

interface ReviewEffectRequest {
  root: string;
  config: IssuesOrchestrator;
  store: MemoryLockStore;
  pairPath: string;
  issueRoot: string;
}

function reviewFixtureEffects(request: ReviewEffectRequest): HostEffects {
  const { root, config, store, pairPath, issueRoot } = request;
  const base = memoryLockEffects(root, 901, store, 'fixture');
  const runRoot = path.join(root, readConfig(root).issues_root, 'run');
  const actual = (filePath: string): boolean => {
    const resolved = path.resolve(filePath);
    return (
      resolved === path.resolve(pairPath) ||
      resolved.startsWith(`${path.resolve(issueRoot)}${path.sep}`) ||
      resolved.startsWith(`${path.resolve(runRoot)}${path.sep}`)
    );
  };
  const execute = (request: Parameters<HostEffects['execute']>[0]): Promise<CommandResult> => {
    if (request.command === 'git') {
      return Promise.resolve({
        exitStatus: 0,
        stdout: runExecFileSync('git', request.args, { cwd: request.cwd, encoding: 'utf8' }),
        stderr: ''
      });
    }
    if (request.command !== 'bun') throw new Error(`Unexpected review fixture command ${request.command}`);
    const output: string[] = [];
    const exitStatus = runCliCore(request.args.slice(1), root, (message) => output.push(message));
    return Promise.resolve({ exitStatus, stdout: output.join('\n'), stderr: '' });
  };
  return {
    ...base,
    execute,
    readOrchestratorConfig: (): Promise<IssuesOrchestrator> => Promise.resolve(config),
    resolveContextWindow: (): Promise<number> => Promise.resolve(150_000),
    findTranscript: (runtime: 'claude' | 'pi', sessionId: string) =>
      Promise.resolve({
        sourcePath: `${sessionId}.jsonl`,
        raw:
          runtime === 'claude'
            ? claudeTranscriptFixture(sessionId, { model: 'fixture-claude-consultant' })
            : piTranscriptFixture(sessionId, { model: 'fixture-pi-implementer' })
      }),
    readText: (filePath: string): Promise<string> =>
      actual(filePath) ? fs.promises.readFile(filePath, 'utf8') : base.readText(filePath),
    fileExists: (filePath: string): Promise<boolean> =>
      actual(filePath) ? Promise.resolve(fs.existsSync(filePath)) : base.fileExists(filePath),
    writeTextAtomic: (filePath: string, content: string): Promise<void> => {
      if (!actual(filePath)) return base.writeTextAtomic(filePath, content);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content, 'utf8');
      return Promise.resolve();
    },
    appendText: (filePath: string, content: string): Promise<void> => {
      if (!actual(filePath)) return base.appendText(filePath, content);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.appendFileSync(filePath, content, 'utf8');
      return Promise.resolve();
    },
    createTextExclusive: (filePath: string, content: string): Promise<boolean> => {
      if (!actual(filePath)) return base.createTextExclusive(filePath, content);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      if (fs.existsSync(filePath)) return Promise.resolve(false);
      fs.writeFileSync(filePath, content, { encoding: 'utf8', flag: 'wx' });
      return Promise.resolve(true);
    },
    removeFile: (filePath: string): Promise<void> => {
      if (!actual(filePath)) return base.removeFile(filePath);
      fs.rmSync(filePath, { force: true });

      return Promise.resolve();
    }
  };
}

interface ReviewConnectorRequest {
  root: string;
  slug: string;
  issueRoot: string;
  panes: readonly PaneListEntry[];
  layout: PaneLayoutObservation;
  snapshot: SessionSnapshot;
  prompts: string[];
}

function reviewFixtureConnector(request: ReviewConnectorRequest): HerdrConnector {
  const { root, slug, issueRoot, panes, layout, snapshot, prompts } = request;
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> => Promise.resolve(snapshot),
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve(panes),
    layout: (): Promise<PaneLayoutObservation> => Promise.resolve(layout),
    readPane: (): Promise<string> => Promise.resolve('────────────────────\n❯\n────────────────────\n'),
    sendText: (): Promise<void> => Promise.resolve(),
    sendKeys: (): Promise<void> => Promise.resolve(),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve('idle'),
    submitPrompt: (pane: PairPane, text: string) => {
      const promptHead = normalizedPromptHead(text);
      const reviewPrompt = promptHead.startsWith('/check-issue ');
      if (reviewPrompt) {
        prompts.push(text);
        assert(!PACKET_CLUE_PATTERN.test(text), `review packet leaked a drill clue: ${text}`);
        fs.appendFileSync(path.join(issueRoot, 'implementation', 'plan.md'), canonicalReview(pane.slot), 'utf8');
        const exitStatus = runCliCore(
          ['status-verdict', 'issue', slug, pane.slot, 'merge-ready'],
          root,
          (): void => undefined
        );
        assert(exitStatus === 0, `status-verdict failed for slot ${pane.slot}`);
      }
      const submission: SubmittedPrompt = {
        pane,
        text,
        promptHead: normalizedPromptHead(text),
        transcriptBaseline: undefined,
        channel: 'agent-prompt'
      };
      return Promise.resolve({ kind: 'delivered-pending-start' as const, submission });
    },
    observeStart: (pending): Promise<{ kind: 'started'; started: StartedDelivery }> =>
      Promise.resolve({
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      }),
    observeEnd: (
      started
    ): Promise<{
      kind: 'ended';
      ended: { started: StartedDelivery; settledStatus: AgentStatus; endEvidence: { kind: 'working-settled' } };
    }> =>
      Promise.resolve({
        kind: 'ended',
        ended: { started, settledStatus: 'idle', endEvidence: { kind: 'working-settled' } }
      }),
    notify: (): Promise<void> => Promise.resolve()
  });
}

function reviewFixtureKey(root: string, slug: string): string {
  return `${path.resolve(root)}\0${slug}`;
}

function initializeReviewStore(root: string, store: MemoryLockStore): void {
  for (const slot of ['a', 'b'] as const) {
    const runtime = slot === 'a' ? 'claude' : 'pi';
    const skillsRoot =
      runtime === 'claude' ? path.join(root, '.claude', 'skills') : path.join(root, '.pi', 'agent', 'skills');
    for (const skill of REQUIRED_SKILLS[slot]) store.files.set(path.join(skillsRoot, skill, 'SKILL.md'), '# fixture\n');
    store.files.set(path.join(root, runtime === 'claude' ? '.claude' : '.pi', 'slot-default'), slot);
  }
}

function createRealReviewFixture(root: string, slug: string): RealReviewFixture {
  const config = dispatchConfig();
  const issueRoot = path.join(root, activeIssuesRoot(readConfig(root)), slug);
  const pairPath = path.join(issueRoot, 'pair.yaml');
  const store: MemoryLockStore = { directories: new Set(), files: new Map(), processStartedAt: new Map() };
  const { panes, layout, snapshot } = reviewPairPanes(root, slug);
  initializeReviewStore(root, store);
  const effects = reviewFixtureEffects({ root, config, store, pairPath, issueRoot });
  const prompts: string[] = [];
  const connector = reviewFixtureConnector({ root, slug, issueRoot, panes, layout, snapshot, prompts });
  const operational = createOperationalState();
  let observed: VersionedRunStatus | undefined;
  return {
    root,
    slug,
    status: (): VersionedRunStatus => {
      if (observed === undefined) throw new Error(`Review status has not been observed for ${slug}`);
      return observed;
    },
    prompts,
    enroll: async (): Promise<void> => {
      const bound = await runPairBindWithConnector(
        { paneId: panes[0].paneId, expectedTarget: slug },
        connector,
        effects,
        operational
      );
      assert(fs.existsSync(bound.pairPath), 'expected real pair binding to create pair.yaml');
      const active = listActivePairTargets(root);
      assert(
        active.some(
          (target) =>
            target.target === 'issue' &&
            target.slug === slug &&
            target.pairFilePath === path.relative(root, pairPath).replace(/\\/g, '/')
        ),
        'expected listActivePairTargets to discover the bound drill target after runDrill enrollment'
      );
    },
    dispatch: async (): Promise<void> => {
      assert(fs.existsSync(pairPath), 'expected runDrill to leave an enrolled pair.yaml');
      // The check is serialized (O2/D9): inspector 1 dispatches on the first iteration and inspector
      // 2 on the next, after inspector 1's verdict is on record.
      for (const seat of ['inspector 1', 'inspector 2']) {
        const iteration = await runIteration({
          config,
          options: { execRoot: root, workspaceId: 'fixture', once: true, pauseFilePath: 'pause.flag' },
          connector,
          effects,
          operational,
          snapshot
        });
        assert(iteration === 'progress', `expected real driver dispatch progress for ${seat}, got ${iteration}`);
      }
      const statusRead = readRunStatus(root, slug);
      assert(
        'statusState' in statusRead && statusRead.statusState === 'present',
        'expected real driver status after review'
      );
      observed = statusRead.status;
      assert(
        observed.merge_verdicts?.a === 'merge-ready' && observed.merge_verdicts?.b === 'merge-ready',
        'expected both real status-verdict commands to record merge-ready'
      );
      assert(observed.next_step === 'check.review', 'expected drill verdicts to retain check.review');
      const statePath = path.join(issueRoot, 'state.yaml');
      const state = parseIssueState(fs.readFileSync(statePath, 'utf8'), statePath);
      assert(state.phase === 'C-ready', 'expected drill verdicts to retain C-ready');
      assert(
        !fs.existsSync(path.join(root, 'issues', 'run', 'merge.park')),
        'expected drill verdicts not to create merge.park'
      );
      assert(
        !fs.existsSync(path.join(root, 'issues', 'run', 'aggregate-ledger.yaml')),
        'expected drill verdicts not to create aggregate ledger'
      );
    }
  };
}

export function fixtureDrillEnrollment(
  root: string
): (request: { controlRoot: string; slug: string; targetKey: string }) => Promise<void> {
  return async (request): Promise<void> => {
    const fixture = createRealReviewFixture(root, request.slug);
    REVIEW_FIXTURES.set(reviewFixtureKey(root, request.slug), fixture);
    await fixture.enroll();
  };
}

export async function runReviewDispatch(root: string, slug: string, worktreePath: string): Promise<VersionedRunStatus> {
  assert(fs.existsSync(worktreePath), `expected review worktree ${worktreePath}`);
  const fixture = REVIEW_FIXTURES.get(reviewFixtureKey(root, slug));
  assert(fixture !== undefined, `expected runDrill enrollment fixture for ${slug}`);
  await fixture.dispatch();
  const targetKey = artifactTargetKey({ target: 'issue', slug });
  const telemetry = actionTelemetryPaths(root);
  fs.mkdirSync(telemetry.directory, { recursive: true });
  const records = fs.existsSync(telemetry.current)
    ? fs
        .readFileSync(telemetry.current, 'utf8')
        .trim()
        .split(/\r?\n/)
        .filter((line) => line.length > 0)
    : [];
  const targetRecords = records.filter((line) => line.includes(targetKey));
  assert(targetRecords.length >= 2, 'expected real dispatch telemetry for both seats');
  assert(fixture.prompts.length === 2, 'expected ordinary driver dispatch for both inspectors');
  return fixture.status();
}
