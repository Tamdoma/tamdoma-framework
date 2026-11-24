# Slot B review

- Date: 2026-11-23
- Phase: `check.review`
- Base: `86cbc37b12c6714c865d8aa663796af80da688dd`
- Reviewed head: `7de3143e21bc580531357080ab65c73034df83ec`
- Verdict: `fix`

## Fixes

### F1. A passing review reports its active batch sanction as unused

An operator can sanction the only outstanding assembly cause. `finished-site-review.md:141-146` then gives the review a `pass` verdict, while the parent epilogue at `test-verify/SKILL.md:282-283` says to send only unsanctioned findings on fail and the rendered-review exception explicitly retains operator entries on pass. Even when the caller supplies the sanctioned batch finding on pass, `gate-repairs.ts:184-196` drops it before the sanction scan at lines 415-425. The real CLI, using the committed recording's product first-screen finding in the new shape and an active workspace register, returned `UNUSED_SANCTION:verify/finished-site-review:product-action-below-fold` with no WARN. This violates C3 and D4. Make the render epilogue deliver all rendered-review entries for sanction evaluation and evaluate them before pass mapping discards batch entries. Check the sanctioned-only pass case with a batch entry and no operator entry.

Evidence: `implementation/check-review-b-sanctioned-batch-pass-1795429665925-1960460.log`.

### F2. The operator decision undercounts mixed-binding causes

`finished-site-review.md:167-169` explicitly allows a cause to span a bound page and an unbound finalize status page. A shared surface defect on `/` and `/404.html` follows this path. `gate-repairs.ts:428-440` counts the routes in operator dispositions only. The real emit probe printed `OPERATOR_DECISION:wrong-brand-surface:1 pages` for the two-route cause, although sanctioning it would cover both pages. C3 and D4 require the union of routes across the cause. Use all entries of an open operator cause for the count and keep the dispositions per bound unit. Prove both mixed binding and the per-unit case with more than one disposition for the same cause and overlapping routes. The current C3 test at `gate-repairs-adapter.test.ts:1538-1555` uses just one unsanctioned disposition.

Evidence: `implementation/check-review-b-mixed-cause-count-1795429781677-2335000.log`. The probe used the assembly and finalize binding shapes from the committed review recording with a shared cause assigned for the test.

### F3. The next review loses prior cause IDs and can carry obsolete routes

`finished-site-review.md:102` builds the cause list from carried `prior_findings` and `prior_review`. In `site-capture.ts:1259-1279,1298-1313`, `prior_review` contains only route, result and judgments, and findings are exposed only when the render key matches. A rebuild that changes the sole page carrying an unsanctioned cause sends the reviewer no prior ID for it, even if the same defect remains. The other direction also breaks: when a previous cause spans two pages and the repair changes only one, the carried page's `prior_findings` still contains both old routes. Steps 1 and 3 (`finished-site-review.md:71,135`) tell the reviewer to include that finding verbatim, so the fixed or now unlooked route can be sent to repair again. Several carried routes can carry the same full record. C4 and design Q1/Q3 require the full previous cause list and one finding per cause with the current route list. Read the cause IDs from the full prior bound review and distinguish carried route membership from the prior record's full route list when combining it with fresh judgments. The current keyword test passes with the missing prior IDs and the stale-route instruction.

### F4. The C2 proof allows duplicate repair units

`finished-site-review.test.ts:424-439` checks a `Set` of staged IDs and the items on each unit. A duplicate handoff unit with the same ID and merged items passes both assertions. C2 requires exactly two units, with exactly one staged unit for the two causes on the same unit. The removed replayer asserted the staged count against the distinct source count, which is independent of the legacy finding shape. Restore that guarantee in the current proof and show its deliberate break. The planning log already had this case green before implementation.

### F5. The C3 proof-command replacement skips the original cases

The design explicitly includes `bun run test:sanctions-register`. The recorded old run reaches `PAGE_MAP_MISSING` in the composition coverage fixture. `sanctions-register/scripts/verify-fixtures.js:96-125` runs matched-entry downgrade and authority/justification reporting, the no-register composition violation, and malformed-register failure through `verify-composition-coverage.js`. The replacement adapter tests run a different consumer and the register CLI. Shared library paths do not preserve those cases or their deliberate-break evidence. The replacement fails the plan.synthesis equivalence guard. A owns the proof-command correction and evidence for those cases.

Evidence: `implementation/check-plan-red-sanctions-1795428555344-2387172.log`, plan C3, and the implementation report C3.

### F6. The judgment table and runtime list lack an agreement check

