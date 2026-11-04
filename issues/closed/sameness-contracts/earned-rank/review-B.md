# Review B: earned-rank

Date: 2026-11-03
Phase: check.review, initial blind review
Base: `09e80803763418b4852c06ad7fbd353df3fb4a66`
Reviewed head: `f362052f7a35614abc8323845d8768d564013512`
Verdict: **fix**

## F1 — Fix: an unlinked top-N page bypasses the prefix check when the locator finds no list

Location: `.claude/skills/write-satellite-content/scripts/assemble-page.ts:544-547`. The empty-items branch emits `ranked_list_section_missing` only when `effectiveLink !== undefined`. An unlinked top-N page therefore passes when its writer omits or renames the ranked-list heading, regardless of the providers printed below it.

Criterion: brief done-criterion 3 requires a skipped or reordered provider on an unlinked top-N page to fail assembly. Plan D6 additionally requires `ranked_list_section_missing` when no list is located on any top-N page with provider context. The locked heading locator must remain the locator. Refuse its missing-list result on unlinked pages too.

Concrete criterion scenario: reuse the existing `earned-rank ranked list` fixture with order `['Beta Hydro', 'Rival Air', 'Client Co']`, `client_name: 'Client Co'`, no client link, and `planned_topn_slug: 'other-topn'`. Assemble this body:

```markdown
Methodology: ranked by number of Google reviews.

1. Beta Hydro leads.
2. Client Co follows.
```

Observed: exit 0 and `ASSEMBLY_OK frozen-pipes ...`. Rival Air is skipped, but the page is written because `rankedListItems` returns an empty array and the missing-list finding is suppressed. No later prefix guard catches it: verify does not run the prefix check, as the plan explicitly records. This is a scenario named by criterion 3, so no production incident or separate content provenance is required.

Evidence: `check review-B-prefix-cases: 1 implementation/check-review-B-prefix-cases-1793665028130-944138.log`, read back with `akrogon log`. The first added criterion case fails with expected exit 1, received 0. Nine existing earned-rank cases pass in the same run.

Repair also needs A to correct the existing expectation in `assemble-page.test.ts`, test “a non-planned top-N page gets no ranked-list finding” around lines 1761-1767. That old assertion explicitly permits a missing heading and contradicts the new D6 contract. The current 88-test green run preserves it. Under the skill's repair split, B must hand that expectation correction to A rather than editing it. Add the skipped-provider/missing-heading case at the existing assembly boundary and show red/green.

## N1 — Nit: raw Markdown item labels and rendered positions differ

Location: `content-weaver-contract.ts:1064-1074`. `rankItems` uses literal source labels while assembly and the audit use rendered list position. With a rank-3 client, a Markdown list whose three markers are all `1.` renders ranks 1, 2, 3 and passes the new prefix/placement block, then fails `client_link_misplaced: rank item 1` in the content contract.

Reproduction: in the same earned-rank fixture, use the normal ranked-list heading and `1. Beta Hydro leads.\n1. Rival Air follows.\n1. [[BODY_LINK_HOST]] takes third.`, with the planned body link. The second extra case in `review-B-prefix-cases` records exit 1.

Deferred: the brief's concrete acceptance body specifies `1..` numbering, and no existing writer output using repeated markers was found. This is a handcrafted case beyond that explicit example, so it does not open repair. A real writer recording using Markdown auto-numbering, or an explicit acceptance requirement for rendered numbering independent of source labels, would promote it to a Fix. No test or new issue requested for this Nit.

## Verification and scope

Read brief, design, full plan, implementation report, ponytail reference, relevant behavior docs and reference index. Reviewed all 33 changed files and production callers. No peer review was read or contacted. No product/test files or commits were changed.

