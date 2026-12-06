# Review B: release-only-history

Date: 2026-12-06
Phase: check.review
Mode: inline, B reviews alone.
Base: `b295fd21d1944cce2eeb8497f4a7904c4e890a52`
Reviewed head: `7918654cbf3427867fea304022a9cb297dd1bbf4`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed all twelve changed files against the brief, design, plan, implementation report and current callers. The worktree was clean and `git diff --check <base>...HEAD` passed. No branch files were changed during review.

## Contract and gap decisions

- D1, D5, D6: the generated map is a flat old-to-new SHA object under the extracted scripts folder. The updater reads the incoming blob, translates genesis and installed identities for tree reads, and retains the raw installed marker for the post-abort comparison. `loadReleaseTrees`, including its default-browser-policy caller's importer contract, reads the on-disk map and reports identity failures without exiting the host process.
- D2, D7: first-parent enumeration excluding main separates the historical release chain from the root release's main parent. A read-only check against this checkout's real `origin/release` found 1,270 release commits and ended at the production genesis `b8026b2b444f4c860851be637ad91b706f0a4ac7`. Rebuilt tree identities and order are checked pairwise. The existing first-parent provenance walk receives mapped genesis and needs no replacement.
- D3: the raw-header rewrite retains author/committer identity and dates and the release message identifying main. The brief's byte-identity requirement concerns trees, which the fixture compares by tree SHA.
- D4: cleanup follows the successful commit that records the new marker. Refusal and preview return beforehand. Other remote refs, including the HEAD symref, are deleted without dereferencing; the surviving release reflog expires. No forced object prune was added.
- D8: shell clients avoid importing framework history through their own HEAD ancestry. The old-client fixture separately establishes the wildcard fetch, main ref, HEAD symref and old release reflog before cutover. This correctly isolates the framework-owned refs the leaf changes from client-owned main history excluded by design.

The remote is narrowed before the regular fetch, including the fetch that initializes a new remote. The unchanged unshallow call uses that same narrowed configuration. Runner handover remains guarded and compares executable TypeScript inputs; the incoming map is consumed as data. Existing release-runner and shallow-client suite legs remain green.

## Verification evidence

Read the following kept logs through `akrogon log`:

| Evidence | Result and judgment |
| --- | --- |
| `implementation/check-criteria-red-1796527522878-1049986.log` | Exit 1 before implementation. Missing rebuild entry point makes criteria 2–5 red. The first-release parent assertions in both kept builder proofs fail on the old main parent. |
| `implementation/check-deliberate-break-1796529276308-1258386.log` | Exit 1 with old parents deliberately retained. All four new fixture sections fail. Existing release-strip and harness-proof checks remain green, supporting the new-file proof form. |
| `implementation/check-criteria-proof-1796530144543-1433473.log` | Exit 0. Four migration sections pass, five release-strip sections pass, and harness-proof reports 11 pass / 0 fail. Commands match the plan. |
| `implementation/check-factory-suite-2-1796530072958-1379415.log` | Exit 0, 71 passed / 0 skipped / 0 failed. Includes old-world transition fixtures, paused-merge validation, map migration, release handover, shallow adoption and history parity. |
| `implementation/check-cheap-1796530468426-1512697.log` | Exit 0 on the final committed head. Receipt `871acbec-08c3-4a5c-acd3-2bd26a1cbd4c` records leaf scope, setup 0 and cheap 0 for the reviewed SHA and base. The earlier cheap failure was corrected in the release consumer probe and the final run passes. |
| `implementation/check-review-release-topology-1796530642360-1589949.log` | Reviewer read-only topology check, exit 0. Confirms the rebuild enumeration reaches the real production genesis without including its main parent. |

The criterion proof and whole factory suite ran after commit `14707f3c19`, including its changed fixture helper. The only later branch change, `7918654cbf`, changes the separate scoreboard release probe and cannot change those criterion inputs. Its own configured check ran afterward on the final head. No test cases were skipped, filtered or disabled. No proof-command correction, known-red cover, paid session or live origin action is needed for this review.

Criterion 1 has first/second-publish parent and main-message checks. Criterion 2 has pairwise tree equality, chain order/parents, exact map-key coverage and map shipping. Criteria 3–4 exercise fresh, markerless and old clients twice, with a positive reachability control before migration and ref/reflog reachability checks afterward. Criterion 5 proves refusal preserves marker, edit, HEAD and old refs, then overwrite and repeat succeed. Its separate absent-old-object probe distinguishes map translation from ordinary object lookup.

The new fixture's sections all serve criteria 2–5 and their shared migration setup. The plan explains why no recorded run or existing test supplies that proof. The deliberate-break evidence supports that choice. Existing-test changes replace parent-shape premises made false by the design while retaining the behavior each fixture originally exercised.

## Test-Change trailer audit

All trailers in `<base>..HEAD` are listed below. Applied the installed `src/test-files.ts` changed/added path rules. No deletions or ledger exemptions occur.

| Commit | Exact trailer path | Cited source and judgment |
| --- | --- | --- |
| `c5afc87d7f` | `.claude/skills/admin-factory-update/test/release-only-history.fixtures.ts` | New file for criteria 2–5. Plan proof-order rationale and deliberate-break run support it. Accepted. |
| `c5afc87d7f` | `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` | Criterion 1 replaces first-parent `[main]` with `[]` and adds second-publish `[previous release]` plus main SHA. Accepted. |
| `c5afc87d7f` | `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` | Release-only parent design replaces the detached-main-parent expectation. Independent detached-content assertions retain the original regression proof. Accepted. |
| `c5afc87d7f` | `.claude/skills/admin-factory-update/test/framework-history/history-read-parity.fixtures.ts` | Release-only design makes the two-parent premise false. Distinct published releases remain counted and parity assertions remain. Accepted. |
| `14707f3c19` | `.claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` | Release-only ancestry requires `--allow-unrelated-histories` to create the same paused merge. Existing validation/marker assertions remain. Accepted. |
| `14707f3c19` | `.claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts` | Design's historical-transition fixture correction. Old-style publisher preserves the pre-rewrite world being replayed. Accepted. |
| `14707f3c19` | `.claude/skills/admin-factory-update/test/framework-history/transition-five.fixtures.ts` | Same design source. Old-style publisher preserves the historic transition and its expectations. Accepted. |
| `14707f3c19` | `.claude/skills/admin-factory-update/test/framework-history/project-wrangler.fixtures.ts` | Same design source. Historic consumer transition continues using main-parented releases. Accepted. |
| `14707f3c19` | `.claude/skills/admin-factory-update/test/fixture-harness.ts` | Shared old-style publisher for those historical fixtures, no existing expectation changed. Accepted. |
| `7918654cbf` | `.claude/scoreboard/release-drop.test.ts` | Release-only design removes merge-base ancestry from the detached release. Installed marker and absence of leaf-only base environment reproduce the real consumer condition; release cheap-lane execution remains asserted. Accepted. |

## Documentation and scope

Opened the reference index, skills area, updater SKILL.md, getting-started guide and release workflow. No documented parent or wildcard-fetch behavior needs correction. No AREA.md or index files changed. The operator rebuild, map commit, force-push and client cutover remain outside this leaf. No lesson removals occur and no reusable Nit remains to record.
