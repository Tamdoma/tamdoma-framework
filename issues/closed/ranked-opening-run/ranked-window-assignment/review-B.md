# Review B — 2026-11-05

Verdict: **fix**.

Base: `e6b9a72ed706f5713c0e9a585a2a1ca27321d6c5`.
Reviewed head: `740ae07ff2ff8c2ed91e4576f4933c9cff546e27`.
Initial blind review. No peer review was read. No product files or commits were changed.

## Fixes

### F1 — Prep does not reserve legacy peers' printed windows

Location: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:311` and `:780`.

Source: content prep for an open site in an update cycle alongside an already-deployed rank-placement peer written before this feature. That peer has a committed rank-1 list and a brief without `ranked_window`, the legacy state named by the brief. Prep calls only `briefWindow`, receives null, and treats the deployed page as assignable instead of reserving its printed window. Verify has a printed-window reader, but prep does not use one.

Consequence: prep gives the open site's planned page another rank-1 window even though the unchanged deployed planned page already covers the client. The network repeats its first four providers despite available alternative starts. This breaks criterion 1 and design 2a's requirement to read written peer windows. It also contradicts plan D3.

Proof: copied the existing `a peer site keeps its written window and its files are never rewritten` case into temporary storage, removed the peer brief's window, and changed its printed body to ranks 1–5. The expected peer opening became `{start:1,length:5}`. Real `prepare-briefs.main` succeeded and preserved peer bytes, but the affected page repeated `Client Co|Rival Air|Beta Hydro|Delta Air`.

Evidence: `check review-B-boundary-scenarios: 1 implementation/check-review-B-boundary-scenarios-1793876776056-1137072.log`.

Repair: reserve the committed printed window when a non-affected peer has no recorded brief window, using the same precedence as verification. Add the legacy-peer case at the prep boundary.

### F2 — One- and two-provider rankings receive no assignment

Location: `.claude/skills/_shared/libraries/ranked-window.ts:52` and `:59`.

Source: a valid active providers dossier with the client and one competitor. `loadProvidersDossier` accepts this shape, and real prep accepts its top-N sitemap. `assignRankedWindows` skips the entire group when `n < 3`.

Consequence: every top-N brief omits `ranked_window`, so short rankings escape assignment and later window checks. Criterion 5 requires repeated honest windows for short rankings, and design 2a explicitly clamps length to the order. Neither permits dropping assignment.

Proof: reused the existing short-order prep case with `ORDER.slice(0, 2)` and a minimum printed count of `min(3, order.length)`. Prep returned success, but all three emitted windows were undefined. The existing dossier validation also accepts a one-provider order. This is the criterion's short-ranking outcome, not an arbitrary malformed-input case.

Evidence: `check review-B-boundary-scenarios: 1 implementation/check-review-B-boundary-scenarios-1793876776056-1137072.log`.

Repair: produce clamped windows for nonempty short rankings and prove the result at prep, without changing earned order or inventing providers.

### F3 — The rendered audit accepts more than the allowed prose placement

Location: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:137`.

Source: the rendered planned rank route consumed by `check-link-payload`. When its printed start/count exclude the client's rank, the new branch checks only that the client anchor has no `ol` or `footer` ancestor.

Consequence: the audit accepts a branded client anchor in `<header>` with no body paragraph. It also accepts an excluding list containing an unlinked client entry when the single client anchor is in prose. Both returned `violations: []`. The locked design's 1a location correction requires the paragraph placement and rejection of a client item in the excluding list. Plan D8 and the implementation note weakened that contract rather than implementing it.

Proof: reused the committed pure audit fixture, whose client is rank 3, with (a) a ranks 4–5 list and its sole client anchor in a header, and (b) the permitted prose anchor but `<ol start="4"><li>Client Co</li><li>Vendor E</li></ol>`. Both expected `position_mismatch` and got no violations. The original three audit tests passed in the same run.

Evidence: `check review-B-audit-boundary: 1 implementation/check-review-B-audit-boundary-1793876810125-1154867.log`.

Repair: make the excluding branch enforce the designed placement and client absence. Keep the covering-item and footer rules. This does not call for changing the locked design or link plan.

### F4 — Verification checks the dossier homepage instead of the effective planned target

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:805`.

Source: a rank link plan whose client target is `https://client.example/service/`, with dossier website `https://client.example/`. The link allocator accepts the supplied target, prep uses `linkPlan.client_url`, assembly uses the brief's effective target, and repair briefs preserve the plan target. The new verification call alone passes the dossier website to the shared ranked check.

Consequence: correctly linked covering and excluding pages receive `ranked_list_client_link_wrong_item: https://client.example/`. Repairing back to the planned link cannot clear the finding. This breaks criterion 2's valid-page verification outcome and design 2a's effective-client-URL correction.

