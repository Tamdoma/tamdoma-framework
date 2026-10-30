# Review B — dilutor-rebalance

Date: 2026-10-29. Phase: `check.review`. Verdict: **fix**.

Base: `841baa1b55ae34b8ac7e062c662ea864af64906c`.
Reviewed head: `04e2e657c894ebedf94708f392971760c5a4fd8d`.

Reviewed the whole eight-file diff against the brief, design, plan and implementation report. Initial review was blind. No product files were changed and no commits were made.

## Fixes

### F1 — Deployed-only overlap disappears from the receipt

Location: `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts:65–70,135–137`.

Real source: the runbook explicitly permits `rebalance-dilutors.ts <network_id>` whenever a URL sits on more than three sites. Legacy deployed-only overlap is an explicitly supported network state in brief criterion 6 and design K4. Invoke this CLI on four configured sites carrying one URL, with a current fit and completed `09-deploy` ledger entries for all four.

The `targets` map drops an over-cap URL when it has no never-deployed non-keeper. The receipt then derives its deployed carriers from that filtered map, losing every carrier of deployed-only overlap. The real CLI returns exit 0 with `ideas: []` and `not_covered: []`, although all four carriers remain uncovered. This violates the brief's explicit receipt contract, “The receipt lists deployed carriers as not covered,” and hides the sites requiring the cadence route.

Proof used the existing rebalance fixture helpers, real `rebalanceMain` through the existing `runMain`, saved dilutors on site-1 through site-4, a current eligibility binding, and schema-valid completed deployment entries. The assertion `receipt.not_covered === siteIds` fails with actual `[]`.

`check review-b-deployed-receipt: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-review-b-deployed-receipt-1793305191697-1032557.log`

Fix: derive uncovered deployed carriers from all measured over-cap URLs, independently of whether those URLs have rebalance targets. Add the red-first regression in the owning opener test. This is a product repair for B.

### F2 — Criterion 1 lacks proof for both citing-page candidate filters

Location: `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts:240–249,276–325` and plan criterion-1 proof.

Blocking criterion: brief criterion 1 requires candidates eligible on **every** citing page and absent from links on those pages. All eight rebalance tests use one citing `page-a` per URL and bodies without outbound links. The criterion-7 chain also has one citing page and its existing link is the replaced URL, independently excluded by `candidate !== url`. No current case can detect omission of either required filter.

Concrete proof: copied the current rebalance module and its unchanged eight tests into a temporary directory, resolving their imports to the worktree and preserving the real fixture root. Removed only `!linked.has(candidate)` and the `citingSlugs.every(...)` eligibility filter from that temporary module. All eight tests still passed, including criterion 1. The worktree module was untouched. This is a direct missing done-criterion proof, not a proposed extra edge case or a claim that the current filters are wrong.

`check review-b-candidate-proof-gap3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-review-b-candidate-proof-gap3-1793305182915-1032398.log`

Fix: use the existing fixture helpers and CLI runner for a criterion-1 case with two pages carrying the replaced URL, a candidate eligible only on the first page, a candidate eligible on both but already linked on a citing page, and a surviving candidate. Assert only the survivor is offered. Show the relevant deliberate breaks turn this proof red, then record the current green run. The plan already promised this candidate-leg break, but the report records only takeability and overlap-halt breaks. This needs a missing proof case using existing machinery and is handed to A under the check.repair split.

## Verification

