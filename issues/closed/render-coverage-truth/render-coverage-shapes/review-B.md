# Slot B review

- Phase `check.review`, 2026-11-20
- Base `4e5832fe2c319e2b74081d538f86a92e4f5571b0`
- Reviewed head `9ae12effe5ff4b20ebdaf9ec0c58890426ce5356`
- Verdict `fix`

## Fixes

- **F1 — Algorithm step 5 contradicts the typed-value rule (criterion 8).** The render coverage library's `INDEX.md:21` tells readers typed values have “no paragraph splitting.” `INDEX.md:34` and `scripts/lib/data-extractor.ts:323` split typed values on blank lines. A maintainer reading the algorithm to diagnose a two-part value such as Korvat's `listing-grid.filterIntro` would expect one check where the report contains two. Update step 5 to describe the post-comment split and atomic matching per part. Step 8 should also state that the match is contiguous and that the floor counts 12 letters and digits.
- **F2 — The typed split fixtures miss the required short part (criterion 6).** Both `{pass,fail}-typed-blank-split` fixtures use `Od 49 € fits most budgets`. The negative removes the whole sentence, so the fixture can pass even if a regression skips short typed parts after splitting. The brief and lock correction require the standalone `Od 49 €` to be counted as one miss. The same pass/fail pair with the standalone value passed in scratch copies using the existing fixture runner (`check review-b-named-shapes: 0`). Use the short value in the committed fixtures and rerun the planned proof.
- **F3 — The prose pair fixture still passes with prose pairing removed (criterion 5, D9, design's deliberate-break rule).** In `pass-word-stream-match/project/dist/index.html`, the two halves of `Dispatch note: call before noon to confirm.` are adjacent, so the word stream matches the complete phrase. In a scratch copy, removing only `.map(withLabelBodyPair)` left all 28 committed fixtures green. Intervening visible text between the two halves made that same break fail, while the intact implementation passed. Put intervening text between the halves in the planned fixture so it guards the rule (`check review-b-prose-pair-break: 0`, `check review-b-named-shapes: 0`).
- **F4 — The recorded-build assertion only checks one combined list for the removed label (criterion 7).** `.claude/hooks/tests/composition-spine.test.ts:2208` removes `<dd>` values on both service routes, verifies both routes fail, then flattens their paragraphs and checks for `Harrison plumbers` somewhere. Another removed value can fail one route while a false match hides the named label there. Assert the named missing paragraph separately for both recorded routes. Reading the focused run's actual report confirmed the current implementation already produces both findings (`check review-b-spine-label: 0`).

## Verification

- `check impl-fixtures-final: 0` (`implementation/check-impl-fixtures-final-1795203472311-1595757.log`) ran all 28 fixtures, including the 16 baseline cases. `check impl-pairing-final: 0` (`implementation/check-impl-pairing-final-1795203472469-1595944.log`) ran 8 tests. `check c7-spine-proof: 0` (`implementation/check-c7-spine-proof-1795203387478-1590584.log`) ran 126 tests. Product and test inputs for those runs match the reviewed head. No changed runner or configuration filters the planned cases.
- The kept `cheap` log (`implementation/check-cheap-1795203505267-1596126.log`) confirms `skills:typecheck` and `hooks:typecheck`. It does not run `hooks:selftest` as the implementation report states. B ran the missing planned `bun run hooks:verify`. `check review-b-hooks-verify: 0` (`implementation/check-review-b-hooks-verify-1795203692200-1619600.log`) covers 5,828 hook selftests and 23 parity tests, all green.
- Worker brief commands that pass a leaf fixture directory to `--fixtures-root` run zero fixtures. The final whole-root run uses the command already named in `plan.md` and executes all cases, so no plan proof-command substitution was needed. The criterion 8 mockup diff command uses the refreshed merge base, preserving the intended scope.
- Focused proof logs read back through `akrogon log`: `implementation/check-review-b-named-shapes-1795203684061-1694457.log`, `implementation/check-review-b-prose-pair-break-1795203744415-1705906.log`, and `implementation/check-review-b-spine-label-1795203670263-1673114.log`. The first spine diagnostic's own report glob omitted hidden directories (`implementation/check-review-b-spine-label-1795203659707-1659892.log`). The focused spine test passed in both runs and the corrected diagnostic read the report.
- `git diff --check` passed and the mockup directory was byte-identical to the base. No changed `AREA.md`. The unchanged `test-verify/subroutines/verify/render-coverage.md` points to the live runner and still describes its report and exits.
- Zero covered launches. Readiness lists no grants. Immediately before this verdict, 44 kept check logs matched 44 check completions in `issues/timings.jsonl`.

## Test-Change trailers

Commit `223d5281b8` contains all three trailers in the reviewed range.

- `Test-Change: .claude/hooks/tests/page-map-data-pairing.test.ts replaces the two _approved-rewrite cases with the verbatim side-by-side claim case and a verbatim ambiguous-route halt (lock #774 D3)`. Accepted. Lock #774 D3 explicitly retires rewrite expectations. The new test covers side-by-side claims and retains the duplicate-claim halt. Separate existing tests retain missing-file and missing-built-route halts.
- `Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts deletes the rewrite case that asserted a plain data_file claim resolves through _approved (lock #774 D3)`. Accepted. The deleted test encoded the removed rewrite. The remaining test still checks the explicitly claimed approved revision.
- `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/ adds 12 fixtures covering criteria 1-6 (verbatim status-page pairing, root content, non-copy fields, action ids, word-stream shapes, typed blank-line split) with invented copy only`. The path matches the test-file segment rule. All files in that batch are additions and no old fixture changed. The brief and plan support the additions, with the proof gaps in F2 and F3.

## 2026-11-20 check.repair

Both initial reviews cover `9ae12effe5ff4b20ebdaf9ec0c58890426ce5356`. A recorded no Fixes. B repaired F1 in `e6ccf902ad0d2f70f54d818a1f19a6926f4279be`.

- **F1 (criterion 8).** Algorithm step 5 previously said “Typed values are matched atomically (no paragraph splitting).” It now says “For typed values, split at blank lines, then strip markdown and normalize each part. Match each typed part atomically.” Step 8 now gives the 12-letter-or-digit minimum and requires a contiguous match in the paired route's stream. Compared both steps against `buildParagraphs` and `matchParagraph`.
- The committed diff passes `git diff --check`. `check repair-b-mockup-identity: 0` (`implementation/check-repair-b-mockup-identity-1795203881298-1713934.log`) confirms an empty mockup library diff against the base. `check repair-b-doc-scan: 0` (`implementation/check-repair-b-doc-scan-1795203890754-1715901.log`) covers the Markdown scanner that reads the changed index. The repair diff contains only the index. The earlier product and fixture proof inputs are identical.

### Handed to A

- **F2 (criterion 6, fixture correction).** Use the existing `bun run validators:verify-render-coverage-fixtures` runner with the standalone `Od 49 €` part in the committed typed split pass/fail pair. The fail case must report one miss when that part is absent.
- **F3 (criterion 5, fixture correction).** Use the same fixture runner with intervening visible text between the two prose halves in `pass-word-stream-match`. Record that removing only prose pairing turns this case red.
- **F4 (criterion 7, assertion correction).** Use the planned composition spine and writer-proof `bun test` command. The composition spine must assert `Harrison plumbers` is missing separately on both service routes.

## 2026-11-20 check.review after repair

Base `4e5832fe2c319e2b74081d538f86a92e4f5571b0`. Prior reviewed head `9ae12effe5ff4b20ebdaf9ec0c58890426ce5356`. Reviewed head `63828a52f399bd44c004c629c3e7df91b89a3ca4`. Verdict `ready`. Range-diff shows the five original commits unchanged, followed by the index repair, test repairs and trailer-only commit.

- **F1 resolved.** Algorithm steps 5 and 8 now describe typed splitting after comment removal, atomic matching per part and the contiguous word-stream threshold. The mockup library still has an empty diff against the base.
- **F2 resolved.** The fixture pair uses standalone `Od 49 €`. The intact runner passes both cases. A's broad red run did not fail the typed split fixtures, so B isolated the short part in a scratch extractor. Dropping only that part made the negative fixture fail with missing count 0 instead of 1 (`check recheck-b-short-part-break: 0`, `implementation/check-recheck-b-short-part-break-1795204147224-1777068.log`).
- **F3 resolved.** Intervening visible text prevents the stream from matching the whole prose phrase. The kept red run fails only `pass-word-stream-match` when prose pairing is removed (`check fix-f3-break-red: 1`, `implementation/check-fix-f3-break-red-1795204006134-1733024.log`).
- **F4 resolved.** The recorded-build test checks the named missing label separately on both service routes. The planned spine and writer-proof command passed 126 tests with the new assertion (`check fix-spine-proof: 0`, `implementation/check-fix-spine-proof-1795204032914-1735648.log`).

The planned fixture run passed all 28 cases (`implementation/check-fix-f2f3-green-1795204022528-1734706.log`). The pairing run passed all 8 tests (`implementation/check-fix-pairing-1795204028245-1735225.log`). The configured `cheap` check and typechecks passed on `6778b74f8` (`implementation/check-cheap-1795204056983-1737521.log`). Both commits have tree `3e09e0fe14e0ab8eefbdccab2dc3e2ed07d814d3`. Akrogon matches verify receipts by tree. B also ran the planned `bun run hooks:verify` on `63828a52f3` after the spine assertion changed (`check recheck-b-hooks-verify: 0`, `implementation/check-recheck-b-hooks-verify-1795204197985-1754424.log`). No covered operations ran.

The exact `Test-Change` trailers cover the three F2 fixture files, the F3 HTML file and the F4 spine test. Brief criteria 6, 5 and 7 support the changes respectively. No runner settings or recorded build inputs changed. No new Fixes.
