# Review B: satellite-render-test-audit

Date: 2026-12-05
Phase: check.review
Base: 4445b4bcc47df2290d6b272ee114ac7881db6fc8
Reviewed head: 9e0254b1b3caedadc4caca3427b0792da01144d6
Verdict: fix

## Findings

### F1 — Restore the favicon case reversed to KEEP

Location: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts, deleted base lines 93–108.

The t2-u2 table explicitly reverses “different shape, accent, letter or colours give different bytes” to KEEP after O3's objection. X2 nevertheless deletes it, its drawInput/recipe helpers and all draw tests. The table expects two survivors, but X2's post-edit log and the final renderer lane execute only the catalog case.

Real source: favicon generation accepts six catalog shapes, while the recorded fixture-network favicon recipes all select roundel. O3 traced the distinct shape branches and recorded why aliasing every shape to roundel would escape the named runner. The executor deletes the only case the objection retained for that input class. This contradicts the recorded choice, brief A1/A3, plan D7/D8 and the Test-Change trailer claiming five approved deletions. The file actually loses six cases. The report's 100 deleted / 889 kept totals therefore describe the verdicts, not the executed diff (101 / 888 before repairs).

Evidence: check review-b-verdict-execution-current: 1 implementation/check-review-b-verdict-execution-current-1796443604136-3136900.log. All other 33 edited files' observed survivor counts match their tables. Also read implementation/check-x2-edited-favicon-marks-1796439652556-2545505.log: 1 pass, 0 fail, 7 expect calls.

Repair: restore the KEEP case and its required helpers/imports without weakening it, then refresh its run and the report/trailer accounting.

### F2 — Keep the real wrong-glyph regression test

Location: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts, deleted base lines 140–156.

The CAUGHT verdict deletes “the letter is drawn from the character's cmap glyph, not a glyph id.” Commit 3d3ab14624b4e913e567680530884a1a6a169b2c is its red-first reproduction: the committed site-1 record requests T, but getGlyph(codePoint) draws q. The current letterSvg path still handles this real recorded-letter input through glyphForCodePoint.

The table itself names that regression, but weighs only the runner's redraw comparison. Design.md's standing-design paragraph explicitly says “a test guarding a real past regression stays.” The installed standing design and check-issue test rule repeat it. Deleting the direct reproduction violates that required input today, even though its named catcher also goes red.

Repair: restore this case and apply the regression protection to its verdict and counts. Evidence: source commit above and check review-b-deletion-sources: 0 implementation/check-review-b-deletion-sources-1796443761283-3166253.log.

### F3 — Keep the real tight-list regression test

Location: .claude/skills/dev-render-satellite/test/render-page.test.ts, deleted base lines 68–76.

“Tight list items emit no <p> tags and stay balanced” was added with the actual renderer fix ce0e1b6550c7b1f96a034209234c829cf349d4f5. That commit changes paragraph_open to honor markdown-it's hidden flag. Current createMarkdown still has this branch and committed chain pages contain tight lists. The test was also deliberately restored as still-valid regression coverage in 7e34eae02f55d2c8514887875e707285d2c8e60f.

The t2-u4 CAUGHT row acknowledges the original defect and deletes its reproduction in favor of sweep bytes. This removes a protected historical reproduction, contrary to the same explicit design rule as F2. Its plant evidence is valid redundancy evidence but cannot override that lock.

Repair: restore the case and correct the verdict/counts. Evidence: the two source commits, the existing P1 candidate/sweep logs in t2-u4, and review-b-deletion-sources.

### F4 — Keep the real sticky-header CSS-comment regression test

Location: .claude/skills/_shared/scripts/check-site-design.test.ts, deleted base lines 236–263.

“A comment before a sticky header rule does not hide the pin” is the CLI reproduction for issue #552. Commit 4a4f459f885bda852994141c0f01fddcae1e9c91 explicitly records it red on the regex base. Its real input is package CSS with a comment such as /* apollo, header */ before header { position: sticky; top: 0; }, checked against sticky/static site specs.

The t1-u5 CAUGHT row substitutes the kept library test on cost grounds. The actual CLI regression reproduction is removed despite the design's historical-regression protection. The kept library catcher does not grant an exception to that rule.