`finished-site-review.md:79-90` tells the writer to use the table's names. `review-judgments.ts` separately defines the values accepted by `gate-repairs.ts:142`. A framework leaf extending the checklist through the documented path can add a name to the table and leave the runtime list unchanged. A review following the table then fails at emit, yielding no repair receipt. C1/C4 and standing design's shared-rule clause require an agreement test when a second copy is kept. The current doc test asserts three substrings and does not read `REVIEW_JUDGMENTS`. Compare the table's literal judgment IDs against the export.

## Verification

- Read the current-head implementation logs after the last change to the tests. Adapter 49/49 in `implementation/check-final-adapter-1795429490076-1573936.log`, finished review 25/25 in `implementation/check-final-fsr-1795429490779-1585478.log`, and dispositions 2/2 in `implementation/check-final-dispositions-1795429491435-1587110.log`. The commands match the planned Bun file runs. No runner-config or filter change.
- Configured cheap check green on the reviewed head, receipt `90067cbe-d1c5-4636-9163-27d1f571f4c8` and `implementation/check-cheap-1795429518427-1592835.log`. `git diff --check` passed.
- Read the live subroutine, parent verification epilogue, register schema/loader, render coverage page-unit derivation, repair lane and gate reader. Their cited repo files exist. No `AREA.md` changes. C4's model choices stay unproven by design. No grants, paid launches or matching budget rows.

## Test-Change trailers

The installed `src/test-files.ts` rule matches all three edited test paths. The trailers in `origin/main..HEAD` are below.

- `c3efc50c09` `.claude/hooks/tests/finished-site-review.test.ts` — `replay assertions depending on the old per-route findings shape deleted as outdated expectations; criterion-4 doc cases and a hand-written cause fan-out case added`. D10 supports retiring the legacy per-route expectations. The exact count assertion remains material under C2 (F4).
- `c3efc50c09` `.claude/skills/test-verify/test/operator-dispositions.test.ts` — `fixture gains cause/routes with the per-cause token`. C1 and D7 support the fixture/token changes. The pass and mixed-fail tests still exercise operator disposition handling.
- `8d414afbd6` `.claude/hooks/tests/gate-repairs-adapter.test.ts` — `rendered_review fixtures gain cause/judgment/routes under the new emit contract; new refusal, sanctions and malformed-register cases prove criteria 1 and 3`. C1 supports the fixture updates. C3's current coverage gaps are F1, F2 and F5.
- `8d414afbd6` `.claude/skills/test-verify/test/operator-dispositions.test.ts` — `fixture gains cause/routes and the site-review:<cause> token per the new rendered_review entry contract`. Same C1/D7 source as the earlier trailer.
- `8d414afbd6` `.claude/hooks/tests/finished-site-review.test.ts` — `replay assertions on the old per-route findings shape deleted as outdated (re-record leaf re-records); doc-statement and cause fan-out cases prove criteria 2 and 4`. Same D10 source as the earlier trailer, with F3, F4 and F6 remaining.
- `7de3143e21` `.claude/hooks/tests/gate-repairs-adapter.test.ts` — `fixture gains the new rendered_review contract fields required by criterion 1's emit validation`. C1 requires the new fields for the generic render fixture. The existing exact-envelope assertions still run.


## 2026-11-23 check.repair

Repair input `7de3143e21`. Slot A recorded no Fixes on that head. Repaired head `411a068451`.

- F1 repaired in `ad6221572a` with reproduction `372f1ad37b`. The adapter reported `UNUSED_SANCTION` on a passing batch-only finding before the fix and emitted the single `WARN` after it. The gate epilogue now supplies sanctioned entries on both verdicts. Readback: `implementation/check-repair-b-f1-red-1795429961759-2997418.log` (1), `implementation/check-repair-b-f1-green-1795430001209-3146727.log` (0).
- F2 repaired in `ff5f363a36` with reproduction `04942da92d`. The adapter reported three pages for a four-route cause before the fix. It now reports four distinct pages and preserves both operator dispositions and the batch entry. Readback: `implementation/check-repair-b-f2-red-1795430029749-3268015.log` (1), `implementation/check-repair-b-f2-green-1795430085285-3537281.log` (0).
- F3 repaired in `411a068451`. Step 3 previously read IDs from carried route records and told the reviewer to preserve entire carried findings verbatim. The instructions now read all IDs from the full previous bound review before capture, using the existing lookup, and contribute each carried route's own URL and finding details. For a prior cause on A and B, a fresh A that clears the defect and a carried B keep the existing ID with only B in `routes[]`. This is an instruction repair under C4. No model judgment was replayed.
- On `411a068451`, reran the planned adapter proof for C1/C3 (51/51, also F2 green above) and finished-site-review proof for C2/C4 (25/25, `implementation/check-repair-b-final-fsr-1795430081270-3537279.log`). Operator-disposition replay passed 2/2 (`implementation/check-repair-b-final-dispositions-1795430081270-3537278.log`). Hook typecheck also passed (`implementation/check-repair-b-typecheck-1795430089117-3537280.log`). These runs preserve the original tests and the C2/C3/C4 proof findings below still need A.