- The existing required `akrogon verify` receipt is green for the exact reviewed head: run `41303387-d283-4d8f-8295-5ec7a09f2608`, tree `eaac2fd87f96e43705d8dbfda9f500663411fc39`, cheap exit 0. Read the kept log with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-cheap-1793304977898-996604.log`. No merge checks were run.
- Read A's current proof logs: rebalance 8 pass, predeploy 6 pass, overlap/chain 5 pass. Read the three deliberate-break logs. Their reds exercise predeploy takeability, rebalance takeability and the verify halt, respectively. F2 identifies the missing candidate-filter proof. Latest test/helper changes precede the corresponding final proof runs. The last commit adds the verify implementation, with no later test change.
- Ran all three affected test files without name filters to check the existing verify behavior after the shared/main-flow changes: **94 pass, 0 fail**, including the real choice → assembly → applied chain. `check review-b-focused: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-review-b-focused-1793305204829-1032769.log`.
- Dependency proof setup followed the configured locked install. `check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-review-b-setup-1793305149411-1031128.log`.
- All cited substantive proof logs were read back using `akrogon log`. An earlier temporary-copy diagnostic had a duplicated `.claude` fixture-root segment and failed before product invocation; `review-b-candidate-proof-gap3` corrects that diagnostic path. The first stdin-based diagnostic executed no Python input and supplies no evidence. Neither is a product/base red. Temporary proof modules, tests and fixture directories were cleaned up.

No planned check or runner configuration was disabled by the diff. No proof-command correction is recorded or needed for the reported fixture corrections. The overlap-only name filter includes all five new verify cases, and the unfiltered B run above also covers the previous cases. Criterion 1 remains materially unproven in the two respects named by F2 despite the green runs.

## Documentation and contracts

Opened `docs/reference-index.md`, the write-satellite-content skill and its verify procedure, the satellite-network runbook, and the shared tally, deployed-set, cycle and ledger-write contracts. The new runbook entry documents the changed CLI and re-entry route. F1 is reachable through that documented command. No `AREA.md` or lesson file appears in the reviewed diff. The locked non-open-entry limitation and deterministic, hand-written-choice interpretation of criterion 7 were preserved and are not findings.

## Test-Change trailers

Judged using the installed `src/test-files.ts` path rule. No existing test or assertion was deleted. All trailers below are from `841baa1b55ae34b8ac7e062c662ea864af64906c..HEAD`.

1. `eccf5c29612eb2535938f42c944d345d5465afcb`:
   `Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — adds the criterion-5 case for the planned candidate takeable check and same-run reservation; new behavior, red at planning.`
   Accepted: brief criterion 5 names both admission restrictions. The existing predeploy tests remain intact.
2. `eccf5c29612eb2535938f42c944d345d5465afcb`:
   `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — adds the dilutor-overlap describe block for criteria 6-7 plus the configHash/pagesHash import; new behavior, red at planning.`
   Accepted: brief criteria 6–7 and the locked deterministic chain interpretation supply the source. The diff adds cases without weakening old assertions.
3. `a1f26f76245de8cde66157d4dc158367259591de`:
   `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts — corrects the criterion-3 stale-fit fixture: a schema-invalid hash string tripped ELIGIBILITY_INVALID before assertFitCurrent; now a schema-valid mismatched hash so PLAN_FIT_STALE is the halt exercised.`
   Accepted: criterion 3 explicitly requires `PLAN_FIT_STALE`. A schema-valid wrong hash reaches that real boundary rather than failing eligibility parsing. The outcome expectation is preserved.
4. `3ccc16673a1958d8fabc60b6cc9a45db07bdc948`:
   `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — fixes the overlap fixture: carry the dilutor in the prep brief and a real client body link so the swap path and claim checks see the planned links; keep /topics and /about in the explicit criterion-7 sitemap so the default chrome selection stays valid; every sitemap page gets an eligibility row.`
   Accepted: criterion 7 requires real assembly and application. The fixture now supplies the existing prep/link/chrome inputs those consumers require, without bypassing their checks. The final proof includes the repaired fixture and all earlier cases remain green.

These are four changed-file trailers across three commits. The new rebalance test's initial creation has no old-file trailer requirement.

## Nits and operator actions

None. No reusable Nit needs a lesson entry and no operator-only action gates the review.

## Requested disposition

Request `check.repair` with verdict `fix`. B can repair F1. F2 requires the existing proof case to be completed by A. Actual phase-command result is recorded below after submission.

`akrogon phase dilutor-rebalance check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair — 2026-10-29

Read both initial reviews for `04e2e657c894ebedf94708f392971760c5a4fd8d`. Their Fixes overlap: A/F1 = B/F1, and A/F2 is included in B/F2. No operator actions were reported.

### F1 repaired

Receipt membership now comes directly from all saved carrier sets above `DILUTOR_MAX_SITES_PER_URL`, independently of the filtered never-deployed target map. Config ordering and the shared receipt writer are unchanged. Searched both openers and the shared receipt writer: predeploy already supplies every deployed site, and only rebalance used the faulty target filter.

Commits:

- Reproduction test: `8948be314dec1df841335633cf698ffaeb8879f1`. Its final `Test-Change:` trailer cites both reviews' F1 and the documented CLI action. The new case has four deployed carriers of U and one deployed carrier of a below-cap URL, asserting exactly the four uncovered carriers and no ideas. No existing expectation or fixture was changed.
- Product fix: `257bf5adcef5596ee1c24abf3df5a22ab3e8ddc7`. One expression changed in `rebalance-dilutors.ts`.

Red and green use the identical command, `bun test --isolate ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts -t 'F1: deployed-only'`. The red on the reviewed product returned an empty receipt list instead of four carriers. The repaired product passes, also excluding the below-cap carrier.