Proof: reused `excluding-window planned pages verify clean or repair on link placement; an in-list client repairs`, changing the fixture's `CLIENT.url` and `CLIENT_LINK_MD` to `/service/`, while retaining the dossier website. Real verification added repairs for both otherwise-valid `site-1/top-ok` and `site-2/top-ok2`; each contained only the new wrong-item finding.

Evidence: `check review-B-effective-url: 1 implementation/check-review-B-effective-url-1793876835185-1163480.log`.

Repair: pass the effective planned client URL consistently into the shared check. Cover both included and excluded windows with a non-homepage target.

### F5 — Assembly can accept the excluded client inside a ranked item

Location: `.claude/skills/_shared/libraries/ranked-window.ts:145`–`:165`, also consumed by network verification.

Source/outcome: criterion 2 explicitly requires assembly to fail when the client appears in an excluding list. The shared checker identifies an item's provider by the earliest provider name and never explicitly rejects client text in the excluding branch. A writer can therefore print the expected provider first and the excluded client later in that same item.

Consequence: the planned page's excluding `{start:4,length:3}` run passed real assembly with item 4 reading `Delta Air compared with Client Co`, followed by Echo Air and Fox Air, and the single branded link in the valid methodology paragraph. The client remains printed inside the list, contrary to criterion 2 and design 1a's client-absence requirement. This is a named done-criterion scenario.

Proof: reused `an excluding window assembles with the client link in the label-naming methodology sentence`, changing only the first list entry from `Delta Air` to `Delta Air compared with Client Co`. An assertion requiring refusal failed because assembly returned `ASSEMBLY_OK frozen-pipes` and exit 0.

Evidence: `check review-B-boundary-scenarios: 1 implementation/check-review-B-boundary-scenarios-1793876776056-1137072.log`.

Repair: enforce client absence explicitly on the shared excluding-window path, rather than assuming the primary-provider order check proves it. Prove the criterion at assembly and retain the shared verification call.

### F6 — The new audit input points to a file prep never writes there

Location: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md:30` and the changed audit SKILL route row.

Source: the audit agent's `validation/check-link-payload` instructions now list `04-content/link-rank-windows.json` as an input under a site root. Prep instead writes one network-root `link-rank-windows.json` at `prepare-briefs.ts:796`.

Consequence: following the new input pointer after successful prep produces a missing-file lookup. The agent cannot inspect the claimed input at the documented location. This is a current agent-facing contract gap in the changed behavior's documentation, not a hypothetical unused pointer.

Live trace: during the real prep fixture run, the listing printed `site-1/04-content/link-rank-windows.json missing` and network-root `link-rank-windows.json exists`. The same run retained F1's expected red assertion.

Evidence: `check review-B-doc-input: 1 implementation/check-review-B-doc-input-1793876887607-1188477.log`.

Repair: align the audit input with the actual producer and its network scope, or remove the unnecessary input requirement. Do not add per-site copies solely to satisfy the wrong pointer.

## Verification and proof audit

All cited logs were read back with `akrogon log`. Temporary fixture copies used absolute imports into this unchanged worktree. Their scratch roots were cleaned by existing fixture teardown, and the temporary test copies were removed after recording evidence. No covered live or paid operation ran. `grants: []`, so no launch counts apply.

| Evidence | Result |
|---|---|
| `check review-B-setup: 0 implementation/check-review-B-setup-1793876713467-1077711.log` | Locked configured setup, no dependency changes |
| `check review-B-criteria: 0 implementation/check-review-B-criteria-1793876731263-1086431.log` | `bun test --isolate` on ranked-window, prepare-briefs, assemble-page, verify-network, link-payload-core. 306 pass, 0 fail |
| `check review-B-audit-tests: 0 implementation/check-review-B-audit-tests-1793876866722-1178669.log` | Exact planned audit test-directory command with `--isolate`. 92 pass, 0 fail |
| `check review-B-audit-fixtures: 0 implementation/check-review-B-audit-fixtures-1793876808231-1086429.log` | Exact planned unfiltered `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. Passed, including excluded prose/footer cases |
| `check u6: 0 implementation/check-u6-1793875260867-15617.log` | Instruction consumer tests, 15 pass |
| `check u7: 1 implementation/check-u7-1793875438509-189431.log` | Original e2e body stand-in red on window mismatch |
| `check u7: 0 implementation/check-u7-1793875557696-233626.log` | Updated stand-in green, 1 test, 23 assertions |
| `check cheap: 0 implementation/check-cheap-1793876538680-915669.log` | Recorded declared cheap check on `5b092d5a79` |
| `check cheap: 0 implementation/check-cheap-1793876558578-932603.log` | Recorded verify-owned cheap run, inspected |

