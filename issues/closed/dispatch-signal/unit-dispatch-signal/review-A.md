# Review A: unit-dispatch-signal

Base `f6d78babaae`, reviewed head `46512a1128` (plus trailer-only `68cdda8c30`).

## Diff judgment

`f6d78babaae..HEAD` — 7 files, +532/−15 (of which ~490 are the two planned test files). Product diff is 41 insertions, 15 deletions across 5 files, matching plan D1–D6 exactly and nothing else.

- `unit-outcomes.ts`: `isUnitDispatch` is the single predicate — `isRecord` reuse, non-empty `items`, `manifest_path` string. Matches the design's locked shape verbatim; `inputs.unit_ids` deliberately never read.
- `skill-completion.ts`: `isHandoffSkill && isUnitDispatch(handoff)` gates `evaluateAttempt`. The evaluator's own manifest throw stays as the guard the C2 control pins.
- `verification-gates.ts`: `unitArtifactPaths` gates only `readOutcomeUnits` — the `work.items[].output_path|path` loop stays ungated (correct: handoff data, not a store read). `problemRecordContext` keeps `ctx.manifest` fingerprint for every manifest-naming record and gates only the `ctx.evaluator` block — matches the design's "fingerprint stays for every record" line.
- `advance-phase.ts`: `manifestDirForRecords` and `checkManifestRule.recordManifest` consume the predicate; `isRepairRecord` ordering preserved; the unfinished/failed-record loop untouched — a review record falls to `units.length === 0` and stays in those checks (proven by the C4 leg-3 test).
- `parallel.md`: the one warning sentence deleted, adjacent text byte-identical.

Surface audit: every `inputs.manifest_path` read across the three files is either the named call sites or `isRepairRecord`/`acceptedCoverageUnits`, which operate on already-bound evaluator scopes — no ungated store path remains. `readOutcomeUnits` has exactly two call sites, both gated.

## Verification evidence

- `check uds-impl-c1: 0` (`check-uds-impl-c1-1794959296724-2183163.log`) — 6 pass on `46512a1128`: C1 three legs (no store/lock; seeded store byte-identical; no eval error), C2 fixture handoff clean completion, C3 single/rewrite/repair all record.
- `check uds-impl-c4b: 0` (`check-uds-impl-c4b-1794959442682-2349967.log`) — 5 pass on `46512a1128`: C4 all legs + C5.
- `check uds-impl-spine: 0` — 44 pass on `46512a1128`.
- `akrogon verify` receipt: green on `46512a1128`. `bun run hooks:typecheck` re-run at review: clean.
- Plan-time red evidence present and consistent (`check-uds-c1r2`, `check-uds-c4`).

## Tests vs criteria

Each done-criterion's mechanical behavior has a boundary test that failed before and passed after: C1 red via store/lock creation, C4 red via the `names manifest` refusal and the evaluator binding, C5 red via the sentence. C2 and C3 legs were green controls (the conjuncts already held) — their break targets are pinned by the deliberate-break analysis in plan.md's condition check. No test mocks the unit under test; `completeDispatch` and the advance CLI run real.

One test correction in-diff (`29d0b6fdf`): factsLog's joiner dropped the newline before the closing fence — a fixture bug, not an expectation change; the `Test-Change:` trailer is recorded via `68cdda8c30`.

## Docs

Changed behavior is documented only in `parallel.md` (the deletion is the doc change). `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` name no affected module or behavior — no documented behavior changed beyond the deleted sentence. `docs/reference-index.md` unaffected.

## Grants, env, lessons

No covered operations launched; `env_names: []`, no `Missing:` lines; no lesson claims in the diff.

## Findings

None — no Fix, no Nit.

## Verdict

`ready`.
