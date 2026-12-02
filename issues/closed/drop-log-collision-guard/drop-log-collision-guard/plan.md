# Plan: drop-log-collision-guard

Slot A synthesis. Brief and design read from the leaf folder; live surfaces read in the worktree `/home/ivan/.akrogon/worktrees/framework/drop-log-collision-guard` (HEAD == base `538f99ce310f`).

## Read-first list

- `.claude/hooks/pretool/pretool-skill.ts` — the guard block inside `runAdmission` (~lines 402–465) and its guard-only helpers/imports.
- `.claude/hooks/posttool/skill-completion.ts` — the surviving protection: `isStaleLog` (line 1073) and the `unprovenLog`/`NO_LOG` evidence flow (lines 280–350); `claimDispatch` at function head prevents double completion.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — dispatch record replacement on re-admission (lines 288–345), `preserveCompletionNotice`/`retired_completion_notices` (line 1008), `completionNoticeRecords`/`takeCompletionNotices` (lines 1023–1050), `replayCommand` (line 2023, other callers in `posttool-skill.ts`, `skill-completion.ts`, `subagentstop-skill.ts` — import stays).
- `.claude/hooks/tests/pretool-skill.test.ts` — guard tests at lines 530–625.
- `.claude/hooks/tests/unit-verdict-blocks.test.ts` — T-I0 at line 645, harness (`makeUnitDispatch`, `runPretoolAdmission`, `readStatePhase`).
- `.claude/hooks/tests/dispatch-outcome.test.ts` — existing NO_LOG precedent tests (lines 340–430).
- `.claude/hooks/tests/completion-result-notice.test.ts` — sidecar staleness precedent (lines 510–530).
- `.claude/hooks/tests/block-ledger.test.ts` — C1/C2 cross-worktree case at line 152; C6 effort-guard case shares `writeSkillFixture`.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — replay test at line 1965.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — comment at line 330.
- `.claude/hooks/infrastructure/block-ledger.ts`, `.claude/hooks/infrastructure/hook-logger.ts` (`exitBlock`) — ledger mechanics for criterion 3.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateResumeDispatch` (line 428), the surviving PreToolUse block the ledger case moves to.
- Guard-naming comments: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (256, 387), `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (1179, 1210, 1692), `.claude/workflow/scripts/lib/blueprint-run.ts` (450), `.claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts` (208), `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (297, 508), `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (91), `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` (853).
- Grounding: `docs/reference-index.md` (Hooks area `.claude/hooks/AREA.md`); `learnings/LESSONS.md` — the 2026-10-18 outcome-store lesson (`learnings/history/2026-10-18-outcome-store-attempt-idempotent.md`) mentions the collision gate; criterion 4 says history under `issues/` and `learnings/` stays, so it is untouched.

## Decisions

