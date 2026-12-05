# Sub-brief 1: stop-refusal U1 — shared exit-refusal rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/stop-refusal-u1` (created at the commit recorded in section 4).

## 1. Goal

Build the shared binding/obligation/refusal machinery both worker-exit hooks consume (wave 2 wires the hooks), plus the supporting refactors. Plan decisions D1–D7, D11. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/worker-stop-truth/stop-refusal/plan.md` (read it), design at the same folder's `design.md`.

## 2. Numbered acceptance criteria

1. `infrastructure/skill-log-resolution.ts` exists exporting `resolveSkillLogPath`, `resolveExistingSkillLogPath`, `isStaleLog` with bodies moved verbatim from `posttool/skill-completion.ts` (including `STALE_LOG_TOLERANCE_MS`), and `skill-completion.ts` re-imports them with no behavior change.
2. `infrastructure/exit-refusal.ts` exists exporting `resolveExitBinding`, `extractHandoffLogPaths`, `checkExitObligations`, `refusalReason` exactly per section 4.
3. `infrastructure/effort-evidence.ts` exports `scanWorkerShells` per section 4; `inspectWorkerTranscript` is refactored onto it with byte-identical verdict behavior.
4. `context-delivery.ts` exports `firstWorkerPromptText` (the existing `firstPrompt` refactored onto/exported under that name, same behavior).
5. `SkillDispatch` in `hook-state-core.ts` gains `exit_refusals?: number`; `hook-state-tracking.ts` exports `tryIncrementExitRefusal(windowKey: string): boolean` per section 4; `hook-state.ts` re-exports what the hooks will need.
6. Unit-level tests go green (section 7): in `stop-refusal.test.ts` the `extractHandoffLogPaths`/`resolveExitBinding` assertions inside `c3: the recorded batch-slot prompt…` and `c3: zero or several distinct log_path values…` pass, and `c4: a failed counter write refuses nothing` passes. Hook-driven cases stay red — wave 2 wires them; that is expected, not a defect.
7. No existing test regresses: `context-delivery.test.ts`, `fork-terminal-stop.test.ts`, `subagent-stop-handler.test.ts`, `subagent-stop-completion.test.ts`, `crashed-child-stop.test.ts`, `phase-advance-replays.test.ts` all pass exactly as before.
8. `bun run hooks:typecheck` is clean for everything you touched.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` lines ~973, ~1063–1113 (the three functions to move, verbatim)
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `launchResultTaskId`, `noticeTag`, `contentBlocks`, `readTranscriptEntries`
- `.claude/hooks/infrastructure/context-delivery.ts` — `firstPrompt`, `checkContextDelivery`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `resolveDispatchByAgent`, `claimDispatch` (mutation pattern), `readLedgerEntry`
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `mutateHookStateStrict`
- `.claude/hooks/infrastructure/running-dispatches.ts` — candidate shape (read its logic; you cannot call `isInlineSkill` cheaply the same way — copy the filter shape with the same import)
- `.claude/hooks/infrastructure/paths.ts` — `normalizeRepoRelative`
- `.claude/hooks/tests/stop-refusal.test.ts` and `handback-refusal.test.ts` — the planned tests you must make pass (never edit them); note they hand-type your module contracts, so your real exports must match those shapes exactly
- This skill folder's `ponytail.md` rules apply: reuse, shortest correct diff, no unrequested abstraction.

## 4. Change list and needed interfaces

Files you own in this unit: `.claude/hooks/infrastructure/skill-log-resolution.ts` (new), `.claude/hooks/infrastructure/exit-refusal.ts` (new), `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/infrastructure/context-delivery.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/posttool/skill-completion.ts` (import-only edit). Chunks that must land first: none. Creation commit: filled by A at worktree creation — `77944a888d`. Shared test resource: none beyond the file runs in section 7.

Exact contracts:

```ts
// infrastructure/skill-log-resolution.ts — moved verbatim, exported:
export function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null
export function resolveExistingSkillLogPath(logPath: string | null, handoff: ParsedHandoff | null): string | null
export function isStaleLog(logPath: string, openedAt: number): boolean
```

```ts
// infrastructure/effort-evidence.ts
export interface ShellScan {
  launches: Array<{ toolUseId: string | null; taskId: string | null; index: number }>;
  notices: Array<{ taskId: string | null; toolUseId: string | null; status: string | null; index: number }>;
  taskStops: Array<{ taskId: string; index: number }>;
}
export function scanWorkerShells(transcriptPath: string, agentId: string, sessionId: string): ShellScan
```

