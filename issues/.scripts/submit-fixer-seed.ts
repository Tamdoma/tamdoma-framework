import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  unlinkSync,
  writeFileSync
} from 'node:fs';
import { asArray, asObject, asString, parseJson, required } from './issue-master/json-boundary';
import { resolveHerdrBinaryPath } from './pair-orchestrator/connector-contract';
import { readFixerGit, readFixerHerdrSnapshot } from './submit-fixer-seed-effects';

export type FixerPriority = 'normal' | 'urgent';

const FIXER_PRIORITIES: readonly FixerPriority[] = ['normal', 'urgent'];
const FIXER_LABEL = 'FIXER';
const ISSUE_MASTER_LABEL = 'ISSUE-MASTER';
const CANONICAL_ORIGINS: readonly string[] = [
  'https://github.com/Tamdoma/tamdoma-issue-lifecycle',
  'git@github.com:Tamdoma/tamdoma-issue-lifecycle',
  'ssh://git@github.com/Tamdoma/tamdoma-issue-lifecycle'
];

type FixerSnapshotTab = {
  readonly tabId: string;
  readonly workspaceId: string;
  readonly label: string;
  readonly agentStatus: string;
};

type FixerSnapshotPane = {
  readonly paneId: string;
  readonly tabId: string;
  readonly workspaceId: string;
  readonly cwd: string;
};

type FixerSnapshot = {
  readonly tabs: readonly FixerSnapshotTab[];
  readonly panes: readonly FixerSnapshotPane[];
};

export type FixerCaller = {
  readonly workspaceId: string;
  readonly tabId: string;
  readonly paneId: string;
};

export type FixerDiscoveryEffects = {
  readonly gitRoot: (cwd: string) => string;
  readonly gitCommonDirectory: (cwd: string) => string;
  readonly gitOrigin: (cwd: string) => string;
  readonly realpath: (value: string) => string;
};

export type FixerTarget = {
  readonly callerRoot: string;
  readonly canonicalRoot: string;
  readonly fixerTabId: string;
};

export type PublishFixerSeedRequest = {
  readonly bytes: Uint8Array;
  readonly slug: string;
  readonly priority: FixerPriority;
  readonly caller: FixerCaller;
  readonly target: FixerTarget;
  readonly now: Date;
};

export type PublishedFixerSeed = {
  readonly canonicalPath: string;
  readonly repoRelativePath: string;
};

export type ExecuteFixerSeedSubmissionRequest = {
  readonly argv: readonly string[];
  readonly bytes: Uint8Array;
  readonly env?: NodeJS.ProcessEnv;
  readonly cwd?: string;
  readonly now?: Date;
  readonly recoveryRoot?: string;
};

type SubmissionOption = { kind: 'slug'; value: string } | { kind: 'priority'; value: FixerPriority };

function parseSnapshotTab(value: Parameters<typeof asObject>[0], index: number): FixerSnapshotTab {
  const field: string = `snapshot.tabs[${index}]`;
  const record: ReturnType<typeof asObject> = asObject(value, field);
  return {
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    label: asString(required(record, 'label', field), `${field}.label`),
    agentStatus: asString(required(record, 'agent_status', field), `${field}.agent_status`)
  };
}

function parseSnapshotPane(value: Parameters<typeof asObject>[0], index: number): FixerSnapshotPane {
  const field: string = `snapshot.panes[${index}]`;
  const record: ReturnType<typeof asObject> = asObject(value, field);
  return {
    paneId: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    tabId: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspaceId: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    cwd: asString(required(record, 'cwd', field), `${field}.cwd`)
  };
}

export function parseFixerSnapshot(raw: string): FixerSnapshot {
  const source = 'herdr api snapshot';
  const envelope: ReturnType<typeof asObject> = asObject(parseJson(raw, source), source);
  const result: ReturnType<typeof asObject> = asObject(required(envelope, 'result', source), `${source}.result`);
  const type: string = asString(required(result, 'type', `${source}.result`), `${source}.result.type`);
  if (type !== 'session_snapshot') throw new Error(`Expected session_snapshot, received ${type}`);
  const snapshot: ReturnType<typeof asObject> = asObject(
    required(result, 'snapshot', `${source}.result`),
    `${source}.result.snapshot`
  );
  return {
    tabs: asArray(required(snapshot, 'tabs', 'snapshot'), 'snapshot.tabs').map(parseSnapshotTab),
    panes: asArray(required(snapshot, 'panes', 'snapshot'), 'snapshot.panes').map(parseSnapshotPane)
  };
}