The reviewed head adds only an empty trailer-citation commit to `5b092d5a79`; `git diff --quiet 5b092d5a79 HEAD` returned 0. Existing current-tree check evidence is reused. No full suite was run outside `akrogon verify`, no merge checks were launched, and no planned test or runner configuration was changed, skipped or disabled in the diff. The report's earlier filtered worker runs alone did not prove the unfiltered planned audit commands. The current unfiltered runs above close that evidence gap without weakening the command. The old ad-hoc broad non-isolated sweep is not used as criterion proof.

Criterion audit: C1 fails F1, C2 fails F3/F4/F5, C3's mismatch/repair path passes its existing proofs, C4's legacy no-brief repair context passes the current verification test, C5 fails F2. The green main-path cases do not negate the reproduced criterion failures. New committed tests predate product implementation, and the current green runs are after the latest changed tests, helpers and product code. The e2e changed-helper red/green pair is present. Writer model behavior remains unproven as the locked design explicitly allows.

## Test-Change trailers in base..HEAD

Changed-file classification was checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

| Commit | Exact path | Cited source and judgment |
|---|---|---|
| `a2b1003dc7` | `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` | New ranked-window criterion cases and sitemap `providers` fixture projection. No old expectation changed. Accepted |
| `a2b1003dc7` | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | New assembly criterion cases. No old expectation changed. Accepted |
| `a2b1003dc7` | `.claude/skills/write-satellite-content/test/verify-network.test.ts` | New verification/legacy cases and required sitemap providers projection. No old expectation changed. Accepted |
| `a2b1003dc7` | `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | New instruction consumer cases. No old expectation changed. Accepted as additions |
| `a2b1003dc7` | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | New excluded-prose/footer cases. Existing cases and expectations retained. Accepted |
| `5b092d5a79` | `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md` | Deleted fixed body replaced by brief-window generation in `topnBody`. Design/plan require this replacement. The unchanged e2e assertions and new generator retain the exercised chain. Accepted |
| `5b092d5a79` | `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md` | Same replacement for the client body. Accepted |
| `740ae07ff2` | `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` | Cites the generator replacing those fixed bodies. Separate empty citation commit records the earlier helper change. Actual replacement agrees with plan D11. Accepted |

New test files have no changed-old-file trailer requirement. No existing regression assertion or expectation was removed. No `AREA.md` or lesson lines changed in the reviewed diff.

## Documentation and remaining actions

Opened the changed writer template, repair instructions, rendered-audit instructions and audit SKILL, plus `docs/reference-index.md` and its skills-area entry point. Ranked-window and excluded-client behavior is documented, with F6's live dead pointer requiring correction. No new cross-page uniqueness gate, renderer change, comparison-table change or client-network edit was found.

No deferred Nits. No operator actions. F1–F6 are repair findings, not permission blockers. Initial review makes no product repair and no commit.


## check.repair — 2026-11-05

Repair input: both initial reviews of `740ae07ff2ff8c2ed91e4576f4933c9cff546e27`. Review A Fix 1 is B F1. Review A Fix 2 is B F6. All six distinct Fixes are repaired on `07435d68d8dcb6ffa8a349054ff8cffcce563553`. This is the first repair pass, with no branch refresh or rebase.

### Repairs and commits

| Finding | Regression commit | Repair commit | Result |
|---|---|---|---|
| F1 / A Fix 1 | `4df7aee18a` | `49ab06a5ae` | Prep reserves a legacy peer's printed start/count after the recorded-brief lookup. The pure printed-window parser is shared with verify. The regression uses a deployed peer with no prep brief, preserves its page bytes, and requires the affected planned page to exclude the already-covered client |
| F2 | `330d21dc36` | `e6b810cdcd` | Nonempty orders shorter than three receive windows clamped to their actual length. The regression exercises valid one- and two-provider dossiers through real prep, with three repeated windows in each |
| F3 | `6392961a5e` | `1dd8d64ea1`, docs `94a7284069` | The rendered excluding branch requires a paragraph outside ol/footer/header/navigation and rejects client text in its ranked items. The regression refuses the reviewed header and unlinked-client-entry shapes. Covering placement remains in the earned item |
| F4 | `ec47ff90b3` | `573d92101c` | Verify uses the planned page link target, then site plan URL and dossier context where no page link exists. The regression proves covering and excluding windows with the planned `/service/` target while the dossier still names the homepage |
| F5 | `76bc5f4744` | `3651c22d28` | The shared ranked check explicitly rejects client text in an assigned excluding planned list, using the existing `ranked_list_item_wrong_provider` repair code. Real assembly now refuses the reviewed `Delta Air compared with Client Co` entry. Both assembly and verify retain the shared check |
| F6 / A Fix 2 | No test added for this doc fix | `07435d68d8` | Removed the unused assignment-record requirement from the audit input list and SKILL route inputs. The CLI derives placement from rendered output, so neither a per-site copy nor a new reader is needed |

Each behavior finding has exactly one new reproduction test, committed after its red run and before its product repair. Every changed old test file has its own final `Test-Change:` trailer citing the finding and its real source or named criterion. No existing expectation, fixture, or regression case was corrected, removed or disabled. No additional test was added for the doc fix.

Before the missing steps were implemented, one dated line was appended under the plan's Implementation notes identifying design 1a location and 2a legacy-context requirements for F3/F4/F5. No other plan text and no locked design text changed.

### Fail-before / pass-after evidence

All listed logs were read back through `akrogon log`. Red runs failed on the intended product behavior. There was no unrelated red check, abandoned capture, external API operation or paid launch in this repair pass.

| Finding | Red | Green |
|---|---|---|
| F1 | `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1793877097717-1358783.log` — received start 1 despite the deployed peer covering rank 1 | `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1793877123249-1368693.log` — 51 prep tests pass |
| F2 | `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1793877140113-1375852.log` — expected `{start:1,length:1}`, received undefined | `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1793877153899-1382029.log` — 64 prep/library tests pass |
| F3 | `check repair-B-F3-red: 1 implementation/check-repair-B-F3-red-1793877175490-1392510.log` — invalid header placement returned no violations | `check repair-B-F3-green: 0 implementation/check-repair-B-F3-green-1793877203440-1401868.log` — 93 audit tests pass, including both reproduced shapes |
| F4 | `check repair-B-F4-red: 1 implementation/check-repair-B-F4-red-1793877233557-1414218.log` — a valid planned target received the homepage wrong-item finding | `check repair-B-F4-final: 0 implementation/check-repair-B-F4-final-1793877270691-1468761.log` — 131 verify tests pass, including both window locations |
| F5 | `check repair-B-F5-red: 1 implementation/check-repair-B-F5-red-1793877287917-1499651.log` — assembly returned `ASSEMBLY_OK` for the excluded client mention | `check repair-B-F5-green: 0 implementation/check-repair-B-F5-green-1793877305270-1513106.log` — 255 assembly/verify/library tests pass |

F3 documentation evidence: before, the audit instruction said the anchor “may sit in body prose outside the list and footer”. After, it requires the client to be absent from the list and the anchor to sit in a body paragraph outside the list, header, navigation and footer. This now matches the changed audit gate.

F6 documentation evidence: before, Inputs named `04-content/link-rank-windows.json`, and the SKILL route's key inputs included `link-rank-windows.json`. The review's live prep listing already proved the per-site file missing and the network-root file present. After, both input lists omit the unused record and retain `link-plan.json`, `sitemap.json` and built HTML, the actual audit consumers' inputs. The existing network-root inspection artifact is retained.

### Final planned proofs

All final proofs below ran after the latest changes to their product code, tests, helpers and docs, on committed head `07435d68d8dcb6ffa8a349054ff8cffcce563553`. Planned commands and their cases were preserved. B's repairs are accepted by the existing planned tests and fixture/e2e consumers, in addition to the five regression tests.

- `check repair-B-criteria: 0 implementation/check-repair-B-criteria-1793877420886-1584426.log`: `bun test --isolate` on ranked-window, prepare-briefs, assemble-page, verify-network, cross-site-copy-rule and the complete audit test directory. 415 tests across 15 files pass. This includes all existing C1–C5 tests and the new reproductions.
- `check repair-B-e2e: 0 implementation/check-repair-B-e2e-1793877432379-1584425.log`: unchanged planned `one-client-link-e2e.test.ts`, 1 test / 23 assertions pass through real prep, assembly, verification and rendered audit.
- `check repair-B-audit-fixtures: 0 implementation/check-repair-B-audit-fixtures-1793877494512-1584427.log`: the complete unfiltered planned audit fixture runner passes, including excluded prose/footer cases. Its runtime cleanup reports the page-measure runtime removed.
- `akrogon verify`: `verify leaf 07435d68d8dcb6ffa8a349054ff8cffcce563553: green`. This runs the configured checks and supplies the green leaf receipt for the merge move. No merge checks were run by B.

C1 now preserves legacy peer openings. C2's correct and incorrect placements pass their expected outcomes, including non-homepage planned targets and client absence. C3's mismatch code, expected window details and links repair brief still pass. C4's legacy/no-prep context and body-preservation proof still pass. C5 now includes clamped one- and two-provider outcomes. The design's stated limit on unrecorded writer-model behavior is unchanged.

`git diff --check 740ae07ff2..HEAD` passed and the worktree is clean. No temporary review helpers were created in this pass. Existing fixture teardown cleaned the regression roots. No grants were consumed and no operator action is open.

### Handed to A

None. No test expectation correction, proof-command correction, locked-decision change, new live action, missing proof machinery or missing case-only handoff remains. All Fixes from both reviews were repaired by B.

A's Nits remain nonblocking: the extra code on already-invalid legacy content, absent clientName on a future caller, and trailing punctuation have no current correctness consequence requiring repair. Production inventory callers supply clientName. B holds no reusable Nit to record as a lesson.

Repair result: all F1–F6 resolved, planned proofs and configured verification green. Ready for the merge phase.


## merge — 2026-11-05, attempt 80e3f178-6d6a-4daf-9160-30e4ab7551b3

Solo merge turn. The worktree was clean. Fetched origin, then rebased the holder onto `origin/main` at `ec6c52decca51f21768a9e46daa637249cace5ba`.

- Prior reviewed/repaired base: `e6b9a72ed706f5713c0e9a585a2a1ca27321d6c5`.
- Prior reviewed/repaired head: `07435d68d8dcb6ffa8a349054ff8cffcce563553`.
- Resolved rebased head: `1294bb736309ea7a5738a638bf373c89d7a888ea`.

Conflicts were limited to imports, prep's SiteInputs/argument wiring, and adjacent repair-brief projections. Preserved main's FrozenCitation and region inputs plus this leaf's ranked-window imports and map, passed both config and windows to siteInputs, retained main's shared proper-noun scan inputs in assembly, and kept both the current repair allowlist rebuild and ranked-window/client-context projection in verify. No test expectation, fixture or recording was changed during rebase.

Computed `git range-diff e6b9a72ed706f5713c0e9a585a2a1ca27321d6c5..07435d68d8dcb6ffa8a349054ff8cffcce563553 ec6c52decca51f21768a9e46daa637249cace5ba..1294bb736309ea7a5738a638bf373c89d7a888ea` before checks. All 22 leaf commits remain. The four changed patches reflect the described conflict integration, with test commits unchanged. Evidence: `check merge-B-range: 0 implementation/check-merge-B-range-1793877732225-1643963.log`, read back with akrogon log.

The installed retired-lesson re-removal helper returned `none`, so no lesson commit was needed. Evidence: `check merge-B-retired: 0 implementation/check-merge-B-retired-1793877732379-1644038.log`, read back with akrogon log. Diff whitespace check passed and the rebased worktree is clean. No live/paid grants were used.


### Merge verification red and repair handoff

Command exactly as invoked: `akrogon verify --attempt 80e3f178-6d6a-4daf-9160-30e4ab7551b3`.

- Rebase target / rejected run base: `ec6c52decca51f21768a9e46daa637249cace5ba`.
- Rejected tested head: `1294bb736309ea7a5738a638bf373c89d7a888ea`.
- Verify run: `2d6fdd9d-6a36-47ef-93dc-81ad42d0cc39`.
- Result: `verify merge 1294bb736309ea7a5738a638bf373c89d7a888ea: red`, exit 1.
- Configured failed command: `akrogon verify --attempt 80e3f178-6d6a-4daf-9160-30e4ab7551b3`, reported as `verify verify: 1 implementation/check-verify-1793878019487-1644666.log`.

Read the failed log with `akrogon log` and inspected every failing test name plus its actual assertion output. Two failures are caused by this leaf's additions, so no unchanged-head retry or known-red/base run is appropriate. Neither is a base red to file.

**F7 — fixed mechanical merge failure:** `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` reported `unwired: [".claude/skills/_shared/libraries/ranked-window.test.ts"]`. Added that file to the existing `test:satellite-content` command, retaining its existing directory, isolate flag and every prior test. Commit `ea401c56baafc1615736f5880860121e79c91390`. No test assertion or test file changed. Focused proof: `check merge-B-wiring-green: 0 implementation/check-merge-B-wiring-green-1793878072099-1845684.log`, read back through akrogon log. The closure, single schema-version invocation and no-duplicate-coverage assertions all pass (3 tests). Exact command: `env AKROGON_BASE=ec6c52decca51f21768a9e46daa637249cace5ba bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts --test-name-pattern 'framework:verify closure|no test file sits under two core scripts'` through run-check.

**F8 — Handed to A:** the existing `readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green` case at `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts:530` expects `repairs.repairs` to equal `[]`. Its unchanged fixture prints ranks 1–3, but verification now assigns `{start:1,length:5}` to the legacy windowless page. The actual sole repair is:

```text
site-1/best-tucson-hvac
ranked_list_window_mismatch: expected start 1 length 5, printed start 1 length 3
```

The new verifier is enforcing brief criteria 3/4 here. The existing clean expectation is wrong for the current fixture state. A must reconcile that fixture/expectation with the ranked-window contract while preserving the readable-link assembly, verification and rendered-link assertions. This meets merge-issue's test-expectation correction exception: “B corrects no test expectation at merge.” B changed neither that test nor the product to bypass the finding.

The narrow reproducing command for A is `bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts --test-name-pattern 'AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green'` through run-check, not the whole merge suite. The full rejected run already records that exact test and mismatch on the rejected head. A's repair pass must record its reproducing red and passing corrected run, with the rejected base/head above and its rerun base/head, as required for a red merge ending.

Current handoff head after the mechanical wiring fix: `ea401c56baafc1615736f5880860121e79c91390`, based on `ec6c52decca51f21768a9e46daa637249cace5ba`. Worktree clean and diff whitespace check passes. No second full verify was run because the remaining known failure requires A's correction before a green result is possible. No merged gate, push, issue closure or completion broadcast ran. The leaf is being sent to check.fix under the same merge attempt.


## check.review re-check — 2026-11-05

Verdict: **ready**.

- Base: `ec6c52decca51f21768a9e46daa637249cace5ba`.
- Baseline: B's rebased merge handoff `ea401c56baafc1615736f5880860121e79c91390`.
- Reviewed repair head: `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`.

Read the current brief, design, plan, report and prior findings. Review scope is the repair since B's recorded merge handoff. The report says the subsequent refresh was already up to date. Computed `git range-diff ec6c52decca51f21768a9e46daa637249cace5ba..ea401c56baafc1615736f5880860121e79c91390 ec6c52decca51f21768a9e46daa637249cace5ba..6f4a47a21529d2b88e61ad4d6814aa7b615d95c7` independently. All prior 23 commits are identical, with exactly one added repair commit. Evidence: `check recheck-B-range: 0 implementation/check-recheck-B-range-1793878475862-1868774.log`, read back with akrogon log. No main commits or already-reviewed conflict resolutions were treated as new repair.

### F8 confirmed repaired

The entire repair is four added JSON lines in `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json`, setting `ranked_window` to `{start:1,length:3}`. The checked-in body still prints Sunrise Air, Valley Comfort and Saguaro Climate Care in ranks 1–3. The real test reads and schema-validates that brief, copies it into the fixture content tree, runs assembly and network verification, and retains its rendered-link assertions. No body, assertion, runner, fixture evidence, product gate or legacy-assignment case was changed or deleted.

This corrects the existing clean fixture state to match the three-entry run it has always printed. It follows the brief's explicit-window contract and plan D12's pin-the-window approach. The fixture's eight-provider earned order is unchanged. Legacy windowless assignment remains covered by the unchanged legacy-ranked-windows tests, so this correction does not remove the leaf's legacy proof.

The repair's `Test-Change:` trailer names the exact fixture path and states that `{1,3}` matches the seeded printed run so the verifier's clean expectation is valid. Judged against the changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`: this is a fixture path requiring a trailer, and the stated reason agrees with F8, the actual body and the report. Accepted. Earlier trailers remain as previously reviewed.

