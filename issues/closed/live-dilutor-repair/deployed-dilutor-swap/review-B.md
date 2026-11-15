# Review B: deployed-dilutor-swap

Date: 2026-11-14. Phase: check.review. Verdict: **fix**.

Base: `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Reviewed head: `77f55009baafbf5a85d9a85ab6b33a8ccb5bf1d6`.

Reviewed the complete 13-file diff against brief criteria 1–7, the binding design, plan and implementation report. No peer review was read. No code was edited or committed.

## Fixes

### F1 — The live citing scan silently excludes actual body links absent from current fit

Location: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:104–107`.

Source: recorded-network maintenance reruns `arch-discover-providers/subroutines/finalize/dilutor-fit.md`, which judges the current citation subset per page and freezes it without rewriting existing page bodies. A deployed page can still link a URL absent from that page's new eligibility row. `verify-network.ts:1134–1189` finds withdrawals from actual body links without requiring current eligibility, then directs the operator to this swap command. The new live-only `raw.has(url)` filter removes that page from the citing scan, placement checks and planned groups.

Consequence: the swap can exit 0 after withdrawing a URL while leaving a live citing site with no repair entry or idea. If no fit row contains the URL, it can instead refuse `PREDEPLOY_URL_NOT_BOUND` despite a body citation. This breaks the brief's "each live citing site" behavior, plan D1's body scan, and the documented bound-or-cited remedy.

Concrete trace: the implementation's own `liveFixture` calls `seedThreeSites`, which leaves `site-2/page-b.md` linking `https://old.example/res`; its fit row is `[NEW_A]`. The review proof used that fixture unchanged. The real swap returned 0 and planned only `site-1`; an assertion that the other body citer receives an entry failed. Thus the current criterion-1 fixture also mislabels a body citer as a non-citer.

Required repair: count live citations from the body scan just as never-deployed citations are counted. Keep the missing-row refusal and use current eligibility to choose replacements. Correct the intended non-citing fixture's body, and preserve a case where a live body citation survives a fit refresh that no longer offers the old URL.

Evidence: `check review-b-boundaries: 1 implementation/check-review-b-boundaries-1794614402481-1856287.log`, F1 trace and failed assertion.

### F2 — Empty grouped live pendings bypass the selector and cannot recover