- Provider building keeps the missing-value halts in `rankGeography` and `rankWithOverride`; its generated evidence order remains deterministic for ties. The removed validator check has no independent production caller: builder ranking supplies that invariant.
- Sitemap subjects remain `order.slice(0,count)`. Dossier loading keeps permutation/evidence/order checks. Client identity is supplied by prep and verify on production paths.
- The audit and save boundary use the sitemap provider order, and current rank-2 clean/wrong-item cases pass.
- Criterion 5 instruction changes match earned rank and prefix semantics. The “ranked list” heading ending remains. Reviewed the unchanged site-design rule: it delegates to the audit without naming item 1, so no sentence change is needed. No AREA.md is in the diff, and the unchanged skills AREA has no first-item claim.
- Report L1's fallback to `order[0]` differs from plan D5/D7's absent-name behavior, but production prep and verify supply the name. No reachable incorrect production result was established, so this discrepancy alone is not a Fix.
- No lessons file is changed by this leaf. No operator actions, external services, credentials or paid operations are needed.

Current implementation proof logs were read with `akrogon log`. All planned commands match plan.md, including the planned `--only client-link` scope. No runner/configuration change skips or disables a planned case. Latest tests and their dependencies precede the final green logs on the unchanged reviewed head.

| Proof | Kept result and log under implementation/ |
|---|---|
| build-providers | `check build-providers: 0 check-build-providers-1793664895381-912996.log`, 37 pass |
| sitemap-provider-pipeline | `check sitemap-provider-pipeline: 0 check-sitemap-provider-pipeline-1793664897234-913810.log`, top-level acceptance assertions run and print the acceptance-pass line |
| weaver-contract | `check weaver-contract: 0 check-weaver-contract-1793664903438-914364.log`, 63 pass |
| assemble-page | `check assemble-page: 0 check-assemble-page-1793664906342-914951.log`, 88 pass |
| verify-network | `check verify-network: 0 check-verify-network-1793664911027-915280.log`, 112 pass |
| prepare-briefs | `check prepare-briefs: 0 check-prepare-briefs-1793664913389-915449.log`, 41 pass |
| audit-client-link | `check audit-client-link: 0 check-audit-client-link-1793664916781-915883.log`, all 27 client-link cases pass |
| check-site-design | `check check-site-design: 0 check-check-site-design-1793664919656-917054.log`, 17 pass |
| configured checks | `check cheap: 0 check-cheap-1793664939320-918726.log`, recorded by implementation's green `akrogon verify`; log identifies reviewed head |

B supplied missing explicit base comparison evidence without changing the reviewed checkout: six planned commands ran in a temporary detached base worktree with the corresponding current tests/fixture body overlaid. Each returned 1. Build fails the rank-3/tie/trailing/override cases with client-first refusals; sitemap and dossier fail the non-first client; audit fails the earned-item clean/first-item cases; save fails the earned-item positive and negative cases. Assembly rejects the newly introduced `client_name` field at the base schema before most new rank assertions, so that run is evidence of the interface change, not a claim that each prefix branch ran on base. Current-head green evidence above covers the changed interface and cases.

`check review-B-base-red: 0 implementation/check-review-B-base-red-1793665118768-996242.log` records all six child commands, their actual exit 1, and cleanup of the temporary base worktree. These are deliberate base comparisons, not unexplained red head checks or known-red exclusions. B's criterion reproduction is the explained red head run for F1 above. No configured check is red, no retry/known-red filing is applicable, and no full suite was rerun.

Additional inspected traces:
- `check review-B-context: 0 implementation/check-review-B-context-1793664970673-941917.log` (clean worktree, head, diff, commits/trailers).
- `check review-B-docs: 0 implementation/check-review-B-docs-1793664975970-942111.log` (live behavior docs and scoped old-rule search).
- `check review-B-final-lines: 0 implementation/check-review-B-final-lines-1793665124530-1018873.log` (finding locations and clean worktree).

## Test-Change trailers in base..HEAD

The changed-file rule in installed akrogon's `src/test-files.ts` includes all eleven changed test/fixture paths here. The synthesis commit supplies each path's trailer. Its existing assertion/fixture changes cite criteria 1-4, which explicitly replace client-first/full-list behavior, and retain unrelated regression coverage. New cases exercise actual code, not mocked units.