function normalizedPath(value: string, effects: Pick<FixerDiscoveryEffects, 'realpath'>): string {
  const normalized: string = path.resolve(effects.realpath(value)).replace(/[\\/]+$/u, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function soleMatch<T>(matches: readonly T[], description: string): T {
  if (matches.length !== 1) throw new Error(`Expected exactly one ${description}, found ${matches.length}`);
  const match: T | undefined = matches[0];
  if (match === undefined) throw new Error(`Expected exactly one ${description}, found 0`);
  return match;
}

function canonicalFixerTab(snapshot: FixerSnapshot): FixerSnapshotTab {
  return soleMatch(
    snapshot.tabs.filter(
      (tab: FixerSnapshotTab): boolean => tab.label === FIXER_LABEL && tab.agentStatus !== 'unknown'
    ),
    'live FIXER tab'
  );
}

function canonicalFixerRoot(
  snapshot: FixerSnapshot,
  fixerTab: FixerSnapshotTab,
  effects: FixerDiscoveryEffects
): string {
  const panes: readonly FixerSnapshotPane[] = snapshot.panes.filter(
    (pane: FixerSnapshotPane): boolean => pane.tabId === fixerTab.tabId && pane.workspaceId === fixerTab.workspaceId
  );
  if (panes.length === 0) throw new Error(`FIXER tab ${fixerTab.tabId} has no panes`);
  const paneDirectories: readonly string[] = panes.map((pane: FixerSnapshotPane): string =>
    normalizedPath(pane.cwd, effects)
  );
  if (new Set(paneDirectories).size !== 1) throw new Error(`FIXER tab ${fixerTab.tabId} panes have different roots`);

  const paneDirectory: string | undefined = paneDirectories[0];
  if (paneDirectory === undefined) throw new Error(`FIXER tab ${fixerTab.tabId} has no pane directory`);
  const root: string = effects.gitRoot(paneDirectory).trim();
  if (normalizedPath(root, effects) !== paneDirectory) throw new Error('FIXER pane must run at its Git root');
  const commonDirectory: string = normalizedPath(effects.gitCommonDirectory(root).trim(), effects);
  if (normalizedPath(path.dirname(commonDirectory), effects) !== paneDirectory)
    throw new Error('FIXER pane must run in the primary worktree');
  const origin: string = effects
    .gitOrigin(root)
    .trim()
    .replace(/\/+$/u, '')
    .replace(/\.git$/u, '');
  if (!CANONICAL_ORIGINS.includes(origin)) throw new Error(`FIXER Git origin is not canonical: ${origin}`);
  return effects.realpath(root);
}

function callerPane(snapshot: FixerSnapshot, caller: FixerCaller): FixerSnapshotPane {
  return soleMatch(
    snapshot.panes.filter(
      (pane: FixerSnapshotPane): boolean =>
        pane.paneId === caller.paneId && pane.tabId === caller.tabId && pane.workspaceId === caller.workspaceId
    ),
    'caller pane matching HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID'
  );
}

function callerTab(snapshot: FixerSnapshot, caller: FixerCaller): FixerSnapshotTab {
  return soleMatch(
    snapshot.tabs.filter(
      (tab: FixerSnapshotTab): boolean => tab.tabId === caller.tabId && tab.workspaceId === caller.workspaceId
    ),
    'caller tab matching HERDR_WORKSPACE_ID and HERDR_TAB_ID'
  );
}

export function discoverFixerTarget(
  rawSnapshot: string,
  caller: FixerCaller,
  effects: FixerDiscoveryEffects
): FixerTarget {
  const snapshot: FixerSnapshot = parseFixerSnapshot(rawSnapshot);
  const fixerTab: FixerSnapshotTab = canonicalFixerTab(snapshot);
  const pane: FixerSnapshotPane = callerPane(snapshot, caller);
  const tab: FixerSnapshotTab = callerTab(snapshot, caller);
  if (tab.label !== ISSUE_MASTER_LABEL && tab.tabId !== fixerTab.tabId)
    throw new Error('Only ISSUE-MASTER tabs and the canonical FIXER tab may submit FIXER seeds');
  return {
    callerRoot: effects.realpath(effects.gitRoot(pane.cwd).trim()),
    canonicalRoot: canonicalFixerRoot(snapshot, fixerTab, effects),
    fixerTabId: fixerTab.tabId
  };
}

function fixerDestinationName(request: PublishFixerSeedRequest): string {
  return (
    [
      request.priority,
      sortableUtcTimestamp(request.now),
      sanitizeFixerIdentifier(request.caller.workspaceId),
      sanitizeFixerIdentifier(request.caller.paneId),
      request.slug
    ].join('--') + '.md'
  );
}

function writeExclusiveDestination(bytes: Uint8Array, destinationPath: string): void {
  const destinationDirectory: string = path.dirname(destinationPath);
  mkdirSync(destinationDirectory, { recursive: true });
  const stagingPath: string = path.join(destinationDirectory, `.staging-${randomBytes(12).toString('hex')}.md`);
  let stagingCreated = false;
  try {
    const descriptor: number = openSync(stagingPath, 'wx');
    stagingCreated = true;
    try {
      writeFileSync(descriptor, bytes);
      fsyncSync(descriptor);
    } finally {
      closeSync(descriptor);
    }
    linkSync(stagingPath, destinationPath);
  } finally {
    if (stagingCreated && existsSync(stagingPath)) unlinkSync(stagingPath);
  }
}

export function publishFixerSeed(request: PublishFixerSeedRequest): PublishedFixerSeed {
  seedSlug(request.slug);
  decodeAndValidateSeed(request.bytes);
  const repoRelativePath: string = path.join('issues', 'open', 'fixer', fixerDestinationName(request));
  const canonicalPath: string = path.join(request.target.canonicalRoot, repoRelativePath);
  writeExclusiveDestination(request.bytes, canonicalPath);
  return { canonicalPath, repoRelativePath: repoRelativePath.split(path.sep).join('/') };
}

function isFixerPriority(value: string): value is FixerPriority {
  return FIXER_PRIORITIES.some((priority: FixerPriority): boolean => priority === value);
}

function parseSubmissionOption(name: string | undefined, value: string | undefined): SubmissionOption {
  if (name === '--slug') {
    if (value === undefined || value.startsWith('--') || value.trim().length === 0)
      throw new Error('Expected a non-empty value after --slug');
    return { kind: 'slug', value: seedSlug(value) };
  }
  if (name === '--priority') {
    if (value === undefined || value.startsWith('--')) throw new Error('Expected a value after --priority');
    if (!isFixerPriority(value)) throw new Error(`Invalid --priority value: ${value}`);
    return { kind: 'priority', value };
  }
  throw new Error(`Unknown or positional argument: ${String(name)}`);
}

export function parseSubmissionArgs(argv: readonly string[]): { slug: string; priority: FixerPriority } {
  if (argv.length !== 4) throw new Error('Expected exactly --slug <slug> and --priority <normal|urgent>');
  const first: SubmissionOption = parseSubmissionOption(argv[0], argv[1]);
  const second: SubmissionOption = parseSubmissionOption(argv[2], argv[3]);
  if (first.kind === 'slug' && second.kind === 'priority') return { slug: first.value, priority: second.value };
  if (first.kind === 'priority' && second.kind === 'slug') return { slug: second.value, priority: first.value };
  throw new Error(`Duplicate --${first.kind} argument`);
}

export function seedSlug(value: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+){0,2}$/u.test(value))
    throw new Error('Seed slug must contain one to three lowercase hyphen-separated words');
  return value;
}

