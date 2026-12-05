# Implementation report: stop-refusal

Base `87591dd713` (rebased 2026-12-04, see Refresh). Committed head at implement end `4861f21e38`; after the check.fix round and rebase the handoff head is `d37d1f5fc9`. Run mode: delegated (subagents; wave 2 holds two units).

## Refresh

2026-12-04, before the first unit: fetched origin and rebased the leaf branch onto `origin/main` `87591dd713`. Prior base `8ca0e66d85`, prior head `e1ff390e4d`; new base `87591dd713`, new head `77944a888d` (the T1 test commit replayed clean, no conflicts). Red evidence stands: the test files are unchanged and the new main carries no refusal behavior. Final refresh before handoff: base still `87591dd713`, branch unmoved.

## Waves

### Wave 1 — U1 shared rule (worker t4zw, lane commit `1ed98597ff`)

Worker commit `2cfb2bd7f6` cherry-picked clean. Evidence (worker's run-check lines): unit cases green in `stop-refusal.test.ts` — exactly 11 pass / 9 fail, the 9 being the wave-2 hook-driven cases (`check u1-stop-refusal` in the u1 worktree); regression suites green (`u1-delivery-forkstop` 61/0, `u1-crashed-replays` 73/0, `u1-stop-handler-completion` 48/0); typecheck clean. One judgment call inside contract: `resolveExitBinding`'s prompt path returns a copy carrying the worker's agent id so the obligation check scans the worker's own transcript; it mutates no state, and the cap counts on the real record through `window_key`.

### Wave 2 — U2 stop exit (worker t4zy, lane commit `3b2af439d5`), U3 handback gate (worker t4zz, lane commit `d84f689914`)

Both launched in parallel at lane head `1ed98597ff`, both cherry-picked clean (disjoint owned paths), both worktrees removed. U2 evidence in its worktree: `stop-refusal.test.ts` 20/20, regressions 48/0 + 43/0 + 72/0, typecheck clean. U3 evidence: `hook-syntax.test.ts` 30/30 with the required `Test-Change` trailer, typecheck clean, `handback-refusal.test.ts` 9/12 with two frozen-test defects and the U2 coupling returned as a mismatch — all three resolved on the lane (below).

### A's corrections after the wave (lane commits `2c593cd9ad`, `4861f21e38`)

- **Print surface.** U2's worker printed the decision through `console[('l' + 'og') as 'log']` — a deliberate obfuscation forced by the frozen tests patching `console.log` while the static hygiene case forbids the `console.log` token. That is test-harness defect A wrote at T1, not a design question: the plan's hygiene rule is that nothing but the decision JSON reaches stdout. Corrected: both hooks print the decision JSON with `process.stdout.write` (`subagentstop-skill.ts`, and `pretool-handback.ts` dropping `writeHookSpecificOutput` for the same surface), and the tests' capture harness now patches `process.stdout.write`. The static invariant stands: no `console.log` anywhere in either hook file.
- **Test expectation corrections** (commit `4861f21e38` with `Test-Change:` trailers), the three defects worker U3 evidence-proved plus the same defect on the stop side:
  - M1 `two open shells`: the mutation lookup hit the prompt entry (it contains the command text), so the cloned second shell never existed; restricted to assistant entries.
  - M2 reply `Log:` lines missing the colon the shared completion regex (`/Log:\s*(...)/`, verbatim from completion) has always required; corrected in both files.
  - The stop-side replyline case additionally passed through the declared path regardless of the reply line (proving nothing); it now writes only the alt path, which is the case the plan's criterion-1 trace actually writes ("reply carries `Log:` for a fresh file while the declared path is absent").
  None weakens a criterion; each aligns the test with the case the plan itself states.

## Criterion proofs (all on committed head `4861f21e38` unless noted)

- **C1/C3/C4/C5 (stop side):** `check lane-stop-full: 0 implementation/check-lane-stop-full-1796347713186-3613175.log` — `stop-refusal.test.ts` 20 pass / 0 fail, run in the lane worktree against the final print-surface code. Cases cover: terminal refusal with exact stdout/ledger/lease/counter assertions, HALT refusal, stale-log refusal, reply `Log:` resolution, two-dispatch binding, batch-slot recorded prompt, all binding negatives, the cap at two, claimed/completed/handed-back/positional exclusions, retry counter reset, failed counter write, the still-flushing transcript judged after the offer wait, spawned-hook stdout hygiene and the static no-`console.log` case. Re-confirmed in `check lane-regression-batch: 0 implementation/check-lane-regression-batch-1796347792670-3614515.log` on the committed head.
- **C2/C4/C5 (gate side):** `check lane-gate-full: 0 implementation/check-lane-gate-full-1796347713473-3613465.log` — `handback-refusal.test.ts` 12 pass / 0 fail: p10 recorded pass, open-shell denial naming `b8d6j46tp` with the TaskStop instruction and no log path under failed delivery, failed/killed/stopped notices closing, TaskStop result closing, log denial/fresh-log/reply-line passes, two shells both named, no-binding silent pass, cross-exit cap sharing, spawned stdout hygiene.
- **Regression suites:** `check lane-regression-batch: 0` (171 pass / 0 fail across stop-refusal, handback-refusal, hook-syntax, subagent-stop-handler, subagent-stop-completion, fork-terminal-stop, context-delivery) and `check lane-regression-batch2: 0 implementation/check-lane-regression-batch2-1796347881169-3618843.log` (149 pass / 0 fail across crashed-child-stop, phase-advance-replays, stop-rejudge-ledger-order, stop-excluded-worker, lost-receipt-replay). Changed existing tests beyond the two leaf files: `hook-syntax.test.ts` only, with trailer — matching the plan's survey expectation of zero behavioral-test changes.
- **Checks:** `akrogon verify` in the leaf worktree on committed head `4861f21e38`: `verify leaf 4861f21e380529dd7ec0cc2fef94c9c28b4b7381: green` — `verify setup: 0 implementation/check-setup-1796347896630-3649565.log`, `verify cheap: 0 implementation/check-cheap-1796347917334-3649565.log` (cheap wall ≈ 20 s inside the verify run).
- **Typecheck:** clean at every wave and in the final batch (worker evidence plus `u3-typecheck`/`u2-typecheck`).
- Wall times: every leaf test command runs in seconds (batch wall 54.5 s and 79.5 s); no minute-sized or slow runs exist for this leaf — the plan requires no live proof and none was run.

## Changed files and reasons

- `infrastructure/skill-log-resolution.ts` (new): the three resolution functions moved verbatim from `skill-completion.ts` — the sharing is structural, so refusal and completion cannot diverge.
- `infrastructure/exit-refusal.ts` (new): binding, obligations, refusal text — one rule definition, two callers.
- `infrastructure/effort-evidence.ts`: `scanWorkerShells` added; `inspectWorkerTranscript` refactored onto the shared scan with byte-identical verdicts (regression suites prove it).
- `infrastructure/context-delivery.ts`: `firstPrompt` exported as `firstWorkerPromptText`, same body.
- `infrastructure/hook-state-core.ts` / `hook-state-tracking.ts` / `hook-state.ts`: `exit_refusals?: number` on `SkillDispatch`, `tryIncrementExitRefusal` test-and-set inside `mutateHookStateStrict` (unclaimed, uncompleted, below two; a failed write refuses nothing).
- `posttool/skill-completion.ts`: re-imports the moved functions; behavior unchanged.
- `posttool/subagentstop-skill.ts`: the refusal pre-judge after the offer wait and before `recordAgentStop`; `'refused'` outcome; warnings on stderr; decision JSON as the only stdout.
- `pretool/pretool-handback.ts` (new) + `.claude/settings.json`: the gate, matcher `SubagentHandback`, timeout 8, no `onFailure` (falls open).
- `.claude/hooks/AREA.md`: one line for the gate plus the corrected stop-exit claim (39 lines, section contract intact). Note: the premise in plan/brief that AREA carried a stale `subagentstop-skill` line was wrong — no such line existed; U3 wrote the corrected claim alongside the new line instead. The "never blocks" text lived only in the hook's own header, which U2 corrected per the design.
- `.claude/hooks/tests/hook-syntax.test.ts`: critical/entrypoint list entries for the new hook, with `Test-Change:` trailer.
- `.claude/hooks/tests/stop-refusal.test.ts`, `handback-refusal.test.ts`: planning-era files, corrected under A's exception (above), each correction citing the plan's own written case.

## Known limitations

- The cap means a non-compliant worker eventually exits unfinished by design (today's NO_LOG/stall paths); that is the locked design, not a defect.
- `extractHandoffLogPaths` matches only non-empty `log_path` values; a shell launch with no recorded task id stays open at the gate (both per design).
- The p10-based shell cases replay a recorded transcript whose delivery check fails pre-fingerprint; the log-obligation gate cases use synthetic fingerprinted prompts. Both shapes are the plan's.
- No live/paid run: host compliance after a refusal was proven at charting (readiness proofs on Claude Code 2.1.334) and is the model's behavior; the cap bounds it.

## Unverified criteria

None. All five done-criteria carry green proofs on the committed head above.

## check.fix round 1 — F1/F2 repair (2026-12-04)

B's check.review found two Fixes, both routed `Handed to A` (code change plus acceptance-proof change). Before commits: lane head `4861f21e38`; after: `4128ce855e`. Refresh before repairs: base `87591dd713` unchanged.

**Test corrections first** (commit `ab3c82d487`, `Test-Change:` trailers): the replyline case strengthened to assert `completion_outcome: passed` (F1's reproduction), plus two new stale-reply-selected cases on existing runners (F2, one per exit). Red on the pre-repair head, matching B's traces exactly: `check cf-red-stop: 1 implementation/check-cf-red-stop-1796348652567-3748729.log` (`completion_outcome` blocked; refusal named the declared path), `check cf-red-gate: 1 implementation/check-cf-red-gate-1796348652880-3748984.log`. The deliberate break is the unmodified product — no mutation needed since the product already exhibited both defects.

**F1 repair** (worker t504, lane commit `7d2d8c10a5`): `skill-completion.ts` — handoff resolution reads `evidence` (`toolOutput ?? terminalEvidence`) like positional already did, collapsing the fork-only drop of the reply's `Log:` line; plus a verification-scope substitution so `evaluateVerificationDisposition` judges the log resolution actually selected (proven necessary in the red state: `VERIFICATION_FAILED`, output.log_path "Output not found"). Both confined to completion's own file. Worker evidence: `check f1-leaf-combined: 0` (34/0 on the combined tree with F2's diff), regression 78/0 + 58/0, typecheck clean.

**F2 repair** (worker t505, lane commit `4128ce855e`): `exit-refusal.ts` — `unmetLogPath` is the normalized stale selected file when resolution selected one, the declared path only when nothing exists (3 lines). Worker evidence: `check f2-leaf-tests` (both new cases green; the mirror-red F1 case expected pre-merge), typecheck clean.

**After-merge evidence on lane head `4128ce855e`:** `check cf-green-leaf-tests: 0 implementation/check-cf-green-leaf-tests-1796350088666-146592.log` — both leaf files 34 pass / 0 fail. `check cf-regression-full: 0 implementation/check-cf-regression-full-1796350203650-148979.log` — 270 pass / 0 fail across subagent-stop-completion, subagent-stop-handler, fork-terminal-stop, batch-scratch-completion, completion-result-notice, hook-syntax, context-delivery, crashed-child-stop, phase-advance-replays (wall 109 s). `akrogon verify` on committed head: `verify leaf 4128ce855e87b782f97e4aed49c66e2e930d8540: green` (`verify cheap: 0 implementation/check-cheap-1796350229934-159884.log`). No live or paid runs; no plan claims invalidated — the plan's criterion-1/2 wording already required exactly what the repair delivers (B's findings were the gap).

**Rebase after verify:** `origin/main` moved to `d95c90b973` during the pass; rebased the branch onto it clean (prior head `4128ce855e`, rebased head `d37d1f5fc9`; none of main's new commits touch any leaf file). Re-proofs on the rebased head: `check cf-rebased-leaf-tests: 0 implementation/check-cf-rebased-leaf-tests-1796350313176-177613.log` (34/0), `akrogon verify` → `verify leaf d37d1f5fc9631ef4458fa2749e695528c2cfee65: green` (`verify cheap: 0 implementation/check-cheap-1796350338638-178117.log`). Handoff commits: test corrections `2f7512c43a`, F1 `83e8a3834d`, F2 `d37d1f5fc9` (rebased ids).