`scanWorkerShells` scans the attributed entries (`entry.agentId === agentId && entry.sessionId === sessionId`) once: background `Bash` tool_use blocks are `launches` (toolUseId = block id, taskId filled later through the existing `launchResultTaskId` against attributed entries); host `<task-notification>` entries (the exact parse `inspectWorkerTranscript` uses today) are `notices`; `TaskStop` tool results are `taskStops` — a tool_result for a `TaskStop` tool_use whose text parses JSON with a string `task_id` field (observed shape `{"message":"Successfully stopped task: <id> ...","task_id":"<id>","task_type":"local_bash"}`), plus entries whose `toolUseResult` object carries a string `task_id` paired with a `TaskStop` tool_use. Only Bash launches, not Agent launches. Refactor `inspectWorkerTranscript` to consume this scan: its closing rule stays exactly `notice.status === 'completed'` keyed on the launch's toolUseId with the terminal-entry bounds it has today — its returned verdicts must be byte-identical. Agent launches keep their existing handling inside `inspectWorkerTranscript` (they are irrelevant to shells).

```ts
// infrastructure/hook-state-core.ts — SkillDispatch gains, near claimed_at:
exit_refusals?: number;
// infrastructure/hook-state-tracking.ts
export function tryIncrementExitRefusal(windowKey: string): boolean
```

`tryIncrementExitRefusal` increments inside `mutateHookStateStrict` only when the record exists, `claimed_at === undefined`, `completed_at === undefined`, and `(record.exit_refusals ?? 0) < 2`; it returns whether it incremented. A throw from the strict mutation is caught and returns false. Nothing else touches the counter: the existing field-by-field copy paths in `bindDispatchAgentInState`/`openDeclaredOutputWindow` are unchanged, so retry records start at zero by construction.

```ts
// infrastructure/context-delivery.ts — export the existing first-prompt logic:
export function firstWorkerPromptText(content: string, agentId: string): { prompt: string } | { verdict: DeliveryVerdict }
```
(The existing `firstPrompt` becomes this exported function; `checkContextDelivery` uses it exactly as before.)

```ts
// infrastructure/exit-refusal.ts
export interface ExitObligations { unmetLogPath: string | null; openShellIds: string[] }
export function resolveExitBinding(sessionId: string, agentId: string, transcriptPath: string | null, state: HookStateData): SkillDispatch | null
export function extractHandoffLogPaths(prompt: string): string[]
export function checkExitObligations(dispatch: SkillDispatch, input: {
  transcriptPath: string | null; replyText: string | null; includeShells: boolean;
}): ExitObligations
export function refusalReason(obligations: ExitObligations): string
```