Repair: restore the case and correct its verdict/counts. Evidence: source commit above, t1-u5 P6 logs and review-b-deletion-sources.

### F5 — Keep the descriptive-provider client-link regression test

Location: .claude/skills/dev-render-satellite/test/fixture-ctx.test.ts, deleted base lines 28–39.

“EmbedRankedClientLink links an item whose text continues past the provider name” was added by 2d22abedff069282d27e8fd507da71f10986913b after the grant-3 recording produced “1. Name: blurb.” The previous matcher appended a second provider list instead of embedding the planned link and the real fixture-network audit failed position_mismatch. The commit records the reproduction red before the matcher fix.

The t2-u4 CAUGHT row calls this only a fixture helper and deletes the reproduction because sweep pins also catch it. That omits its documented real-regression status. Its still-used matcher and descriptive recorded content remain, so the design requires this case to stay.

Repair: restore the case and correct its verdict/counts. Evidence: source commit above, existing B1 candidate/sweep logs and review-b-deletion-sources.

### F6 — Keep the read-only peer CSS-refusal regression test

Location: .claude/skills/dev-render-satellite/test/text-gate.test.ts, deleted base lines 384–399.

“A read-only package with pre-rule CSS copy does not block another site build” was introduced by ca640f7cae265d2a1e60be373911bcbf41557b32 as the red-first reproduction of CSS refusal on a saved peer. Its real source is a subset build beside an existing peer whose CSS predates the new rule. The test also checks the peer tree is unchanged.

The t1-u3 DUP row deletes it in favor of the broader writable-mode test, although both its source commit and its successful plant identify a real regression. The design requires the historical reproduction to remain.

Repair: restore the case and correct its verdict/counts. Evidence: source commit above, t1-u3 CSS candidate/catcher red and control-green logs and review-b-deletion-sources.

F2–F6 are violations of the stated regression-preservation decision, not a different preference about test sufficiency. No new test or product change is requested.

## Verification and scope

Read the brief, complete design, plan including implementation notes, report, verdict tables and objections, changed test bodies, source history for the findings and affected live source. No peer review was read and no peer was contacted.

The 42-path diff changes 34 test files and deletes eight fixtures. Product files, package.json, test runner configuration and the three surviving custom runners are unchanged. The ten protected files, frozen renderers and site-address-binding.test.ts are byte-unchanged. No AREA.md changes. No documented behavior changed. Read docs/reference-index.md, .claude/skills/AREA.md and .claude/guides/testing.md.

Read back the committed-head evidence with akrogon log:
- impl-final-unit: 328 pass / 0 fail, 24 files.
- impl-final-homedesign: 283 pass / 0 fail, 17 files.
- impl-final-rendersat: 323 pass / 0 fail, 43 files.
- impl-final-a1: all 80 files have verdict records. That checks record completeness, not executor fidelity, which F1 disproves.
- impl-final-typecheck, impl-final-cheap and the recorded leaf verify setup/cheap logs are green.
- F1 fixture readers: five files, 73 pass before and after orphan deletion. No fixture was trimmed. The recorded orphan grep supports the eight deleted fixture paths, and the scoped size scan is green.

Readback receipt: check review-b-final-evidence-readback: 0 implementation/check-review-b-final-evidence-readback-1796443714031-3159175.log. No full check rerun was needed because the final-head evidence exists and no code changed during review. The review's own static reconciliation is red for F1.

The render proof-command correction is equivalent: test:render-satellite-unit/rest do not exist at base or head, while test:render-satellite runs the entire unchanged directory lane. The two script-not-found runs are not accepted as tests. The green directory run is the usable proof. The A1 parser correction resets file context on runner headings and preserves the same inventory checks. No planned test was skipped, filtered or disabled by the branch.

Read the plant/control logs cited by the verdict records through akrogon log, including O1's replacement package-admission plant. The readback aggregation was interrupted at one missing, ancillary t2-u1 probe citation (check-t2u1-probe-occq-1796427742718-3595723.log). Required occupancy candidate/catcher/control logs were present, and the remaining T2 records were read separately. This unused preliminary probe does not replace required evidence. The aggregation's exit 1 is a missing-log diagnostic, not a failing product test. The to-gate base anomaly in t2-u7 is disclosed and its full-run control is green.

