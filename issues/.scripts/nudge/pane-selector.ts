import * as path from 'node:path';
import { parseSnapshotEnvelope, type AgentStatus, type SessionSnapshot, type SnapshotTab } from '../pair-orchestrator';
import { CommandExecutionError, command, type HostEffects } from './pane-host';

export const WATCHER_TAB_LABEL = 'orch';
export const WATCHER_WINDOW_LINES = 200;
const WATCHER_SOURCE = 'recent-unwrapped';
const WATCHER_FORMAT = 'text';
const PI_TRANSCRIPT_ROOT = ['.pi', 'agent', 'sessions'] as const;
const BENCH_DETAIL = 'missing pi transcript';
const BENCH_PREFIX = 'Pair benched: ';

export const RECOVERY_PHRASE = 'Reply with READY only.';
export const OPERATOR_USAGE = 'Usage: nudge [<pane-id> | -h | --help]';

type PaneStatus = AgentStatus | 'absent';

type TabRef = { kind: 'label'; label: string } | { kind: 'relation-error'; reason: string };

interface LiveAgent {
  paneId: string;
  agent: string;
  sessionId: string;
  status: AgentStatus;
  tab: TabRef;
}

interface PiPane {
  paneId: string;
  sessionId: string;
  status: AgentStatus;
  tab: TabRef;
}

interface PaneAssessment {
  paneId: string;
  status: PaneStatus;
  tab: TabRef;
  accepted: boolean;
  reasons: readonly string[];
}

interface RefusalReport {
  mode: 'automatic' | 'explicit';
  summary: string;
  observedAt: string;
  panes: readonly PaneAssessment[];
}

interface RefusalDetails {
  panes: readonly PaneAssessment[];
  observedAt?: string;
}

export interface ExplicitRunInput {
  effects: HostEffects;
  execRoot: string;
  snapshot: SessionSnapshot;
  workspaceId: string;
  paneId: string;
}

interface SelectionSuccess {
  kind: 'selected';
  paneId: string;
}

interface SelectionRefusal {
  kind: 'refused';
  report: RefusalReport;
}

interface AutomaticSelectionInputs {
  panes: readonly PiPane[];
  watcher: WatcherEvidence;
  transcripts: TranscriptIndex;
  observedAt: string;
}

interface TranscriptWalkState {
  root: string;
  sessionIds: ReadonlySet<string>;
  matches: Map<string, string[]>;
}

type SelectionOutcome = SelectionSuccess | SelectionRefusal;

type CliMode =
  | { kind: 'automatic' }
  | { kind: 'explicit'; paneId: string }
  | { kind: 'help' }
  | { kind: 'self-test' }
  | { kind: 'usage-error'; message: string };

type WatcherEvidence = { kind: 'ready'; lines: readonly string[] } | { kind: 'error'; message: string };

type TranscriptIndex =
  | { kind: 'indexed'; root: string; matches: ReadonlyMap<string, readonly string[]> }
  | { kind: 'root-missing'; root: string }
  | { kind: 'scan-error'; root: string; message: string };

type TranscriptState =
  | { kind: 'absent' }
  | { kind: 'present'; path: string }
  | { kind: 'duplicate'; paths: readonly string[] }
  | { kind: 'root-missing'; root: string }
  | { kind: 'unreadable'; root: string; message: string };

type ReasonDecision = { kind: 'accept'; reason: string } | { kind: 'reject'; reason: string };

export class RefusalError extends Error {
  readonly report: RefusalReport;

  constructor(report: RefusalReport) {
    super(report.summary);
    this.name = 'RefusalError';
    this.report = report;
  }
}

export function parseCliMode(argv: readonly string[]): CliMode {
  if (argv.length === 0) return { kind: 'automatic' };
  if (argv.length === 1 && (argv[0] === '-h' || argv[0] === '--help')) return { kind: 'help' };
  if (argv.length === 1 && argv[0] === '--self-test') return { kind: 'self-test' };
  if (argv.length === 1 && argv[0].startsWith('-')) {
    return { kind: 'usage-error', message: OPERATOR_USAGE };
  }
  if (argv.length === 1) return { kind: 'explicit', paneId: argv[0] };
  return { kind: 'usage-error', message: OPERATOR_USAGE };
}

export async function acquireSnapshot(effects: HostEffects, execRoot: string): Promise<SessionSnapshot> {
  const result = await effects.execute(command(['api', 'snapshot'], execRoot));
  return parseSnapshotEnvelope(result.stdout);
}

