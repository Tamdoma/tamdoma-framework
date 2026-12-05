# Plan: stop-refusal

Synthesis from `brief.md` and `design.md` in this folder, 2026-12-04. Read those first; they are the contract. This plan resolves every `Open for the plan:` in the design.

## Decisions

- **D1 Module layout.** Two new infrastructure modules plus one new pretool hook:
  - `.claude/hooks/infrastructure/skill-log-resolution.ts` — `resolveSkillLogPath`, `resolveExistingSkillLogPath`, `isStaleLog` (plus the `STALE_LOG_TOLERANCE_MS` constant) moved verbatim out of `posttool/skill-completion.ts`; skill-completion imports them back. The completion rule the obligation check shares is literally the same code, satisfying the design's "shared, not copied". No behavior change: existing completion tests (green on main) are the proof.
  - `.claude/hooks/infrastructure/exit-refusal.ts` — the one obligation rule: binding resolution, log obligation, shell obligation (gate only), refusal text, and the first-prompt `## Handoff` log-path extraction. Imported by `posttool/subagentstop-skill.ts` and `pretool/pretool-handback.ts`.
  - `.claude/hooks/pretool/pretool-handback.ts` — the new PreToolUse hook, exporting `handleHandbackPretool(raw)` for in-process tests, mirroring `handleSubagentStop`'s testability precedent.