The report's omitted explicit no-new-tests sentence in audit briefs has no correctness consequence here: those briefs forbid every test/product write and no files were added. No finding for that process wording.

Review-only commands:
- review-b-deletion-sources: 0, cited above. Confirms all six named cases exist at base and are absent at head, records the five historical source commits and protected/runner byte equality.
- review-b-verdict-execution-current: 1, cited above. Reads all edited-file run logs and compares executed cases with recorded KEEP counts.
- review-b-plant-log-readback: 1, implementation/check-review-b-plant-log-readback-1796443683645-3143485.log, ancillary missing-log diagnostic described above.
- review-b-plant-log-readback-t2: 0, implementation/check-review-b-plant-log-readback-t2-1796443705649-3155683.log.
- The earlier review-b-verdict-execution run produced an empty log because stdin did not reach python through run-check. It is not evidence. The explicit python -c run above replaces it.

No covered/live operations or paid sessions were launched. No branch edits or commits. No Operator actions. No Nits retained.

## Test-Change trailer judgment

The installed src/test-files.ts classifies all 42 changed paths as tests (test directory segments). All have a trailer, with exact path-set equality confirmed by the F1 trailer log and the git range.

The trailers' source is each file's cited verdict table, except the fixture trailers whose source is the kept orphan-reader grep and deletion run. X1's check-site-design and text-gate sources violate the regression guard (F4/F6). X2's favicon-marks source contradicts both the KEEP reversal and regression guard (F1/F2); its render-page and fixture-ctx sources violate the same guard (F3/F5). The other X1/X2/X3 and fixture sources support their recorded changes. Trailer presence does not cure these source contradictions.

Complete trailers in base..head follow.

```text
46077f3dcfb669b0e659d981d3f4f4c43d963a6c
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts TEXT — 1 cases: every assert is a source-text regex/absence check on the fra
Test-Change: .claude/skills/_shared/scripts/check-site-design-network.test.ts CAUGHT — 1 cases: the fixture-network runner runs the same --network green pas
Test-Change: .claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts TEXT — 1 cases: every assert is a single wording presence check (toContain '
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts CAUGHT — 1 cases: the exhaustive library-level postcss comment case catches th
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts TEXT — 11 cases: every assert is a verbatim substring wording check on the tw
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts DUP — 1 cases: every defect class it guards (pooled exclusion, package requ
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts DUP — 1 cases: every done-reply-without-placements defect this case catches
Test-Change: .claude/skills/dev-render-satellite/test/text-gate.test.ts DUP — 2 cases: the refusal leg is masked — the fixture's header repeat stil
Test-Change: .claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts CAUGHT — 9 cases: spine replays photoless P1-only recorded reviews through par
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts CAUGHT — 8 cases: the runner case 'dilutor liveness redirect to 200 keeps orig
Test-Change: .claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts TEXT — 5 cases: every assert is a verbatim wording pin on the constant's sen
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts TEXT — 5 cases: every assert is a toContain wording check on rendered-satell

3309d4edada77def0fa8e94a87c863eb397a9da2
Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts NOFAIL — 2 objected cases removed (ensureNetworkAssignments cluster)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts CAUGHT — 5 objected cases removed (favicon-marks catalog cluster)
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts CAUGHT — 2 objected cases removed (grouped site nav cluster)
Test-Change: .claude/skills/dev-render-satellite/test/package-output-signatures.test.ts DUP — 1 objected cases removed (sig-c3 404 built from chrome not_found cluster)
Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts DUP — 1 objected cases removed (frozen RENDERER_VERSION bundle cluster)
Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts DUP — 1 objected cases removed (package menu chrome cluster)
Test-Change: .claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts CAUGHT — 3 objected cases removed (criterion 4: freeze artifacts and earlier-version byte identity cluster)
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.test.ts CAUGHT — 1 objected cases removed (embedRankedClientLink links an item whos cluster)
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts CAUGHT — 3 objected cases removed (markdown body cluster)
Test-Change: .claude/skills/dev-render-satellite/test/body-h1.test.ts TEXT — 1 objected cases removed (module imports only markdown-it and read cluster)

bf8973c526c874d15ebf06c4db4387ea15e9da2f
Test-Change: .claude/skills/_shared/libraries/satellite-review-records.test.ts CAUGHT — 6 cases: bare write+parse happy-path smoke; the spine drives real writeSiteRevi
Test-Change: .claude/skills/_shared/libraries/site-design-constraint.test.ts CAUGHT — 3 cases: draw-keying correctness for the fixture's real pairs is re-derived and
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts CAUGHT — 9 cases: bare valid-input acceptance smoke; validate-inputs runs the same gate
Test-Change: .claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts DUP — 2 cases: same route selection (both handoffs select units/site-design plus repa
Test-Change: .claude/skills/design-satellite-homepage/test/vendored-skill.test.ts TEXT — 2 cases: every assert is a substring check on SKILL.md's frontmatter text — a w
Test-Change: .claude/skills/dev-render-satellite/test/home-display-render.test.ts DUP — 1 cases: exact subset of criterion 1's first case on the identical staged input
Test-Change: .claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts DUP — 1 cases: the identical three-legged resolution contract (recordless resolves cu
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts DUP — 1 cases: the renderer treats rank and home identically (only site_placement ===
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts DUP — 4 cases: same halt through the identical typeof validation branch as the number
Test-Change: .claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts CAUGHT — 3 cases: bare valid-input acceptance; runNetworkComparison runs the real check
Test-Change: .claude/skills/test-audit-satellite-network/test/package-audit.test.ts DUP — 1 cases: the chrome-repeat same-unit case proves the skip behaviorally over sta
Test-Change: .claude/skills/test-audit-satellite-network/test/ranked-list.test.ts DUP — 1 cases: happy-path duplicate of the free-heading case; the finder never reads

9e0254b1b3caedadc4caca3427b0792da01144d6
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/chrome-copy-e2e/extra-page-records.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/chrome-copy-e2e/peer-site.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/no-photos-page.html GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/extra-sites.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/page-records-a.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/page-records-b.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/page-records-c.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/site-nav/peer-chrome-plan.json GONE — orphan: no surviving tracked reader at HEAD; its reader tests were deleted in earlier leaves, verified by fresh whole-repo git grep
```



