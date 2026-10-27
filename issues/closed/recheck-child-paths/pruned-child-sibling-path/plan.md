# Plan: pruned-child-sibling-path

Leaf: `issues/open/recheck-child-paths/pruned-child-sibling-path`
Worktree: `/home/ivan/.akrogon/worktrees/framework/pruned-child-sibling-path`
Seat: A, plan.synthesis.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `workerTranscript` (both branches return the worker's own transcript), `proveAbsentChildTerminal` (the one buggy path computation at line ~244), `rejudgeLatestWorkerStop` (the shared re-judge feeding all three replay routes).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `deriveAgentTranscriptPath` (~line 59, main-session callers, untouched) and the sibling-path helper's home; `AbsentChildJudgment` (~line 1283).
- `.claude/hooks/infrastructure/hook-state.ts` — re-export list for `deriveAgentTranscriptPath`; the new helper exports the same way.
- `.claude/hooks/tests/pruned-child-replay.test.ts` — the leaf's own test; its `childTranscriptPath` copied the buggy layout ("Mirrors deriveAgentTranscriptPath"), the false expectation that let #394 pass.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `RecoveredChildProof` (~line 461); `transcript_path` becomes the sibling path as opaque proof data.
- `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/posttool/skill-completion.ts` — proof consumers (`completeDispatchResult`, `recordEffortEvidence` copy `ctx.recovered_children` verbatim; unchanged).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding read; lessons applied: leaf artifacts in the registered checkout not the worktree, `bun test` needs the `./` prefix, worktree needs `bun install` before checks.

## Decisions

- D1 — Sibling helper in `hook-state-tracking.ts`. New exported `deriveSiblingAgentTranscriptPath(workerTranscriptPath: string | null, agentId: string): string | null` beside `deriveAgentTranscriptPath` (null in, null out), returning `path.join(path.dirname(workerTranscriptPath), 'agent-' + agentId + '.jsonl')`, re-exported through `hook-state.ts` like its neighbour. One place writes the subagent-folder layout; it needs no `sessionId` because the flat layout ignores it.
- D2 — `proveAbsentChildTerminal` call-site swap. Its third parameter `parentTranscriptPath` renames to `workerTranscriptPath` and the child path becomes `deriveSiblingAgentTranscriptPath(workerTranscriptPath, childAgentId)`. `sessionId` stays (still used by `resolveHandbackOffer`, `inspectWorkerTranscript`, and the final attributed-entry filter). Refusal wording unchanged; the named path now resolves to the sibling. The `rejudgeLatestWorkerStop` caller is unchanged — its `parentTranscript` local already is the worker transcript, which `resolveHandbackOffer` also receives.
- D3 — `deriveAgentTranscriptPath` and its other callers untouched. `callingTranscriptPath` (`hook-state-tracking.ts`) and `posttool-taskstop-skill.ts` pass a main-session transcript and are correct (design exclusion; no reported failure).
- D4 — Test file changes (landed at `669ab3f5d` before product code). `.claude/hooks/tests/pruned-child-replay.test.ts`: `seedScenario` writes the worker transcript at `<TEMP_ROOT>/<SESSION>/subagents/agent-<worker>.jsonl` as Claude Code writes it; `childTranscriptPath` becomes the sibling formula; new `doubledChildTranscriptPath` keeps the old doubled formula for the one fixture that must prove it is not read; new `doubled-only` variant writes the child transcript only at the doubled path; criterion-2 cases gain `namesSiblingPath` and `opts` fields, the 'missing' and 'doubled-only' cases assert the refusal names the sibling path, and a new 'no worker transcript on record' case (suspended stop without `agent_transcript_path`) pins the kept 'cannot be derived' refusal; `clearStateArtifacts` removes `<TEMP_ROOT>/<SESSION>` because the shared SESSION/WORKER/CHILD ids now collide on one path set across scenarios; the header comments note the numbering is the file's own.
- D5 — Serial-solo. One implementation unit (helper + call site + export); every wave holds one unit, so A implements the plan itself, no workers.

## Notes for review

- Brief vs design: no conflict. The held B-vs-A disagreement carried from the chart (B reads the operator lock as no automated tests) stands: A keeps no live or model runs; own deterministic tests allowed, and this plan's proofs are the leaf's own `bun test` file.
- `recheck-completion.ts` header comment already says "a launched child with no lifecycle entry proves terminal from its own transcript"; the path detail is in `proveAbsentChildTerminal`'s own comment, which stays accurate (the child's own transcript at the derived path).
- `selftest-timings.json` entry for this file (1092ms) stays; the file's runtime after the change (~1.5s isolate) is within the timing record's role, not a drift the leaf owns.

