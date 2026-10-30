# Review B: archetype-copy-rules

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `8c89b42d01df51938c496be6cd6f9f7867da6422`
Reviewed head: `35718d45046f8d72affe7097d27d4c59792c6960`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed all nine changed files against the brief, locked design, plan, implementation report, affected instructions, and their live consumers. No peer review was read. The worktree remained clean and HEAD stayed at the reviewed commit.

The heading floor normalizes the already-collected H2–H6 text, excludes empty norms and each carrying site's own section-root titles before grouping, counts distinct sites, and emits once per normalized heading per affected carrying page. Peer pages participate through the same collection function but receive no buckets. The slug sets prevent duplicate page items. Both collection callers keep root titles separate from the page title, while the sentence exemption inputs and serialized copy evidence remain unchanged. `ITEM_KIND` and the batch writer's existing `paragraphs` route connect findings to the edited repair instruction. The repair preserves the required ranked-list ending. Criterion 3 exercises the stale-verdict rejection and fresh binding before checking that repairs clear.

The three page-kind instructions teach only inline profile links and plain host citations in the sentence. The top-N rule puts provider numbers, dates, and named credentials outside rank items and preserves the planned client-link exception. The unchanged claim-binding checker still accepts recorded page-level citations. The new assembly case exercises both inline citation forms, with no provider values in rank items.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the owning `SKILL.md`, the affected page-kind, verify and repair instructions, and the batch writer's route mapping. The changed behavior is documented at its authoring and repair entry points. No `AREA.md` changes, deleted area files, index changes, lesson removals, dependency changes, runner changes, or unrelated product changes occur in this diff. The shared copy rule, verify exemption bullet, sentence floor, claim-binding checker, renderer, and ranking rules are unchanged as required.

## Verification evidence

Read the cited logs with `akrogon log`. Existing final-head evidence remains current: the criterion tests were last changed in planning commit `a0bb16565f15b661cc125c9ccc502bcbf830d6f2`, and their later product dependencies are included in the recorded final runs. No planned case, test, or runner was skipped or disabled after planning, and no proof-command correction was recorded or needed. The heading proof uses the planned command and test filter with a different capture label (`u1-heading-floor`).

1. **E1 — Criteria 1–3:** `check u1-heading-floor: 0 implementation/check-u1-heading-floor-1793303293618-405643.log`, 3 tests passed. Planning's `check heading-floor-criteria: 1 implementation/check-heading-floor-criteria-1793302621735-4172862.log` shows all three failing without the floor. Reviewed the peer collection and root-title threading directly as well as the test assertions.
2. **E2 — Criteria 4–5:** `check citation-rule-agreement: 0 implementation/check-citation-rule-agreement-1793303298879-407159.log`, 8 tests passed, including real top-N context construction. Planning's `check citation-rule-agreement: 1 implementation/check-citation-rule-agreement-1793302621256-4172864.log` shows the three new instruction/context checks failing before implementation. Human inspection confirms the complete repair and rank-item instructions.
3. **E3 — Criterion 6:** `check topn-inline-citation: 0 implementation/check-topn-inline-citation-1793303299208-407233.log`, 1 assembly test passed. Its planning-time green is appropriate because the checker behavior is unchanged. The changed authoring instructions are separately covered by E2's red/green evidence.
4. **E4 — Criterion 7:** The report's claim that the retained E2E and contract tests ran inside the two sibling sweeps or cheap verify is inaccurate: those commands do not include these files. B closed the evidence gap without modifying code or fixtures: after the configured locked setup, ran `akrogon run-check --name review-b-recorded-citations -- bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`. Result: `check review-b-recorded-citations: 0 implementation/check-review-b-recorded-citations-1793303436101-461988.log`, 72 passed. This includes the unchanged recorded body carrying both page-level Source shapes through real assembly, verify, and render, plus `CLEAN_BODY` through claim binding. The existing Source-line sentence-floor case also passed in E5. This report discrepancy leaves no missing correctness evidence.
5. **E5 — Sibling coverage:** Read `check verify-network-full: 0 implementation/check-verify-network-full-1793303319045-412044.log` and `check assemble-page-full: 0 implementation/check-assemble-page-full-1793303319161-412045.log`, each 78 passed.
6. **E6 — Required checks:** `issues/verify-runs.jsonl` records completed leaf run `5fa88e81-f923-4c1f-b484-5552940e6870` on the exact reviewed head and tree `e6ba333edc937a7494caac14191b5548f4de12df`, setup 0 and cheap 0. Read its `implementation/check-cheap-1793303340241-414010.log`. No check rerun or merge suite was needed. Receipt inspection and clean HEAD/diff checks: `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793303473078-464068.log` and `check review-b-receipt-location: 0 implementation/check-review-b-receipt-location-1793303458477-463373.log`.