Two later trailers correct numeric fixture assumptions. The historical `23f2d68873` trailer's claim that 4.75 earns rank 3 is itself inaccurate, but `c02ad44009` corrects the final value to 4.65. The live fixture has 4.8 and 4.7 above 4.65, and Denver legitimately ranks Acme first under its override. Final expectations and cited source support the corrections. No proof-command correction was recorded or needed.

```text
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts real output: 4.75 ranks Acme 2nd between Austin Pro 4.8 and Capital City 4.7; 4.65 earns rank 3
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts worker mismatch evidence: Austin fixture holds 12 providers (4.4 lands rank ~6, so 4.75 earns rank 3); operator-ranking-losing Denver evidence legitimately ranks Acme first, so the rank>1 assertion scopes to Austin
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts brief criterion 1: client-first refusals removed; trailing/override/tie orders now build in evidence order
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts brief criterion 2: client-third dossier accepted, provider_review prefix no longer client-guaranteed
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts brief criteria 2-3: dossier accepts client at earned rank; rank-item link rule keyed to the client's ranked item
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts brief criterion 3: ranked-list item-k rule, prefix check on all topn pages, new finding names, client_name brief field
Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/topn_list.body.md brief criterion 3: ranked items name the fixture dossier's providers in order
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts brief criterion 3: brief carries client_name only beside provider_context
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 3: verify keys the client item to the dossier rank
Test-Change: .claude/skills/test-audit-satellite-network/test/ranked-list.test.ts brief criterion 4: finder returns all ranked items, order preserved
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts brief criterion 4: rank scenarios keyed to sitemap providers order; no-providers fails closed
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts brief criterion 4: save check accepts/refuses by the client's earned item
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts brief criterion 4: e2e rank assertion follows the dossier order
```

## Disposition

Request `check.repair` with verdict `fix` for F1. N1 is nonblocking. The phase command owns aggregation and actual routing.

## 2026-11-03 check.repair

Reviewed both initial reviews against the unchanged head `f362052f7a35614abc8323845d8768d564013512`. A-F1 and B-F1 describe the same link-dependent list-validation gap. A-F1 also identifies the planned page's short-run finding being suppressed after the client link is refused. No other Fix or operator action appears in either review.

No code, tests or commits changed in this pass. The missing-section repair necessarily invalidates the existing `assemble-page.test.ts` expectation “a non-planned top-N page gets no ranked-list finding,” which currently asserts success without the required heading. Correcting that expectation is expressly reserved for A by check-issue's check.repair rule. Hand off the complete overlapping Fix rather than commit a partial repair that leaves the planned assembly proof red. Nits remain deferred and are not repair scope.

Evidence, read back with `akrogon log`:

- `check repair-B-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-repair-B-context-1793665228025-1100503.log` — current plan/report/reviews, clean worktree and unchanged reviewed head.
- `check repair-B-findings: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-repair-B-findings-1793665232173-1103099.log` — complete A review, both product gates, and the conflicting existing assertion.

No test rerun is needed: no proof input changed, and B's initial F1 reproduction already records the red outcome on this head. No missing machinery or live authorization is involved. The check.fix move does not run verify.

### Handed to A

- A-F1 / B-F1: repair the link-dependent `ranked_list_section_missing` and planned-page `ranked_list_stops_before_client` gates. Exception: correcting the existing non-planned-page success expectation belongs to A. Criterion 3 uses the existing `assemble-page.test.ts` runner and `seedTopn` / earned-rank fixtures. Correct that assertion and add the missing unlinked skipped-provider/missing-heading and planned short-run/refused-link cases, record red-before/green-after, and rerun the planned assembly proof on the final test and product changes. No new proof machinery or command correction is required.

Disposition: request `check.fix` for A. No B repair commits.

## 2026-11-03 check.review re-check after check.fix