function indexTabs(snapshot: SessionSnapshot, workspaceId: string): ReadonlyMap<string, SnapshotTab> {
  return new Map(snapshot.tabs.filter((tab) => tab.workspaceId === workspaceId).map((tab) => [tab.tabId, tab]));
}

function resolveTabRef(tabs: ReadonlyMap<string, SnapshotTab>, tabId: string): TabRef {
  const tab = tabs.get(tabId);
  if (tab === undefined) return { kind: 'relation-error', reason: `missing tab entry for ${tabId}` };
  if (tab.label.length === 0 || tab.label !== tab.label.trim()) {
    return { kind: 'relation-error', reason: `unclean tab label for ${tabId}` };
  }
  return { kind: 'label', label: tab.label };
}

export function buildLiveAgents(snapshot: SessionSnapshot, workspaceId: string): readonly LiveAgent[] {
  const tabs = indexTabs(snapshot, workspaceId);
  return snapshot.agents
    .filter((agent) => agent.workspaceId === workspaceId)
    .map((agent) => ({
      paneId: agent.paneId,
      agent: agent.agent,
      sessionId: agent.sessionId,
      status: agent.status,
      tab: resolveTabRef(tabs, agent.tabId)
    }));
}

export function listPiPanes(agents: readonly LiveAgent[]): readonly PiPane[] {
  return agents
    .filter((agent) => agent.agent === 'pi')
    .map((agent) => ({
      paneId: agent.paneId,
      sessionId: agent.sessionId,
      status: agent.status,
      tab: agent.tab
    }));
}

function watcherPaneSelection(snapshot: SessionSnapshot, workspaceId: string): SelectionOutcome {
  const watcherTabs = snapshot.tabs.filter((tab) => tab.workspaceId === workspaceId && tab.label === WATCHER_TAB_LABEL);
  if (watcherTabs.length !== 1) {
    return refusal(
      'automatic',
      `Automatic selection requires exactly one ${WATCHER_TAB_LABEL} tab, got ${watcherTabs.length}`,
      { panes: [] }
    );
  }
  const layouts = snapshot.layouts.filter(
    (layout) => layout.workspaceId === workspaceId && layout.tabId === watcherTabs[0].tabId
  );
  if (layouts.length !== 1) {
    return refusal(
      'automatic',
      `Automatic selection requires exactly one layout entry for ${WATCHER_TAB_LABEL}, got ${layouts.length}`,
      { panes: [] }
    );
  }
  if (layouts[0].panes.length !== 1) {
    return refusal(
      'automatic',
      `Automatic selection requires exactly one watcher layout pane in ${WATCHER_TAB_LABEL}, got ${layouts[0].panes.length}`,
      { panes: [] }
    );
  }
  return { kind: 'selected', paneId: layouts[0].panes[0].paneId };
}

export async function readWatcherEvidence(
  effects: HostEffects,
  execRoot: string,
  snapshot: SessionSnapshot,
  workspaceId: string
): Promise<WatcherEvidence> {
  const watcher = watcherPaneSelection(snapshot, workspaceId);
  if (watcher.kind === 'refused') return { kind: 'error', message: watcher.report.summary };
  const request = command(
    [
      'pane',
      'read',
      watcher.paneId,
      '--lines',
      String(WATCHER_WINDOW_LINES),
      '--source',
      WATCHER_SOURCE,
      '--format',
      WATCHER_FORMAT
    ],
    execRoot
  );
  try {
    const result = await effects.execute(request);
    return { kind: 'ready', lines: normalizeWatcherLines(result.stdout) };
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    return { kind: 'error', message: `Watcher pane read failed: ${error.message}` };
  }
}

function stripAnsi(text: string): string {
  const escape = String.fromCharCode(27);
  const bell = String.fromCharCode(7);
  return text
    .replace(new RegExp(`${escape}\\[[0-?]*[ -/]*[@-~]`, 'g'), '')
    .replace(new RegExp(`${escape}\\][^${bell}]*(?:${bell}|${escape}\\\\)`, 'g'), '')
    .replace(/\r/g, '');
}

function normalizeWatcherLines(raw: string): readonly string[] {
  return stripAnsi(raw)
    .split('\n')
    .map((line) => line.trimEnd());
}

function hasBenchEvidence(lines: readonly string[], label: string): boolean {
  const fragment = `${BENCH_PREFIX}${label} - transcript-model:`;
  return lines.some((line) => line.includes(fragment) && line.includes(BENCH_DETAIL));
}

export function transcriptRoot(homeDirectory: string): string {
  return path.join(homeDirectory, ...PI_TRANSCRIPT_ROOT);
}