All implementation log paths above are relative to this leaf folder. No live, paid, environment-value, or grant-dependent action was required. No model behavior or network-wide convergence result is claimed.

## Test-Change trailers

`src/test-files.ts` in the installed akrogon repository matches all three changed test paths. The only test-changing commit in base..HEAD is `a0bb16565f15b661cc125c9ccc502bcbf830d6f2`. Its trailers are:

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — new 'cross-site heading floor' describe proves criteria 1-3: normalized heading repeats flag each carrying affected page (once per page, peers contributing but never receiving items, punctuation-only and own-root-title headings never carriers) and a repair clears through the verdict-refresh protocol. Cited real output: check-heading-floor-criteria logs; all three fail at planning with the floor absent.
Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts — new floor-description test and 'review page-kind citation agreement' describe prove criteria 4-5: the new code is named in verify.md and repair-paragraphs.md, and no page-level Source: line survives in the three review page kinds or the built top-N writer context. Cited real output: check-citation-rule-agreement log; three new tests fail at planning.
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts — new top-N inline-citation assembly proves criterion 6 (provider numbers cited inline in prose, none in rank items, passes claim binding through assembly). Passes at planning: the contract is unchanged recorded-body behavior; cited real output: check-topn-inline-citation log.
```

Accepted each trailer against its cited brief outcome and inspected logs. All changes add criterion cases. No existing expectation, assertion, recorded body, or regression case was changed or deleted. The assembly test's green-before state is accurately disclosed and does not claim new checker behavior.

## Disposition

Request merge with verdict `ready`. The phase command owns aggregation with the other initial review.

## Merge attempt 2026-10-29: rejected top

Attempt: `e22f63c4-03f7-4f47-b690-d29e743da09d`.
Rebase target: `841baa1b55ae34b8ac7e062c662ea864af64906c`.
Prior reviewed base/head: `8c89b42d01df51938c496be6cd6f9f7867da6422` / `35718d45046f8d72affe7097d27d4c59792c6960`.
Rejected tested head: `56203a99a68fc264acb53467e14183be81dbc3c1`.
Rejected tree: `eb4fc55a32abeb1d23c8c5ff6f1c71a803a26e44`.

The command applied the rebase without conflicts. B's `git range-diff 8c89b42d01df51938c496be6cd6f9f7867da6422..35718d45046f8d72affe7097d27d4c59792c6960 841baa1b55ae34b8ac7e062c662ea864af64906c..56203a99a68fc264acb53467e14183be81dbc3c1` shows all four commits unchanged (`=`). Evidence: `check merge-b-range: 0 implementation/check-merge-b-range-1793303847278-651027.log`. HEAD matches the handed-off top and the worktree is clean. No fetch, rebase, product edit, fixture edit, or commit was made by B.

The land process ran `akrogon verify --attempt e22f63c4-03f7-4f47-b690-d29e743da09d`. Its completed merge receipt `4491b4a3-f913-4139-b7c3-93a833650e6c` records setup 0 and the exact configured command `bun run framework:verify`, exit 1. The run started at `2026-10-29T19:52:18.238Z` and finished at `2026-10-29T19:56:53.462Z`. Read its log through `akrogon log`: `implementation/check-verify-1793303812681-465968.log`.

### F1 — Blocking fixture conflict caused by the heading floor

Actual source: `test:satellite-network-plan` runs `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`, including `one-client-link-e2e.test.ts`. Its real six-site runner interpolates `{{TITLE}}` and `{{SCOPE}}` in five checked-in writer body templates, then assembles the pages and calls the real verify gate. Every template retains literal `## overview` and `## What to read next`; the top-N templates also retain `## Our ranked list`. These headings are not scoped by either interpolation. Consequently the newly required heading floor correctly emits paragraph repairs, while the E2E runner requires an empty finding set before it can continue to its link/audit checks.

