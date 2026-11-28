# Slot B review for photo-rule-judges-anatomy

Verdict **ready**. Base `2ad6ddbc5eacc738c0a81ca3f639d03f1a50fb11` and reviewed head `1b9f62b2b12158e1c2a7907bb60bbeaae43ddef7`. No Fixes or Nits.

## Criteria

1. The rule adds the anatomy and object clause and keeps the exception tied to physically possible conditions within the site's subject. Both agent subroutines carry the same text and version 1.1.0. Both example verdicts use 1.1.0. The placement route and rendered-review batch still resolve to those subroutines. `check-c1-break-1795570385702-872049.log` rejects the example when only one verdict's version is changed. The restored CLI and all eight rule tests pass in the final logs. The reference index still covers the same surfaces, and the diff changes no AREA.md.
2. Prep hashes both the rule text and version into the carry key. The old rule's key sends its entry to judgment while current entries carry. Verify independently refuses 1.0.0 even with a current input key. `check-c2-carry-verdicts-final-1795570767831-956833.log` has 43 passes and `check-c2-fixtures-final-1795570810561-957219.log` is green. The planning reds show the old key carrying and the old version passing before the change.
3. The two captures ran in order with no overlap, under readiness grant 0 (standing 3b). Photo-carry finished at 01:36:23 UTC with session `4bdcbbfc-4633-4fab-850b-f223d380339b` and judge `aefcb97939071da7f`. Nav-wrap started at 01:37:06 UTC with session `3ecc46fd-f523-4348-8fb7-0d3c72026095` and judge `a5360d5990ce16e7c`. Each used one Sonnet low parent launch and one Opus medium judge dispatch in that session, matching the committed evidence and the driver's fixed launch shape. The earlier nav-wrap attempt refused the dirty worktree before launch. The capture evidence provides no dollar total or configurable session/minute cap. The rubric blob matches HEAD, and the rebase kept the rule-facing case and reviewer inputs. Stub and distinct-15 only rebind evidence metadata, with no photo entries or prior transcript containing the rule. Both recordings pass the product's `requirePhotoVerdicts`, and photo-carry still carries entry 0. I reran both exact C3 filtered commands on the reviewed head. See `check b-c3-replay-verify: 0 implementation/check-b-c3-replay-verify-1795571021226-1119076.log` (2 pass) and `check b-c3-replay-proof: 0 implementation/check-b-c3-replay-proof-1795571021177-1119100.log` (22 pass). These reproduce the planned selections, including the same 22 cases as A's command with the longer timeout. The deliberate nav-wrap invalid-record break fails, and the final spine log shows 44 passes. The pre-existing stub seeded-file test is outside the planned selection and the configured checks.
4. Both recorded prompts contain the new clause. The photo-carry reviewer opened the two judged image files and checked source and dist hashes. The beach-runner artwork does not show drain clearing, which matches the recorded fail reason. The wrench image supports the service-photo pass, and its separate finding concerns text obscured by the rendered placement. Nav-wrap has no photos to judge. These records show the prompt reaching the judge and verdicts grounded in the supplied images. Performance on malformed anatomy or objects remains unmeasured because the cases contain none.

The final proof logs were produced on `a6cc40822d`, whose tree `fd69b8fb487d3fffd49ab67b8d47946314df491d` equals the reviewed head's tree. The configured `cheap` verification receipt `b713aa10-8734-4abf-837d-831c507b862c` is green for that tree. The check and test runner configuration is unchanged. No paid session ran in review.

## Test-Change trailer review

The installed `src/test-files.ts` rule covers 34 changed paths when rename endpoints are counted separately. All are covered by the 35 trailers below.

- `3d4496da93` is supported by brief criteria 1–3 and the planning reds. The three changed fixture version defaults feed current-rule verdicts, while the new test separately preserves stale-version rejection.
- `442eda358e` is supported by the initial red and the checked doc frontmatter. The intentional guard break proves the correction targets the same existing check. I confirmed the corrected case ran on the final tree.
- `3982aecebb` changes only the planned prior verdict's version. The case seeder recomputes the key and preserves the version, and the replay proves the entry-0 carry.
- `36f21cddd2`, `fdd92fdb10`, and `1b9f62b2b1` cite the two successful capture logs and criterion 3. The prior transcript and batch-log replacements match the new evidence names, session dispatches, and replayed recorded files. The last commit only supplies the four added-path trailers.
- `a6cc40822d` is supported by the rubric pin's blob comparison. Both fixture diffs are limited to the rubric pin and re-derivation metadata, with prior recorded bytes preserved.