## check.repair — 2026-12-05 — routing before edits

Starting head: 9e0254b1b3caedadc4caca3427b0792da01144d6. Read both initial reviews. A has no Fix findings. A's N1–N3 remain observations, not repair work.

B owns F1 as an added-case correction with unchanged product code. Its source is the existing O3 KEEP reversal in t2-u2, brief A3 and plan D7/D8. Restore the original case and helpers without changing assertions. Prove the old file green with shape ignored, restored case red with the same break and green without it. No verdict choice changes for F1.

### Handed to A

- F2: recorded model choice. Redo t2-u2's glyph-regression CAUGHT choice with commit 3d3ab14624 and the design's regression-preservation requirement, then restore the case and update the record/counts.
- F3: recorded model choice. Redo t2-u4's tight-list CAUGHT choice with ce0e1b6550 and restoration 7e34eae02f under the same requirement, then restore the case and update the record/counts.
- F4: recorded model choice. Redo t1-u5's CSS-comment CAUGHT choice with #552 / 4a4f459f88 under the same requirement, then restore the case and update the record/counts.
- F5: recorded model choice. Redo t2-u4's descriptive-provider CAUGHT choice with 2d22abedff's real recorded failure under the same requirement, then restore the case and update the record/counts.
- F6: recorded model choice. Redo t1-u3's read-only-peer DUP choice with ca640f7cae's real regression under the same requirement, then restore the case and update the record/counts.

The check.repair exception routes recorded model choices to A. These require no changed brief/design, live action, new test file or operator input. B will review A's repair.


### F1 completed — 2026-12-05

Commit: 06d736332ecb8b49971e396e0cd1c83347ca608e. Only favicon-marks.test.ts changed. Restored the original “different shape, accent, letter or colours give different bytes” case plus its original recipe/drawInput helpers and required import. The restored case body was compared byte-for-byte with the base case before committing. No assertion, input or acceptance value changed. No product file changed.