- **D1** (design question "Open for the plan: which surviving PreToolUse block the block-ledger case uses"): the moved C1/C2 ledger case uses the **`resume-dispatch` block**. Rationale: it is a PreToolUse refusal inside pretool-skill (`rule: 'resume-dispatch', code: 'resume-dispatch'`), fires identically in worktree and main checkout, and reuses the existing fixture skill `test-resume-gate` with `workflow_state: awaiting_operator_resume` and no `resume-state.md` artifact (blocks on `resume_state_artifact`, the same shape `pretool-skill.test.ts` already exercises). The effort-guard alternative was rejected: `writeSkillFixture` is shared with the C6 effort-pin test, and gating it on effort would require a second fixture skill for no benefit.
- **D2**: the guard deletion removes, in `pretool-skill.ts`: the `declaredLogPath` block in `runAdmission`; the module-level `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES` sets; the `extractFrontmatter`/`isFrontmatterError` and `readLogFacts` imports (no other use in the file — verified by grep). The `replayCommand` import stays (its other callers prove the function survives; the import in pretool-skill drops since the guard was its only use there — re-verified at implementation time). `retired_completion_notices` state and `completionNoticeRecords`/`takeCompletionNotices` stay exactly as the design says; only the guard's replay-hint read goes.
- **D3**: tests asserting the guard's refusal are false expectations after the change and are deleted with that reason (locked design): `pretool-skill.test.ts` — "blocks Skill dispatch when log_path already holds a DONE log", "blocks … the complete batch-log fixture", "blocks … legacy partial-status log", "sidecar: blocks … DONE sidecar", "allows Skill dispatch when the DONE log owner completed blocked" (the carve-out it exercises becomes unrepresentable), plus the two vacuous allow-tests "allows Skill dispatch when log_path holds a failed log" and "sidecar: allows … sidecar result is FAILED" / "sidecar: allows … sidecar is malformed" (they exercise nothing once the reader is gone and would add no proof); `phase-advance-replays.test.ts` — "replay: rerun on a declared DONE log is still refused by the collision guard"; `unit-verdict-blocks.test.ts` — T-I0 (its premise is the deleted carve-out; admission-over-DONE is covered by the new T1; the negative `log-collision` assertion is meaningless after deletion).
- **D4**: criterion 2's new proof lives in `dispatch-outcome.test.ts`. First choice was `unit-verdict-blocks.test.ts` (real admission + completion + progression in one harness), dropped during red demonstration: its blueprint phase `units` is `parallelizable: true`, and parallelizable phases never auto-advance in `completeDispatch` (`processBlueprintProgression` returns `parallel`; `advance-phase --manifest` closes them), so the phase-advance assertion is unrepresentable there. `dispatch-outcome.test.ts`'s `test-bp` blueprint is sequential, and its identity-batch test already proves completion advances `phase-a` → `phase-b`. Corrected 2026-12-02 during plan.synthesis; the design names no file for criterion 2's test, so this is a plan-level choice, not a locked-means replacement.
- **D5**: criterion 4 is proven by grep verification commands (no committed source-text test), per the locked exclusion "source-text tests (leaf drop-source-text-pins)".
- **D6**: comment corrections reword each guard citation to the truthful current mechanism — posttool's staleness rule (`isStaleLog`): a completion can never credit a log that predates its dispatch, so distinct log paths / pre-dispatch state resets are how a new run produces creditable evidence. No script behavior changes; no fixture re-capture.
- **D7**: one serial-solo run. Every unit either shares paths with or depends on another unit (see waves).

## Needed interfaces (all exist at base)

- `runPretoolAdmission` / `makeUnitDispatch` / `writeFactsLog` / `write` / `readStatePhase` in `unit-verdict-blocks.test.ts`.
- `isStaleLog(logPath, openedAt)` in `posttool/skill-completion.ts` — unchanged, the protection criterion 2 proves.
- `claimDispatch` — unchanged, prevents double completion of one record.
- No new proof machinery: all proof commands use `bun test` (base runner) and `grep`.

## Waves and checklist

Serial-solo: every wave holds one unit because the file sets and verification runs overlap.

### Wave 1 (single unit — all edits)

Owned paths:

- `.claude/hooks/pretool/pretool-skill.ts` (D2 deletion)
- `.claude/hooks/tests/pretool-skill.test.ts` (D3 deletions + T1 admission test)
- `.claude/hooks/tests/dispatch-outcome.test.ts` (T-C2a/T-C2b addition, schema copy in beforeAll — already done in the test commit `cef56f95d6`)
- `.claude/hooks/tests/unit-verdict-blocks.test.ts` (T-I0 deletion)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (replay-test deletion)
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` (comment rewrite)
- `.claude/hooks/tests/block-ledger.test.ts` (D1 case move)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (comment)
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` (comment)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (comments)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (comments)
- `.claude/workflow/scripts/lib/blueprint-run.ts` (comment)
- `.claude/workflow/scripts/run-analytics-preflight-inputs-proof.ts` (comment)
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (comments)

Criteria per file: pretool-skill.ts → 1, 4; pretool-skill.test.ts → 1; dispatch-outcome.test.ts → 2; unit-verdict-blocks.test.ts, phase-advance-replays.test.ts, gate-runs-outside-hooks.test.ts → 4; block-ledger.test.ts → 3; the six comment sites → 4.

Doc line: no agent or human doc under `.claude/` (SKILL.md files, docs/, README) names the log-collision guard — verified by grep over `.claude/**/*.md` at planning; no doc is affected beyond the comment corrections listed above, which are code comments, not docs. `learnings/` history stays per criterion 4.

## Criterion proofs

### Criterion 1 — admission over a DONE log

