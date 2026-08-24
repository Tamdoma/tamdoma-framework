#!/usr/bin/env bun

import type { RunStatusSlot } from './lifecycle-model';
import type { ModelRiskResponseKind } from './model-risk-response';

export const TOKEN_LEDGER_PROTOCOL_V1 = 'token-ledger/v1' as const;

// v2 carries additive child and quality rows. Their key sets are disjoint from dispatch rows, and row
// validation is exact-key. The version is the format marker, not a counter: a ledger reaches v2 only
// by carrying one of those rows, and every v1 file still parses unchanged.
export const TOKEN_LEDGER_PROTOCOL_V2 = 'token-ledger/v2' as const;

// v3 carries the two additive dispatch-row fields the cost audit needs: which risk response the
// driver fired, and the pane's dollar delta over the dispatch. Both are optional and both are keys no
// earlier row shape carries, so every v1 and v2 file still parses unchanged; a ledger reaches v3 only
// by carrying one of them.
export const TOKEN_LEDGER_PROTOCOL_V3 = 'token-ledger/v3' as const;

// v4 carries the additive dispatch-row outcome marker that prices settled-but-unverified passes.
// The key is optional and no earlier row shape carries it, so every v1–v3 file still parses
// unchanged; a ledger reaches v4 only by carrying a marked row.
export const TOKEN_LEDGER_PROTOCOL_V4 = 'token-ledger/v4' as const;

// v5 carries the additive judgment-child row: a bounded judgment child spawned by a synthesis or
// check-review pass. Its key set is disjoint from every earlier shape — a child row without a
// packet — so every v1–v4 file still parses unchanged; a ledger reaches v5 only by carrying one.
export const TOKEN_LEDGER_PROTOCOL_V5 = 'token-ledger/v5' as const;

// v6 carries the additive packet-child revision marker. Plan packet ids are positional
// (`execution-packet-codec.ts` validates P<n> by position), so an amended plan reuses the ids of
// packets it re-cuts; the revision is what tells the amended packet's ladder apart from the closed
// one it supersedes. The key is optional and no earlier row shape carries it, so every v1–v5 file
// still parses unchanged; a ledger reaches v6 only by carrying one.
export const TOKEN_LEDGER_PROTOCOL_V6 = 'token-ledger/v6' as const;

export type TokenLedgerProtocol =
  | typeof TOKEN_LEDGER_PROTOCOL_V1
  | typeof TOKEN_LEDGER_PROTOCOL_V2
  | typeof TOKEN_LEDGER_PROTOCOL_V3
  | typeof TOKEN_LEDGER_PROTOCOL_V4
  | typeof TOKEN_LEDGER_PROTOCOL_V5
  | typeof TOKEN_LEDGER_PROTOCOL_V6;

export const TOKEN_LEDGER_PROTOCOLS = [
  TOKEN_LEDGER_PROTOCOL_V1,
  TOKEN_LEDGER_PROTOCOL_V2,
  TOKEN_LEDGER_PROTOCOL_V3,
  TOKEN_LEDGER_PROTOCOL_V4,
  TOKEN_LEDGER_PROTOCOL_V5,
  TOKEN_LEDGER_PROTOCOL_V6
] as const;

// A ledger written by a newer protocol is a stale reader, not a corrupt store: the remedy is to
// redeploy this reader, never to archive the file. The two answers are kept apart so the caller can
// tell those remedies apart rather than inferring one from a message.
export type TokenLedgerRead =
  { verdict: 'current'; document: TokenLedgerDocument } | { verdict: 'unsupported-future'; protocol: string };

export const TOKEN_LEDGER_AGGREGATE_PROTOCOL = 'token-ledger-aggregate/v1' as const;

export const TOKEN_LEDGER_FILE_NAME = 'token-ledger.yaml';

// The runtime adapter always reports the context measure the driver already uses for its ceiling
// policy (claude: input + cache-read + cache-creation; pi: totalTokens). The component split is
// adapter-specific and stays absent rather than zero when the adapter cannot supply it.
export interface TokenLedgerUsage {
  contextTokens: number;
  inputTokens?: number;
  cacheReadTokens?: number;
  cacheCreationTokens?: number;
  outputTokens?: number;
}