### Evidence audit

The report records the rejected command and its failing output, rejected base `ec6c52decca51f21768a9e46daa637249cace5ba`, rejected head `1294bb736309ea7a5738a638bf373c89d7a888ea`, narrow reproducing command and arguments, repaired head/base and green rerun. This is the required fixture/expectation correction, with no product or proof-command correction.

Read back all three new proof logs:

- `check fix-repro: 0 implementation/check-fix-repro-1793878346076-1855812.log` is a wrapped capture of an actual failing test: the log records the same AC5.1/AC5.3 test, 0 pass and 1 fail. Its wrapper status is not treated as green. The original rejected merge log already records the exact window mismatch and exit 1 on the rejected head.
- `check fix-repro: 0 implementation/check-fix-repro-1793878376924-1856512.log` reruns `bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts --test-name-pattern 'AC5.1/AC5.3'` after the repair: 1 pass, 0 fail, 36 assertions.
- `check fix-suite: 0 implementation/check-fix-suite-1793878382182-1856709.log` runs the complete unchanged test file after the latest fixture change: 10 pass, 0 fail, 77 assertions. It retains the invalid-link, raw-URL, wrong-provider, wrong-client-item, missing-binding and stale-body cases.

The recorded `akrogon verify` leaf run is green on the reviewed head. Read its kept configured cheap-check log `implementation/check-cheap-1793878405561-1857267.log` with akrogon log and confirmed that it names head `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`, base `ec6c52decca51f21768a9e46daa637249cace5ba` and passing checks. The full merge suite has not yet rerun after this correction and remains the next merge turn's gate. Existing unaffected criterion proofs are retained because this repair changes only this one fixture input. No proof predating the fixture edit was substituted for its current run.