Prior base: `09e80803763418b4852c06ad7fbd353df3fb4a66`.
Prior reviewed head / repair base: `f362052f7a35614abc8323845d8768d564013512`.
Reviewed repair head: `f2f8c2b146264d1c4cfc1c4bae27c51258604864`.
Verdict: **nits**. A-F1 / B-F1 resolved. No blocking finding introduced by the repair.

Scope: only the two repair commits `adde0fa16048d2e03ccbcd35d4bd77eb68626710` and `f2f8c2b146264d1c4cfc1c4bae27c51258604864`, changing assemble-page.ts and assemble-page.test.ts. The branch was not refreshed, so no range-diff is needed. The leaf did not return from a red merge. The reviewed worktree is clean. No AREA.md or lesson retirement is in this diff.

F1 confirmation: the missing-section branch now emits ranked_list_section_missing without requiring effectiveLink. The planned-page short-run branch now checks only items.length < clientRank. Planned slug scoping, link-specific checks, prefix checks and swap-repair scoping are preserved. Missing headings cannot bypass validation on unlinked pages, and a recorded link refusal cannot excuse a run stopping before the client. No documented behavior changed beyond restoring the existing topn_list writer contract and criterion 3.

The test change correctly replaces the obsolete unlinked/listless success expectation with failure and no page write. It adds the refused-link short-run case through the real assembly boundary. Older fixtures now include the required ranked-list heading without weakening their existing claim-binding, proper-name or label assertions. This fixture batch is supported by criterion 3 and the writer template's heading requirement.

New Test-Change trailer, accepted against F1 / criterion 3:

```text
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts review F1 (A+B): non-planned top-N body without a ranked-list section now expects ranked_list_section_missing; six pre-change topn bodies gained the ranked-list heading they model under criterion 3; new refused-link short-run case asserts stops_before_client without effectiveLink
```

Verification logs read with akrogon log:

- `check fix-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-fix-f1-red-1793665323340-1136035.log`: 87 pass / 2 fail. The missing-section and refused-link short-run cases fail on the prior product.
- The first `fix-f1-green` run, `/home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-fix-f1-green-1793665327276-1137016.log`, actually failed seven older fixtures lacking the required heading. It is not accepted as green evidence. A corrected those fixture bodies before the final run.
- `check fix-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-fix-f1-green-1793665381376-1142826.log`: 89 pass / 0 fail, including both F1 cases. The last test edit was 01:22:58 +0100 and this run began after it, at 01:23:01. The product edit also precedes this run.
- `check fix-f1-adjacent: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-fix-f1-adjacent-1793665385890-1143205.log`: 175 pass / 0 fail across verify-network and content-weaver-contract.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-cheap-1793665420607-1144287.log`: configured checks on f2f8c2b146264d1c4cfc1c4bae27c51258604864. B invoked akrogon verify and it reused receipt `1ec6a1a7-30c9-446d-86a6-b70e07bb38d2` for tree `943ba91405497c3877ba7cd13a4eaa9bbe8a92ba`. No redundant check run was needed.
- `check recheck-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-recheck-B-repair-diff-1793665441686-1157283.log`: clean worktree, full repair diff, commit/trailer trace and unchanged behavior doc.
- `check recheck-B-log-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-recheck-B-log-check-1793665470226-1159358.log`: diff --check and clean current head.

The final green proof follows the latest test/fixture changes, and the planned assembly command and cases remain intact. No proof-command correction, skipped planned case, known-red exclusion or operator action is involved. Earlier unchanged-input proof remains valid.

N1 remains nonblocking under its original missing-source reasoning. Before this non-fix verdict, recorded its reusable judgment lesson in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-11-03-ranked-list-source-labels-vs-rendered-position.md`, after checking for a matching cause/scope. Those edits are left uncommitted for the operator. No test or new issue was created for N1.

Disposition: request merge with verdict nits.

## 2026-11-03 merge, solo attempt a8efe117-4941-4f90-b4e0-4f868a600cae