// How a settled-but-unverified pass names itself in the ledger (v4). Absence means verified: every
// row written before the marker existed is a verified pass, so absence must keep meaning that.
export const TOKEN_LEDGER_DISPATCH_OUTCOMES = ['blocked', 'settled-without-progress'] as const;

export type TokenLedgerDispatchOutcome = (typeof TOKEN_LEDGER_DISPATCH_OUTCOMES)[number];

export interface TokenLedgerRow extends TokenLedgerUsage {
  step: string;
  slot: RunStatusSlot;
  runtime: string;
  model?: string;
  // Why this pass settled without verifying (v4), absent on a verified pass. Pricing these rows is
  // what makes lane totals match real spend: the repeated blocked pass is the most expensive failure
  // mode, and a ledger that omits it understates exactly the lanes a cost review most needs to see.
  outcome?: TokenLedgerDispatchOutcome;
  // Which risk response the driver fired for this dispatch (v3). Recording it is what makes the
  // escalation ladder auditable — an acceptance rate per response, and the next dispatch's own input
  // for whether the role has already spent its one effort escalation.
  riskResponse?: ModelRiskResponseKind;
  // The pane's dollar delta over this dispatch (v3), captured at the dispatch boundary. Absent where
  // the runtime exposed no cost reading, never zero: zero is a measurement, absence is not.
  costUsd?: number;
  dispatchedAt: string;
  // When the pass settled. Verified passes settle by verifying; on a marked row the same instant is
  // when the stop was decided. The key predates the marker, and renaming it would fork the codec.
  verifiedAt: string;
}

export const TOKEN_LEDGER_CHILD_OUTCOMES = ['accepted', 'retried', 'escalated'] as const;

export type TokenLedgerChildOutcome = (typeof TOKEN_LEDGER_CHILD_OUTCOMES)[number];

export const TOKEN_LEDGER_CHILD_ATTEMPTS = [1, 2, 3] as const;

export type TokenLedgerChildAttempt = (typeof TOKEN_LEDGER_CHILD_ATTEMPTS)[number];

// The reason grammar that licenses an early escalation. A child that died of transport, sampling, or
// no output at all is not re-rolled by a fresh child on identical input, so the ladder ends at that
// attempt; the prefix is what makes the classification auditable in the file rather than inferred.
export const TOKEN_LEDGER_INFRASTRUCTURE_REASON_PREFIX = 'infrastructure: ' as const;

export function isTokenLedgerInfrastructureReason(reason: string | undefined): boolean {
  return reason !== undefined && reason.startsWith(TOKEN_LEDGER_INFRASTRUCTURE_REASON_PREFIX);
}

// The third classification kind. A child that ran out of turns or wall clock reached the model and
// did work — so unlike an infrastructure death it is worth another attempt, and unlike a semantic
// failure that attempt must change the budget or the packet rather than re-sending the same task at
// the same wall. The prefix is what lets the next dispatch read the cause out of the file.
export const TOKEN_LEDGER_BUDGET_REASON_PREFIX = 'budget: ' as const;

export function isTokenLedgerBudgetReason(reason: string | undefined): boolean {
  return reason !== undefined && reason.startsWith(TOKEN_LEDGER_BUDGET_REASON_PREFIX);
}

// The fields every bounded-child attempt measures, whatever lane spawned it. Spend is `cost_usd`
// because dollars are what the subagent extension finalizes and reports; converting them to tokens
// would record a number nobody measured. `model` is stamped per row so the ledger stays readable
// across binding changes. `taskBytes` is the size of the text actually sent to the child, which is
// how escalation rate is read against task grain — so it must be measured at the send, not
// reconstructed afterwards.
interface TokenLedgerChildRowBase {
  model: string;
  // 1 for the first attempt, then 2 and 3 for the funded retries. Read against `outcome`, this is
  // what makes the ladder auditable: three rows for one task are a ladder, not three tasks.
  attempt: TokenLedgerChildAttempt;
  outcome: TokenLedgerChildOutcome;
  // Required exactly when the outcome is not `accepted`. A retried or escalated row without the
  // reason records that something failed while discarding the only fact worth keeping about it.
  // On an `escalated` row before attempt 3 the reason also carries the classification, so it must
  // start with `TOKEN_LEDGER_INFRASTRUCTURE_REASON_PREFIX`.
  reason?: string;
  costUsd: number;
  taskBytes: number;
  spawnedAt: string;
  settledAt: string;
}