## Criterion proofs and red evidence

Each observation names the boundary, before/after, the product failure it catches, and the proof command. `TC` = temporary check discarded before the test commit. Sizes: seconds. Rerun trigger for all: any change to `proveAbsentChildTerminal`, the path helpers, or the test file.

Test command (all criteria): `akrogon run-check --name pruned-child-sibling-path -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts`

- C1 (brief 1, bug fix). Boundary: `recheck-completion.ts --step <skill>` replay of a suspended worker stop with one/two pruned children; worker transcript at `<root>/<session>/subagents/agent-<worker>.jsonl`, children beside it. Before: `unresolved: child aChildPruned01 transcript missing or unreadable: <root>/<session>/subagents/<session>/subagents/agent-<child>.jsonl` (the doubled path from the #394 report) on all three routes. After: `completed`, exit 0; the evidence record's `recovered_children[0].transcript_path` equals the sibling path and its sha256 matches the file. Product failure caught: recovery can never succeed for any subagent worker, so content-review cannot close. Tests: "criterion 1: all three replay routes…" and "criterion 5: …the evidence record carries the child proof" (proof-path and sha256 assertions). Red on base: `check pruned-child-sibling-path-base: 1` — criteria 1, 3, 5 fail naming the doubled path `…/sess-pruned-child-replay/subagents/sess-pruned-child-replay/subagents/agent-aChildPruned0N.jsonl`. Green after: `check pruned-child-sibling-path: 0`.
- C2 (brief 2). Boundary: same replay, child transcript absent from the sibling slot. Before = after shape: `unresolved` exit 1 naming the child and `missing or unreadable`; the named path is the sibling path after the fix. Product failure caught: a silent-false proof source (the refusal must name where it looked). Test: criterion-2 case 'missing transcript' with `namesSiblingPath` asserting `out` contains `seeded.childTranscriptPath`. Red on base: same base check — received the doubled path, expected the sibling.
- C3 (brief 3). Boundary: same replay, a passing child transcript written only at the old doubled path `<session>/subagents/<session>/subagents/agent-<child>.jsonl`. Before: recheck completes (exit 0) — the bug literally reads the doubled path. After: `unresolved`, `missing or unreadable` naming the sibling path. Product failure caught: a forged or stale doubled-path file standing in as proof. Test: criterion-2 case 'transcript only at the old doubled path' (`doubled-only` variant). Red on base: `check pruned-child-sibling-path-base-doubled: 1` — `Expected: 1, Received: 0`, `recheck-completion: step 'test-pcr-worker' completed` (shown via TC case reorder; the committed order keeps 'missing' first and the assertion set is identical).
- Kept behavior (plan-added, brief "worker with no transcript keeps today's refusal"). Boundary: suspended stop with `agent_transcript_path` absent and no evidence record; sibling transcript present. Before = after: `unresolved` exit 1 with `cannot be derived`. Test: criterion-2 case 'no worker transcript on record' (`suspendedFields: { agent_transcript_path: undefined }`). Green on base and after (verified in `check pruned-child-sibling-path-base-notx: 1` — the run's 10 expects include this case's 9 passing before the 'missing' case's expected base failure; and in `check pruned-child-sibling-path: 0`).

## Condition checks (decisions traced against criterion conditions)

- "refuses an absent sibling transcript, naming the sibling path" (C2): D2 could refuse at the wrong path or name the wrong path; the `namesSiblingPath` assertion is the case. On base the violation exists (it names the doubled path), so the red is shown by the committed test on the base product code — no temporary product break needed; the traced violation is the live bug.
- "does not read the doubled path" (C3): D2 could keep reading `deriveAgentTranscriptPath` (the exact bug) or any search that still reaches it; the `doubled-only` case fails whenever the doubled file is read. The violation exists on base (recheck completes), so red shown by the committed case via TC reorder — no temporary product break needed.
- "finds every child transcript and records its proof with that sibling path" (C1): D2's proof record writes `childPath` into `RecoveredChildProof.transcript_path`; a proof carrying the doubled path or a proof of a different file is caught by criterion 5's path + sha256 assertions (`transcript_path` equals `seeded.childTranscriptPath`, sha256 of that file). On base the violation exists (no proof is produced; refusal names the doubled path), shown by the base run.
- "cannot be derived when no worker transcript is on record" (kept): D2 must keep the null guard before any read; `deriveSiblingAgentTranscriptPath` returns null on null (D1) and the reason string is unchanged. The 'no worker transcript on record' case is green on base and after — a regression here fails it.
- "no directory search / no widened proof source" (D1, brief "computed once from the fixed layout"): traced — `deriveSiblingAgentTranscriptPath` does a single `path.join`; `proveAbsentChildTerminal` reads exactly `childPath` once. The `doubled-only` case covers any fallback that would still reach the old location; a readdir-based search finding `agent-<child>.jsonl` under the session tree would find the doubled file and fail the case.
- Value trace: `workerTranscript` → `rejudgeLatestWorkerStop.parentTranscript` → `proveAbsentChildTerminal(workerTranscriptPath)` → `childPath` → `readFileSync(childPath)`, refusal strings, `resolveHandbackOffer(childPath,…)`, `inspectWorkerTranscript(childPath,…)`, `RecoveredChildProof.transcript_path` → `recovered` verdict array → `completeDispatchResult` → `recordEffortEvidence`/`effort-evidence.jsonl`. One write of the path value; consumers carry it opaque. Criterion 5 asserts the evidence-record value end to end.

## Waves

Serial-solo (D5): every unit is trivially one edit pass and the test commit already landed.

- Wave 1
  - U1 — `.claude/hooks/infrastructure/hook-state-tracking.ts` (new helper beside `deriveAgentTranscriptPath`), `.claude/hooks/infrastructure/hook-state.ts` (re-export line), `.claude/hooks/scripts/recheck-completion.ts` (import swap, parameter rename, call-site swap). Depends on: test commit `669ab3f5d`. Shared test resource: the committed test file, read-only.
  - Doc line: no agent or human doc is affected — the changed surface is one function's path input inside `recheck-completion.ts`; `proveAbsentChildTerminal`'s own comment already describes reading the child's transcript at the derived path, and `recheck-completion.ts`'s header does not name the layout.

## Verification

- `akrogon run-check --name pruned-child-sibling-path -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/pruned-child-replay.test.ts` — the five tests; green after U1 (`check pruned-child-sibling-path: 0`), red-on-base evidence recorded above (`check pruned-child-sibling-path-base: 1`, `check pruned-child-sibling-path-base-doubled: 1`).
- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck` — green (`check hooks-typecheck: 0`); covers the export and call-site change.
- The leaf file's whole-suite run is `hooks:selftest` inside `framework:verify:core`, reached by `akrogon verify` at merge; `checks.cheap` does not include it, and the brief names no whole-suite requirement.

Size: seconds for the test file, seconds for typecheck. Rerun trigger: any edit to the three product files or the test file.