```text
3d4496da93
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts adds brief criterion 1 cases (rule version 1.1.0 with the physically-possible clause; an example rule_version differing from the constant is refused); no existing expectation changed.
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts adds brief criterion 2 case (verify refuses a verdict recorded under rule 1.0.0); no existing expectation changed.
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-carry.test.ts brief criterion 2 ("the existing photo-carry and verify tests updated to the new version"): the current-rule verdict helper moves rule_version 1.0.0 to 1.1.0; adds a case that a verdict keyed under rule 1.0.0 is judged again while current-rule verdicts carry, and brief criterion 3's nav-wrap replay through requirePhotoVerdicts.
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts brief criterion 2 ("updated to the new version"): three current-rule verdict literals move rule_version 1.0.0 to 1.1.0; the 0.0.0 refusal case and its expectation are unchanged.

442eda358e
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts real output check-c1-rule-1795570320779-768911.log: "a drifted rule version is refused" replaced the first "1.1.0" in each doc, which at 1.1.0 is the frontmatter version (photo-gate.md:4, rendered-satellite-review.md:4), not the rule paragraph; it now drifts "version `<rule version>`" in the paragraph and asserts the replacement happened; the case and its expectation (failures > 0) are unchanged, and a disabled paragraph-version check turns it red (check-c1-guard-break-1795570359443-867490.log).

3982aecebb
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/08-review/prior-review.json brief criterion 3 ("The photo-carry case's prior verdict moves to 1.1.0, so the re-recorded photo-carry still carries entry 0"): photos[0].rule_version 1.0.0 -> 1.1.0; no other byte changes.

36f21cddd2
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/agent-ab0409bdfd061508d.jsonl brief criterion 3 re-record: removed by the driver, replaced by the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/evidence.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/.spec/testing/logs/test-rendered-satellite-batch/2026-11-12-unit-outcome-rendered-review-r1-b1.md brief criterion 3 re-record: removed by the driver, replaced by the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/08-review/unit-outcomes.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/07-build/build-record.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/capture/manifest.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/photo-carry.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-2/07-build/build-record.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-2/08-review/capture/manifest.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/handoff.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/log.md brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/seeded-files.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-photo-carry-1795570584001-908951.log); no hand edit

fdd92fdb10
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/agent-a2b2857ac6d73aacc.jsonl brief criterion 3 re-record: removed by the driver, replaced by the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/evidence.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/.spec/testing/logs/test-rendered-satellite-batch/2026-11-13-unit-outcome-rendered-review-r1-b1.md brief criterion 3 re-record: removed by the driver, replaced by the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log)
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/seo/satellite-network/u7-navwrap-net/08-review/unit-outcomes.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/seo/satellite-network/u7-navwrap-net/u7-judge/07-build/build-record.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/seo/satellite-network/u7-navwrap-net/u7-judge/08-review/capture/manifest.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/seo/satellite-network/u7-navwrap-net/u7-judge/08-review/site-review.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/handoff.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/log.md brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/seeded-files.json brief criterion 3 re-record: rewritten by the driver from the 2026-11-25 run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit

a6cc40822d
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/evidence.json plan D8 and the rubric pin (check-unit-outcome-proof.test.ts "recording rubric_blob pins the current rubric"): rubric_blob c3b6e4e1... -> 0b816ac9... (git hash-object of the 1.1.0 rubric) and re_derived names this leaf; the case has no photos.json entries and its transcript does not contain the rule text; no recorded output changed.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/evidence.json plan D8 and the rubric pin (check-unit-outcome-proof.test.ts "recording rubric_blob pins the current rubric"): rubric_blob c3b6e4e1... -> 0b816ac9... (git hash-object of the 1.1.0 rubric) and re_derived names this leaf; the case has no photos.json entries and its transcript does not contain the rule text; no recorded output changed.

1b9f62b2b1
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/agent-aefcb97939071da7f.jsonl brief criterion 3 re-record: transcript added by the driver from the 2026-11-25 photo-carry run (check-rerecord-photo-carry-1795570584001-908951.log), replacing agent-ab0409bdfd061508d.jsonl; no hand edit.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/.spec/testing/logs/test-rendered-satellite-batch/2026-11-25-unit-outcome-rendered-review-r1-b1.md brief criterion 3 re-record: batch log added by the driver from the same photo-carry run, replacing the 2026-11-12 log; no hand edit.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/agent-a5360d5990ce16e7c.jsonl brief criterion 3 re-record: transcript added by the driver from the 2026-11-25 nav-wrap run (check-rerecord-nav-wrap-2-1795570703408-932279.log); no hand edit.
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/files/.spec/testing/logs/test-rendered-satellite-batch/2026-11-25-unit-outcome-rendered-review-r1-b1.md brief criterion 3 re-record: batch log added by the driver from the same nav-wrap run; no hand edit.
```