Old value: one executed case, although t2-u2 has two KEEP verdicts. New value: both KEEP cases execute. Actual whole-leaf yield is now 100 removed / 889 retained, matching the existing verdict totals and report. X2's five-deletion favicon trailer is accurate after this restoration. B's new trailer was generated by Python reading the t2-u2 row, asserting code KEEP and emitting the path plus F1 / brief A3 / D7/D8 citation. No hand-edited historical commit message.

Correction evidence, all read back with akrogon log:

- check repair-b-f1-setup: 0 implementation/check-repair-b-f1-setup-1796447274153-3332566.log — configured frozen install under the install lock, no dependency change.
- check repair-b-f1-old-green-under-shape-break: 0 implementation/check-repair-b-f1-old-green-under-shape-break-1796447289313-3335247.log — old test file, 1 pass / 0 fail, despite the real shape-output defect.
- check repair-b-f1-restored-red-under-shape-break: 1 implementation/check-repair-b-f1-restored-red-under-shape-break-1796447317286-3338897.log — same break and same unfiltered file invocation, 1 pass / 1 fail; restored case receives equal bytes where it requires different bytes.
- check repair-b-f1-restored-green: 0 implementation/check-repair-b-f1-restored-green-1796447317472-3338995.log — unbroken product, 2 pass / 0 fail, 11 expect calls.
- check repair-b-f1-renderlane: 0 implementation/check-repair-b-f1-renderlane-1796447411816-3341205.log — bun run test:render-satellite on committed 06d736332e, 324 pass / 0 fail across 43 files, 3868 expect calls. Both retained favicon cases appear in the lane.
- check repair-b-f1-record-proofs: 0 implementation/check-repair-b-f1-record-proofs-1796447397660-3364081.log — the plan's unchanged A1 parser and size scan pass; trailer path sets match (42 paths, 43 trailers including the restoration); git diff --check passes; repair diff is one expected test file.

The deliberate break was containerSvg(input.shape, size, bg) → containerSvg("roundel", size, bg) in drawFaviconSvg inside a temporary scratch copy. Both plant runs copied only favicon-marks and this test into TMPDIR, linked the existing node_modules, ran bun test --isolate on the entire file and removed their scratch directories in context-manager cleanup. Both logs confirm scratch absence. No source mutation reached the leaf worktree or commit.

Unchanged evidence retained: fixture deletion-reader inputs, protected-file bytes, custom runner commands, the T1 yield record and non-render lanes have not changed. The relevant renderer lane and artifact/size/trailer proofs were refreshed. No paid/live operation, grant widening, dependency change or operator action. Full akrogon verify was intentionally not run because this pass hands recorded choices to check.fix, per the check.repair rule.

F1 is resolved. F2–F6 remain exactly the five recorded-choice handoffs above. A's review adds no Fix. The next phase is check.fix for A, followed by B's repair-diff review. No Nits added by B.


## check.review re-check — 2026-12-05

Prior reviewed base/head: 4445b4bcc47df2290d6b272ee114ac7881db6fc8 / 9e0254b1b3caedadc4caca3427b0792da01144d6.
Handed-off base/reviewed head: 4445b4bcc47df2290d6b272ee114ac7881db6fc8 / 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4.
Verdict: ready.

A recorded a refresh with no rebase because origin/main and the merge-base remain 4445b4bcc4. I computed the required range-diff: all four originally reviewed commits are unchanged, followed only by B's F1 commit 06d736332e and A's repair commits 6912fecc82 / 3b481fb0de. Reviewed that repair diff only. No product, runner, fixture, package or protected-file changes were introduced.

### Findings resolved

| Finding | Resolution |
|---|---|
| F1 | The O3 KEEP case remains restored by 06d736332e. Its original shape/accent/letter/colour assertions are unchanged. |
| F2 | 6912fecc82 restores the wrong-glyph regression case. The t2-u2 reversal explicitly weighs 3d3ab14624 and the regression-preservation requirement. |
| F3 | 3b481fb0de restores the tight-list reproduction. The t2-u4 reversal weighs ce0e1b6550 and 7e34eae02f. |
| F4 | 3b481fb0de restores the CSS-comment CLI reproduction. The t1-u5 reversal weighs 4a4f459f88 / #552. The newly all-keep batch has a recorded second-agent objection and substantive answer. |
| F5 | 3b481fb0de restores the descriptive-provider embedding reproduction. The t2-u4 reversal weighs 2d22abedff's real recorded failure. |
| F6 | 3b481fb0de restores the read-only peer CSS-refusal reproduction. The t1-u3 reversal weighs ca640f7cae. |

