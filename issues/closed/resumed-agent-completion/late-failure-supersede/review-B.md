# Review B: late-failure-supersede

Date: 2026-10-21
Phase: check.review
Base: `5ccdda904cb41179a619325d85014d653f77c198`
Reviewed head: `8a80781b477f487c012ab16da67aec112b40190e`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole two-file diff blind. Debate was off, so no positions-B.md or rebuttal-B.md exists.

## Contract review

The units-path predicate requires a later-opened, completed, failure-free run of the same handoff worker, blueprint and phase. The current-revision unit check precedes supersession. Live dispatches and preserved attempts use handoff worker identity. `preserveAttemptRecord` copies the invoked slot into `attempt.skill`, confirming the plan's D7 reason for using `handoff.skill` in the new predicate. The original predicate and its gate, no-unit, plain-phase and triage callers retain their existing ordering and identity behavior. The units-path hard-break replacement filter now uses the same worker identity and retains its clear-dispatch and current-outcome requirements.

Traced the real source in intake #314 through the slot dispatch contract, hook-state preservation, manifest close, unit-outcome evaluator and triage superseded-window calculation. The four new tests exercise exported `decide` with real temporary handoffs, manifests, logs, hook state and unit outcomes. They do not mock the reviewed decision code. The pure gate repair limitation is explicitly preserved by the plan and design's caller boundary.

Opened workflow/hooks AREA entry points and the unchanged `orchestrator/halt.md` and `orchestrator/parallel.md` contracts. Their later-same-worker and acceptance/proof descriptions remain accurate. No documented contract needs correction. No AREA.md changed, so the changed-AREA path-listing rule does not apply. No lessons or runner configuration changed.

## Verification evidence

Read the following kept logs through `akrogon log` using absolute leaf paths. Paths below are relative to this leaf.

- C1: `check c1-late-rerun-red: 1 implementation/check-c1-late-rerun-red-1792570782456-2275617.log` shows the new late-close case expecting advanced and receiving refused before product changes.
- C2: `check c2-worker-identity-red: 1 implementation/check-c2-worker-identity-red-1792570784844-2275762.log` shows the cross-slot same-worker half failing before product changes.
- C1/C2 green: `check c1-c2-green: 0 implementation/check-c1-c2-green-1792570890834-2290244.log` includes both planned regression cases, with no failures.
- C3/C4 green: `check c3-c4-green: 0 implementation/check-c3-c4-green-1792570897285-2290544.log` includes the unproven-unit refusal and gate opened-after-closed preservation cases.
- Decision regression: `check adv-decisions-full: 0 implementation/check-adv-decisions-full-1792570900212-2290786.log`, 88 pass, 0 fail, including all four new cases.
- Process regression: `check adv-replays-full: 0 implementation/check-adv-replays-full-1792570913770-2291116.log`, 37 pass, 0 fail.
- Configured checks: report records `verify leaf 8a80781b477f487c012ab16da67aec112b40190e: green`; `check cheap: 0 implementation/check-cheap-1792570949589-2294133.log` identifies the reviewed base/head in its schema check and contains passing configured checks.

The grouped filtered runs include the planned cases, and the full decision-file run additionally proves all four without filtering. No proof-command correction or reduced runner scope is needed. Green runs follow the last test/helper changes and the product commit. Tests were added in `b2d8870c99faba59c9877011843af557e1b134a3`, before the product fix. No existing assertions or fixtures were changed or deleted. Existing current-head evidence is complete, so no checks were rerun.

## Test-Change trailers

In base..HEAD, commit `b2d8870c99faba59c9877011843af557e1b134a3` carries:

`Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts adds four decide() cases for the late-failure-supersede criteria C1-C4 before product code`

The path matches the installed akrogon `src/test-files.ts` rule. The trailer accurately describes additive tests grounded in brief criteria C1-C4 and intake #314. The product commit changes no test file. No untrailed existing-test changes exist.
