# Brief 2: U2 collector, ledger and rounds

## 1. Goal
Plan decisions D14, D15 and D16 (ledger part) of pilot-trials. New module `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` turns one trial's hook captures, block-ledger lines and segment-guard lines into attempts, links answering attempts, groups repair rounds and builds run-ledger lines (criterion 4).

## 2. Numbered acceptance criteria
1. `collectAttempts` returns every `pretool-<id>.json` capture in `captureDir` whose `session_id` is in `sessionIds` and whose `tool_input.skill` is set, ordered by file mtime. A call with a `posttool-<id>.json` capture is admitted. Otherwise it is refused, and its rule, code, file and diagnostic come from exactly one source: one block-ledger line (`blockLedgerPath`, JSONL) with `session` equal and `attempt == tool_use_id`, or one `guardLogPath` line with that `tool_use_id` and `decision: 'deny'` giving rule `trial-segment-guard`, code `TRIAL_SEGMENT_CLOSED`. Zero or several matches add `{tool_use_id, reason: 'no-block-line'|'multiple-block-lines'}` to `incomplete`. Missing files mean no lines. Nothing throws on a fully refused session.
2. `links.handoff_id` is the `id` of the JSON handoff at `tool_input.args` resolved against `consumerRoot`. `gate_handoff_id`, `repair_units` and `failed_units` come from the real handoff and repairs shapes (read `batch-lane.ts` and `repairs-envelope.ts`: repair handoff units carry a `repair` field, the repairs envelope carries `gate_handoff_id`), empty when absent.
3. `buildLedger(attempts, stop)`: attempt B answers an earlier refused, failed or loader-stop attempt A when B has the same `handoff_id` (fix and re-dispatch), or B's `gate_handoff_id` equals A's `handoff_id` with B's `repair_units` among A's `failed_units` (repair owner). The answerer gets `answers: <A tool_use_id>`. `retries` counts earlier attempts in the chain across the session. A line's `kind` is `loader-stop` for outcome `loader-stop`, else `dispatch`. When `stop` is set and at least one refused/failed attempt is unanswered, add exactly one `trial-stop` line.
4. `countRounds(lines)`: one round per refused/failed/loader-stop line that some later line answers (all answerers of it count once), plus one per `trial-stop` line. `setup-stop` lines are never rounds.
5. `setupStopLine({input, code, diagnostic})` returns a line of kind `setup-stop`, `admitted: false`, `file: input`, `cause: null`.
6. Planned test `.claude/hooks/tests/satellite-trial-ledger.test.ts` (written by A, do not edit) passes, all 9 cases.

## 3. Read-first list
- The test file above (whole). It pins the exact shapes.
- `.claude/hooks/infrastructure/block-ledger.ts` (line shape `{ts, source, rule, code, skill, session, attempt, file, diagnostic, test_run}`).
- `.claude/hooks/posttool/dispatch-costs.ts` (capture file names and payloads).
- `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/skills/_shared/scripts/repairs-envelope.ts` (repair and gate_handoff_id fields).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns only `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (new). Exports, exact:
```ts
export interface AttemptLinks { handoff_id: string | null; gate_handoff_id: string | null; repair_units: string[]; failed_units: string[] }
export interface Attempt { tool_use_id: string; session: string; skill: string; phase: string | null; handoff_path: string | null; at: string; admitted: boolean; outcome: 'ok' | 'failed' | 'refused' | 'loader-stop'; rule: string | null; code: string | null; file: string | null; diagnostic: string | null; links: AttemptLinks }
export interface LedgerLine { skill: string; phase: string | null; session: string; attempt: string; tool_use_id: string; admitted: boolean; rule: string | null; code: string | null; file: string | null; diagnostic: string | null; retries: number; kind: 'dispatch' | 'loader-stop' | 'setup-stop' | 'trial-stop'; outcome: Attempt['outcome'] | null; cause: null; answers: string | null }
export interface IncompleteEvidence { tool_use_id: string; reason: 'no-block-line' | 'multiple-block-lines' }
export function collectAttempts(input: { consumerRoot: string; captureDir: string; blockLedgerPath: string; guardLogPath: string; sessionIds: string[] }): { attempts: Attempt[]; incomplete: IncompleteEvidence[] }
export function buildLedger(attempts: Attempt[], stop: { reason: 'time-limit' | 'no-result'; at: string } | null): LedgerLine[]
export function countRounds(lines: LedgerLine[]): number
export function setupStopLine(input: { input: string; code: string; diagnostic: string }): LedgerLine
```
Adjust nullability only where the test forces it (for example the test's `line()` helper in satellite-trial-cases.test.ts builds a LedgerLine with `outcome: 'ok'`, `answers: null`, `phase` a string). U3 imports `LedgerLine` as a type from this path, so keep that name and those fields. `attempt` equals `tool_use_id`. Admitted-call outcome detection (`failed` from a step log or a gate `repairs.json`, `loader-stop` by code) belongs here too, but keep it to what the real files show; collectAttempts in the test only needs `ok` for admitted calls with no failure evidence. Phase: read the consumer's `.spec/workspaces/seo/orchestrator/state.md` `phase:` if present, else null.
Prereqs: none. Shared resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Return a mismatch with the failing output. Exception: none.
- Do not touch other files. Exception: none.
- No broad try/catch, no silent skip of unparseable JSONL lines (a malformed line throws naming file and line).
- Do not run `akrogon verify` or full suites.
- Return a mismatch instead of changing the exported interface. Exception: a revised brief from A.
Reasons restated: tests are locked, U3 and U4 build on this interface, A owns whole-suite proof.

## 6. Ordered steps
1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Write the module (criteria 1 to 5).
3. Run the commands below. Commit.
Advisory size: 1 file, under 16 turns.

## 7. Commands
- `akrogon run-check --name u2-ledger -- bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Test green, typecheck green. One commit, message `feat(pilot-trials): trial run ledger collector and rounds`, no co-author line. Return the commit sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
