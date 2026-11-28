# Slot B review

Verdict **fix** on 2026-11-28. Base `b7b3010176bd41f20016f0a6b0ce903de40842c4`. Reviewed head `92041d27c5b222346f04a57ee2debe57e4ceb13f`.

## Fixes

1. **F1. Block-edit undo can overwrite and publish a newer editor save.** An EmDash editor can save after acceptance's first PUT and before its publish. A resulting revision conflict enters the undo at `run-acceptance.ts:177–185`. It pairs the latest revision with the earlier whole-entry snapshot, then publishes it. The CLI probe saved an unrelated title with a new revision, returned a publish conflict, and observed acceptance replace the editor's title with the original one on its second publish. Undo must preserve concurrent content and refuse a conflicting same-field edit. This is a data-loss defect in criterion 2. See `implementation/check-review-b-acceptance-cli-1795893510154-1198651.log`, scenario `concurrent-edit`.

2. **F2. Temporary drafts outlive failed acceptance steps.** `run-acceptance.ts:206–221` creates a draft and reaches DELETE only after the hidden-draft, publish and served-page steps succeed. It registers no undo after create. The CLI probe received a draft ID, then a publish 500, and exited with zero DELETE calls. The existing cached-404 draft-publish case in `first-boot.test.ts:968` gives another reachable failure after creation but only asserts the error. Register a checked draft DELETE before the next step and cover failed publish with deletion. This blocks criterion 2 and design 4a's explicit temp-page cleanup. See `implementation/check-review-b-acceptance-cli-1795893510154-1198651.log`, scenario `draft-publish`.

3. **F3. The acceptance CLI drops undo failures.** `run-acceptance.ts:108–112` adds `err.undo`, but both error branches at lines 452–461 print only the message. The launch subroutine uses this CLI and reads its failure detail. The CLI probe returned 500 from the initial publish and the undo PUT. It exited 1 and stderr reported only the publish failure. Surface redacted undo detail beside the original CLI error and prove it at that boundary. This blocks criterion 2. See `implementation/check-review-b-acceptance-cli-1795893510154-1198651.log`, scenario `undo-reporting`.

4. **F4. A failed media DELETE is treated as completed cleanup.** `run-acceptance.ts:372–373` discharges the upload undo after any DELETE result, including a 500 or a rejected fetch. The CLI probe let upload and image revert succeed, returned 500 on DELETE, then failed the menu read. Acceptance exited with one DELETE attempt and the upload still present. Keep cleanup pending until deletion succeeds and surface deletion failures. This blocks criterion 2 and design 4a's media cleanup. See `implementation/check-review-b-media-cleanup-1795893585448-1208122.log`.

5. **F5. The custom collection proof accepts the old root URL.** The case sets `/ofis/{slug}` in the seed at `first-boot.test.ts:533–537`, but the stub at lines 200–220 serves any path that ends in the fixture slug. I deliberately restored `base + "/" + slug` in the verifier via a test preload. The custom collection case still passed. Require the exact seeded served path so reverting that expression fails the test. This blocks criterion 3's URL proof. See `implementation/check-review-b-check5-url-coverage-1795893601430-1210870.log`.

6. **F6. The shared decoder can miss valid hexadecimal references or throw on a served page.** The new call at `content-update.ts:846` uses the regex and unchecked conversion at `shared/html-entities.ts:9–20`. The repo's EmDash BodyProse renderer passes raw HTML in Markdown through `md()`. Feeding its real renderer a paragraph with `Mila&#X27;s bakery` made the HTTP proof miss the apostrophe. A second paragraph with `&#1114112;` made the same proof throw before it could find an unrelated marker. HTML accepts capital X and replaces out-of-range references. Fix the shared single-pass decoder and cover these inputs through the served-page proof. This blocks criterion 1. See `implementation/check-review-b-raw-html-entities-1795893645495-1218617.log` and the [HTML Standard](https://html.spec.whatwg.org/multipage/parsing.html#numeric-character-reference-state).

## Nit

- **F7. The clone still has a kit-specific date assertion.** `verify-first-boot.ts:1031–1033` fails if the returned fixture contains `eventDate`, even though the plan now preserves that field when present on home. The in-repo seed and served fixtures I found declare no such field. A supported home schema or recorded response carrying it would establish a current false negative under criterion 3.

## Verification