## Handed to A

- F4 — C2 test expectation correction. The existing Bun finished-site-review CLI test needs an exact count of staged repair units and a deliberate break showing duplicate identical units fail.
- F5 — C3 proof-command correction. Use the existing sanctions-register fixture runner and preserve its composition-verifier cases and deliberate-break evidence under the equivalence guard.
- F6 — C1/C4 missing agreement case. The existing Bun finished-site-review suite can compare literal table IDs with the runtime `REVIEW_JUDGMENTS` export.

## 2026-11-23 check.review after check.fix

- Prior reviewed base/head `86cbc37b12..7de3143e21`. Reviewed base/head after refresh `18669087e4cd9584dfc806c4bdaf71961fb9d861..c8275085f59e3adc49c7ed43d775f19515edc0fc`.
- Ran both `git range-diff 86cbc37b12..7de3143e21 18669087e4..c8275085f5` and a comparison through B's prior repair head `411a068451`. Every earlier patch matched unchanged, including the five B repair commits. Slot A added `51a78fbeee` and `c8275085f5`. No conflict-resolution changes to review.
- F1–F3 remain closed. The rebased adapter run still passes the sanctioned-only and mixed-route regressions. The carry instructions and their capture lookup are patch-equivalent to B's documented repair.
- F4 is closed. The staged unit count is checked alongside IDs and items. An independent deliberate break duplicated an identical unit at handoff serialization after the partition check, and the new assertion failed with expected 2, received 3.
- F5 is closed. `51a78fbeee` adds the route and page map to the existing in-process fixture builder. It preserves the three case bodies and their assertions. The original `bun run test:sanctions-register` now runs the same composition-verifier cases successfully, superseding the proposed command substitution. No verifier or runner configuration changed.
- F6 is closed. The agreement test compares the doc's literal judgment IDs with the runtime export. An independent deliberate break added one runtime ID absent from the table and the agreement assertion failed.
- The independent F4/F6 breaks ran in a disposable copy, left the branch untouched, and failed on their respective assertions (exit 1, `implementation/check-recheck-b-deliberate-break-1795430418328-368674.log`).
- Confirmed current-head proofs with `akrogon log`. Adapter 51/51 (`implementation/check-checkfix-adapter-1795430254932-4122007.log`), finished-site review 26/26 (`implementation/check-checkfix-fsr-1795430244204-4086853.log`), operator dispositions 2/2 (`implementation/check-checkfix-dispositions-1795430256557-4161807.log`), and original sanctions fixture command passed (`implementation/check-checkfix-sanctions-1795430248457-4110603.log`). Configured cheap check green on the reviewed head, receipt `3a9c0803-7e83-4076-9b74-437e3cac21c2`. `git diff --check` passed. No grants, paid runs or matching budget reservations.
- Slot A's repair changes test code and fixture setup. The finished-site review and sanctions schema remain the applicable docs. No `AREA.md` change.
- The added `Test-Change:` trailer in `c8275085f5` names `.claude/hooks/tests/finished-site-review.test.ts` and cites F4/C2 for the count and F6/C1/C4 for agreement. Both sources match the changes. The sanctions fixture runner path is outside the installed `src/test-files.ts` rule. The earlier trailers listed above are patch-equivalent through the refresh.

Verdict `ready`. All six findings closed. No new findings.

## 2026-11-23 check.repair after red merge

