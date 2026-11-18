# Implementation report: unit-dispatch-signal

Serial-solo run (plan wave 1 held one unit, U1). Base `f6d78babaae`, head `46512a1128`.

## Changed files

- `.claude/skills/_shared/scripts/unit-outcomes.ts` — new exported `isUnitDispatch(handoff)`: true iff `work.items` is a non-empty array and `inputs.manifest_path` is a string (D1). The only definition; all five call sites consume it.
- `.claude/hooks/posttool/skill-completion.ts` — `evaluateAttempt` gate now `isHandoffSkill && isUnitDispatch(handoff)` (D2). `evaluateAttempt` itself unchanged.
- `.claude/hooks/infrastructure/verification-gates.ts` — `unitArtifactPaths` store read gated by `isUnitDispatch`, `work.items` output loop ungated (D3); `problemRecordContext` keeps `ctx.manifest` fingerprint for every record, gates only the `ctx.evaluator` store lookup (D4).
- `.claude/workflow/scripts/advance-phase.ts` — `manifestDirForRecords` and `checkManifestRule.recordManifest` return manifest paths only for `isUnitDispatch` records; `isRepairRecord` and the unfinished/failed-dispatch loop unchanged (D5).
- `.claude/workflow/orchestrator/parallel.md` — warning sentence deleted (D6).
- `.claude/hooks/tests/unit-dispatch-signal.test.ts`, `unit-dispatch-signal-close.test.ts` — committed at plan (`eb66d464a`); one test correction `29d0b6fdf` (factsLog joined units with no newline before the closing `---`, frontmatter never parsed, units recorded unresolved — `Test-Change:` trailer on the commit).

## Commands run

- `akrogon run-check --name uds-impl-c1 -- bun test ./.claude/hooks/tests/unit-dispatch-signal.test.ts` — `check uds-impl-c1: 0 .../check-uds-impl-c1-1794959296724-2183163.log` on head `46512a1128`. 6 pass. Covers criteria 1 (no store/lock written or read for no-items, empty-items, and beside a seeded store), 2 (stage-7 worker-handoff items+no-manifest completes with no `failure_evidence`), 3 (single-item complete, rewrite round second attempt, repair dispatch records beside the envelope).
- `akrogon run-check --name uds-impl-c4b -- bun test ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts` — `check uds-impl-c4b: 0 .../check-uds-impl-c4b-1794959442682-2349967.log` on head `46512a1128`. 5 pass. Covers criterion 4 (review record not compared, covered batch closes; second batch naming `m-other` still refuses; failed review record still blocks; `problemRecordContext` keeps `manifest` fingerprint with `evaluator` undefined beside a seeded store, no lock) and criterion 5 (`parallel.md` sentence gone).
- `akrogon run-check --name uds-impl-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` — `check uds-impl-spine: 0 .../check-uds-impl-spine-1794959462360-2359612.log` on head `46512a1128`. 44 pass (criterion 3's spine requirement).
- `akrogon verify` — `verify leaf 46512a11283c1a74f0c3982bdab271c394c418ab: green`.

Earlier red evidence (planned, at plan.synthesis): `check-uds-c1r2-…-2083332.log`, `check-uds-c4-…-2089245.log`. One mid-implement red `check uds-impl-c4: 1` was a test-fixture bug (factsLog newline), corrected in `29d0b6fdf`, then rerun green; not a product failure.

## Criterion mapping

1. C1 legs green in `uds-impl-c1` — no `unit-outcomes.json`/`.lock` created, seeded store byte-identical, no eval error.
2. C2 green in `uds-impl-c1` — fixture handoff `outcome-spine/stage-7/worker-handoff.json` (items, `inputs: {}`), `failure_evidence` undefined.
3. C3 green in `uds-impl-c1` plus `uds-impl-spine` (44 pass).
4. C4 green in `uds-impl-c4b` — all four legs.
5. C5 green in `uds-impl-c4b` — assertion on `parallel.md` text.

No model or outside stages; no recordings. No slow runs. No credentials required. Docs touched: `parallel.md` (the plan-named one); no AREA.md or agent doc affected.

## Limitations

None. All five criteria proven on the committed head.

## check.fix (2026-11-18, review B F1 + F2)

Repairs on head `9889f4ced1bb4a85861c02983bb455c9df43a99b` (base unchanged `f6d78babaae`; rebase onto `origin/main` was a no-op). One commit, no product edits.

- F1: deleted the criterion-5 prose-substring assertion and updated the file header + `plan.md` C5 row/notes — C5 is proven by criterion 4's functional legs, per the brief's standing-design instruction and check-issue's prose-wording rejection.
- F2: the criterion-4(d) test now counts `fs.readFileSync` calls ending in `unit-outcomes.json` around the real `problemRecordContext` call and asserts zero — detecting either gated call site (`unitArtifactPaths`, `ctx.evaluator` block) reading the seeded store. Red shown against a deliberate break: `akrogon run-check --name uds-fix-readbreak -- bun test ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts` → `check uds-fix-readbreak: 1 .../check-uds-fix-readbreak-1794959932928-2548880.log` (`storeReads` received 1 with the `unitArtifactPaths` gate removed; gate restored).

## Commands run (check.fix)

- `akrogon run-check --name uds-fix-readbreak -- bun test ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts` — `check uds-fix-readbreak: 1` on the deliberate break (deliberate red, evidence for F2).
- `akrogon run-check --name uds-fix-close -- bun test ./.claude/hooks/tests/unit-dispatch-signal-close.test.ts` — `check uds-fix-close: 0 .../check-uds-fix-close-1794959942107-2552317.log`, 4 pass on `9889f4ced1` (C4 all legs + the new read-count observation; C5 prose test removed).
- `akrogon run-check --name uds-fix-c1 -- bun test ./.claude/hooks/tests/unit-dispatch-signal.test.ts` — `check uds-fix-c1: 0`, 6 pass.
- `akrogon run-check --name uds-fix-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts` — `check uds-fix-spine: 0`, 44 pass.
- `akrogon verify` — `verify leaf 9889f4ced1bb4a85861c02983bb455c9df43a99b: green`.