- **D2 Open item — copy paths.** Every live-record copy path is enumerated: `bindDispatchAgentInState`'s replacement record and fresh-created record, and `openDeclaredOutputWindow`'s admission record, all construct `SkillDispatch` object literals field by field — none copies `exit_refusals`, so a retry record starts at zero refusals with no code change. `preserveAttemptRecord` builds an `AttemptRecord`, a different type that never rebuilds a live dispatch (verified: no write of `state.skill_dispatches[x]` reads from an attempt record; replay recheck claims or rebinds live records through `bindDispatchAgentInState`). The counter therefore needs no copy handling anywhere; the proof is the retry test in criterion 4 plus a static reading recorded in the report.
- **D3 Open item — handed-back read.** The stop hook reads the ledger entry directly: `readLedgerEntry(readHookState(true), sessionId, agentId)?.handback !== undefined` before recording. `evaluateAgentStop` already reads the same entry inside its verdict (its `missing-handback` condition keys on `entry?.handback`), so a second read in the same fresh snapshot is coherent and costs nothing; the alternative (extending `evaluateAgentStop`'s return) would change a verdict type consumed by the re-judge and replay for data they already have. A handback racing in after this read can only make the verdict suspended at `recordAgentStop`'s re-evaluation under the ledger write — never a wrongful refusal, because refusal requires a terminal verdict, and a terminal verdict under an offered handback implies the handback is already on the ledger.
- **D4 Refusal counter.** `SkillDispatch` gains optional `exit_refusals?: number`. One helper in `hook-state-tracking.ts`: `tryIncrementExitRefusal(windowKey): boolean` — inside `mutateHookStateStrict`, increments only when the record exists, `claimed_at === undefined`, `completed_at === undefined` and `(exit_refusals ?? 0) < 2`; returns whether it incremented. On any throw the catch at the call site treats it as not-incremented (a failed write refuses nothing, design item 6). Both exits share the counter because the helper keys on the dispatch record alone.
- **D5 Binding.** `resolveExitBinding(sessionId, agentId, transcriptPath, state)`: first `resolveDispatchByAgent`; if none, read the worker's first prompt through the same extraction `checkContextDelivery` uses (exported from `context-delivery.ts` as `firstWorkerPromptText(content, agentId)` — the `firstPrompt` scan refactored to return the text, verdict logic unchanged); if it does not start with `Base directory for this skill`, no binding. Collect every `"log_path"\s*:\s*"..."` match inside every `## Handoff` section of the prompt text (a section runs from a line `## Handoff` to the next `## ` heading or end); zero distinct values or several: no binding. Candidates as `runningDispatches` lists them (same session, `completed_at`/`agent_id` absent, non-inline); exactly one candidate whose `normalizeRepoRelative(record.log_path)` equals the normalized extracted value: bound. None or several: no binding. Binding never mutates state — an unbound worker's stop still holds, exactly as today.
- **D6 Log obligation.** Given the bound dispatch and the reply text (`last_assistant_message` at the stop, `tool_input.message` at the gate): parse `parseHandoffFile(dispatch.handoff_path)?.handoff`; run `checkContextDelivery` on the worker transcript — a fail or a throw drops the log obligation entirely (never the shell one). Otherwise resolve exactly as completion does: `resolveSkillLogPath(handoff, reply)`, then `resolveExistingSkillLogPath`, then `isStaleLog(path, dispatch.opened_at)`. Unmet when a path was named (resolved or declared non-null) and the file is absent or stale; met when the log exists fresh or no path is named anywhere (positional shape — nothing to refuse, completion itself passes those).
- **D7 Shell obligation (gate only).** `effort-evidence.ts` gains one scan `scanWorkerShells(transcriptPath, agentId, sessionId)` returning every background Bash launch keyed by `launchResultTaskId` (tool-use id, task id, launch index), every `<task-notification>` (task-id, tool-use-id, status, index) and every `TaskStop` result (task_id, index) — raw facts, no closing verdict. `inspectWorkerTranscript` is refactored onto this scan with its closing logic unchanged (`completed`-only, tool-use-id keyed, bounded by the terminal entry) so its verdicts, `absent-child-proof.ts`, `recheck-completion.ts` and `phase-advance-replays.test.ts` do not change. The gate closes a launch when any notice after its launch matches the launch's tool-use id with `<status>` in `completed|failed|killed|stopped` and, when the launch recorded a task id, the notice's task id equals it; or when any `TaskStop` result after the launch names the launch's task id (`toolUseResult.task_id`, the shape recorded in the handback-deny probe and the outcome-spine fixture). A launch whose result recorded no task id stays open forever at the gate (the gate can never prove it closed — fail-safe toward refusal, and the recorded launches all record one). A shell denied this way is named by its task id in the refusal.
- **D8 Stop-exit flow.** In `handleSubagentStop`, after the offer wait/re-resolve and before `recordAgentStop`: read fresh state; pre-judge `evaluateAgentStop(state, sessionId, agentId, { offer, background_tasks })`; handed-back from the ledger per D3. Refuse when all of: verdict `terminal`; not handed back; a binding resolves; log obligation unmet; `tryIncrementExitRefusal` returns true. On refusal: print exactly `{"decision":"block","reason":<text>}` on stdout, refresh the lease (same form as today), write nothing to the ledger, return `'refused'` (added to `StopOutcome`). Otherwise today's path runs byte-for-byte. The reason names the log path and instructs: `Write your log to <path> before ending your run.`.
- **D9 Gate-exit flow.** `pretool-handback.ts` reads stdin (`readHookStdinJson`); without `session_id`/`agent_id` or without a binding, exit 0 silent. Transcript path: `deriveAgentTranscriptPath(raw.transcript_path, sessionId, agentId)`. Obligations per D6+D7. If any unmet and `tryIncrementExitRefusal` increments: print exactly `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":<text>}}` on stdout, exit 0. Otherwise exit 0 silent (cap reached = today's path). The reason names the log path when unmet and each open shell: `background shell <id> is still open; stop it with TaskStop <id>`. Registration: `.claude/settings.json` PreToolUse matcher `SubagentHandback`, timeout 8, no `onFailure` (a hook failure or timeout falls open to today's path, design item 8).
- **D10 stdout hygiene.** Every `console.log` in `subagentstop-skill.ts` (the warning prints) becomes `console.error`; the only stdout write in either hook is the decision JSON. Proven by the spawned-hook test asserting stdout is exactly one JSON line on a refusal and empty otherwise.
- **D11 Refusal counter semantics at held/unbound stops.** The counter increments at the moment of refusal, on the bound record — including a prompt-bound unbound dispatch: the record the worker will eventually complete against is the same one, so the cap survives the receipt drain. The increment precedes printing (test-and-set is the refusal itself; a print without increment is impossible by construction).
- **D12 Tests location.** Two new files: `.claude/hooks/tests/stop-refusal.test.ts` (stop exit, binding, cap — criteria 1, 3, 4, 5) and `.claude/hooks/tests/handback-refusal.test.ts` (gate exit — criterion 2 plus the cross-exit cap case). `hook-syntax.test.ts`'s critical-hooks list gains `pretool/pretool-handback.ts`. No paid or live run: standing design holds — probes already observed host behavior, model compliance is not tested.

## Read-first list

- `.claude/hooks/posttool/subagentstop-skill.ts` — the stop hook being changed (offer wait, `recordAgentStop`, held path)
- `.claude/hooks/posttool/skill-completion.ts` — the log-resolution rule being shared verbatim (`resolveSkillLogPath`, `resolveExistingSkillLogPath`, `isStaleLog`)
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript`, `launchResultTaskId`, notice parsing, `resolveHandbackOffer`, `waitForForkComplete`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStop`, `recordAgentStop`, `mutateHookStateStrict` users, `bindDispatchAgentInState`/`openDeclaredOutputWindow` copy paths, `deriveAgentTranscriptPath`
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `mutateHookStateStrict`
- `.claude/hooks/infrastructure/running-dispatches.ts` — candidate listing for unbound binding
- `.claude/hooks/infrastructure/context-delivery.ts` — first-prompt extraction + `checkContextDelivery`
- `.claude/hooks/infrastructure/session-lease.ts` — `refreshLease`/`leaseNow`
- `.claude/hooks/tests/fork-terminal-stop.test.ts` + `subagent-stop-handler.test.ts` — seeding helpers (`seedAdmission`, `seedForkedBinding`, `writeVerifiedForkTranscript`) and the ledger harness
- `.claude/hooks/tests/harness/paged-prompt.ts` — valid fingerprinted prompt builder
- Fixtures: `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p10-fork.jsonl` + `events-p10.jsonl`, `subagent-stop-completion/run-a-subagentstop.json`, `context-delivery/recordings/batch-slot/transcript.jsonl`; probe payload shapes `issues/chart/worker-stop-truth/direct/payloads/probe{1,5}*.jsonl`
- `.claude/hooks/AREA.md` (doc contract), `.claude/settings.json` (hook registration)
- `learnings/LESSONS.md` consulted — relevant: 2026-09-13/2026-10-03 bun test paths need the `./` prefix; 2026-10-29 veto-recovery lesson (check each verdict's recovery in every reachable state — applied to the capped-exit path)

## Interfaces

```ts
// infrastructure/skill-log-resolution.ts (moved verbatim from skill-completion.ts)
export function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null
export function resolveExistingSkillLogPath(logPath: string | null, handoff: ParsedHandoff | null): string | null
export function isStaleLog(logPath: string, openedAt: number): boolean

// infrastructure/context-delivery.ts (addition; firstPrompt refactored onto it)
export function firstWorkerPromptText(content: string, agentId: string): { prompt: string } | { verdict: DeliveryVerdict }

// infrastructure/effort-evidence.ts (addition; inspectWorkerTranscript refactored onto it)
export interface ShellScan {
  launches: Array<{ toolUseId: string | null; taskId: string | null; index: number }>;
  notices: Array<{ taskId: string | null; toolUseId: string | null; status: string | null; index: number }>;
  taskStops: Array<{ taskId: string; index: number }>;
}
export function scanWorkerShells(transcriptPath: string, agentId: string, sessionId: string): ShellScan

// infrastructure/hook-state-core.ts — SkillDispatch gains `exit_refusals?: number`
// infrastructure/hook-state-tracking.ts
export function tryIncrementExitRefusal(windowKey: string): boolean

// infrastructure/exit-refusal.ts
export interface ExitObligations { unmetLogPath: string | null; openShellIds: string[] }
export function resolveExitBinding(sessionId: string, agentId: string, transcriptPath: string | null, state: HookStateData): SkillDispatch | null
export function checkExitObligations(dispatch: SkillDispatch, input: {
  transcriptPath: string | null; replyText: string | null; includeShells: boolean;
}): ExitObligations  // includeShells true only at the gate
export function refusalReason(obligations: ExitObligations): string

// pretool/pretool-handback.ts
export function handleHandbackPretool(raw: Record<string, unknown>): 'denied' | 'allowed'
// subagentstop-skill.ts — StopOutcome gains 'refused'
```

## File/criterion checklist and waves

### Wave 1

**U1 — shared rule.** Owns `.claude/hooks/infrastructure/exit-refusal.ts` (new), `skill-log-resolution.ts` (new), `effort-evidence.ts`, `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts` (re-export), `context-delivery.ts`, `posttool/skill-completion.ts` (re-import only). No dependency. Makes the binding/obligation unit cases in both test files green.

### Wave 2 (both need U1)

**U2 — stop exit.** Owns `.claude/hooks/posttool/subagentstop-skill.ts` and the `hook-syntax.test.ts` critical-list line. Makes the `stop-refusal.test.ts` hook cases green.

**U3 — handback gate.** Owns `.claude/hooks/pretool/pretool-handback.ts` (new), `.claude/settings.json`, `.claude/hooks/AREA.md` (one line). Makes the `handback-refusal.test.ts` hook cases green.

U2/U3 share no owned path and no test resource; the counter helper they share is read-only consumption of U1. Wave 1 holds one unit, wave 2 holds two.

### Checklist (file → criterion)

| Path | Criterion |
|---|---|
| `infrastructure/exit-refusal.ts` | 1, 2, 3, 4 (rule) |
| `infrastructure/skill-log-resolution.ts` + `skill-completion.ts` | 1, 2 (shared resolution) |
| `infrastructure/effort-evidence.ts` | 2 (shell liveness), inspectWorkerTranscript unchanged |
| `infrastructure/hook-state-core.ts`, `hook-state-tracking.ts` | 4 (counter) |
| `infrastructure/context-delivery.ts` | 3 (first-prompt extraction shared) |
| `posttool/subagentstop-skill.ts` | 1, 4, 5 |
| `pretool/pretool-handback.ts` + `.claude/settings.json` | 2, 4, 5 |
| `.claude/hooks/tests/stop-refusal.test.ts`, `handback-refusal.test.ts` | all proofs |

Docs: `.claude/hooks/AREA.md` gains one line for `pretool-handback.ts` (U3) and its subagentstop line is corrected for the refusal (U2). No other agent or human doc is affected: README/docs index no hook-by-hook behavior; `hook-syntax.test.ts`'s critical list is a test file, updated with the reason "new hook must load".

## Changed existing tests (criterion 5)

Survey of every test driving `handleSubagentStop` or spawning the stop hook across `subagent-stop-handler`, `fork-terminal-stop`, `subagent-stop-completion`, `crashed-child-stop`, `stop-rejudge-ledger-order`, `stop-excluded-worker`, `batch-scratch-completion`, `completion-result-notice`, `lost-receipt-replay`, `phase-advance-replays`: **no existing test asserts the refusal shape**. The refusal requires all of: a bound (or prompt-bindable) dispatch, a terminal verdict, no handback on the ledger, passing context delivery, and a missing/stale declared log. Every missing-log stop test escapes at least one conjunct: `2f`/`effort-f` record a ledger handback first (never refused); `delivery-d`/`effort-o` fail context delivery (log obligation dropped); positional `effort-k/l/m/n` bind through the positional args key whose prompt carries no `## Handoff` and which name no log path; every `fork-terminal-stop` replay writes a fresh success log before the completing stop; synchronous `complete()`-driven tests never pass through the stop hook. If implementation uncovers a regression the survey missed, the failing test is named in `implementation/report.md` with the reason, per criterion 5 — expected count: zero.

## Criterion proofs

### Criterion 1 — plain-reply stop refusal

- Observation: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/stop-refusal.test.ts`. Real boundary: the in-process hook entry `handleSubagentStop` against seeded dispatch state and transcript files, plus one spawned-hook run for stdout. Cases: terminal plain-reply stop, log absent → outcome `refused`, exactly `{"decision":"block","reason":...}` printed naming the log path, zero stop events on the agent ledger, lease file refreshed, dispatch unclaimed; write the log fresh → next stop completes DONE; HALT reply without log → refused the same way; log written before admission (mtime older than `opened_at` − tolerance) → refused as stale. Size: seconds. Rerun trigger: any edit under the owned surfaces.
- Red at planning: outcome is `completed` with NO_LOG where `refused` is expected — the behavior does not exist on main (recorded below).
- Condition traces:
  - *"resolved as completion resolves it (the reply's Log: line, then the declared path)"* — case present: stop whose reply carries `Log:` for a fresh file while the declared path is absent completes without refusal; the inverse (reply names nothing, declared absent) refuses. Both exercised through the same `resolveSkillLogPath` completion uses — the sharing is structural (one function), so a divergence between completion and refusal cannot exist by construction; the traced residual (a completion-only branch the obligation check must not inherit, e.g. the positional no-path pass) is covered by the positional case in criterion 4's matrix.
  - *"write no stop event to the agent ledger"* — case present: ledger event count for the agent is zero after a refused stop; shown red at planning by the violation itself (today the event is written — the red output shows the count mismatch).
  - *"refresh the session lease"* — case present: lease file timestamp/content advances on a refused stop (seeded stale lease). Violation shape is unreachable before the change exists; the test's red on main is the missing refusal outcome, and the lease assertion is in the same case so a regression writing the refusal but skipping the refresh fails it at implement time.
  - *"After the log is written, the worker's next stop completes as today"* — case present (two-stop sequence in one test).
  - *"A HALT reply without its log is refused the same way"* — case present.

### Criterion 2 — SubagentHandback gate

- Observation: `bun test --isolate --timeout=30000 ./.claude/hooks/tests/handback-refusal.test.ts`. Real boundary: `handleHandbackPretool` in-process plus one spawned run of `pretool-handback.ts` for exact stdout. Cases on the recorded p10 fork transcript (delivery fails pre-fingerprint, shell completes by notice): call passes with no output. With the completion notice removed: denied, reason names shell `b8d6j46tp` and `TaskStop b8d6j46tp`, and does not name the log (delivery failure dropped only the log obligation). Notice status flipped to `failed`: passes. Notice removed, a `TaskStop` tool_use+result pair for `b8d6j46tp` inserted before the handback: passes. Delivery-passing synthetic transcript, log absent, no shells: denied naming the log path. Log fresh or reply `Log:` line fresh: passes silently. `inspectWorkerTranscript` verdicts unchanged: proven structurally (closing logic moved verbatim, statuses fixed to `completed` at its call) plus the existing green suite (`fork-terminal-stop`, `crashed-child-stop`, `phase-advance-replays`) rerun in implementation. Size: seconds. Rerun trigger: edits to the gate, the scan or transcript fixtures.
- Red at planning: module absent — `Cannot find module '../pretool/pretool-handback'` (recorded below). This is the only possible red for a greenfield hook; the refusal cases additionally fail their assertions on `allowed` where `denied` is expected once the import resolves.
- Condition traces:
  - *"A shell counts as closed after a notice with status completed/failed/killed/stopped, or after a TaskStop result"* — four cases present (completed in the recording, failed flip, TaskStop pair, open when the notice is removed). The `killed`/`stopped` statuses share the same code path as `failed` — one set-membership test — and are covered by a parameterized loop over the three non-completed statuses.
  - *"launches keyed on the launch result's task id"* — the TaskStop case is decisive: the result names only the task id; a tool-use-keyed implementation would leave the shell open and fail the case.
  - *"A worker whose context delivery failed has no log obligation but keeps the open-shell one"* — case present: the notice-removed p10 variant asserts denial and asserts the reason carries no log path.
  - *"A call with the log fresh and no open own shell passes with no output"* — case present, including stdout emptiness.
  - *deny names the log path and each open shell* — two-open-shells synthetic case: both ids in one reason.

### Criterion 3 — binding

- Observation: same two test commands. Cases:
  - Two open unbound fork dispatches in one session, two workers whose prompts carry different `log_path` values: each stop is refused for its own dispatch (the refusal reason names that dispatch's log path), and each dispatch's counter increments, never the other's.
  - The recorded batch-slot prompt (`context-delivery/recordings/batch-slot/transcript.jsonl`, verbatim first prompt opening with an empty `## Handoff` block): unit-level — extraction yields exactly one log path (`/.spec/development/logs/dev-extract-batch/2026-10-05-ctxacc-r1-b2.md`) and `resolveExitBinding` against a seeded matching dispatch returns that dispatch. End-to-end — a synthetic prompt of the same shape (empty first `## Handoff` block, real second) drives a refusal.
  - Negatives: a child-Agent prompt without the header is never refused (stop held, counter untouched); a prompt whose log matches no open dispatch — no refusal; one log value matching two open dispatches — no refusal; a prompt with zero or two distinct `log_path` values across its `## Handoff` sections — no refusal.
- Condition traces: *"Several values, or none: no binding"* — parameterized extraction cases. *"A prompt matching two dispatches is not refused"* — case present. *the binding never mutates state* — asserted indirectly: after a negative case the stop outcome is `held` exactly as today.

### Criterion 4 — cap and exclusions

- Observation: same two commands. Cases: two refusals of one dispatch then the third stop completes with `NO_LOG` evidence and counter stays 2; the gate shares the counter (one stop refusal + one gate denial → the next gate call passes silently); claimed dispatch never refuses (claim seeded before the stop); completed dispatch never refuses; handed-back stop never refuses (ledger handback + missing log → today's NO_LOG completion, counter absent); retry record starts at zero (rebind replacement after the first record reached 2 — refusal fires again); failed counter write refuses nothing (state lock path obstructed, `tryIncrementExitRefusal` throw caught → today's path); a positional dispatch (no handoff, no log path) is never refused; the still-flushing transcript case below.
- *"A stop whose offer is unknown on first read is judged after the offer wait"* — case present: the transcript file ends with a truncated final line at first read; a detached `sh -c 'sleep 0.3; cat part2 >> file'` process completes it while the hook's `waitForForkComplete` polls (the poll blocks the event loop, so the appender must be a separate process — a `setTimeout` writer can never fire). The refused outcome proves the decision followed the wait: without it the stop suspends on `offer-unknown` and is never refused.
- *"A failed counter write refuses nothing"* — case at the helper boundary: corrupt/unwritable state path, helper returns false, hook takes today's path.
- Condition trace — *"a retry record starts at zero"*: proven per D2 by construction (literal construction sites enumerate fields) plus the rebind case above, which fails if any copy path starts copying the counter.
- *cap counts across both exits* — the cross-exit case sits in `handback-refusal.test.ts` because it drives both handlers.

### Criterion 5 — stdout hygiene and changed tests

- Observation: spawned-hook runs in both test files assert stdout is exactly one line of decision JSON on a refusal and empty on a pass; a static case asserts `subagentstop-skill.ts` contains no `console.log` (warnings moved to stderr). Changed existing tests: none, per the survey above (stated here with the reason: no existing test exercises the all-conjuncts refusal shape). Size: seconds.
- Red at planning: the spawned stop hook today prints nothing (no refusal exists) — the exact-stdout assertion fails on empty stdout.

## Red evidence at planning

Both runs red on main exactly where the new behavior is expected, kept under `implementation/`:

- `check stop-refusal-red-stop: 1 implementation/check-stop-refusal-red-stop-1796344418699-3323894.log` — 12 fail / 8 pass. Every refusal case fails on the missing behavior: `the stop is refused — Expected: "refused" Received: "completed"` for the terminal, HALT, stale, cap, retry and flushing cases; `infrastructure/exit-refusal.ts not implemented` for the binding extraction cases; `the counter helper exists` for the counter-write case; empty stdout and the surviving `console.log` call sites for the c5 hygiene cases. The 8 passes are exactly the exclusion guards that pin unchanged behavior on main (handed-back, claimed, completed, positional, reply `Log:` line, no-header/no-match/two-match binding negatives) — they are green both before and after by design and prove the refusals do not leak outside the rule.
- `check stop-refusal-red-gate: 1 implementation/check-stop-refusal-red-gate-1796344419055-3324054.log` — all 12 fail: `pretool/pretool-handback.ts not implemented` for every gate case (the only possible red for a greenfield hook) and `Module not found` for the spawned c5 case. Typecheck at the test commit: `bun run hooks:typecheck` green (tests hand-type the not-yet-existing contracts and cast outcomes compared against the not-yet-existing `'refused'` literal).

## Notes for review

- Brief/design agreement: no conflicts found.
- Real open limitation preserved: a worker never offered a handback that ends with a plain reply while its own shell runs is suspended, not refused, and gets no stall notice (design item 9) — the stop refusal covers the log obligation only at the plain-reply exit.
- Model-choice: none — every proof is mechanical; no criterion decides a model's choice.
- No new proof machinery: every proof runs through the repo's `bun test` runner on files under `.claude/hooks/tests/`; fixtures are the committed recordings plus synthetic payloads in the recorded shapes.
- No paid or live runs; no credentials named by the design. `akrogon status` shows no `Missing:` lines; the three GOOGLE_OAUTH names on the leaf belong to other lanes of the repo and are not inputs to any proof here.
- Not serial-solo: wave 1 holds U1; wave 2 holds U2+U3.
- Restart boundaries: none needed — all proofs are seconds-scale local runs.

## Implementation notes

2026-12-04 implement A, two implementation-only ownership corrections inside the plan's own scope:

1. The `.claude/hooks/AREA.md` subagentstop line correction moved from U2 to U3, which already owns a line of the same file. U2 and U3 land in the same wave; a file owned by both splits the wave for no behavioral reason. Both lines are one- or two-line edits.
2. The `hook-syntax.test.ts` critical-list line for `pretool/pretool-handback.ts` moved from U2 to U3. The list entry fails `File not found` wherever the hook file is absent, so the line must land in the same commit as the hook file it names — which U3 owns; in U2's commit it would make `hook-syntax.test.ts` red on its own. The plan's stated ownership was inconsistent with its own green-target rule; no criterion, decision or proof command changes.