- `bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` ran all six cases on the reviewed head, with 6 passed. Read back `implementation/check-final-proof-served-page-1795893196047-1089500.log`. Planning evidence was 3 passed and 3 failed on base behavior in `implementation/check-final-red-served-page-1795890719227-3996905.log`.
- `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` ran all 46 cases on the reviewed head, with 46 passed. Read back `implementation/check-final-proof-firstboot-1795893324692-1091594.log`. Planning evidence was 38 passed and 8 failed on base behavior in `implementation/check-final-red-consumer-1795890689947-3958916.log`.
- The two complete runs used the planned commands after the last changes to the tests and their changed dependencies. No diff changes runner configuration or filters either planned command. The focused diagnostic for F5 was separate from those runs.
- Confirmed green leaf verify receipt `787c7356-e603-4823-9305-03607ad966e7` for tree `75d656e38c8315918e47677348ac3c39d83c6a4e`. Setup and cheap exited 0. Logs `implementation/check-setup-1795893329631-1143755.log` and `implementation/check-cheap-1795893350509-1143755.log`. `git diff --check` passed. The worktree stayed clean. Review diagnostics ran on loopback only. No live or paid operation was used.

## Test-Change trailers

- `ca414a2051` cites three new cases in `served-page-proof.test.ts` for decoded comparison and one pass. The diff adds those cases and preserves the existing expectations. The F6 inputs are outside these cases.
- `7ebc957fe2` cites removing fixed field forcing and dropping assertions because brief criterion 3 replaces those kit assumptions with a live clone. The seed and API stub changes let the custom collection exercise that criterion. The redo assertions count field fixtures because check 4 legitimately creates a separate draft. These reasons justify the expectation changes. F5 records the resulting URL proof gap.
- The other three commits touch product paths only. Both changed tests are covered by the changed-file path rule in Akrogon's `src/test-files.ts`.

## Documentation

No documented behavior changed. I read the first-boot, acceptance and content-fix apply subroutines, the skill's route descriptions and the extension entry. There are no changed area or index pointers. The plan's slice 4 references `scripts/check-emdash-cleanup-retained.sh` and `docs/manual/emdash.md` are absent from this checkout, as the implementation report says. Neither existing entry point points to those paths and no locked criterion requires that script or manual.

## 2026-11-28 check.repair

Reviewed both seats' findings on `92041d27c5` before routing. Criterion 3's URL proof (B F5, A F2) was the proof-only repair.

- Commit `cfa6ec5b7921f032712b1495f5d9e8bd3cead107` records the exact served URL in the existing test stub and asserts the successful read at `/ofis/first-boot-fields-<stamp>` in the custom collection case. Previously the stub resolved either the seeded path or the old root path by final slug and the case asserted neither URL. The pre-repair case passed with the wrong URL in `implementation/check-review-b-check5-url-coverage-1795893601430-1210870.log`.
- Deliberate break restored `base + "/" + slug` in memory through a Bun test preload. The full planned first-boot file ran all 46 cases in 124.29s. Only the custom collection case failed, at the new assertion. Expected `/ofis/first-boot-fields-<stamp>` and received `/first-boot-fields-<stamp>`. Run-check exit 1 in `implementation/check-repair-b-check5-root-path-red-1795893995574-1338639.log`.
- On committed head `cfa6ec5b79`, `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` passed all 46 cases in 124.28s. Run-check exit 0 in `implementation/check-repair-b-first-boot-green-1795894016509-1342850.log`. This reran the proofs for criteria 2 and 3. Criterion 1's test, dependencies and command are unaffected by this test-only commit, so its green proof above still applies. `git diff --check` passed.

### Handed to A

- **B F1** needs code and a regression test that proves a subsequent editor save survives block undo. The current strict-revision fixtures never insert the concurrent save.
- **B F2 / A F1** needs code and a regression test that checks draft deletion on failure after create. The existing cached-404 test checks only the primary failure.
- **B F3** needs code and a CLI regression test for the primary error and the redacted undo detail. The existing test observes the error object inside the process.
- **B F4** needs code and a regression test for a failed media DELETE on the ordinary revert path, where the upload is still present when the undo is discharged. The existing cases exercise DELETE from failure cleanup.
- **B F6** needs code and a served-page regression test for uppercase hexadecimal and out-of-range references. The existing entity cases exercise neither.
- **A F3 / B F7** remains open as A's Fix. It needs code and a roundtrip case that carries a schema-declared `eventDate` through the live clone. The existing home fixtures lack that field.