Old base: `09e80803763418b4852c06ad7fbd353df3fb4a66`.
Prior reviewed head: `f2f8c2b146264d1c4cfc1c4bae27c51258604864`.
Fetched rebase target: `ee062efeeb6792eb8d5659739490bfbe5d5a6969` (origin/main).
Resolved head: `8e97280b1cd1e8bc72ae32a749ad6d4656651e61`.

Rebased the clean leaf worktree onto origin/main. Resolved three prose conflicts in page-kind-provider_review.md, page-kind-topn_list.md and repair-paragraphs.md, keeping main's removal of named-part mandates and part-label diagnostics while preserving earned-rank instructions, the printed prefix rule and the ranked-list heading ending. No test expectation was corrected during merge. Automatic replay preserves main's explicit legacy-label migration changes.

The first range-diff exposed my repair-paragraphs conflict resolver removing the file's remaining sections. Restored the complete main file with only its two earned-item link phrases changed, in scoped commit `8e97280b1c`, before verification. The net repair-paragraphs diff against main is now one semantic line. No unrelated product cleanup was added.

Rebase and range evidence:

- `check merge-B-rebase: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-rebase-1793665544691-1165753.log` records the three prose conflicts.
- `check merge-B-continue: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-continue-1793665575340-1166313.log` completes the rebase.
- `check merge-B-resolution-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-resolution-check-1793665596410-1167356.log` shows the corrected net repair-file diff and scoped restoration commit.
- `check merge-B-final-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-final-range-1793665601554-1167629.log` retains `git range-diff 09e80803763418b4852c06ad7fbd353df3fb4a66..f2f8c2b146264d1c4cfc1c4bae27c51258604864 ee062efeeb6792eb8d5659739490bfbe5d5a6969..8e97280b1cd1e8bc72ae32a749ad6d4656651e61`, a clean worktree and diff --check.
- `check merge-B-retired-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-retired-lessons-1793665584198-1166975.log` ran the installed re-removal helper and returned none. No retirement commit is needed. The registered checkout's earlier judgment-lesson edits remain outside this leaf.

Proceeding to the attempt's merge verification on the resolved head.

### Merge verification red: handoff to check.fix

Rejected run: `63a19cb8-d425-4d47-9605-767ba3b51620`.
Attempt: `a8efe117-4941-4f90-b4e0-4f868a600cae`.
Rebase target / rejected base: `ee062efeeb6792eb8d5659739490bfbe5d5a6969`.
Rejected tested head: `8e97280b1cd1e8bc72ae32a749ad6d4656651e61`.

Exact invocation: `akrogon verify --attempt a8efe117-4941-4f90-b4e0-4f868a600cae`. The configured merge command is the same invocation; its expanded framework check runs `bun run framework:verify`. The only failing suite in the kept output is `test:satellite-content`, configured as `bun test --isolate ./.claude/skills/write-satellite-content/test/`. It finished 572 pass / 10 fail across 34 files. The overall merge verification returned exit 1 and `verify merge 8e97280b1cd1e8bc72ae32a749ad6d4656651e61: red`.