export async function indexPiTranscripts(
  effects: HostEffects,
  sessionIds: readonly string[]
): Promise<TranscriptIndex> {
  const root = transcriptRoot(effects.homeDirectory);
  try {
    if (!(await effects.pathExists(root))) return { kind: 'root-missing', root };
    const matches = new Map(sessionIds.map((sessionId) => [sessionId, [] as string[]]));
    await walkTranscriptTree(effects, { root, sessionIds: new Set(sessionIds), matches });
    return { kind: 'indexed', root, matches };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { kind: 'scan-error', root, message: error.message };
  }
}

async function walkTranscriptTree(effects: HostEffects, state: TranscriptWalkState): Promise<void> {
  const stack = [state.root];
  while (stack.length > 0) {
    const directory = stack.pop() as string;
    const entries = await effects.listDirectory(directory);
    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);
      if (entry.kind === 'directory') stack.push(entryPath);
      if (entry.kind === 'file') recordTranscriptMatch(entryPath, state.sessionIds, state.matches);
    }
  }
}

function recordTranscriptMatch(
  filePath: string,
  sessionIds: ReadonlySet<string>,
  matches: Map<string, string[]>
): void {
  const base = path.basename(filePath);
  if (!base.endsWith('.jsonl')) return;
  for (const sessionId of sessionIds) {
    if (!base.endsWith(`_${sessionId}.jsonl`)) continue;
    const current = matches.get(sessionId) ?? [];
    matches.set(sessionId, [...current, filePath]);
  }
}

export function transcriptState(index: TranscriptIndex, sessionId: string): TranscriptState {
  if (index.kind === 'root-missing') return { kind: 'root-missing', root: index.root };
  if (index.kind === 'scan-error') return { kind: 'unreadable', root: index.root, message: index.message };
  const paths = index.matches.get(sessionId) ?? [];
  if (paths.length === 0) return { kind: 'absent' };
  if (paths.length === 1) return { kind: 'present', path: paths[0] };
  return { kind: 'duplicate', paths };
}

function watcherDecision(pane: PiPane, watcher: WatcherEvidence): ReasonDecision {
  if (watcher.kind === 'error') return { kind: 'reject', reason: watcher.message };
  if (pane.tab.kind === 'relation-error') return { kind: 'reject', reason: pane.tab.reason };
  return hasBenchEvidence(watcher.lines, pane.tab.label)
    ? { kind: 'accept', reason: `watcher bench matched ${JSON.stringify(pane.tab.label)}` }
    : { kind: 'reject', reason: `watcher bench missing for ${JSON.stringify(pane.tab.label)}` };
}

function transcriptDecision(pane: PiPane, transcripts: TranscriptIndex): ReasonDecision {
  const state = transcriptState(transcripts, pane.sessionId);
  if (state.kind === 'absent') return { kind: 'accept', reason: `transcript absent for session ${pane.sessionId}` };
  if (state.kind === 'present') return { kind: 'reject', reason: `transcript already exists at ${state.path}` };
  if (state.kind === 'duplicate') {
    return {
      kind: 'reject',
      reason: `expected at most one pi transcript for session ${pane.sessionId}, got ${state.paths.length}`
    };
  }
  if (state.kind === 'unreadable')
    return { kind: 'reject', reason: `pi transcript evidence unreadable at ${state.root}: ${state.message}` };
  return { kind: 'reject', reason: `pi transcript root is missing at ${state.root}` };
}

function automaticAssessment(pane: PiPane, watcher: WatcherEvidence, transcripts: TranscriptIndex): PaneAssessment {
  const accepted: string[] = [];
  const rejected: string[] = [];
  if (pane.status === 'idle') accepted.push('status is idle');
  else rejected.push(`status is ${pane.status}, need idle`);
  collectReason(watcherDecision(pane, watcher), accepted, rejected);
  collectReason(transcriptDecision(pane, transcripts), accepted, rejected);
  return {
    paneId: pane.paneId,
    status: pane.status,
    tab: pane.tab,
    accepted: rejected.length === 0,
    reasons: rejected.length === 0 ? accepted : rejected
  };
}

function collectReason(decision: ReasonDecision, accepted: string[], rejected: string[]): void {
  if (decision.kind === 'accept') accepted.push(decision.reason);
  else rejected.push(decision.reason);
}

export function automaticSelection(input: AutomaticSelectionInputs): SelectionOutcome {
  const assessments = input.panes.map((pane) => automaticAssessment(pane, input.watcher, input.transcripts));
  const accepted = assessments.filter((pane) => pane.accepted);
  if (accepted.length === 1) return { kind: 'selected', paneId: accepted[0].paneId };
  const summary = automaticSummary(input, accepted);
  return refusal('automatic', summary, { panes: assessments, observedAt: input.observedAt });
}