export function retainFixerDraft(
  bytes: Uint8Array,
  slug: string,
  now: Date,
  recoveryRoot: string = path.join(tmpdir(), 'tamdoma-issue-lifecycle-fixer-submissions')
): string {
  seedSlug(slug);
  const recoveryPath: string = path.join(
    recoveryRoot,
    `${sortableUtcTimestamp(now)}--${slug}--${randomBytes(12).toString('hex')}.md`
  );
  writeExclusiveDestination(bytes, recoveryPath);
  return recoveryPath;
}

export function decodeAndValidateSeed(bytes: Uint8Array): string {
  const decoder: TextDecoder = new TextDecoder('utf-8', { fatal: true });
  const text: string = decoder.decode(bytes);
  const lines: readonly string[] = text.split(/\r\n|\r|\n/u);
  const requiredHeadings: readonly string[] = [
    '# Seeded Issue',
    '## Observed Behavior',
    '## Expected Behavior',
    '## Where It Happened',
    '## Reproduction Context',
    '## Urgency'
  ];

  for (const heading of requiredHeadings) {
    const count: number = lines.filter((line: string): boolean => line === heading).length;
    if (count !== 1) throw new Error(`Seed must contain exactly one line: ${heading}`);
  }
  return text;
}

export function sanitizeFixerIdentifier(value: string): string {
  const replaced: string = value.replace(/[^A-Za-z0-9_-]+/gu, '_');
  const sanitized: string = replaced.replace(/^_+/u, '').replace(/_+$/u, '');
  if (sanitized.length === 0) throw new Error('Fixer identifier is empty after sanitization');
  return sanitized;
}

