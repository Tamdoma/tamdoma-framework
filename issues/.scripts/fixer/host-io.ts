import { renameAtomicSync } from '../atomic-rename';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { SessionSnapshot } from '../pair-orchestrator/command-boundaries';
import {
  runCommandWithRetry,
  structuredWarning,
  type WatchdogPaneSurface
} from '../issue-master/watchdog/watchdog-contract';
import type { ContextMetric } from '../issue-master-session-rotation';
import type { FixerConfig, FixerPaneRow } from './config-codec';
import type { FixerObservedCommit, FixerPaneObservation, FixerTurnStatus } from './cycle';
import { resolveFixerConfigPath, type FixerLockDependencies } from './run-paths';
import { parseFixerState, renderFixerState } from './state-codec';
import { FIXER_STATE_PROTOCOL, type FixerState } from './state-model';

const FIXER_CONFIG_ENV = 'FIXER_CONFIG_PATH';
const GIT_TIMEOUT_MS = 10_000;

function initialFixerState(config: FixerConfig): FixerState {
  return {
    protocol: FIXER_STATE_PROTOCOL,
    panes: config.panes.map((row) => ({
      paneId: row.paneId,
      lastRevision: null,
      pendingSettleConfirmation: false,
      compactRequestedAtInputTokens: null
    })),
    queuedNotification: null,
    handoffRequest: null,
    restartStage: { kind: 'idle' },
    unchangedStall: null,
    intakeFingerprint: null,
    intakeNotifiedAtMs: null,
    lastClearedSessionId: null
  };
}

export interface FixerIntakeObservation {
  readonly fingerprint: string | null;
  readonly handoffClear: boolean;
  readonly nextPath: string | null;
}

type FixerPendingEntry = {
  readonly arrival: string;
  readonly priority: 'normal' | 'urgent';
  readonly repoRelativePath: string;
};