F1–F6 remain repaired and unchanged. F7's test-runner inclusion remains in the baseline. F8 is resolved. No new concrete defect, blocking evidence gap, operator action or reusable Nit was found in the repair. No covered operation ran, no launch counts changed and no product file was modified by this review.

Opened the unchanged top-N writer contract describing explicit ranked windows. No documented behavior changed in this fixture-only repair. No AREA.md or lesson lines changed. Worktree is clean and `git diff --check ea401c56ba..HEAD` passed.


## merge — 2026-11-05, attempt 29ebd950-1b38-4bdc-8ca5-aeeb5995e082

Command-applied top `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`, base `ec6c52decca51f21768a9e46daa637249cace5ba`, wake=red from verify run `8ef55d6c-833c-45f9-b6a7-6886af8195e8`. Worktree is clean and matches the supplied top. No fetch or rebase was performed.

Read the automatic run's receipt at `/home/ivan/.akrogon/verify-passes/8ef55d6c-833c-45f9-b6a7-6886af8195e8/record.yaml` and its failed command log with akrogon log: `implementation/check-verify-1793878848544-1871236.log`. The recorded scope is merge, command `bun run framework:verify`, tested head is the supplied top, and exit is 1.

The repaired satellite-content suite is green: 735 pass, 0 fail across 36 files. Hook self-tests are also green: 4982 pass, 0 fail, including the test-runner coverage gate. The two actual failing units are unrelated to the leaf diff:

- `test:remote-image`: the no-network assertion saw `CONNECT cdn.shopify.com:443`, then `GET /; GET /`; the script exits 1.
- `test:variant-parity`: fixture `fail-fallback-never-runs` expected only `forced-fallback:scenario:tail/reveal`, but also received `native:scenario:tail/reveal` (native final opacity `0.083795` instead of 1); the script exits 1. Other printed FAIL rows in this runner belong to deliberately negative fixtures and are not separately classified as failures.

Inspected `git diff ec6c52decca51f21768a9e46daa637249cace5ba...HEAD`: no remote-image runner, variant-parity runner, their fixtures, browser helper or render implementation is changed. The only package script change adds the ranked-window unit file to the existing satellite-content command. There is no plausible product cause for the two failures in the leaf diff. Per Shared endings, rerun `akrogon verify --attempt 29ebd950-1b38-4bdc-8ca5-aeeb5995e082` once on the unchanged head before judging consistency. No product repair, covered live action or paid launch is needed for this disposition.


### Unchanged-head retry and known-red judgment

Retry command exactly as invoked: `akrogon verify --attempt 29ebd950-1b38-4bdc-8ca5-aeeb5995e082`. Run `a875e164-3528-4149-9e33-fd278957bb14` tested the unchanged head `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7` on base `ec6c52decca51f21768a9e46daa637249cace5ba` and returned exit 1. Failed configured command: `bun run framework:verify`, logged as `verify verify: 1 implementation/check-verify-1793879204655-2075413.log`, read back with akrogon log.