- Rejected run `3c3ec2d9-7bf2-456f-95b8-bae8488df466`, base `18669087e4cd9584dfc806c4bdaf71961fb9d861` from its verify receipt, top `c8275085f59e3adc49c7ed43d775f19515edc0fc`. No separate refusal text or base verdict in the exit. The run's `bun run framework:verify` command exited 1. Read back `implementation/check-verify-1795430921089-464468.log`. The five failures all came from the hook selftests and trace to leaf changes.
- Reproducing command on the rejected head: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/walk-gates-carry-phase.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` through `akrogon run-check`. Exit 1 reproduced the same five failures in `implementation/check-repair-b-merge-red-repro-1795431002807-2489139.log`. No full merge suite rerun by the seat.
- F7. Three walk-gate tests share `.claude/hooks/tests/fixtures/walk-gates/findings-render-fail.json` and all hit `gate-repairs: finding[0] missing cause` on real emit. C1 also requires routes and an exported judgment value. Both records lack cause and routes, and the contact record's `empty-box` is outside the exported list. The prior generic adapter correction covered its own fixtures and missed this separate integration. Searched for other JSON fixtures with `kind: rendered_review`; the remaining instances are the historical finished-site review recording, whose old-shape failure artifact is not replayed through emit under D10. The walk-gate fixture is hand-written and its expected pass at emit needs a C1 fixture correction.
- F8. Both receipt replay tests failed with `epilogue-changed`. B's earlier F1 documentation placed a render-only selection rule inside the shared epilogue bound by hash. The recorded receipt runs `content-writing-verify`, whose shared procedure and inputs this leaf does not change. `f0d09c0c8` puts the explicit rendered-review override in Step 4 before the shared section. The shared section matches the merge base byte for byte and its hash matches the existing drift declaration. The receipt, its sidecar and drift checker are unchanged.
- F8 proof on `f0d09c0c8545fc73cd42056436c741436b47b3f2`: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` passed both replays and the drift rejection assertion, with the same one historical-source-object skip as the failed run. Exit 0 in `implementation/check-repair-b-merge-receipt-green-1795431032470-2597221.log`.
- Kept green on the repaired head: adapter 51/51 (`implementation/check-repair-b-merge-adapter-1795431036156-2597219.log`), finished-site review 26/26 (`implementation/check-repair-b-merge-fsr-1795431031663-2597228.log`), dispositions 2/2 (`implementation/check-repair-b-merge-dispositions-1795431031663-2597224.log`). The original sanctions fixture proof has no input changed by this documentation repair. `git diff --check` passed.

## Handed to A

- F7 — Existing test fixture correction under C1/C2. Update the two hand-written entries in `.claude/hooks/tests/fixtures/walk-gates/findings-render-fail.json` with current cause IDs, bound routes and matching items. Replace `empty-box` with an allowed judgment that fits the fixture's contact-form defect. Preserve both distinct assembly units and the walk-gate assertions. Cite C1/C2 and the merge failure in the `Test-Change:` trailer. Rerun the two-file reproducing command above and record its evidence against the rejected base and top.

## 2026-11-23 check.review after the red-merge repair

- Reviewed base `18669087e4cd9584dfc806c4bdaf71961fb9d861`, rejected head `c8275085f59e3adc49c7ed43d775f19515edc0fc`, repaired head `093980a491389ecea929508622a8f7195a79c978`. The base held. The repair diff contains the already evidenced F8 documentation commit `f0d09c0c8` and A's fixture commit `093980a49`.
- F7 closed. The hand-written walk-gate fixture now supplies valid judgment IDs, distinct cause IDs and non-empty bound routes on both original assembly units. The contact form's missing action uses the exported `missing-action` ID. The item strings retain cause and route, and the integration's existing assertions are unchanged. The fixture path matches the installed test-file rule. The `Test-Change:` trailer cites the old fixture's conflict with C1 and the reproduced merge failure, which the fixtures and logs confirm.
- F8 remains closed. The per-route selection override still points to the finished-site review's Step 4, while both receipt replay checks, including the deliberate rejection of drift, pass. No product or docs change introduced by A's fixture commit.
- The handoff report cites rejected run `3c3ec2d9-7bf2-456f-95b8-bae8488df466`, its base/top, `bun run framework:verify` exit 1, and the failed and successful results of the same narrower command. Read back the original merge log `implementation/check-verify-1795430921089-464468.log` and B's rejected-head reproducer `implementation/check-repair-b-merge-red-repro-1795431002807-2489139.log`. They show three missing-cause failures and two epilogue-drift failures.
- A's green log predates the fixture commit timestamp. Independently reran `bun test --timeout=30000 --isolate ./.claude/hooks/tests/walk-gates-carry-phase.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` through `akrogon run-check` on committed `093980a49` at the base above. Exit 0, eight passed, with the same existing historical-source-object skip and no failures. Read back `implementation/check-recheck-b-merge-repro-green-1795431202197-3165000.log`.
- Configured cheap check green for the repaired head, receipt `dd3eb5dd-dcb6-4b69-82ba-bc7e23c0bd01`. `git diff --check` passed. No paid runs or matching reservations.

Verdict `ready`. F7 and F8 closed. No new findings.