function automaticSummary(input: AutomaticSelectionInputs, accepted: readonly PaneAssessment[]): string {
  if (input.panes.length === 0) return 'Automatic selection refused: snapshot has no live pi panes.';
  if (input.watcher.kind === 'error') return `Automatic selection refused: ${input.watcher.message}`;
  if (input.transcripts.kind === 'root-missing')
    return `Automatic selection refused: pi transcript root is missing at ${input.transcripts.root}`;
  if (input.transcripts.kind === 'scan-error')
    return `Automatic selection refused: pi transcript evidence unreadable at ${input.transcripts.root}: ${input.transcripts.message}`;
  if (accepted.length === 0)
    return 'Automatic selection refused: no live pi pane satisfied the watcher/idle/transcript gate.';
  return `Automatic selection refused: multiple panes satisfied the automatic gate (${accepted.map((pane) => pane.paneId).join(', ')}).`;
}

function requestedAssessment(agent: LiveAgent | null, paneId: string): PaneAssessment {
  if (agent === null) {
    return {
      paneId,
      status: 'absent',
      tab: { kind: 'relation-error', reason: `requested pane ${paneId} is not present in the snapshot` },
      accepted: false,
      reasons: [`requested pane ${paneId} is not present in the snapshot`]
    };
  }
  const rejected =
    agent.agent !== 'pi'
      ? [`agent runtime is ${agent.agent}, need pi`]
      : agent.status !== 'idle'
        ? [`status is ${agent.status}, need idle`]
        : [];
  return {
    paneId: agent.paneId,
    status: agent.status,
    tab: agent.tab,
    accepted: rejected.length === 0,
    reasons: rejected.length === 0 ? ['requested pane is an idle pi pane'] : rejected
  };
}

export function explicitSelection(
  agents: readonly LiveAgent[],
  requestedPaneId: string,
  observedAt: string
): SelectionOutcome {
  const requested = agents.find((agent) => agent.paneId === requestedPaneId) ?? null;
  const requestedPane = requestedAssessment(requested, requestedPaneId);
  if (requestedPane.accepted) return { kind: 'selected', paneId: requestedPaneId };
  const panes = [requestedPane, ...otherPiAssessments(agents, requestedPaneId)];
  return refusal('explicit', `Explicit selection refused for ${requestedPaneId}.`, { panes, observedAt });
}

function otherPiAssessments(agents: readonly LiveAgent[], requestedPaneId: string): readonly PaneAssessment[] {
  return listPiPanes(agents)
    .filter((pane) => pane.paneId !== requestedPaneId)
    .map((pane) => ({
      paneId: pane.paneId,
      status: pane.status,
      tab: pane.tab,
      accepted: false,
      reasons: [`not the requested pane ${requestedPaneId}`]
    }));
}

function refusal(mode: RefusalReport['mode'], summary: string, details: RefusalDetails): SelectionRefusal {
  return {
    kind: 'refused',
    report: { mode, summary, observedAt: details.observedAt ?? 'unknown-time', panes: details.panes }
  };
}

function tabField(tab: TabRef): string {
  return tab.kind === 'label' ? `tab=${tab.label}` : `tab=<${tab.reason}>`;
}

export function operatorGuidance(): readonly string[] {
  return [
    `Automatic nudge requires exactly one idle pi pane whose exact tab label has a "${BENCH_PREFIX}<label> - transcript-model:" line containing "${BENCH_DETAIL}" in the most recent ${WATCHER_WINDOW_LINES} unwrapped lines of watcher output, while its transcript is still absent.`,
    `The recovery phrase is ${JSON.stringify(RECOVERY_PHRASE)}; delivery verifies an empty prompt surface and uses agent prompt, while executable transport never uses pane run.`,
    'This is a temporary bridge until pi writes its transcript at session start.',
    'Use an explicit idle pi pane with: nudge <pane-id>'
  ];
}

export function renderRefusal(report: RefusalReport): string {
  const paneLines =
    report.panes.length === 0
      ? ['- no relevant panes to list']
      : report.panes.map((pane) =>
          [
            '-',
            `paneId=${pane.paneId}`,
            tabField(pane.tab),
            `status=${pane.status}`,
            `result=${pane.accepted ? 'accepted' : 'rejected'}`,
            `reasons=${pane.reasons.join('; ')}`
          ].join(' ')
        );
  return [`${report.summary} Observed at ${report.observedAt}.`, ...paneLines, ...operatorGuidance()].join('\n');
}