Location: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:699–704`.

Source: a real first swap creates a grouped live pending with candidates `[NEW_A]`. A subsequent fit refresh adds eligible `NEW_C`. The operator then withdraws `NEW_A` using the real swap. There is no choice file, and `NEW_C` is eligible on both group pages and is not linked, reserved or at cap. Nevertheless `subtracted.length === 0` forces this grouped pending into `fixed` before choice validation and selection.

Consequence: the command persists an empty list and halts even though a replacement exists. Rerunning the same command returns 0 with `written:false`, `unreplanned:[]`, and the same empty pending, because no new taint or rewrite is detected. The documented fit-refresh-and-rerun recovery does not replan the original idea. This violates brief criterion 4 and design C2: a grouped pending without a valid recorded choice re-enters the selector like a never-deployed pending. Plan D13 also describes selector exhaustion, not an unconditional bypass when subtraction empties the stored list.

Concrete trace: first real swap for `OLD_URL` produced `site-dilutor-88e021e1` with `[https://new.example/a]`. After widening both group rows to include `https://new.example/c`, the second swap for A returned `PREDEPLOY_NO_CANDIDATES` and persisted `[]`; the third returned 0 without recovering it. The review assertion expecting the second run to select C failed. Both ledger entries and the withdrawals were produced by real commands, with no hand-built cycle or pending.

Required repair: preserve the special fixed rule for live cadence ideas without `slugs`, but let grouped ideas without a valid choice enter selection even with an empty subtracted list. Retain the required drained-empty halt when selection truly has no replacement, and test recovery on a producer-made entry. The current new tests that expect an unconditional halt despite available eligibility must be reconciled with criterion 4 by A under the test-expectation repair rule.

Evidence: `check review-b-boundaries: 1 implementation/check-review-b-boundaries-1794614402481-1856287.log`, F2 trace and failed assertion.

### F3 — Draining a cadence idea suppresses an unrelated new repair on the same live site

Location: `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:976–982`.

Source: `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:391–397` produces a pending `dilutor_refresh` without `slugs`. A previous swap can withdraw one of its candidates and exhaust on another citing site before the drain write, leaving that candidate in the pending list. A later swap for another failed URL on this same live site drains the cadence idea to empty while planning a valid new group. This sequence is supported by the permanent-withdrawal/selector-exhaustion contract.

Consequence: any `drainedOut` entry makes `appending` retain only ideas with the drained idea's `replace_url`. The new group's different URL is discarded. Because a cadence-empty record is excluded from the final halt, the command returns 0 with `ideas:[]`, leaving the newly withdrawn body links unrepaired. This breaks live citing repair and the criterion-4 cadence rule that the empty cadence idea is reported without blocking other work.

Concrete trace: on a real republish-created live entry, seeded only the cadence producer's idea shape (`replace_url=OTHER_URL`, candidates `[W4]`). A real swap for W4 exhausted on `site-3` and left exactly its withdrawal with the cadence candidate unchanged. The next real swap for `OLD_URL` returned 0, drained the cadence idea, reported `cadence:true`, and appended no OLD_URL group despite NEW_A/NEW_B being available. The assertion requiring the new group failed. The second proof does not seed `withdrawn_dilutors` by hand.

Required repair: allow unrelated planned groups to append when the unreplanned empty entry is a non-blocking live cadence idea. Keep that empty cadence idea fixed and reported, and preserve never-deployed behavior. Cover the combined drain-and-new-group case.

Evidence: `check review-b-cadence-chain: 1 implementation/check-review-b-cadence-chain-1794614444869-1864735.log`. The earlier boundary run also reproduces the final state directly.

## Verification evidence

The following implementation logs were read with `akrogon log`, and their completed exit-0 timings were checked. Their final runs follow the latest test commit at 2026-11-13 23:55:40 UTC. No test, helper, fixture or runner configuration changed afterward.

| Planned observation | Current kept evidence | Result |
| --- | --- | --- |
| Swap suite, criteria 1–4 and 7 | `implementation/check-swap-final-1794614150684-1729834.log` | 40 pass, subject to F1–F3 |
| Rebalance suite, criterion 6 | `implementation/check-rebalance-final-1794614151236-1730134.log` | 25 pass |
| Shared placement and republish | `implementation/check-republish-final-1794614152273-1730438.log` | 17 pass |
| Criterion 5 planRun, `-t 'live republish-and-swap'` | `implementation/check-prep-live-final-1794614153260-1731337.log` | 1 pass |
| Verify-network/remedy suite | `implementation/check-verify-net-final-1794614159691-1732383.log` | 185 pass |
| Configured checks through `akrogon verify` | `implementation/check-cheap-1794614200180-1740292.log` | Completed exit 0 |

Full suite commands in the report cover the plan's narrower swap, rebalance, republish and verify observations. The final planRun run uses the exact criterion-5 filter. No proof-command correction or disabled planned case was introduced. The accepted entry-side deploy proof reads the three real preflight predicates, with build freshness excluded explicitly by the design. The original live-repair regression is red in `implementation/check-plan-red-swap-live-1794611987566-733708.log` and green in the final suite. The grouped-empty case is not proved by those greens, as F2 shows.

Review proofs used a temporary copy of the current swap suite, with imports and WORKTREE resolved to this reviewed worktree. Only the three described boundary cases were added. Tests call real swap main, republish and ledger/snapshot helpers on temporary fixture roots, without product mocks. Setup first ran under the configured install lock. The copied test and fixture roots were removed after inspection. The failed assertions are caused directly by the reviewed changes, so the unrelated-base-red retry rule does not apply.

Kept review command lines:

- `akrogon run-check --name review-b-boundaries -- bun test <TMPDIR>/deployed-swap-review-*/review-boundary.test.ts -t 'review B'`
- `akrogon run-check --name review-b-cadence-chain -- bun test <TMPDIR>/deployed-swap-review-*/review-boundary.test.ts -t 'review B F3'`

Both runs completed with their runner's verdict and printed a `check` line. The first ran 3 failing assertions, the second strengthened F3 with an actual prior swap and ran 1 failing assertion. Their kept logs were read back with `akrogon log`. No full check set was rerun because current configured-check evidence exists and the focused failures establish the defects.

## Documentation and scope audit

Opened the changed behavior's runbook, the liveness halt subroutine, republish SKILL.md, the satellite-network README, the reference index and its skill-area entry point. Header, runbook resume order, liveness remedy and deployed verify remedy now name the live repair command as planned. F1/F2 contradict the runbook's actual-citation and remaining-eligibility claims. No AREA.md was changed or deleted. No lesson was removed. The shared placement extraction preserves existing republish check order and baseline semantics; rebalance's live drain exclusion remains covered by its final suite.

## Test-Change trailer judgments

All five changed test paths match `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Every commit changing an existing test file has its path trailer. Exact trailers in base..HEAD are listed below.

- `cc7d9f4aea`: the added criterion cases retain existing assertions except the deployed remedy, which criterion 7 explicitly replaces. New cases require no prior source. F1/F2 identify incorrect fixture/behavior claims within those additions.
- `3e559ba7d5`: the busy-arm fixture correction is supported by the retained red placement output (`check-republish-head-1794612629167-1001185.log`) and the existing mismatch-before-busy contract. It makes the intended busy branch reachable.
- `77f55009ba`: schema-valid hex and the `openCycleSite(...).site` read correct fixture/API mistakes without relaxing outcomes. The changed old snapshot-only/non-live expectation is justified by binding design Q8/C1 and brief criterion 3, not by the desire for green tests. The retained `check-swap-full-head-1794614098876-1695855.log` shows the expected non-live refusal before that correction. This change preserves recognition of snapshot-only deployment through the named refusal.

```text
cc7d9f4aea98ad6f6c3e4f1a3d8839b732ccf97b
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — new 'deployed-dilutor-swap live repair' describe: live citing repair + withdrawal-once/rerun, four placement arms, read-only refusal table (byte-identical ledger), already-withdrawn unbound drain, live pending drain/re-share/fixed/cadence rules, three drained-to-empty endings, deploy-acceptance inputs, receipt fields, doc source reads; fixture helpers seedLiveSite/seedPending/republish/runBound added; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts — new 'rebalance on a network with live entries' describe asserting a live site's open entry and tainted pending stay byte-identical through rebalance; republish/snapshot/ledger imports added; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts — new 'planRun on a live republish-and-swap ledger' describe asserting one dilutor_choice unit for the citing live site; planRun/opener/republish/snapshot/fit-hash imports and sha256 added; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — the deployed withdrawn-link halt test now expects the predeploy-dilutor-swap command text instead of 'publish cadence'; describe comment updated
Test-Change: .claude/hooks/tests/republish.test.ts — new deployedEntryPlacement tests covering append/add/open/new placement and check order on a hand-built ledger; update_cycles entry type widened for opened_at/gate_intent

c984a08cbadbb3cacd0e37d6795fb2f743c41bc6

c0230bf0907109030aa57b99f34456b693fbf961

3e559ba7d58f3e382c73a491f15358ce108b1268
Test-Change: .claude/hooks/tests/republish.test.ts — the MISMATCH-before-BUSY test's busy arm seeded deploy output 'f'*64 against snapshot DEPLOYED_HASH 'a'*64, so MISMATCH (correctly earlier in the check order) fired and BUSY was unreachable; deploy hash now matches the snapshot (DEPLOYED_HASH) so the busy arm is exercised; citing worker U1 report as the real observed failure

c672aef7ce4c23fb940b044b9f57b9fb5d83cba7

b74ca03822e58b94123c9b361569cf78a5d4378e

77f55009baafbf5a85d9a85ab6b33a8ccb5bf1d6
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — stale-fit refusal seeds 'f'.repeat(64) instead of 'x'.repeat(64) because loadDilutorEligibility validates the hex schema and raised ELIGIBILITY_INVALID before the fit check (worker U2 mismatch M1); deploy acceptance reads entry.site.baseline_revision/baseline_dist_tree_hash because openCycleSite returns {cycle_id, site} (worker U2 mismatch M2); criterion 7 rewritten: a snapshot-only deployed citer that is not live now asserts SATELLITE_REPUBLISH_REFUSED naming it with a byte-identical ledger, the design Q8/C1 contract that replaced the old not_covered expectation
```

## Operator actions and counts

None. `grants: []`, `retained: []`, and no required environment inputs. No live or paid operation was launched. Check logs and timings show local fixture/setup/check activity only, so covered-launch count lines are not applicable.

## Verdict

**fix** for F1, F2 and F3. No Nits. Request `check.repair` for slot B. Product worktree remains unchanged.


## check.repair — 2026-11-14

Starting head: `77f55009baafbf5a85d9a85ab6b33a8ccb5bf1d6`.
Repaired head: `3b762ce61f060b4d142409a8cd4068f10a387fb8`.
Read both initial reviews. A F1 duplicates B F1. B F2 and B F3 are the other blocking findings. A N1 remains a non-blocking observation and was not changed.

### F3 repaired

- Reproduction commit: `2c2e349a821a09e0a3b875d2ee795805ca8b8ca2`. Adds exactly one regression test, `a cadence idea drained to empty preserves a new repair group on the same live site`, to the existing swap suite. It uses a real republish-created entry, the cadence producer's pending shape and two real swap runs. The first swap exhausts and records the withdrawal. The second must drain the cadence idea, report it without re-sharing, and append the other repair group. No existing assertion, expectation or fixture was changed.
- Product fix commit: `3b762ce61f060b4d142409a8cd4068f10a387fb8`. The existing append restriction now ignores drained-empty records only when they are live cadence ideas without `slugs`. Those records remain in `unreplanned` with `cadence:true`. Grouped live and never-deployed behavior keep their current restriction.
- Red on the reviewed product head, before the fix: `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1794614754369-1937257.log`. The expected replacement URL was absent from the idea list. The test was committed before the product change.
- Green after the fix: `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1794614782082-1940238.log`. One test, 11 assertions, all pass. Both logs were read with `akrogon log`.
- The reproduction commit's final `Test-Change` trailer names the exact test file and cites F3's cadence producer plus permanent-withdrawal/exhaustion source. The fix commit touches only product code.

### Planned proof reruns

The shared opener and the swap test changed, so the affected criterion proofs and existing never-deployed/rebalance regressions were rerun on committed head `3b762ce61`. Commands retain the plan's runner and cases. The full swap suite includes the original planned `live pendings` and cadence-empty observations written by A, which pass on the repaired head. These independent planned observations, not just B's new reproduction, validate the repaired pending behavior. F1/F2 remain unresolved despite these existing suite greens.

| Command after `akrogon run-check --name <label> --` | Kept check line | Result |
| --- | --- | --- |
| `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | `check repair-b-swap: 0 implementation/check-repair-b-swap-1794614794616-1945918.log` | 41 pass |
| `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` | `check repair-b-rebalance: 0 implementation/check-repair-b-rebalance-1794614794265-1945916.log` | 25 pass |
| `bun test ./.claude/hooks/tests/republish.test.ts` | `check repair-b-republish: 0 implementation/check-repair-b-republish-1794614794514-1945929.log` | 17 pass |
| `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'` | `check repair-b-prep: 0 implementation/check-repair-b-prep-1794614794341-1945925.log` | 1 pass |
| `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check repair-b-verify-network: 0 implementation/check-repair-b-verify-network-1794614798172-1945921.log` | 185 pass |

All five logs were read back with `akrogon log`. Total: 269 pass, zero failures. All runs completed with their own runner verdict and a printed check line. Configured setup ran under `akrogon-install.lock` before dependency-using proofs. No dependency, lockfile, proof command, design or plan changed. No covered live/paid operation ran, and no new grant count applies. No full configured check or merge check ran in this check.fix handoff, as required by the repair workflow. Temporary commit-message files were removed by their temporary-directory cleanup. Product worktree is clean.

## Handed to A

- **F1 (A F1 and B F1):** exception: correction of an existing test fixture/expectation. Removing the live-only eligibility gate makes the current `liveFixture`'s site-2 body a citer, contradicting assertions that only site-1 cites the URL. Correct the intended non-citer body, retain a case for a live body citer absent from current fit, and repair the gate together. Existing swap runner/helpers suffice. No B product change for this finding.
- **F2 (B F2):** exception: correction of existing test expectations. The grouped-empty tests currently require a halt despite a valid eligible replacement and no choice. Reconcile them with criterion 4, repair empty grouped re-selection, and cover the real two-swap recovery sequence described above using existing swap runner/helpers. Preserve genuine exhausted/drained-list persistence and fixed-choice behavior. No B product change for this finding.

No operator actions are open. F3 is repaired; F1/F2 remain blocking. Move requested: `check.fix`, slot B, for A to finish the handed-off findings.


## Re-check after check.fix — 2026-11-14

Verdict: **fix**. Latest open finding: **F4** below.

Previous reviewed base: `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Previous reviewed head: `77f55009baafbf5a85d9a85ab6b33a8ccb5bf1d6`.
B's repair handoff head: `3b762ce61f060b4d142409a8cd4068f10a387fb8`.
Current reviewed head: `25c08d16b87ffd343af5828f1534ddf84cecf1c7`.

Scope: the repair commits after the previous reviewed head, with B's F3 commits already documented above and A's two new commits inspected in full against the handoff head. `git merge-base` confirms both prior heads are direct ancestors and the base remains `25067ae595`; there are no intervening main commits, rebase or conflict resolutions to review. The implementation report records no check.fix refresh, so the conditional range-diff requirement does not apply. Its original-head summary is stale; the current repair evidence was recovered from retained logs and timings and is recorded here. No product file was edited or committed during this re-check.

### Earlier findings

- **F1 resolved:** live and never-deployed pages now share the body-link citing scan. A corrected the intended non-citer's body and added a separate live body-citer/current-fit-mismatch regression. The missing-row refusal remains before withdrawal. The new case fails before the product repair and passes afterward.
- **F2 reselection resolved:** grouped live pendings without a valid recorded choice now re-enter the selector even when subtraction empties their stored list. The producer-made two-swap/widened-fit case fails before the repair and selects NEW_C afterward. The no-replacement branch introduces F4, so the overall pending contract is not yet complete.
- **F3 preserved:** the combined empty-cadence/new-group test and existing cadence, fixed-choice and live-pending cases all pass in A's current full swap run.

### F4 (Fix) — Exhausted mutable live pendings halt before persisting their drained lists

Locations: `dilutor-opener.ts:703` now admits an empty grouped live pending into selection; `predeploy-dilutor-swap.ts:221–239` halts on its exhaustion before `recordSwapIdeas` can persist the drain. The changed test at `test/predeploy-dilutor-swap.test.ts:2004` explicitly expects the still-withdrawn stored candidate `[W4]`.

Source: an operator runs the real swap on a live citing site, creating a grouped pending whose sole offered candidate is A. A later swap withdraws A. No valid choice file exists, and current fit offers no other candidate. This requires no unusual ledger editing: both the idea and withdrawals in the review reproduction are produced by real swap main calls on the existing live fixture.

Consequence today: the second command returns `PREDEPLOY_NO_CANDIDATES` with A recorded permanently withdrawn, but the pending's persisted `candidate_urls` still contains A. Other drained lists also cannot land through this path. Brief criterion 3 explicitly requires: "The drained-to-empty halt of criterion 4 leaves the withdrawal and the persisted drained lists." Criterion 4 names the grouped idea drained to no candidate, and design C2 distinguishes fresh-group exhaustion (withdrawal only) from the drained-to-empty halt (withdrawal plus persisted drains). This repair routes the latter through the former's pre-write halt.

Introduced by the repair: before `25c08d16`, an empty grouped live pending entered `fixed`, proceeded to the drain write, and halted afterward with its empty list persisted. Removing that bypass correctly restores selection when alternatives exist, but exposes the unchanged pre-write exhaustion path when they do not. The collector change must preserve both outcomes.

Concrete current-head trace:

1. Fit for site-1/page-a and page-d is `[OLD_URL, NEW_A]`. All three sites are live with matching snapshots. Real swap `OLD_URL` succeeds and creates the grouped pending with `[NEW_A]`.
2. Real swap `NEW_A` records its withdrawal and returns `PREDEPLOY_NO_CANDIDATES` for the original group.
3. Read-back still shows `candidate_urls:["https://new.example/a"]`, whereas criterion 3 requires `[]`. Both withdrawals exist. The boundary assertion fails.

Kept evidence: `check recheck-b-drain-persistence: 1 implementation/check-recheck-b-drain-persistence-1794615358894-2273818.log`, read back with `akrogon log`. One failing test, five assertions, runner completed normally. Command: `akrogon run-check --name recheck-b-drain-persistence -- bun test <TMPDIR>/deployed-swap-recheck-*/drain-persistence.test.ts -t 'review B F4'`. The temporary copy adds only the described real two-swap case and resolves imports/WORKTREE to this worktree. Configured setup ran under the install lock first. Test fixture cleanup ran after failure; the copied suite was removed after inspection.

Required repair: persist the drain for exhausted existing grouped live pendings before their halt, while keeping F2's reselection when alternatives exist and the withdrawal-only outcome for a newly planned exhausted group. Correct the new `[W4]` expectation against brief criterion 3 and retain a producer-made no-choice/no-replacement persistence case. Plan D13's pre-write interpretation cannot override the locked brief's explicit persisted-drain result. The separate fixed-choice-empty test does not cover this no-choice branch.

This is a defect introduced by the repair, not a new review of unrelated behavior. The focused red is directly caused by that change, so the unrelated-base-red retry rule does not apply.

### Verification audit

Read the following current repair logs with `akrogon log` and matched their completed results to `issues/timings.jsonl`:

| Evidence | Result |
| --- | --- |
| `implementation/check-fix-a-f12-red2-1794615108975-2169528.log` | Three named cases fail on the product code before A's fix |
| `implementation/check-fix-a-f12-green-1794615136573-2182401.log` | The same three cases pass after A's fix |
| `implementation/check-fix-a-swap-1794615139666-2183580.log` | 43 pass, including F1/F2/F3 and fixed/cadence observations |
| `implementation/check-fix-a-rebalance-1794615142344-2185455.log` | 25 pass |
| `implementation/check-fix-a-republish-1794615143176-2185881.log` | 17 pass |
| `implementation/check-fix-a-prep-1794615143862-2186491.log` | 1 pass |
| `implementation/check-fix-a-verify-1794615150269-2187452.log` | 185 pass |
| `implementation/check-fix-a-typecheck-1794615158216-2192191.log` | Completed exit 0 |
| `implementation/check-cheap-1794615188768-2196036.log` | Configured verify check completed exit 0 after current head was committed |

The first ad-hoc `fix-a-f12-red` run matched zero tests and proves no behavior; `red2` supplies the actual fail-before evidence. It does not replace or filter any planned proof. The full planned swap/rebalance/republish/verify commands and the planned planRun filter all ran. There are 271 passing suite cases, but the modified exhaustion assertion encodes F4 instead of the required result.

Freshness: latest test-file write was 00:11:37 UTC, product writes were 00:12:00 and 00:12:03, focused green was 00:12:16, and whole suites ran afterward. A's product commit at 00:12:32 precedes current-head typecheck and configured verify. No newer file change invalidates those observations. No blanket rerun was needed; only F4's specific concern required a new boundary proof.

### Repair Test-Change audit

All repair test edits touch the existing swap test path matched by `src/test-files.ts`. B's reproduction trailer was judged above. A's exact new trailer is below. Its F1 fixture correction is justified by the brief's actual-citation/non-citer distinction, and its new positive-reselection case is appropriate. The part changing the exhausted pending to retain the withdrawn candidate is rejected under F4: citing criterion 4 does not justify contradicting criterion 3's persisted-drain result. No past regression test was deleted and no runner configuration changed.

```text
25c08d16b87ffd343af5828f1534ddf84cecf1c7

f90ec01470c55150f1240c2fa3083b695405b0ca
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — liveFixture overwrites site-2's page-b with a non-citing body (review B F1: seed body made it a body citer whose row lacks the URL); new test keeps a live body citer absent from its refreshed fit row covered (site-3 page-c); drained-empty grouped-live pending test rewritten to true selector exhaustion (row offers only the withdrawn URL, halt names site/replace/pages, ledger keeps the stored list) reconciling criterion 4 with review B F2; new test covers B's two-swap recovery (group pending, fit refresh widens row, withdrawal drains it, selector re-selects NEW_C)
```

Re-opened the runbook's swap and verify paragraphs against this repair. F1 and successful F2 recovery now follow the documented behavior; F4 still violates the persisted-withdrawal/drain contract. No AREA.md, documentation path, lesson, dependency or lockfile changed in the repair.

No new Nits or operator actions. No live or paid operation launched; `grants: []`, so no covered-launch count applies. Latest verdict: **fix**, requesting `check.repair` for F4 only. Earlier F1/F2/F3 findings are superseded by the status entries in this re-check.


## check.repair, F4 disposition — 2026-11-14

Head unchanged: `25c08d16b87ffd343af5828f1534ddf84cecf1c7`.
Read the latest re-check entry and its only open Fix, F4. F1/F2/F3 remain resolved as recorded there.

F4 requires correcting the existing test's `candidate_urls === [W4]` expectation at `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts:2004`. The check-issue check.repair rule excludes "any correction of a test expectation" from B's repairs. Accordingly, the complete F4 product-and-expectation repair is handed to A; there is no independent B Fix to implement in this pass. No code, tests, plan or design changed, and no commit was made.

Earlier repair's miss: F2 restored mutable grouped ideas' admission into selection, but the caller still routes every exhaustion through its pre-write halt. That conflates a newly planned exhausted group with an existing pending that must persist its drained list under brief criterion 3. A's rewritten exhaustion test then encoded the retained withdrawn candidate instead of the locked outcome.

Instance search: the swap has the pre-write selector-exhaustion halt and the post-write unreplanned halt. The sibling rebalance CLI has the same pair, while `recordSwapIdeas` already calls the shared `drainPendingIdeaUrls` inside its locked write. Existing drain machinery and fixture helpers are present. This finding concerns the swap's live grouped pending path; preserve the brief's unchanged never-deployed/rebalance behavior rather than widening that sibling's scope.

Reused current-head evidence, read again with `akrogon log`: `check recheck-b-drain-persistence: 1 implementation/check-recheck-b-drain-persistence-1794615358894-2273818.log`. The real first swap creates `[NEW_A]`; the second withdraws NEW_A and halts while the ledger still holds `[NEW_A]`, contrary to criterion 3's required `[]`. The product head and reproduction inputs are unchanged, so no duplicate proof or full check run was needed.

### Handed to A

- **F4:** exception: correction of an existing test expectation. Repair drain persistence before the exhausted existing live grouped pending's halt, correct the current `[W4]` expectation to the brief criterion-3 drained result, and add the producer-made no-choice/no-replacement two-swap case using the existing `liveFixture`, `runOpener`, ledger read-back and temporary-root cleanup. Keep successful F2 re-selection, F3's non-blocking cadence handling, and the fresh exhausted group's withdrawal-only result. Reconcile plan D13's contrary pre-write interpretation with the locked criterion without changing the brief or design.

No operator actions, live/paid launches, temporary files or new Nits. No runnable B repair remains under this pass's exception rule. Worktree is clean. Move requested: `check.fix` for A to repair F4.


## Re-check of F4 repair — 2026-11-14

Verdict: **fix**. Latest open finding: **F5**.

Base remains `25067ae595254ea1b3bd5c7bddaf7d204270800c`.
Previous reviewed/handoff head: `25c08d16b87ffd343af5828f1534ddf84cecf1c7`.
Current reviewed head: `e3e7eb571ae487cd0a3b8bb2f0cac9ff6e16b8e3`.

Reviewed only A's F4 repair: test commit `eadc2b9522` and product commit `e3e7eb571a`. The previous head is still a direct ancestor and the base is unchanged. No check.fix refresh or conflict resolution is recorded or present, so no range-diff is required. The implementation report remains the original implementation summary; current proof evidence is recorded here from retained logs and timings. No product edits or commits during this review.

### Earlier findings

F1/F2/F3 remain resolved. F4's original single-empty-pending case now persists its drain and halts naming the idea, and the producer-made two-swap case is committed and green. The updated fixture expectation correctly follows brief criterion 3. The new path nevertheless violates the shared selector's result contract when another pending can take a candidate, causing F5.

### F5 (Fix) — Partial exhaustion is treated as a successful candidate selection

Locations: `predeploy-dilutor-swap.ts:243–253` now bypasses the exhaustion halt when a live pending is exhausted, then `:274–284` reads `byIndex` for every other idea. `dilutor-opener.ts:523–569` populates `byIndex` only when `picks.size === ideas.length`; **any exhaustion leaves all candidate lists absent**, including lists for ideas with a partial matching pick.

Source: an operator uses the real swap twice on a live network to create grouped pending ideas on two sites. Site-1's pending has `[NEW_A]`, and site-2's pending has `[NEW_B]`. Withdrawing NEW_A exhausts site-1's group while site-2 still has the healthy NEW_B option. This is the normal accumulated-pending state created by successive repairs, not a hand-built ledger entry.

Trace and consequence: selection reports the exhausted site-1 group with an empty `byIndex`. The new code skips that group's index but builds a site-2 rewrite with `candidate_urls: undefined`. Taint causes the write path to run; `recordSwapIdeas` drains site-1 in memory, then `setIdeaCandidates` reads `urls.length` on that undefined site-2 list and throws. The locked write is vetoed, so site-1 still persists `[NEW_A]` after NEW_A is recorded withdrawn. The operator receives `undefined is not an object (evaluating 'urls.length')` instead of the required `PREDEPLOY_NO_CANDIDATES` outcome. Brief criteria 3 and 4's persisted-drain and pending-reconciliation result fail.

The same incomplete-result assumption reaches `needsSwapWrite` when there is no new taint: it dereferences `selected.get(index)` for mutable ideas. A retry after an already-persisted empty list, or a current-fit exhaustion without a withdrawn stored candidate, must also retain a deliberate exhaustion result rather than consume an absent successful-selection map. This second route is a code trace of the same defect, not a separate finding.

Newly introduced by this repair: the preceding head always halted before these successful-selection consumers whenever selection exhausted. The repair changes that control flow without changing the selector's all-or-nothing result guarantee. F4 required reaching the drain, not treating a failed selection as successful.

Concrete current-head proof:

1. Start from the existing live fixture. Site-1's two pages cite OLD_URL with fit `[OLD_URL, NEW_A]`. Site-2/page-b cites OLD2_URL with fit `[OLD2_URL, NEW_B]`.
2. Real swap OLD_URL creates site-1's grouped pending `[NEW_A]`. Real swap OLD2_URL adds site-2's grouped pending `[NEW_B]`. Both return 0.
3. Real swap NEW_A returns 1 with `undefined is not an object (evaluating 'urls.length')`. Read-back shows both withdrawals plus NEW_A, but site-1's pending still contains NEW_A and site-2 still contains NEW_B. The assertion requiring the named halt fails.

Evidence: `check recheck-b-mixed-pending: 1 implementation/check-recheck-b-mixed-pending-1794615811653-2521002.log`, read back with `akrogon log`. The runner completed normally: one failing boundary test, five assertions. The proof copied the current swap suite under TMPDIR, added only this case, and resolved imports/WORKTREE to this reviewed worktree. No product mocks or hand-built cycle/pending were used. Configured setup ran under the install lock before the proof. Fixture cleanup ran after failure, and the copied suite was removed after inspection.

Required repair: honor the selector's all-or-nothing result. On an exhaustion route that needs to persist drains, do not run normal successful-selection comparisons, rewrites or appends from absent lists. Preserve the healthy pending, persist required drains, and emit the deliberate named exhaustion halt, including on repeat runs. Keep fresh-group-only exhaustion and never-deployed/rebalance behavior unchanged. This needs a product fix and a new mixed-pending regression, not a correction to an existing test expectation.

The focused red is directly caused by the repair, so the unrelated-base-red retry rule does not apply. No missing runner, fixture or other leaf dependency is involved.

### Retained verification evidence

All logs below were read with `akrogon log` and matched to completed timings:

| Evidence | Result |
| --- | --- |
| `implementation/check-fix-a-f4-red-1794615644703-2370549.log` | Two F4 cases fail with pre-repair behavior |
| `implementation/check-fix-a-swap2-1794615650933-2373455.log` | 44 pass, including F1–F4 single-pending and prior cadence/group observations |
| `implementation/check-fix-a-rebalance2-1794615658842-2385412.log` | 25 pass |
| `implementation/check-fix-a-republish2-1794615676657-2400212.log` | 17 pass |
| `implementation/check-fix-a-prep2-1794615677794-2401019.log` | 1 pass |
| `implementation/check-fix-a-verify2-1794615668120-2386925.log` | 185 pass |
| `implementation/check-fix-a-typecheck2-1794615674030-2395135.log` | Completed exit 0 |
| `implementation/check-cheap-1794615721425-2402649.log` | Configured verify check completed exit 0 on the committed repair |

The suite runs total 272 passing cases. They retain the plan's whole swap/rebalance/republish/verify commands and planRun filter. The earlier focused `fix-a-f4-green` ran before the final product-file restoration at 00:20:44 UTC, so the subsequent whole swap suite, which ran after that restoration, is the current passing evidence. The test file was last written at 00:20:36; full swap ran at 00:20:50, other relevant suites followed, and configured verify finished at 00:22:01. No new test/helper/input modification invalidates those full-suite runs. F5 is the uncovered combined case, not a claim that these runs failed.

### Test-Change and scope audit

A's only changed test path matches `src/test-files.ts`. Its expectation correction is justified directly by brief criterion 3 and F4's retained real two-swap trace. No existing test was deleted, skipped or disabled. The new producer-made case is appropriate. Exact repair trailer:

```text
e3e7eb571ae487cd0a3b8bb2f0cac9ff6e16b8e3

eadc2b9522122bef510bd67ab3e55835e322ffb5
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts — grouped-live drained-empty exhaustion test corrected to criterion 3's persisted drain ([] persisted, halt names site/idea) instead of the pre-write stored list (review B F4, Test-Change exception for expectation correction); new producer-made case: real swap creates grouped pending [NEW_A], real second swap withdraws NEW_A and must persist [] before PREDEPLOY_NO_CANDIDATES
```

Re-opened the runbook's swap/verify paragraphs. This repair changes no documented contract, AREA.md, index pointer, dependency, lockfile or lesson. The intended persisted-drain behavior is already required by the brief. The shared selector contract above was inspected at its actual implementation rather than inferred from the caller's non-null assertion.

No new Nits or operator actions. No live or paid launch; no covered-launch count applies. Worktree remains unchanged. Verdict **fix**, requesting `check.repair` for **F5 only**. F1–F4's earlier standalone findings are superseded by the status in this re-check; the mixed-pending failure is the remaining blocker.


## check.repair, F5 — 2026-11-14

Starting head: `e3e7eb571ae487cd0a3b8bb2f0cac9ff6e16b8e3`.
Repaired head: `8b146a2fe164d6fe7d74a53faaa329364a6afec7`.
Latest review contained F5 only. It is repaired in this pass; F1–F4 remain covered by the existing planned observations. No test expectation needed correction and no item is handed to A.

### Root cause and search

The previous F4 repair let exhausted live pendings reach the normal success path and skipped only exhausted indexes. It assumed the selector retained candidate lists for partially matched ideas. In fact the selector returns no `byIndex` entries unless every idea is matched. Thus neither the subsequent comparison nor the rewrite/append loop was allowed to run after exhaustion.

Searched all `selectSwapCandidates`, `needsSwapWrite` and `byIndex.get` call sites in the content scripts. Only swap and rebalance consume selection lists; rebalance still halts on every exhaustion before those consumers. `singleBlockers` reads exhaustion diagnostics, not candidate lists. The shared selector and its result guarantee remain unchanged. The repair restores the exhaustion halt ahead of both swap success-path consumers, eliminating both the mixed-pending crash and retry/no-new-taint crash at their common entry.

### Commits and fail-before/pass-after

- Reproduction commit: `9cf434c8381ddf657a86448a26f9f3132a303f0b`. Adds one boundary test to the existing swap suite. Two real swaps produce live pending lists `[NEW_A]` and `[NEW_B]`; a third withdraws NEW_A, must persist its empty list while preserving the entire healthy site entry, and a fourth repeats the named halt with byte-identical ledger content. No existing assertion or fixture changed. The final `Test-Change` trailer names the existing test path and F5's real successive-swap source.
- Product fix commit: `8b146a2fe164d6fe7d74a53faaa329364a6afec7`. Every failed selection now halts before `needsSwapWrite`, rewrites or appends. When an existing live pending exhausts, its failure branch uses the existing `drainPendingIdeaUrls` and `updateOpenSite` helpers under `updateNetworkLedger` to persist scoped pending drains first. Live citer placement checks rerun against the locked ledger using the captured snapshots. No rows or ideas are added and no healthy pending is re-shared from an incomplete result. Normal successful planning still uses the selector's complete lists. Fresh-only and never-deployed-only exhaustion retain their prior pre-write behavior.
- Red: `check repair-b-f5-red: 1 implementation/check-repair-b-f5-red-1794616060834-2641841.log`. Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'an exhausted live group drains beside'`. The named-halt assertion fails on the original `urls.length` crash before the product fix. The test was committed separately before the fix.
- Green: `check repair-b-f5-green: 0 implementation/check-repair-b-f5-green-1794616129044-2648642.log`. Same command and cases after the fix, one pass and ten assertions. Both outputs were read back with `akrogon log`. The red is caused directly by F5, so no unrelated-base-red retry applies.

### Planned proof reruns

The swap main and swap test changed. All affected planned criterion proofs were rerun on committed head `8b146a2fe`; unchanged cases were retained. In particular, A's original F4 producer-made persisted-drain case, the empty fixed-choice case, live pending rules and cadence cases all pass in the full swap suite. Those planned proofs were not written by B, independently validating the repaired drain behavior.

| Command after `akrogon run-check --name <label> --` | Kept check line | Result |
| --- | --- | --- |
| `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` | `check repair-b-f5-swap: 0 implementation/check-repair-b-f5-swap-1794616159244-2654953.log` | 45 pass |
| `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` | `check repair-b-f5-rebalance: 0 implementation/check-repair-b-f5-rebalance-1794616158923-2654950.log` | 25 pass |
| `bun test ./.claude/hooks/tests/republish.test.ts` | `check repair-b-f5-republish: 0 implementation/check-repair-b-f5-republish-1794616159159-2654951.log` | 17 pass |
| `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'` | `check repair-b-f5-prep: 0 implementation/check-repair-b-f5-prep-1794616159007-2654954.log` | 1 pass |
| `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check repair-b-f5-verify-network: 0 implementation/check-repair-b-f5-verify-network-1794616162381-2654952.log` | 185 pass |

Total: 273 pass, zero failures. Every log was read back with `akrogon log`; every run completed normally and printed its check line. Configured setup ran under the install lock before dependency-using proofs. The regression's fixture cleanup uses the existing suite cleanup, and temporary commit messages were removed. No proof command, dependency, lockfile, plan, design or documentation changed. No live or paid operation was launched; no covered-launch count applies. No Nits, operator actions or handoff items remain. `akrogon verify` completed exit 0: `verify leaf 8b146a2fe164d6fe7d74a53faaa329364a6afec7: green`. Configured check output: `implementation/check-cheap-1794616214396-2662679.log`, read back with `akrogon log`. No merge_checks command ran. All Fixes F1–F5 are resolved; no handed-off item or operator action remains. Move requested: `merge`, slot B.