Observed output:

```text
error: E2E_FAIL: verify-network verdict fail findings [..."cross_site_heading_repeat: \"overview\" also on site-2, site-3, site-4, site-5, site-6","cross_site_heading_repeat: \"What to read next\" also on site-2, site-3, site-4, site-5, site-6"...]
(fail) one-client-link e2e: six-site network, mixed placements, real verify and audit
204 pass, 1 fail
```

This blocks the required merge check. The locked design already requires fixtures that reuse headings across sites to change their bodies rather than exempt the headings. Correct the writer fixture inputs while retaining the link-placement assertions and the required ranked-list ending. This changes existing fixture content/expectations, so the merge skill reserves the correction for A. Narrow reproduction on the rejected head: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`, captured through `akrogon run-check`. A must record red-before/green-after and the fixture source/reason in the applicable `Test-Change` trailers.

Trace evidence: `check merge-b-failure-trace: 0 implementation/check-merge-b-failure-trace-1793303864638-651400.log` and `check merge-b-heading-origin: 0 implementation/check-merge-b-heading-origin-1793303885543-651763.log`.

### F2 — Additional remote-image check failure, cause not established

The same required suite also runs `bun run test:remote-image`, whose exact script is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The second script records CONNECT attempts from its Astro build and requires none. The completed merge log reports:

```text
test:remote-image | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443
test:remote-image | remote-image: 1 assertion(s) failed
```

The leaf changes neither these files nor their build inputs. No same-head retry or completed base comparison has been performed for this failure, so it is not classified as inconsistent or known-red and no base-red issue was filed. A should reproduce with `bun run test:remote-image` through `akrogon run-check` and apply the red-check retry/comparison rules as appropriate. Do not weaken its network assertion merely to obtain green.

### Merge disposition

The red suite has a demonstrated cause in this leaf (F1), so the unchanged-full-run retry rule for runs with no leaf cause does not apply. B made no test-expectation repair. Record the rejected run and hand F1 and F2 to A through `check.fix`; the repaired head needs fresh required verification before merge. No push or completion broadcast occurred.

## Repair re-check 2026-10-29

Verdict: **ready**. No new Fixes, Nits, or operator actions.

Prior reviewed/rejected base: `841baa1b55ae34b8ac7e062c662ea864af64906c`.
Prior reviewed/rejected head: `56203a99a68fc264acb53467e14183be81dbc3c1`.
Handed-off base: `841baa1b55ae34b8ac7e062c662ea864af64906c`.
Reviewed repair head: `ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f`.

Read the brief, design, plan and updated implementation report again. Because A recorded a refresh, B independently ran `git range-diff 841baa1b55ae34b8ac7e062c662ea864af64906c..56203a99a68fc264acb53467e14183be81dbc3c1 841baa1b55ae34b8ac7e062c662ea864af64906c..ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f`. All four original commits are unchanged; only repair commit `ab2010ba3c` is added. Reviewed that commit's five fixture files, not main's changes or the settled implementation. Evidence: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793304531546-739541.log`.

### Earlier findings