`check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-repair-b-f1-red-1793305332497-1051322.log`

`check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-repair-b-f1-green-1793305339113-1051996.log`

### Current verification

Reran all three planned test files on committed head `257bf5adcef5596ee1c24abf3df5a22ab3e8ddc7` with `bun test --isolate`, without name filters: **95 pass, 0 fail**. This includes the original planned proofs written by A for criteria 1–7, including the deployed receipt arm and real rebalance → choice → assembly → applied chain. B wrote only the F1 reproduction case. F2's missing criterion-1 properties remain open despite these green runs.

`check repair-b-planned-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-repair-b-planned-proofs-1793305344194-1052329.log`

Configured dependency setup ran before the proofs:

`check repair-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-repair-b-setup-1793305332193-1051250.log`

`akrogon verify` passed on that committed head. Receipt run `0163152a-cc8f-4b85-9b7a-0f0a0c20395e`, tree `ee2578a3e69d7d90dee708a40db425e9755fd893`, setup 0 and cheap 0. Kept cheap log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-cheap-1793305360819-1052510.log`. No merge checks ran. All cited proof logs were read back with `akrogon log`.

Final diff check is clean and the worktree has no uncommitted product changes:

`check repair-b-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-repair-b-final-diff-1793305351815-1059155.log`

### Handed to A

- **F2 (A/F2 and B/F2), criterion 1:** missing-case exception. Use the existing `rebalance-dilutors.test.ts` tmp-repo helpers and `runMain` to prove two citing pages exclude both an eligible-but-already-linked candidate and a candidate not eligible on every citing page, while retaining a valid candidate. Record deliberate-break reds and the current green proof. No runner, fixture machinery, live action or design change is needed.

No operator action remains. B holds no reusable Nit requiring a lesson entry. Request `check.fix` for A to complete F2.

`akrogon phase dilutor-rebalance check.fix --slot B` returned `moved check.fix`.

## check.review re-check — 2026-10-29

Verdict: **ready**. F1 and F2 are closed. No defect introduced by the repair was found.

Prior reviewed base/head: `841baa1b55ae34b8ac7e062c662ea864af64906c` / `04e2e657c894ebedf94708f392971760c5a4fd8d`.
Handed-off base/head: `ab2010ba3c67c2c50c71c2b7110b968ad82c6a4f` / `13416167e013725df641b2bbfd745de77d34fb34`.

### Rebase and scope

Computed `git range-diff 841baa1b55..04e2e657c8 ab2010ba3c..13416167e0` myself. All four initially reviewed commits map with `=`. The only added commits are the two F1 repair commits and A's F2 test commit. A second range-diff from B's completed repair head, `git range-diff 841baa1b55..257bf5adc ab2010ba3c..13416167e0`, confirms both F1 commits also map with `=` and only A's test is added. Main's commits were excluded from repair review.

`check recheck-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-recheck-b-range-1793305504985-1140265.log`

Inspected the complete repair diff, `5c6790bf48..13416167e0`: the previously verified F1 receipt expression, its reproduction test, and A's new criterion-1 test. Diff whitespace check and worktree status are clean.

`check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-recheck-b-repair-diff-1793305515689-1155434.log`

### Findings resolved

- **F1:** rebased test/fix commits `c32abcce88be908119325651498457f9ee17a2ff` and `265b1cfe901225b38f1f38d40deb9af024bfa679` preserve B's repair unchanged. The current proof still passes the deployed-only receipt case, including exclusion of a below-cap carrier.
- **F2:** `13416167e013725df641b2bbfd745de77d34fb34` adds the missing case through the existing tmp-repo helpers and real CLI entry point. U occupies two pages on non-keeper site-4. NEW_C is eligible on both but already linked on page-a. NEW_B is unlinked but ineligible on page-b. The assertion permits only NEW_A. No previous expectation, fixture or runner was weakened.

Read both deliberate-break logs. Removing the linked-URL filter admits NEW_C and fails the new assertion; removing the every-page filter admits NEW_B and fails it. These are the exact previously missing criterion-1 properties.

`check fix-c1-break-linked: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-fix-c1-break-linked-1793305426332-1065048.log`

`check fix-c1-break-every: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-fix-c1-break-every-1793305431308-1065194.log`

The isolated case passes with the filters present:

`check fix-c1-arm-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-fix-c1-arm-green-1793305421559-1064902.log`

### Current proof and receipt

A reran all three planned files without test-name filters after the new case, deliberate-break restoration and branch refresh. Read the complete kept log: **99 pass, 0 fail**, including F1, the new F2 case, and the real choice/assembly/application chain. This final run supersedes the earlier isolated green and proves the current test contents. No proof-command correction or disabled planned test is involved.

`check fix-planned-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-fix-planned-proofs-1793305445632-1065701.log`

Verified the exact head's `akrogon verify` receipt: run `5894757e-d64a-4139-bb49-82e8337b086a`, SHA `13416167e013725df641b2bbfd745de77d34fb34`, tree `c1a3069136fc8e0bf3bb45d2b7f66e79ba07110b`, setup 0, cheap 0. Read its kept log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-cheap-1793305465781-1065960.log`.