function pendingSeed(fixerRoot: string, fileName: string): FixerPendingEntry | null {
  const match: RegExpExecArray | null = /^(urgent|normal)--(\d{8}T\d{9}Z)--.+\.md$/u.exec(fileName);
  if (match === null || match[1] === undefined || match[2] === undefined) return null;
  const text: string = fs.readFileSync(path.join(fixerRoot, fileName), 'utf8');
  if (/^## FIXER Status\r?\nwaiting$/mu.test(text)) return null;
  return {
    arrival: match[2],
    priority: match[1] === 'urgent' ? 'urgent' : 'normal',
    repoRelativePath: path.posix.join('issues', 'open', 'fixer', fileName)
  };
}

function pendingSeries(fixerRoot: string, directoryName: string): FixerPendingEntry | null {
  const match: RegExpExecArray | null = /^series--(\d{8}T\d{9}Z)--.+$/u.exec(directoryName);
  if (match === null || match[1] === undefined) return null;
  const seriesText: string = fs.readFileSync(path.join(fixerRoot, directoryName, 'SERIES.md'), 'utf8');
  if (/^## FIXER Status\r?\nwaiting$/mu.test(seriesText)) return null;
  const priorityMatch: RegExpExecArray | null = /^Priority: (urgent|normal)$/mu.exec(seriesText);
  if (priorityMatch === null || priorityMatch[1] === undefined)
    throw new Error(`Expected FIXER series priority in ${path.join(fixerRoot, directoryName, 'SERIES.md')}`);
  return {
    arrival: match[1],
    priority: priorityMatch[1] === 'urgent' ? 'urgent' : 'normal',
    repoRelativePath: path.posix.join('issues', 'open', 'fixer', directoryName)
  };
}

function comparePending(left: FixerPendingEntry, right: FixerPendingEntry): number {
  if (left.priority !== right.priority) return left.priority === 'urgent' ? -1 : 1;
  const arrivalOrder: number = left.arrival.localeCompare(right.arrival);
  return arrivalOrder === 0 ? left.repoRelativePath.localeCompare(right.repoRelativePath) : arrivalOrder;
}

export function observeFixerIntake(controlRoot: string, handoffPath: string): FixerIntakeObservation {
  const fixerRoot: string = path.join(controlRoot, 'issues', 'open', 'fixer');
  const handoffText: string = fs.readFileSync(path.join(controlRoot, handoffPath), 'utf8');
  const handoffClear: boolean = /^Active path: none$/mu.test(handoffText);
  if (!fs.existsSync(fixerRoot)) return { fingerprint: null, handoffClear, nextPath: null };
  const pending: readonly FixerPendingEntry[] = fs
    .readdirSync(fixerRoot, { withFileTypes: true })
    .flatMap((entry: fs.Dirent): readonly FixerPendingEntry[] => {
      const pendingEntry: FixerPendingEntry | null = entry.isFile()
        ? pendingSeed(fixerRoot, entry.name)
        : entry.isDirectory()
          ? pendingSeries(fixerRoot, entry.name)
          : null;
      return pendingEntry === null ? [] : [pendingEntry];
    })
    .sort(comparePending);
  const next: FixerPendingEntry | undefined = pending[0];
  return next === undefined
    ? { fingerprint: null, handoffClear, nextPath: null }
    : {
        fingerprint: createHash('sha256')
          .update(pending.map((entry: FixerPendingEntry): string => entry.repoRelativePath).join('\u0000'))
          .digest('hex'),
        handoffClear,
        nextPath: next.repoRelativePath
      };
}

export function fixerIntakeFingerprint(controlRoot: string): string | null {
  return observeFixerIntake(controlRoot, 'issues/continuity/FIXER-HANDOFF.md').fingerprint;
}

function statusFor(value: string): FixerTurnStatus {
  return value === 'blocked' || value === 'done' || value === 'idle' || value === 'working' ? value : 'unknown';
}

// The operator's restart rule is a context percentage, and the orchestrator's own statusline is the
// one source of that percentage no session registry can misattribute: herdr's pane-session mapping
// was observed drifting to another pane's claude session, which silently held the token threshold
// under the trigger forever. At or past the rule's percentage this returns the configured token
// threshold so the restart flow fires; below it, zero, leaving the sidecar reading in charge.
const ORCHESTRATOR_RESTART_AT_CONTEXT_PERCENT = 20;

// The pane read arrives with ANSI formatting, and the colored statusline puts SGR sequences between
// every segment — the percentage regex never matched through them, which silently held the restart
// trigger under threshold forever (observed live at 33%). CSI sequences end at the first final byte
// in 0x40-0x7e; a charCode scan avoids control characters in a regex.
const ESC_CODE = 27;

export function stripCsiSequences(text: string): string {
  const parts = text.split(String.fromCharCode(ESC_CODE));
  return parts
    .map((segment, index) => {
      if (index === 0) return segment;
      if (!segment.startsWith('[')) return segment;
      const chars = [...segment];
      const final = chars.findIndex((ch, at) => at > 0 && ch.charCodeAt(0) >= 0x40 && ch.charCodeAt(0) <= 0x7e);
      return final === -1 ? '' : chars.slice(final + 1).join('');
    })
    .join('');
}

export function statuslineTokens(paneText: string, restartAtInputTokens: number): number {
  const match = /CC\s*│\s*(\d+(?:\.\d+)?)%/.exec(stripCsiSequences(paneText));
  if (match === null) return 0;
  return Number(match[1]) >= ORCHESTRATOR_RESTART_AT_CONTEXT_PERCENT ? restartAtInputTokens : 0;
}

// The observation's identity must be the session whose sidecar supplied the token metric. Stamping
// herdr's agent id here while the registry resolved the metric session let the ghost guard compare
// the wrong id: right after a /clear herdr already names the successor while the freshest sidecar
// is still the cleared session's frozen over-threshold reading, and the restart re-fired into the
// fresh pane (observed live: 209880 quoted to a session seconds old).
export function snapshotObservation(request: {
  snapshot: SessionSnapshot;
  row: FixerPaneRow;
  sessionId: string | undefined;
  surface: WatchdogPaneSurface;
  metric: ContextMetric | null;
}): FixerPaneObservation {
  const agent = request.snapshot.agents.find((entry) => entry.paneId === request.row.paneId);
  return {
    row: request.row,
    revision: agent?.revision ?? 0,
    sessionId: request.sessionId ?? `missing:${request.row.paneId}`,
    status: statusFor(agent?.status ?? 'unknown'),
    surface: request.surface,
    totalInputTokens: request.metric?.contextWindow.totalInputTokens ?? 0
  };
}

export function gitHead(controlRoot: string): string {
  return runCommandWithRetry(
    { command: 'git', args: ['-C', controlRoot, 'rev-parse', 'HEAD'], cwd: controlRoot, timeoutMs: GIT_TIMEOUT_MS },
    'git',
    structuredWarning
  ).trim();
}

export function parseGitHandoffCommits(raw: string): readonly FixerObservedCommit[] {
  const commits: FixerObservedCommit[] = [];
  let current: { commit: string; paths: string[] } | null = null;
  for (const line of raw
    .split(/\r?\n/u)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)) {
    if (line.startsWith('commit:')) {
      if (current !== null) commits.push(current);
      current = { commit: line.slice('commit:'.length), paths: [] };
    } else if (current !== null) current.paths.push(line);
  }
  if (current !== null) commits.push(current);
  return commits;
}

// Post-baseline commits touching the handoff, plus the baseline commit itself when it is the one
// that touched the handoff: a handoff committed immediately before the restart request is current
// content, and reporting it lets the restart gate recognize the agent that ran ahead of the request.
export function gitHandoffCommits(
  controlRoot: string,
  baselineHead: string,
  handoffPath: string
): readonly FixerObservedCommit[] {
  const raw = runCommandWithRetry(
    {
      command: 'git',
      args: ['-C', controlRoot, 'log', '--format=commit:%H', '--name-only', `${baselineHead}..HEAD`, '--', handoffPath],
      cwd: controlRoot,
      timeoutMs: GIT_TIMEOUT_MS
    },
    'git',
    structuredWarning
  );
  const baselineRaw = runCommandWithRetry(
    {
      command: 'git',
      args: ['-C', controlRoot, 'log', '-1', '--format=commit:%H', '--name-only', baselineHead, '--', handoffPath],
      cwd: controlRoot,
      timeoutMs: GIT_TIMEOUT_MS
    },
    'git',
    structuredWarning
  );
  const baselineTouch = parseGitHandoffCommits(baselineRaw).filter((observed) => observed.commit === baselineHead);
  return [...parseGitHandoffCommits(raw), ...baselineTouch];
}

export function readFixerState(filePath: string, config: FixerConfig): FixerState {
  return fs.existsSync(filePath)
    ? parseFixerState(fs.readFileSync(filePath, 'utf8'), filePath)
    : initialFixerState(config);
}

export function writeFixerState(filePath: string, state: FixerState): void {
  const temporaryPath = `${filePath}.fixer-${process.pid}`;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(temporaryPath, renderFixerState(state), 'utf8');
  renameAtomicSync(temporaryPath, filePath);
}

export function nodeLockDependencies(): FixerLockDependencies {
  return {
    createExclusive: (filePath, raw): boolean => {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      try {
        const descriptor = fs.openSync(filePath, 'wx');
        try {
          fs.writeFileSync(descriptor, raw, 'utf8');
        } finally {
          fs.closeSync(descriptor);
        }
        return true;
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'EEXIST') return false;
        throw error;
      }
    },
    now: (): string => new Date().toISOString(),
    pid: process.pid,
    processAlive: (pid): boolean => {
      try {
        process.kill(pid, 0);
        return true;
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ESRCH') return false;
        throw error;
      }
    },
    readText: (filePath): string => fs.readFileSync(filePath, 'utf8'),
    removeFile: (filePath): void => fs.unlinkSync(filePath)
  };
}

export function resolveConfigPath(argv: readonly string[], execRoot: string): string {
  const flagIndex = argv.indexOf('--config');
  const configPath = flagIndex === -1 ? process.env[FIXER_CONFIG_ENV] : argv[flagIndex + 1];
  if (configPath === undefined || configPath.trim().length === 0)
    throw new Error(`FIXER requires --config <path> or ${FIXER_CONFIG_ENV}`);
  if (flagIndex !== -1 && argv.filter((argument) => argument === '--config').length !== 1)
    throw new Error('FIXER accepts exactly one --config flag');
  return resolveFixerConfigPath(configPath, execRoot);
}
