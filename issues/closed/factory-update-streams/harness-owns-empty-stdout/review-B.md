# Slot B review

Base `96b27eb4e465c744abfa0adac80efd22a7c3ff88`. Reviewed head `eca25fc4e4e1038ef6dfa5d447a1b96908324e62`. Verdict `fix`.

## Fix

**F1. The replay proof passes when refusal detail comes from stdout.** The real `bun run replay:factory-update` entry point runs the current updater with a dirty tracked path in the `dirty-owned` case. The updater writes the exit-1 refusal to stderr. The replay takes the first stderr line at `.claude/skills/admin-factory-update/test/replay-consumer.ts:483` and renders it in the report's detail column at line 739. The proof at `fixture-harness-proof.test.ts:211` detects the old concatenation alone. Applying that exact scan to a one-line substitution of `run.stdout` for `run.stderr` in memory produced zero hits, just as current code did. Restoring the old concatenation produced one hit. With the stdout-only substitution, a real refusal would still be marked OK with a blank detail. The factory fixture suite runs only `*.fixtures.ts` modules. The replay's own success path checks the exit code and tree only. Make the criterion 2 proof fail on the stdout-only substitution and pass on the current stderr-only read.

## Nit

The F6 legacy source replacement at `install-scripts.fixtures.ts:204` now also depends on the wording of the updater's new comment. A comment-only edit would leave the forwarding lines in the generated legacy runner and trip its setup guard. The current fixture passed. A failure on an actual landed source edit would make this a Fix.

## Verification

- The planned focused command, `akrogon run-check --name harness-proof -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`, passed all 10 tests on the reviewed head. This rerun includes the updater module imported by the proof after the install-output change. F1 explains the case those tests miss. [Focused proof log](implementation/check-harness-proof-1795907825085-3774369.log)
- For criterion 1, the planning command reported 6 pass and 4 fail. The non-zero stdout case failed because `spawnRunner` returned without throwing. Both control cases passed. The three scans also failed on the original sources. [Planning log](implementation/check-harness-proof-plan-red-1795905124395-2604607.log)
- For criteria 2 and 3, the planned `bun run test:factory-update` first failed at marker atomicity after a successful install leaked to stdout and `git add` failed on a locked index. The same suite passed all 65 fixtures after install output moved to stderr, including case N's `sharp` assertion on stderr and F6's delegated install checks. The final rebase changed only issue metadata compared with the suite's green run. [Red suite](implementation/check-factory-update-suite-1795906154632-3231093.log) · [Green suite](implementation/check-factory-update-suite-2-1795906515735-3472171.log)
- The final `akrogon verify` pass for the reviewed head recorded exit 0 under receipt `fad61e33-6f51-49ec-8c47-a40f85580531`. [Setup log](implementation/check-setup-1795906697083-3572551.log) · [Cheap check log](implementation/check-cheap-1795906723489-3572551.log)
- All nine deleted checks covered non-zero runs through the shared harness. The genesis wrapper's existing catch and the old-generation replay diagnostic are outside the changed behavior. The updater guide's descriptions of exits, flags and preview output still match the code. The diff leaves the stream lesson active.

## Test-Change trailers

Reviewed `origin/main..HEAD`. Paths below are relative to `.claude/skills/admin-factory-update/test/`. Akrogon classifies each path as a test via its `test/` segment.

| Commit | Trailer path | Judgment |
| --- | --- | --- |
| `d483aa9d5e` | `fixture-harness-proof.test.ts` | Brief criteria 1–3 justify the added cases. The recorded red proves the intended original failure modes. F1 covers the remaining replay proof gap. Existing cases are preserved. |
| `d483aa9d5e` | `fixture-harness.ts` | Criterion 1 justifies exporting the same spawn helper so the proof can supply a real child script. |
| `69d72fe64e` | `fixture-harness.ts` | Criterion 1 justifies moving the check to the shared spawn. The two control cases cover the unchanged result paths. |
| `b6bf3ace54` | `consumer-path.fixtures.ts` | Criterion 3 justifies removing the duplicate. All four callers of the stderr helper first require exit 1 or 2 and use `runRunner`. |
| `b6bf3ace54` | `install.fixtures.ts` | Criterion 3 justifies removing the duplicate on the exit-1 harness result. |
| `b6bf3ace54` | `install-scripts.fixtures.ts` | Criterion 3 justifies removing the duplicate on the delegated exit-1 harness result. |
| `b6bf3ace54` | `release-runner.fixtures.ts` | Criterion 3 justifies removing all five duplicates on harness results, including the exit-7 stub. |
| `b6bf3ace54` | `root-check.fixtures.ts` | Criterion 3 justifies removing the duplicate on the exit-1 preview. The stderr preview-line check remains. |
| `9bf2058c61` | `root-lock.fixtures.ts` | Criterion 2 requires case N to read `sharp` on stderr. The green suite confirms the detail reaches that stream. |
| `9bf2058c61` | `replay-consumer.ts` | Criterion 2 requires the stderr-only derivation. The source changes both refusal detail reads. F1 covers proof adequacy. |
| `eca25fc4e4` | `install-scripts.fixtures.ts` | The source edit in `8405b7371a` requires the F6 legacy construction to remove the updated re-emission lines. Its guard and behavioral assertions passed, including one copy of the stdout-only child diagnostic on the parent's stderr. |

## 2026-11-29 check.repair

Slot A had no Fixes. F1 was a proof correction for brief criterion 2. Commit `76b51f3f47af9a321fc551ea62fc18d1bd10ffd9` keeps the existing concatenation check and adds checks for a stderr read and the absence of stdout reads in `replayRefusals`. The focused Bun runner and all ten cases are preserved.

- `check harness-proof-repair-baseline: 0` on `eca25fc4e4` with the successful refusal detail temporarily read from `run.stdout`. The old proof passed all ten cases. [Baseline log](implementation/check-harness-proof-repair-baseline-1795908274959-584957.log)
- `check harness-proof-repair-break: 1` with the same temporary change and the corrected proof. The refusal proof flagged `run.stdout`. The other nine cases passed. [Deliberate break log](implementation/check-harness-proof-repair-break-1795908711923-774967.log)
- `check harness-proof: 0` with the stderr read restored and the repair committed. All ten cases passed. [Focused proof log](implementation/check-harness-proof-1795908734893-1226113.log)
- The 65-fixture suite result remains applicable because the committed repair changes only the Bun proof file, which the fixture runner does not load. [Fixture suite log](implementation/check-factory-update-suite-2-1795906515735-3472171.log)
- `akrogon verify` recorded green on `76b51f3f47af9a321fc551ea62fc18d1bd10ffd9`. Setup and cheap checks both exited 0. [Setup log](implementation/check-setup-1795908727906-1226296.log) · [Cheap check log](implementation/check-cheap-1795908751739-1226296.log)