The original remote-image and variant-parity units pass on retry and are inconsistent between the two kept runs, not persistent leaf defects. The retry has a different single failing test:

```text
capture waits for a fetch chained off a delayed response at both widths
.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10161
Expected: 9983b8c1bfd96495f910a9a9308680e641e4db12f8bf812e6616cde0ed901d5e
Received: undefined
```

The test's trace records a request for `/a?w=390` at +2099ms, navigation to the next viewport at +2100ms, requests and completed responses for the 1440px viewport, then page close at +2516ms. The assertion is the missing response-body hash. The deploy unit finished with 574 pass and 1 fail, so this is a completed real test failure. The ranked-content suite again passed all 735 cases and the one-client-link chain passed. None of the browser capture code or this test is touched by the leaf diff.

Ran the required comparison exactly as `akrogon verify --attempt 29ebd950-1b38-4bdc-8ca5-aeeb5995e082 --known-red`. It returned `verify known-red 6f4a47a21529d2b88e61ad4d6814aa7b615d95c7: fail`, exit 1, without another head/base launch. Inspected the verify receipts: the base already has a completed whole-green matching `bun run framework:verify` run `23698562-e3e2-4959-8125-755b8381018b`, exit 0, on `ec6c52decca51f21768a9e46daa637249cace5ba`.