Test: `pretool-skill.test.ts`, new test "admits Skill dispatch when log_path holds a DONE log" (T1): write a DONE frontmatter log at the declared `log_path`, spawn the real pretool-skill hook (the file's existing `runSkill` helper), expect exit 0, and expect the declared output directory was created (proving admission ran past the point the guard used to exit).

Proof command: `akrogon run-check --name crit1-admission -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/pretool-skill.test.ts`

Red at planning: shown red on the base naturally — the guard blocks the same fixture today (exit 2, `[tamdoma][BLOCK][log-collision]`), recorded below.

Condition checks for criterion 1 (what the done-criterion states must hold: admission happens — no state to keep fresh, retry, or refuse-between): the decision (D2) deletes the only refusal keyed on log content; traced through `runEnforcement`'s rules (`enforcement/rules/*.ts`), none inspects log file content for a DONE verdict (verified by grep for `collision`/`DONE` in the rules directory — only phase-sequence/handoff-schema/manifest logic, none reads the log body). The re-admission record replacement in `openDeclaredOutputAuthority` (hook-state-tracking.ts:288) refuses only *unfinished* blueprint records and replaces completed ones, so admission over a completed DONE-log owner reaches a fresh record. Traced, no case needed beyond T1 itself.

### Criterion 2 — completion protection without rewrite / with rewrite

Tests in `dispatch-outcome.test.ts` (committed in `cef56f95d6`):

- **T-C2a** "a completion that leaves the predating DONE log untouched blocks NO_LOG and the phase stays": blueprint state at `phase-a`; the DONE log is written **before** admission and backdated 10 s below the admission `opened_at` via `fs.utimesSync`; admission goes through a real spawned `pretool-skill.ts` against the temp project root; `completeDispatch` on the admitted record must end `blocked` with `failure_evidence` matching `/^NO_LOG: log at .* predates this run/`, no step commits, `state.md` still `phase: phase-a`.
- **T-C2b** "a completion that rewrites the log passes once and the phase advances once": same setup; after admission the log is rewritten (fresh mtime); the completion line reports `passed` and `state.md` advances to `phase: phase-b`; a recordless re-completion of the same attempt cannot move the phase again (the stale-phase refusal: the attempt did not open after phase-b was entered), asserted by `phase: phase-b` holding and `phase: phase-c` never appearing. The passing record itself is swept by the phase-close, so `completion_outcome` is unobservable there — the completion line and the state file are the evidence.

Proof command: `akrogon run-check --name crit2-completion -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/dispatch-outcome.test.ts`

Red at planning (the kept-state condition checks), recorded:

- T-C2a/b are red on the base naturally — admission itself is blocked by the guard (`[tamdoma][BLOCK][log-collision]`), recorded in `check crit2-admission-red: 1` (`implementation/check-crit2-admission-red-*.log`).
- Sensitivity to the protection itself: temporary violation edit setting `unprovenLog = false` in `posttool/skill-completion.ts` (plus the admission-open pretool edit, replicating the leaf's decision shape with the protection broken) — T-C2a fails with `completion_outcome` `undefined` (the completion passed off the predating DONE log and the phase advanced, the exact double-advance pitfall) while T-C2b stays green, recorded in `check crit2-violation-red7: 1` (`implementation/check-crit2-violation-red*.log`); the violation edit was discarded before the test commit.
- The "advances once" condition: a same-record re-completion is refused because `claimDispatch` returns false once `claimed_at` is set, and the phase-close sweep deletes the record entirely, so any re-completion is recordless; the recordless re-completion is then held by the stale-phase refusal (`openedAt <= enteredAt` for the new phase) in `checkedProgression` — both layers are traced through code T-C2b exercises live (the `[tamdoma][INFO][stale-phase-completion]` emit was observed in the violation run). The same-attempt recheck CLI is the only intended re-completion path and re-verifies rather than re-advancing (unit-verdict-blocks T-I1/T-E cover it).
- Criterion (C) rewrite-freshness: `isStaleLog` compares both log and sidecar mtimes against `opened_at` with only a 100 ms quantization tolerance, so a rewrite must postdate admission to be credited — proven by T-C2b passing and by the existing `completion-result-notice.test.ts` sidecar-stale test which stays in the suite.

Existing tests that already prove parts of the mechanism (kept, unchanged): `dispatch-outcome.test.ts` "a log written before the dispatch opened reads as returned without its log" (direct-mode NO_LOG evidence), "a log written after the dispatch opened stays the run evidence", "a recordless completion … refuses a predating log and passes a fresh one"; `completion-result-notice.test.ts` sidecar staleness pair.

### Criterion 3 — cross-worktree block ledger survives

Test: `block-ledger.test.ts` C1/C2 rewritten per D1: `writeSkillFixture` gains an inline workspace-state write with `workflow_state: awaiting_operator_resume` and no resume-state artifact; the case spawns pretool-skill in the linked worktree and in the registered checkout, both exit 2 with `[tamdoma][BLOCK][resume-dispatch]`, and asserts two lines in the shared common-dir ledger with `rule`/`code` `resume-dispatch`, correct session/attempt/file fields, and a diagnostic naming `resume-dispatch`/`pretool-skill`. (C6's effort-guard test keeps its own fixture needs: it writes its own skill fixture variant and the `admin-factory-update` copy, so the fixture edit must keep the `workflow_state` write local to the moved case — the fixture function grows the awaiting-resume state only inside the moved test, or C6 overrides the state file back to `ready` first. Implementation detail decided in the test file; the ledger-visible behavior is unchanged for C6.)

Proof command: `akrogon run-check --name crit3-ledger -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/block-ledger.test.ts`

Condition check: criterion 3 requires the ledger recording to *survive* the guard deletion. The decision D2 cannot reachably break it: `exitBlock` (hook-logger.ts) appends the ledger line for every block outcome independent of which rule produced it — the ledger write is keyed on the block path, not on the `log-collision` rule. Traced, no violation case exists within this leaf's diff; the moved test re-proves the behavior on a surviving block. (A contrived violation — deleting the ledger append itself — is outside the leaf's diff and proves nothing about this change; noted as the traced reason.)

### Criterion 4 — no emitter, no citing comment

Verification-time grep proofs (no committed test, per D5):

1. `grep -rn "log-collision" .claude/ --include="*.ts" --include="*.js" --include="*.mjs" | grep -v node_modules` → empty (no code path emits the code, no comment cites it).
2. `grep -rn "log-collision" .claude/ --include="*.md" | grep -v node_modules` → empty (already empty at base, stays so).
3. `bun run hooks:typecheck` — the deletion leaves no dangling references (uses the repo's configured runner; part of `cheap`).

Proof command: `akrogon run-check --name crit4-no-emitter -- sh -c '! grep -rn "log-collision" .claude/ --include="*.ts" --include="*.js" --include="*.mjs" --include="*.md" | grep -v node_modules'` plus `akrogon run-check --name crit4-typecheck -- bun run hooks:typecheck`.

Sizes: all criterion proofs run in minutes (the hook test files run under 2 minutes each on this machine per `selftest-timings.json` precedent; typecheck under a minute). Rerun triggers: any edit to the owned paths reruns that criterion's command; a merge rebase reruns all four. No paid or live calls, no model-facing recordings, no shared fixtures outside the repo — the tests use temp git repos and in-process harnesses only. Restart boundaries: not a slow-run leaf; each proof command is independently rerunnable.

## Red demonstrations at planning (all recorded)

- T1 red on base: `check crit1-admission-red: 1` — `error: expected exit 0, got 2 … [tamdoma][BLOCK][log-collision] Declared log path already holds a DONE log` (`implementation/check-crit1-admission-red-1796201739076-1488747.log`).
- T-C2a/b red on base at admission: `check crit2-admission-red: 1` — same guard block on the declared DONE log path (`implementation/check-crit2-admission-red-*.log`).
- T-C2a sensitivity to the staleness protection: `check crit2-violation-red7: 1` under the discarded violation edit — `expect(stored?.completion_outcome …).toBe('blocked')` received `undefined`, the completion passed and the phase advanced off the predating log (`implementation/check-crit2-violation-red7-*.log`).
- Consistency of the deletions and the moved ledger case on the base: `check crit3-ledger: 0` (9/9 pass), `check deletions-unit-verdict: 0` (9/9 pass), `check deletions-phase-replays: 0` (56/56 pass).

The tests are committed on the leaf branch ahead of product code: `cef56f95d6 test(drop-log-collision-guard): criterion tests for the collision guard removal`.

## Implementation notes

(none yet)