`check recheck-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-recheck-b-receipt-1793305531962-1172502.log`

All cited logs were read using `akrogon log`. Existing current evidence is sufficient, so no checks or dependency proofs were repeated. No merge checks ran.

### Repair Test-Change trailers

- `c32abcce88`: `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts F1 in review-A.md and review-B.md: the documented rebalance CLI on deployed-only overlap must list its deployed carriers as not_covered; add a red-first regression.` Accepted against the receipt contract and the recorded red-before/green-after proof. Range-diff confirms this is B's unchanged reproduction commit.
- `13416167e0`: `Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts — adds the criterion-1 citing-page case handed to A by check.repair F2 (brief criterion 1 names both filters); missing case on existing tmp-repo helpers and runMain.` Accepted against criterion 1 and the two deliberate-break reds. This adds a case without changing an old expectation. The four initial trailers retain their earlier judgments because their commits map unchanged.

Reopened the runbook entry. The receipt repair matches its existing deployed-carrier contract; A's test repair changes no documented behavior. No AREA.md, lesson deletion, live action or operator blocker appears in the repair. B holds no reusable Nit requiring a lesson entry. Request `merge` with verdict `ready`.

`akrogon phase dilutor-rebalance merge --slot B --verdict ready` returned `moved merge`.

## merge — 2026-10-29, attempt b7d38ff5-28f9-4e7b-afd9-b6746a488741

Command-applied rebase target: `fae70d50330a1283f7eaa174c95e167a61611329`.
Prior reviewed head: `13416167e013725df641b2bbfd745de77d34fb34`.
Applied/tested top: `be6bb957cf3881891699c27e267f612c89b69d20`.

The worktree is clean at the supplied top. Computed range-diff from `ab2010ba3c..13416167e0` to `fae70d5033..be6bb957cf`: all seven leaf commits map with `=`. The leaf diff contains only the eight already reviewed write-satellite-content/runbook paths. B did not fetch, rebase or change code.

`check merge-b-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-merge-b-red-cause-1793306050420-1488773.log`

### Initial merge red

Land run `1704b5ef-ff4f-44e5-b4fd-5c4ab45ba6f6` ran the configured merge command `bun run framework:verify` on the applied top and exited 1. Read its log with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-verify-1793306012300-1260164.log`.

Failing nested command: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/` (script `test:emdash-kit`, under `framework:verify:rest-a`). Output: `(fail) (unnamed) [7668.89ms]`, followed by `a beforeEach/afterEach hook timed out for this test`; suite total 135 pass, 1 fail. The satellite-content suite in the same run completed 510 pass, 0 fail, including the leaf's chain.

Judgment: no touched EmDash file or plausible causal path from this leaf to the unrelated test hook timeout. Started the one permitted unchanged-head retry with `akrogon verify --attempt b7d38ff5-28f9-4e7b-afd9-b6746a488741`, run `085dd483-fd48-4d42-b136-19238ae06bdf`. The initial red is not treated as a known base failure.

### Unchanged-head retry green

Retry run `085dd483-fd48-4d42-b136-19238ae06bdf` passed `bun run framework:verify` on the same `be6bb957cf3881891699c27e267f612c89b69d20`, without a code or integration change. Kept log, read with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-verify-1793306322850-1488910.log`. The command printed `verify merge be6bb957cf3881891699c27e267f612c89b69d20: green`.

Disposition: initial EmDash timeout is **inconsistent**. Both red and green logs are preserved above. No known-red exemption or base-red filing is used. Proceed to the final merge gates with this green receipt.

`akrogon phase dilutor-rebalance merged --slot B --check --attempt b7d38ff5-28f9-4e7b-afd9-b6746a488741` returned `ok`. Gathered the completion owner's three leaf briefs (`dilutor-site-cap`, `dilutor-rebalance`, `dilutor-cadence-admission`) before the final merge call.