## 2026-11-25 check.repair

Repaired both Fixes from the review of `1b9f62b2b12158e1c2a7907bb60bbeaae43ddef7`. No handoff or operator action is open.

### F1. Recording provenance

Commit `1e626952427feb2d95f22e0eb048a214504ea8a6` updates the four recording READMEs. Each previously called `c3b6e4e18895dad26b9838b61fb03c225b0f9c43` the current rubric ID. All four now link to the authoritative `evidence.json`, whose `rubric_blob` matches the current rubric's Git blob, `0b816ac92941c206267c116f57a41d81f950f026`. Photo-carry and nav-wrap now describe the 2026-11-25 captures and remove the re-derivation notes superseded by them. Stub and distinct-15 now describe the current rule 1.1.0 rebind from D8. I checked all links, the four blob IDs, both capture dates, and both D8 bindings against the saved evidence. Each README has its own `Test-Change:` trailer.

### F2. Criterion 3 proof-command correction

The brief's original proof, “the re-recorded fixtures replayed in the destination's checks,” resolves to configured `cheap` via `akrogon verify`. The green receipt `b713aa10-8734-4abf-837d-831c507b862c` and `implementation/check-cheap-1795570834852-970393.log` attest to the commands in `framework:verify:cheap`. That runner omits the fixture replays required by criterion 3.

The replacement uses the exact focused commands already in plan criterion 3. They run the existing photo verdict verifier on both named recordings, replay the unit outcomes for all four rendered-review recordings, and verify the evidence and rubric pin. They preserve the planned case selection. Each ran on `1e626952427feb2d95f22e0eb048a214504ea8a6`.

```sh
akrogon run-check --name b-repair-c3-replay-verify -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts -t "recording"
akrogon run-check --name b-repair-c3-replay-spine -- bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts
akrogon run-check --name b-repair-c3-replay-proof -- bun test --isolate ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t "unit-outcome proof replay: rendered-review|pins the current rubric|nav-wrap recording fails"
```

- `check b-repair-c3-replay-verify: 0 implementation/check-b-repair-c3-replay-verify-1795571273396-1389159.log` (2 pass).
- `check b-repair-c3-replay-spine: 0 implementation/check-b-repair-c3-replay-spine-1795571273523-1389161.log` (44 pass).
- `check b-repair-c3-replay-proof: 0 implementation/check-b-repair-c3-replay-proof-1795571273390-1389160.log` (22 pass).

For the guard, I temporarily set the product rule version to 1.0.0 on the reviewed tree and ran the same `-t "recording"` command. Both cases ran, and photo-carry failed on the carried input key mismatch. `check b-repair-c3-stale-rule-break: 1 implementation/check-b-repair-c3-stale-rule-break-1795571207963-1382113.log`. The product file was restored byte for byte before both cases passed on the repaired head. The existing nav-wrap break also shows that its replay rejects a verdict for a nonexistent photo, `implementation/check-red-nav-wrap-break-1795569873573-496097.log`.

This correction is a proof record and has no branch commit. The change to tracked files is limited to READMEs, so the earlier criteria 1 and 2 proof inputs and criterion 4 model inputs still apply. The criterion 3 captures remain valid under standing grant 0. This pass incurred no paid run.

`akrogon verify` is green on the repaired head. Leaf receipt `e0fb3e3b-09e2-41e9-b616-60066e1ccd6b`.