`resolveExitBinding` rules (design item 4 verbatim):
- First: `resolveDispatchByAgent(sessionId, agentId, state)`; a bound record wins, whatever its skill kind. If it is claimed or completed, still return it — the obligation/cap logic decides (the cap helper refuses the increment on claimed/completed records).
- Otherwise, `transcriptPath` must exist and its first prompt (through `firstWorkerPromptText`; any verdict means no binding) must start with `Base directory for this skill`. Collect `extractHandoffLogPaths(prompt)`: the distinct values of every `"log_path"\s*:\s*"..."` inside every `## Handoff` section of the prompt (a section spans from a line matching /^## Handoff/ to the next line matching /^## (?!Handoff)/ or end of prompt; a first empty `## Handoff` block followed by a real one yields the real one's value). Zero distinct values or more than one: no binding.
- Candidates: open fork dispatches of the session, `completed_at === undefined && agent_id === undefined` and not inline — use the same `isInlineSkill` exclusion `running-dispatches.ts` uses (import it from `skill-registry`). Bind when exactly one candidate's declared log path — normalize through `normalizeRepoRelative` on both sides, comparing the dispatch record's `log_path` field and the handoff file's `outputs.log_path` equivalently — equals the prompt's single value. Zero or several matches: null.
- It never mutates state.

`checkExitObligations` rules:
- Log obligation: parse the dispatch handoff through `parseHandoffFile(dispatch.handoff_path)`; no handoff or no declared `outputs.log_path` means no log obligation. Otherwise run `checkContextDelivery({ transcriptPath: input.transcriptPath, agentId: dispatch.agent_id ?? null })` inside try/catch: a fail verdict or a throw drops only the log obligation (never the shell one). When delivery passes, resolve the log exactly as completion does: `resolveSkillLogPath(handoff, input.replyText ?? undefined)` then `resolveExistingSkillLogPath` against the filesystem, then `isStaleLog(resolved, dispatch.opened_at)`. Absent or stale → `unmetLogPath` is the declared path normalized repo-relative; present and fresh → null.
- Shell obligation (only when `input.includeShells`): run `scanWorkerShells(transcriptPath, agentId, sessionId)` with the dispatch's `agent_id`/session when both exist; a launch is open when no `notice` later than it names it (by toolUseId, and taskId when the launch recorded one) with status in `completed|failed|killed|stopped`, and no `taskStops` entry later than it names its task id. A launch whose taskId is null stays open at the gate regardless of TaskStop results. `openShellIds` lists each open launch's taskId when present else its toolUseId, deduped, in transcript order. Unreadable/missing transcript: an empty scan (no shells), never a throw.
- When `transcriptPath` is null or the dispatch has no `agent_id`, the shell scan is skipped (empty).

`refusalReason`: one plain sentence per obligation, joined. The log part reads `Write your log to <path> before ending your run.` (exact `<path>` = `unmetLogPath`). Each shell part reads `background shell <id> is still open; stop it with TaskStop <id>` — the tests match `TaskStop <id>` as a substring; keep that fragment exact.

## 5. Do-not, reasons and exceptions

- Never edit any file under `.claude/hooks/tests/` — planned tests are frozen; a red or wrong one is a mismatch returned to me. Exception: none.
- Do not edit `subagentstop-skill.ts`, `pretool-handback.ts`, `settings.json`, `AREA.md` or `hook-syntax.test.ts` — wave 2 owns them. Exception: none.
- Do not change `inspectWorkerTranscript`'s returned verdicts, statuses or Agent-launch handling; `absent-child-proof.ts`, `recheck-completion.ts` and `phase-advance-replays.test.ts` rely on them byte for byte. Exception: none.
- Do not add fallbacks, broad catch-alls, or unrequested configurability; the only sanctioned catch is the two the contract names (delivery check, counter mutation). Reason: the design's fail-open/fail-closed split is deliberate. Exception: none.
- Do not copy the three log-resolution functions — move them; duplication is the bug class this leaf removes. Exception: none.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside: commit it as WIP and `git reset --soft <creation commit>` before your final commit, so I cherry-pick exactly one commit. Exception: none.
- Run commands unattended: no prompts, no poll or sleep loops; run a slow command once in the foreground with the timeout above its expected run time. Re-express a harness denial inside the same grant (simpler command, the configured runner, your own read/edit tools); when nothing works, return a mismatch with the denial text verbatim. Never name an env file path on a command line. Reason: no human answers you. Exception: none.
- A mismatch (conflicting requirement, wrong interface, scale evidence) is returned with the smallest brief correction, never fixed by changing scope yourself. Exception: a revised brief from me.

## 6. Ordered steps

1. Move the three log-resolution functions into `skill-log-resolution.ts`; point `skill-completion.ts` at it. Run `bun run hooks:typecheck`.
2. Add `scanWorkerShells` and refactor `inspectWorkerTranscript`; run `fork-terminal-stop` + `crashed-child-stop` + `phase-advance-replays` tests.
3. Export `firstWorkerPromptText`; run `context-delivery` tests.
4. Add `exit_refusals`, `tryIncrementExitRefusal`, hook-state.ts re-exports.
5. Write `exit-refusal.ts`. Run the targeted assertions.
6. Final: full targeted list, typecheck, commit everything as ONE commit.

Advisory size: 8 files, under 45 turns.

## 7. Commands

Run each through `akrogon run-check --name u1-<label> -- <cmd>` from the worktree, citing the printed `check u1-<label>: <exit> <path>` line:

- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts` — after your work the three unit cases pass; other cases may stay red (expected: exactly 11 pass / 9 fail; if the numbers differ, report which cases surprise you).
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/context-delivery.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` — green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/crashed-child-stop.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts` — green.
- `bun test --isolate --timeout=30000 ./.claude/hooks/tests/subagent-stop-handler.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts` — green.
- `bun run hooks:typecheck` — clean.

Note: the `c4: a failed counter write` case takes ~5 s by design (state lock obstruction). `c3: zero or several…` has one later hook-driven assertion that stays red until wave 2 — the extraction assertions inside it are yours.

## 8. Done-when, evidence and report

Acceptance: criteria 1–8 with pasted check lines. Commit ONE commit on top of the creation commit with message starting `stop-refusal U1:` and report the commit id. Report back whole:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