// One attempt at one packet in the W7 execution lane.
export interface TokenLedgerPacketChildRow extends TokenLedgerChildRowBase {
  step: 'implementation-execute';
  packet: `P${number}`;
  tier: 'implementer';
  // Which plan generation cut this packet's task (v6). Absent means the plan as first executed, so
  // an explicit 1 is refused — one spelling per state. A row whose revision exceeds the packet's
  // last recorded one opens a fresh ladder at attempt 1: the amended packet is a different task
  // under the same positional id, and its predecessor's rows stay as the record of paid work.
  revision?: number;
}

// The steps that may spawn a bounded judgment child: the decision passes whose policy budget funds
// one (`lifecycle/execution-policy.ts`), named by the same hyphenated tokens dispatch rows use —
// slot-less, since the row's own `slot` attributes the spend. The position, rebuttal, fidelity, and
// block-recovery steps joined when their policies gained the seat child (operator ruling
// 2026-08-23).
export const TOKEN_LEDGER_JUDGMENT_CHILD_STEPS = [
  'unified-position',
  'unified-rebuttal',
  'unified-synthesize',
  'planning-position',
  'planning-rebuttal-round1',
  'planning-rebuttal-round2',
  'planning-synthesize',
  'implementation-position',
  'implementation-rebuttal-round1',
  'implementation-rebuttal-round2',
  'implementation-synthesize',
  'fidelity-repair',
  'check-review',
  'block-recovery-consult-round-planning',
  'block-recovery-consult-round-implementation',
  'block-recovery-plan-amendment-planning',
  'block-recovery-plan-amendment-implementation'
] as const;

export type TokenLedgerJudgmentChildStep = (typeof TOKEN_LEDGER_JUDGMENT_CHILD_STEPS)[number];

// One attempt at one bounded judgment child (v5). `slot` attributes the spend to the pane that
// spawned it — check-review is one token dispatched to two seats, and each seat's child is its own
// spend. There is no packet: the child's task is the pass's own context packet.
export interface TokenLedgerJudgmentChildRow extends TokenLedgerChildRowBase {
  step: TokenLedgerJudgmentChildStep;
  slot: RunStatusSlot;
  tier: 'judge';
}

export type TokenLedgerChildRow = TokenLedgerPacketChildRow | TokenLedgerJudgmentChildRow;

// One settled check cycle's overlap estimate (W5), recorded beside the dispatch rows so the review's
// quality reading sits with its cost. Additive on v2's terms: the row shape is disjoint from the
// other two and a ledger reaches v2 by carrying one, exactly as it does for a child row.
export interface TokenLedgerQualityRow {
  check: 'overlap';
  slotFindings: { a: number; b: number };
  matched: number;
  found: number;
  // `null` where the two finding sets share nothing, which bounds no population.
  estimatedRemaining: number | null;
  floor: number;
  verdict: 'sufficient' | 'insufficient';
  recordedAt: string;
}

// A ledger row is one of the disjoint shapes, told apart by a key no other shape carries: `tier`
// for a child attempt (`packet` beside it for the packet lane, `slot` + a judgment step for a
// judgment child), `check` for a quality row, neither for a pane dispatch.
export type TokenLedgerEntry = TokenLedgerRow | TokenLedgerChildRow | TokenLedgerQualityRow;

export function isTokenLedgerChildRow(entry: TokenLedgerEntry): entry is TokenLedgerChildRow {
  return 'tier' in entry;
}

export function isTokenLedgerPacketChildRow(entry: TokenLedgerEntry): entry is TokenLedgerPacketChildRow {
  return 'packet' in entry;
}

export function isTokenLedgerJudgmentChildRow(entry: TokenLedgerEntry): entry is TokenLedgerJudgmentChildRow {
  return isTokenLedgerChildRow(entry) && !isTokenLedgerPacketChildRow(entry);
}

export function isTokenLedgerQualityRow(entry: TokenLedgerEntry): entry is TokenLedgerQualityRow {
  return 'check' in entry;
}