Independently compared all six restored case bodies with the original base: exact equality. check-site-design.test.ts and fixture-ctx.test.ts now match the base completely. Verdict records contain 95 deletes / 894 keeps, and the final leaf diff has 40 paths. Every changed path has its required Test-Change trailer. Historical trailers for paths restored to base still correctly describe their earlier commits.

Proof: check recheck-b-restoration-scope: 0 implementation/check-recheck-b-restoration-scope-1796453503834-3779674.log.
Range proof: check recheck-b-repair-range: 0 implementation/check-recheck-b-repair-range-1796453446352-3770342.log.
Both logs were read back with akrogon log.

### Verification readback

Read the kept evidence with akrogon log:
- F2 fresh wrong-glyph plant: check-checkfix-f2-plant-red2-1796450944110-3514499.log, 2 pass / 1 fail on the restored glyph case. Control: check-checkfix-f2-control-green-1796450876888-3508860.log, 3 pass / 0 fail.
- F3–F6 existing plant logs still show the respective original case red. Their current restored bodies are identical and the exercised product/helpers have not changed. Current file runs are check-checkfix-f3-restored-green2-1796453158530-3622353.log (6 pass), check-checkfix-f4-restored-green2-1796453180675-3622465.log (55 pass), check-checkfix-f5-restored-green2-1796453180936-3629796.log (3 pass), check-checkfix-f6-restored-green2-1796453187927-3630144.log (13 pass), all with zero failures.
- Final renderer lane: check-checkfix-rendersat-1796453292914-3653783.log, 328 pass / 0 fail, 43 files.
- Final homepage lane: check-checkfix-homedesign-1796453339293-3687683.log, 284 pass / 0 fail, 17 files.
- A1: check-checkfix-a1-parser2-1796453325574-3705770.log, all 80 files verdicted after the batch fields were completed.
- The reported leaf verify on 3b481fb0de is green. Read back its cheap output at check-cheap-1796453383639-3711806.log. Unchanged unit-lane inputs retain their earlier green evidence.

All filenames above are under implementation/. No current proof relies on the earlier Bun path-filter misses. The current lane runs execute the added cases after their restoration; no test, case or runner was skipped, filtered or disabled by the repair.

The trailer-check command's exit 2 is the unchanged initial body-h1.test.ts blank line at EOF. That file is absent from the repair diff, this is not a configured failing check, and there is no functional defect or new finding. The source/trailer coverage was independently confirmed above.

No new blocking defect, Nit or operator action. No reusable Nit retained. No documented behavior changed; .claude/guides/testing.md remains accurate. No AREA.md change, lesson removal, live operation or paid launch. No branch edit or commit during this re-check. Existing final-head proof is sufficient, so no suite rerun was needed.

### Repair Test-Change trailers

All repair trailers cite the preserved KEEP outcome and the corresponding finding/source. These resolve the earlier trailer-source objections. Complete trailers added since the prior reviewed head follow.

```text
06d736332ecb8b49971e396e0cd1c83347ca608e
Test-Change: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts KEEP — review-B F1; t2-u2 O3 reversal preserves shape-output coverage under brief A3 and plan D7/D8

6912fecc8274cc5a661dccca931aa296c974ba8e
Test-Change: .claude/skills/dev-render-satellite/test/favicon-marks.test.ts KEEP — restored regression reproduction per review-B F2; source commit 3d3ab14624

3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts KEEP — restored regression reproduction per review-B F3; source commit ce0e1b6550
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts KEEP — restored regression reproduction per review-B F4; source commit 4a4f459f88
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.test.ts KEEP — restored regression reproduction per review-B F5; source commit 2d22abedff
Test-Change: .claude/skills/dev-render-satellite/test/text-gate.test.ts KEEP — restored regression reproduction per review-B F6; source commit ca640f7cae
```