**F1 resolved.** Each heading in the five writer templates now includes the existing `{{SCOPE}}` placeholder, which `fixtureBody` already replaces with the distinct site ID. Normalization preserves the distinct site numbers. Both top-N headings retain the literal `ranked list` ending. No test assertions, runner behavior, link sentinel, provider list, citation fixture, or product exemption changed. This is the fixture correction the locked design explicitly requires, with the rejected merge's real test failure as its source.

The report records the rejected merge command/output and base/head, the exact narrow reproduction command, its red result on the rejected head, and its green rerun on the repaired head at the same base. B read both logs with `akrogon log`:

- `check checkfix-repro-one-client-link: 1 implementation/check-checkfix-repro-one-client-link-1793303973667-653454.log`: the real six-site test fails on `cross_site_heading_repeat` for `overview` and `What to read next`.
- `check checkfix-repro-rerun: 0 implementation/check-checkfix-repro-rerun-1793304458417-718515.log`: the same `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` passes, 1 test and 23 assertions. This run occurred after the final fixture commit. No proof-command correction or skipped assertion was needed.

**F2 withdrawn.** B's earlier interpretation was wrong: remote-image's forwarded FAIL text belongs to its expected negative control. `proxy-control.js` injects a fetch and asserts child status 1, then the package script runs the normal test. Read the head and base logs named in the report, both owning commands exit 0 and both show `remote-image proxy control: attempted fetch rejected`, `[PASS] no network attempts during build`, and `remote-image: all assertions passed` before buffered control stderr. Evidence: `implementation/check-checkfix-remote-image-1793304103963-699876.log`, `implementation/check-checkfix-remote-image-base-1793304274954-712058.log`, and `check recheck-b-proof-summaries: 0 implementation/check-recheck-b-proof-summaries-1793304591907-745954.log`. This is neither an inconsistent run nor a base red. No product repair, assertion change, or issue filing is warranted.

### Required checks, scope and documentation

Completed leaf receipt `5be254ca-be9d-474d-b539-37cbed351ced` records setup 0 and cheap 0 on exact head `ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f`, tree `de896eaeb805fab2679bd121556b59882215de5d`. Read its `implementation/check-cheap-1793304485067-723903.log` through `akrogon log`. Receipt evidence: `check recheck-b-proof-locations: 0 implementation/check-recheck-b-proof-locations-1793304531680-739618.log`. No additional suite rerun was needed for this review; full merge verification remains the merge turn's responsibility.

Opened the unchanged owning skill documentation and the actual fixture consumer. No documented behavior changed in this repair. No AREA.md, index, runtime, runner configuration, or lesson-retirement changes occur in the repair diff. Earlier criterion evidence is retained because this repair changes only the independent one-client-link fixtures. The report also acknowledges the previously corrected criterion-7 evidence attribution.

The repeated negative-control misclassification matches the existing active judgment lesson. Appended this case to the registered checkout's `learnings/history/2026-10-18-expected-negative-control-output.md`, left uncommitted for the operator. No new lesson line or issue was added. The active list was consulted only for this lesson match, not as review input.

### Repair Test-Change trailers

The original three test trailers remain accepted in the initial review above. All five new trailers match existing fixture paths under `src/test-files.ts`'s path rule and cite the actual rejected merge failure. Their source applies to every heading in these five templates, and the current green rerun supersedes the earlier green log named in the commit:

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-generic.md — fixture body headings gain {{SCOPE}} so no normalized heading repeats across e2e sites; real source: merge verify log E2E_FAIL on attempt e22f63c4 (cross_site_heading_repeat findings on all six sites); red at check-checkfix-repro-one-client-link, green at check-checkfix-one-client-link.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-home-client.md — same heading scoping; same cited source and red/green logs.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-review.md — same heading scoping; same cited source and red/green logs.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn-client.md — same heading scoping, ranked-list ending preserved; same cited source and red/green logs.
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md — same heading scoping, ranked-list ending preserved; same cited source and red/green logs.
```

Request merge with verdict `ready`.