function paddedUtcPart(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

export function sortableUtcTimestamp(date: Date): string {
  const epochMilliseconds: number = date.getTime();
  if (!Number.isFinite(epochMilliseconds)) throw new Error('Date must be valid');

  const year: number = date.getUTCFullYear();
  if (year < 0 || year > 9999) throw new Error('Date year must fit YYYY');
  const timestampParts: readonly string[] = [
    paddedUtcPart(year, 4),
    paddedUtcPart(date.getUTCMonth() + 1, 2),
    paddedUtcPart(date.getUTCDate(), 2),
    'T',
    paddedUtcPart(date.getUTCHours(), 2),
    paddedUtcPart(date.getUTCMinutes(), 2),
    paddedUtcPart(date.getUTCSeconds(), 2),
    paddedUtcPart(date.getUTCMilliseconds(), 3),
    'Z'
  ];
  return timestampParts.join('');
}

function requiredEnvironment(env: NodeJS.ProcessEnv, name: string): string {
  const value: string | undefined = env[name];
  if (value === undefined || value.trim().length === 0) throw new Error(`Expected non-empty ${name}`);
  return value;
}

function gitOutput(cwd: string, args: readonly string[]): string {
  return readFixerGit(cwd, args);
}

function discoveryEffects(): FixerDiscoveryEffects {
  return {
    gitRoot: (cwd: string): string => gitOutput(cwd, ['rev-parse', '--show-toplevel']),
    gitCommonDirectory: (cwd: string): string =>
      gitOutput(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']),
    gitOrigin: (cwd: string): string => gitOutput(cwd, ['remote', 'get-url', 'origin']),
    realpath: (value: string): string => realpathSync.native(value)
  };
}

function fixerOwnerContext(
  env: NodeJS.ProcessEnv,
  cwd: string
): { readonly caller: FixerCaller; readonly effects: FixerDiscoveryEffects; readonly target: FixerTarget } {
  if (env.HERDR_ENV !== '1') throw new Error('FIXER discovery requires HERDR_ENV=1');
  const caller: FixerCaller = {
    workspaceId: requiredEnvironment(env, 'HERDR_WORKSPACE_ID'),
    tabId: requiredEnvironment(env, 'HERDR_TAB_ID'),
    paneId: requiredEnvironment(env, 'HERDR_PANE_ID')
  };
  const effects: FixerDiscoveryEffects = discoveryEffects();
  const rawSnapshot: string = readFixerHerdrSnapshot(resolveHerdrBinaryPath(env), cwd);
  return { caller, effects, target: discoverFixerTarget(rawSnapshot, caller, effects) };
}

export function validateFixerOwner(env: NodeJS.ProcessEnv = process.env, cwd: string = process.cwd()): FixerTarget {
  const context = fixerOwnerContext(env, cwd);
  if (
    normalizedPath(context.target.callerRoot, context.effects) !==
    normalizedPath(context.target.canonicalRoot, context.effects)
  )
    throw new Error('FIXER owner must run in the canonical issue-lifecycle root');
  return context.target;
}

export function executeFixerSeedSubmission(request: ExecuteFixerSeedSubmissionRequest): PublishedFixerSeed {
  const env: NodeJS.ProcessEnv = request.env ?? process.env;
  const cwd: string = request.cwd ?? process.cwd();
  const now: Date = request.now ?? new Date();
  const recoveryRoot: string = request.recoveryRoot ?? path.join(tmpdir(), 'tamdoma-issue-lifecycle-fixer-submissions');
  const options: { slug: string; priority: FixerPriority } = parseSubmissionArgs(request.argv);
  const recoveryPath: string = retainFixerDraft(request.bytes, options.slug, now, recoveryRoot);
  try {
    const context = fixerOwnerContext(env, cwd);
    const result: PublishedFixerSeed = publishFixerSeed({ ...options, bytes: request.bytes, ...context, now });
    unlinkSync(recoveryPath);
    return result;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new Error(`FIXER submission failed; retained draft at ${recoveryPath}: ${error.message}`, { cause: error });
  }
}

if (import.meta.main) {
  try {
    const argv: readonly string[] = process.argv.slice(2);
    const result: FixerTarget | PublishedFixerSeed =
      argv.length === 1 && argv[0] === '--validate-owner'
        ? validateFixerOwner()
        : executeFixerSeedSubmission({ argv, bytes: readFileSync(0) });
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  }
}