export function tokenLedgerDispatchRows(entries: readonly TokenLedgerEntry[]): readonly TokenLedgerRow[] {
  return entries.filter(
    (entry): entry is TokenLedgerRow => !isTokenLedgerChildRow(entry) && !isTokenLedgerQualityRow(entry)
  );
}

// The lowest protocol that expresses these rows. A file's version is derived from what it carries
// rather than counted up, so a writer that knows only about child rows cannot demote a file that has
// already recorded a v3 dispatch field.
export function tokenLedgerProtocolFor(entries: readonly TokenLedgerEntry[]): TokenLedgerProtocol {
  if (entries.some((entry) => isTokenLedgerPacketChildRow(entry) && entry.revision !== undefined))
    return TOKEN_LEDGER_PROTOCOL_V6;
  if (entries.some(isTokenLedgerJudgmentChildRow)) return TOKEN_LEDGER_PROTOCOL_V5;
  const rows = tokenLedgerDispatchRows(entries);
  if (rows.some((row) => row.outcome !== undefined)) return TOKEN_LEDGER_PROTOCOL_V4;
  if (rows.some((row) => row.riskResponse !== undefined || row.costUsd !== undefined)) return TOKEN_LEDGER_PROTOCOL_V3;
  return rows.length === entries.length ? TOKEN_LEDGER_PROTOCOL_V1 : TOKEN_LEDGER_PROTOCOL_V2;
}

export interface TokenLedgerDocument {
  protocol: TokenLedgerProtocol;
  rows: readonly TokenLedgerEntry[];
}

export interface TokenLedgerChildRollUp {
  children: number;
  costUsd: number;
  escalations: number;
}

export function tokenLedgerQualityRows(entries: readonly TokenLedgerEntry[]): readonly TokenLedgerQualityRow[] {
  return entries.filter(isTokenLedgerQualityRow);
}

export function tokenLedgerChildRollUp(entries: readonly TokenLedgerEntry[]): TokenLedgerChildRollUp {
  const children = entries.filter(isTokenLedgerChildRow);
  return {
    children: children.length,
    costUsd: children.reduce((sum, child) => sum + child.costUsd, 0),
    escalations: children.filter((child) => child.outcome === 'escalated').length
  };
}

// The closed interval one entry measured. A quality row carries a single recording instant rather
// than a worked span, so it names no interval and takes no part in the latency reading.
interface TokenLedgerInterval {
  step: string;
  startedAt: string;
  endedAt: string;
}

function tokenLedgerIntervals(entries: readonly TokenLedgerEntry[]): readonly TokenLedgerInterval[] {
  return entries.flatMap((entry): readonly TokenLedgerInterval[] => {
    if (isTokenLedgerQualityRow(entry)) return [];
    return isTokenLedgerChildRow(entry)
      ? [{ step: entry.step, startedAt: entry.spawnedAt, endedAt: entry.settledAt }]
      : [{ step: entry.step, startedAt: entry.dispatchedAt, endedAt: entry.verifiedAt }];
  });
}

// One stretch of a target's life with no pass running. This is the lane's dispatch latency: the
// step that finished, the step that eventually started, and the wall clock nobody was working.
export interface TokenLedgerIdleGap {
  // Named rather than indexed because rows are appended in settle order, not dispatch order, and a
  // gap's bounding passes are whichever ones the union frontier put on either side of it.
  after: string;
  before: string;
  startedAt: string;
  endedAt: string;
  seconds: number;
}

export interface TokenLedgerLatency {
  startedAt: string;
  endedAt: string;
  wallClockSeconds: number;
  // Wall clock covered by at least one interval. A union rather than a sum of row durations, so two
  // packet children running side by side count once instead of twice.
  workingSeconds: number;
  idleSeconds: number;
  gaps: readonly TokenLedgerIdleGap[];
}