Read that base log with akrogon log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/recipient-set-equality/recipient-multiset/implementation/check-verify-1793877485879-1403878.log`. It explicitly records the same delayed-response test as passing, remote-image as all assertions passed, and variant-parity completing successfully. The head and base runners execute the same test, but the red head has no matching base failure. B agrees with the failing known-red judgment: a green base cannot cover this red head. No base-red intake is filed because the comparison did not agree on a base red.

### Handed to A — F9

The second full merge verify is still red, now on `capture waits for a fetch chained off a delayed response at both widths`. Per merge-issue Shared endings, hand off the failing unit rather than change an unrelated browser test or product capture behavior in the merge seat. Preserve its expected response hash; do not weaken it to bypass the failure.

Narrow reproducing command for A, retaining the configured unit's isolate/timeout flags: `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for a fetch chained off a delayed response at both widths'`, through run-check and the repo's pinned Bun environment. This is the narrow failing test within the configured `test:cf-workers-deploy` unit, not the full merge suite. A's report must retain the rejected full command, this completed failing output, rejected base/head above, and the reproducing/rerun command with arguments, base/head and result.

No code was changed in this attempt. No fetch, rebase, merged gate, push, issue closure, base-red filing or completion broadcast ran. F1–F8 remain resolved. Current head remains `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`; the worktree is clean. The merge cannot advance because no acceptable merge receipt exists for this head. Move to check.fix under attempt `29ebd950-1b38-4bdc-8ca5-aeeb5995e082`.


## check.review re-check — F9 disposition, 2026-11-05

Verdict: **ready for merge verification**.

Base `ec6c52decca51f21768a9e46daa637249cace5ba`; prior reviewed, rejected and current head all `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`. A refreshed the branch and reported already up to date. B independently computed `git range-diff ec6c52decca51f21768a9e46daa637249cace5ba..6f4a47a21529d2b88e61ad4d6814aa7b615d95c7 ec6c52decca51f21768a9e46daa637249cace5ba..HEAD`: all 24 commits are identical, with no repair diff or new conflict resolution. Evidence: `check recheck9-B-range: 0 implementation/check-recheck9-B-range-1793879477395-2288935.log`, read back through akrogon log. No new Test-Change trailer is required because no test or other tracked file changed. Existing trailers and F1–F8 dispositions stand.

Read the current brief, design, plan, implementation report and the prior F9 failure record. The report contains the failed merge command and output, rejected base/head, exact narrow command and arguments, unchanged rerun base/head and two green results. No product repair, expectation correction or proof-command correction was made. Therefore there is no introduced product defect to review, and no red-before-product-repair requirement applies.

Read both A logs through akrogon log:

- `check fix9-repro: 0 implementation/check-fix9-repro-1793879366440-2285842.log`: 1 pass, 0 fail, 4 assertions.
- `check fix9-repro: 0 implementation/check-fix9-repro-1793879379734-2286192.log`: 1 pass, 0 fail, 4 assertions.

Those runs use Bun 1.4.4, while the rejected merge used pinned Bun 1.4.3-canary.1 (620b50f6a). B closed that runtime evidence gap with the unchanged test and same isolate, timeout and name-pattern flags under the installed pinned binary:

`./node_modules/bun/bin/bun.exe test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for a fetch chained off a delayed response at both widths'`

Result: `check recheck9-B-pinned: 0 implementation/check-recheck9-B-pinned-1793879477437-2288766.log`, read back with akrogon log. The log confirms pinned Bun 1.4.3-canary.1, the identical failing test name, 1 pass, 0 fail and all 4 assertions passing. Configured locked setup ran first without dependency changes: `check recheck9-B-setup: 0 implementation/check-recheck9-B-setup-1793879476027-2288692.log`.

Inspected the actual test: its delayed-response server, both viewport captures and each expected SHA-256 remain unchanged. No assertion, timeout, fixture, helper or runner was weakened. F9 is inconsistent at the narrow test boundary, as supported by the retained red merge log `implementation/check-verify-1793879204655-2075413.log` and the current pinned green log. Its runtime timing failure has no cause in this leaf's diff.

The narrow green result does not replace the configured full merge command or reverse the earlier failing known-red judgment. The current head still needs a green full merge receipt in the next merge turn. The configured leaf-check receipt on this identical tree remains green and reusable. No full merge check was launched during review.

There is no changed documented behavior, AREA.md, lesson line or new trailer to audit. No new concrete defect, material evidence gap, operator action or reusable Nit is held for this empty repair diff. Worktree clean, no code changes or commits by B, and no covered live or paid operation ran. Return to merge for its required full verification gate.