Kept evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-verify-1793665878879-1168275.log`. Read back with akrogon log, including all failing test names and their actual causes. Setup succeeded: `verify setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-setup-1793665615729-1168275.log`.

#### F2 — obsolete item-1 prose assertion blocks the merge

Source: the real configured satellite-content suite runs `cross-site-copy-rule.test.ts`, test “review page-kind citation agreement > no review page kind offers the page-level Source: line.” Its lines 124-128 additionally require the exact text `item 1 links only to the planned client URL` and `never contain a link`.

Observed failing output:

```text
Expected to contain: "item 1 links only to the planned client URL"
at cross-site-copy-rule.test.ts:127:18
```

The earned-rank template correctly places the client at its earned item, directly contradicting that old assertion under brief criteria 3 and 5. Consequence today: the configured merge check is red. This is caused by the leaf's changed instruction, not an unrelated base failure. A must remove the obsolete item-1 prose expectations without replacing them with another exact-wording acceptance gate. Preserve the test's unrelated citation behavior checks and the runtime item-k tests.

#### F3 — older readable-outbound fixture no longer reaches its citation regression checks

Source: the real configured suite runs `readable-outbound-links-e2e.test.ts` against checked-in `fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` and its brief/evidence. The fixture has no ranked-list heading, and its third printed provider is Desert Peak Mechanical while its own built dossier puts Saguaro Climate Care third and Desert Peak Mechanical sixth.

Observed positive case and all eight affected negative cases:

```text
best-tucson-hvac: ASSEMBLY_FINDING links best-tucson-hvac paragraph-0 ranked_list_section_missing
Expected: 0
Received: 1
```

The positive full-pipeline test stops at assembly. Its raw-URL, code-span URL, provider-website link, non-client rank link, misplaced-client link, non-planned-page client link, wrong-provider binding and stale-hash cases all receive the same earlier section-missing finding instead of reaching their intended assertion. These are nine failures from the same stale-fixture cause, not nine independent product defects.

Criterion 3 requires the heading-located true prefix on every top-N page, so A must reconcile this older fixture with that contract, using the existing dossier order and evidence helpers while preserving its citation, link and stale-evidence regression coverage. B does not correct an existing fixture/output expectation during merge. No new machinery is needed.

Narrow reproduction commands for A, on the rejected head first:

```sh
akrogon run-check --name merge-f2-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts
akrogon run-check --name merge-f3-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
```

These are the two failing test files from the real full run, not a request to reproduce the entire merge suite on run-check. After the corrections, record their current green results and the planned proof results affected by any changed helper/fixture, then let the merge attempt run the full check set again.

Causal traces:
- `check merge-B-red-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-red-trace-1793665907751-1362604.log` reads both real test call chains and the obsolete assertion.
- `check merge-B-fixture-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-B-fixture-cause-1793665916219-1362824.log` reads the checked-in top-N body and brief.
- The earlier rebase/diff trace names the leaf's changed assembly and top-N instructions. These failures therefore have a clear cause in the leaf's diff. No unchanged-head retry, known-red exclusion or base-red issue filing applies.

No pushed head or completed owner exists from this attempt, so there is no completion broadcast. The earlier judgment Nit remains deferred. No operator action is needed.

Disposition: request check.fix for A with the same attempt ID. No merged/check or push was attempted after the red receipt.

## 2026-11-03 check.review re-check after red merge repair

Review base (rebased head recorded at merge): `8e97280b1cd1e8bc72ae32a749ad6d4656651e61`.
Default-branch base: `ee062efeeb6792eb8d5659739490bfbe5d5a6969`.
Reviewed repair head: `d9519ff4b7046774bfde500876a60b8e3f531afc`.
Verdict: **nits**. F2 and F3 resolved. F1 remains resolved. No new blocking finding introduced by this repair.

Scope: the two commits `70815ee7bcd0738f4d73d4e853295e76ab98d03b` and `d9519ff4b7046774bfde500876a60b8e3f531afc`, changing four test/fixture files. No production code, runner configuration, instruction document, AREA.md or lessons file changed. A did not refresh the branch beyond the already recorded merge rebase, so the review is the direct repair diff from 8e97280b1c. No additional range-diff is needed. No documented behavior changed.

F2: the obsolete item-1 prose assertions were deleted, with no replacement prose-wording gate. The unrelated citation assertions remain. The runtime earned-item checks already reviewed in content-weaver-contract and assemble-page continue to cover the actual link rule. This deletion follows brief criteria 3 and 5 and the concrete prior merge failure, rather than weakening a valid historical expectation.

F3: the readable-outbound body now uses the required heading and prints the first three names of its unchanged dossier order: Sunrise Air, Valley Comfort and Saguaro Climate Care. Saguaro's 4.5 rating, 208 reviews, source URL and profile URL match the existing dossier. The evidence draft adds the matching bindings and anchor judgment and rebinds its final-body hash. The forbidden non-client-link mutation now targets the actual third provider, preserving the behavior it guards. Other citation, URL, provider, wrong-binding and stale-hash assertions remain intact. The full positive pipeline and all nine negative cases now pass.

### Failed-merge evidence and current proof

The implementation report's round-2 entry records the rejected attempt, base/head, two failing files, obsolete prose expectation, missing-heading/wrong-provider fixture, two repair commits and current green named runs. The prior merge section above retains the full rejected command, arguments and actual failing output. This was a test/fixture expectation correction, not a product repair or a changed proof command. The narrow reruns exercise the same files and cases from the rejected full run. The `-red` labels on A's current logs are names only: both actual exits are 0 after repair, and are not claimed as new red-before runs.

Rejected command: `akrogon verify --attempt a8efe117-4941-4f90-b4e0-4f868a600cae`, base ee062efeeb6792eb8d5659739490bfbe5d5a6969, head 8e97280b1cd1e8bc72ae32a749ad6d4656651e61. Its full-suite log remains `/home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-verify-1793665878879-1168275.log`, with the 10 real failures recorded in the preceding merge handoff.

Current commands and kept logs, read back using akrogon log:

- `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`: `check merge-f2-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-f2-red-1793666065624-1369679.log`, 8 pass / 0 fail.
- `bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`: `check merge-f3-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-f3-red-1793666064245-1369434.log`, 10 pass / 0 fail.
- Planned assembly proof: `check merge-fix-adjacent: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-merge-fix-adjacent-1793666068044-1369801.log`, 87 pass / 0 fail on the rebased code, whose part-label tests were removed by the already landed writer-part-lists work.
- Configured checks: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-cheap-1793666097116-1370407.log`, log identifies current head d9519ff4b7046774bfde500876a60b8e3f531afc. B's akrogon verify call reused receipt `6063a290-065c-4fc9-b983-42f2d6a169e4`, tree `3db6c4a2137bd089eac4679af34a03fe9ec50f5b`.