// Absent for a ledger that measured no interval at all, because such a target has no span to report
// and a zero one would read as an instant lane rather than an unmeasured one.
export function tokenLedgerLatency(entries: readonly TokenLedgerEntry[]): TokenLedgerLatency | undefined {
  const ordered = [...tokenLedgerIntervals(entries)].sort(
    (left, right) => Date.parse(left.startedAt) - Date.parse(right.startedAt)
  );
  const first = ordered[0];
  if (first === undefined) return undefined;
  const gaps: TokenLedgerIdleGap[] = [];
  let frontier = first;
  let blockOpenedAt = Date.parse(first.startedAt);
  let workingMs = 0;
  for (const interval of ordered.slice(1)) {
    const startedAt = Date.parse(interval.startedAt);
    const frontierEndsAt = Date.parse(frontier.endedAt);
    if (startedAt <= frontierEndsAt) {
      if (Date.parse(interval.endedAt) > frontierEndsAt) frontier = interval;
      continue;
    }
    workingMs += frontierEndsAt - blockOpenedAt;
    gaps.push({
      after: frontier.step,
      before: interval.step,
      startedAt: frontier.endedAt,
      endedAt: interval.startedAt,
      seconds: (startedAt - frontierEndsAt) / 1000
    });
    blockOpenedAt = startedAt;
    frontier = interval;
  }
  const endsAt = Date.parse(frontier.endedAt);
  const totalWorkingMs = workingMs + (endsAt - blockOpenedAt);
  const wallClockMs = endsAt - Date.parse(first.startedAt);
  return {
    startedAt: first.startedAt,
    endedAt: frontier.endedAt,
    wallClockSeconds: wallClockMs / 1000,
    workingSeconds: totalWorkingMs / 1000,
    idleSeconds: (wallClockMs - totalWorkingMs) / 1000,
    gaps
  };
}

export interface TokenLedgerTotals extends TokenLedgerUsage {
  dispatches: number;
}

export interface TokenLedgerStepTotals extends TokenLedgerTotals {
  step: string;
}

export interface TokenLedgerAggregateEntry {
  targetKey: string;
  completedAt: string;
  steps: readonly TokenLedgerStepTotals[];
  totals: TokenLedgerTotals;
}

export interface TokenLedgerAggregateDocument {
  protocol: typeof TOKEN_LEDGER_AGGREGATE_PROTOCOL;
  targets: readonly TokenLedgerAggregateEntry[];
}

export const TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS = [
  'inputTokens',
  'cacheReadTokens',
  'cacheCreationTokens',
  'outputTokens'
] as const;

export type TokenLedgerOptionalUsageField = (typeof TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS)[number];

export function totalTokenLedgerUsage(usages: readonly TokenLedgerUsage[]): TokenLedgerTotals {
  return TOKEN_LEDGER_OPTIONAL_USAGE_FIELDS.reduce<TokenLedgerTotals>(
    (totals, field) => {
      const present = usages.map((usage) => usage[field]).filter((value): value is number => value !== undefined);
      return present.length === 0 ? totals : { ...totals, [field]: present.reduce((sum, value) => sum + value, 0) };
    },
    {
      dispatches: usages.length,
      contextTokens: usages.reduce((sum, usage) => sum + usage.contextTokens, 0)
    }
  );
}

export function tokenLedgerStepTotals(rows: readonly TokenLedgerRow[]): readonly TokenLedgerStepTotals[] {
  return [...new Set(rows.map((row) => row.step))].map((step) => ({
    step,
    ...totalTokenLedgerUsage(rows.filter((row) => row.step === step))
  }));
}

export function tokenLedgerAggregateEntry(
  targetKey: string,
  rows: readonly [TokenLedgerRow, ...TokenLedgerRow[]]
): TokenLedgerAggregateEntry {
  const verifiedAt = rows.map((row) => row.verifiedAt).sort();
  return {
    targetKey,
    // Derived from the ledger itself so a repeated roll-up produces byte-identical content.
    completedAt: verifiedAt[verifiedAt.length - 1],
    steps: tokenLedgerStepTotals(rows),
    totals: totalTokenLedgerUsage(rows)
  };
}

export function rollUpTokenLedgerAggregate(
  document: TokenLedgerAggregateDocument,
  entry: TokenLedgerAggregateEntry
): TokenLedgerAggregateDocument {
  return {
    protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL,
    targets: [...document.targets.filter((target) => target.targetKey !== entry.targetKey), entry].sort((left, right) =>
      left.targetKey.localeCompare(right.targetKey)
    )
  };
}