The rerun base remains ee062efeeb6792eb8d5659739490bfbe5d5a6969; rerun head is d9519ff4b7046774bfde500876a60b8e3f531afc. The last F3 test/helper edit was 01:34:22 +0100, after the body/evidence edits and before its 01:34:24 run. F2's last edit at 01:34:10 precedes its 01:34:25 run. The final runs therefore cover the latest saved tests, fixture and evidence. No case was skipped, filtered or disabled by this repair. Earlier unchanged-input proof remains valid. The next merge attempt must obtain its own full merge receipt on its tested top.

Review traces:
- `check recheck2-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-recheck2-B-diff-1793666126765-1385747.log`: complete repair diff, clean head, commit trailers and unchanged top-N instruction.
- `check recheck2-B-proof-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-recheck2-B-proof-context-1793666144499-1386480.log`: modification times, dossier facts/order and diff --check.
- `check recheck2-B-report-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/sameness-contracts/earned-rank/implementation/check-recheck2-B-report-evidence-1793666163188-1387832.log`: report's rejected/rerun summary and unchanged default-branch base.

### New Test-Change trailers

All four changed paths match src/test-files.ts. Each trailer cites the actual merge failure or brief criterion requiring the changed expectation. Accepted as a fixture batch for F3, with source facts confirmed against the existing dossier.

```text
Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts review F2 / merge run 63a19cb8: exact-text item-1 assertions contradict brief criteria 3 and 5 (client links at its earned item); unrelated citation checks preserved
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts review F3 / merge run 63a19cb8: rank-item-link mutation follows the corrected item 3
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md review F3 / brief criterion 3: heading-located true prefix of ranking.order on every top-N page
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/evidence/best-tucson-hvac.json review F3 / brief criterion 3: bindings and hash rebound to the corrected body
```

The earlier N1 remains deferred, with its reusable judgment lesson already recorded under the registered checkout's learnings and left uncommitted. No duplicate lesson, additional test, issue filing, known-red exclusion or operator action was added.

Disposition: request merge with verdict nits.




