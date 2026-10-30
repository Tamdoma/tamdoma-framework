# Review B: short-label-variety

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `27bad176d1491eafd8d805a81b4edca25d00dc63`
Reviewed head: `7a9383a45fb41640ae45b8a41ab1e251d8d11f96`
Verdict: **fix**

## Fixes

### F1 — Replace the prose-wording gate with criterion-7 judgment evidence

Location: `.claude/skills/write-satellite-content/test/chrome-copy-instruction.test.ts:17-42`; plan D7 and C7.

Actual source: the committed file runs in the real `bun run test:satellite-content` suite (483 passing tests in the recorded implementation run). Its assertions enforce prose tokens such as `N distinct` and `per route meaning`, and require exactly one physical line containing `chrome_copy_repeat`. These are not commands, numbers being executed, or fixed references. This contradicts the supplied Core Principles rule that quality judgment belongs to a thinking agent and mechanical checks validate function only. Plan D7 also explicitly promises statement checks rather than a grep over phrasing, but this file is a set of wording regexes.

Consequence today: the new suite gate treats phrasing and line layout as the contract while it cannot establish the claimed enforcement meaning. In particular, replacing the enforcement paragraph with `The audit ignores chrome_copy_repeat.` satisfies every assertion in the enforcement test. This is a broken verification contract, not a request for additional wording alternatives or coverage. The current instruction itself is correct when read against the shared predicate and the emitting callers.

Evidence: `check b-review-prose-test: 0 implementation/check-b-review-prose-test-1793274592846-546886.log` (read back with `akrogon log`), together with the reviewed test source. The diagnostic reports all three enforcement conditions true for that false statement.

Required repair: remove the prose-wording test and record agent judgment of all C7 outcomes against the actual instruction and predicate. Correct the plan/report proof mapping without adding a substitute wording checker or model call. Preserve the behavior tests. This changes a planned proof/test expectation, so the repair seat must hand it to A under the check.repair exception rather than silently rewriting frozen tests.

## Nits

### N1 — A same-value prose entry can hide a right-side label

Location: `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts:60-67`.

The normalized-value map keeps only the last right-side field. Since `chromeStrings` emits nav labels before `menu_label`, a right site with `nav_labels:/topics = Explore` and `menu_label = Explore` loses the label entry. With a left site carrying only `menu_label = Explore`, the forward compare returns null, the reverse compare finds the label, and the audit passes or halts depending on site order. Verify emits only the label site's row in this case, rather than the two-sided attribution described by plan D3.

Evidence: `check b-review-order-diagnostic: 0 implementation/check-b-review-order-diagnostic-1793274592591-546482.log` (read back). It invokes the real parser, flattener, comparator, collision finder and audit over temporary local files, then removes those files. Output includes `auditForward: PASS` and `auditReverse: CHROME_COPY_REPEAT`. No product or committed test was changed.

Deferred because this is handcrafted input, not representative recorded writer output, and the brief does not expressly name this mixed-class duplicate scenario. `check b-review-recorded-values-actual: 0 implementation/check-b-review-recorded-values-actual-1793274554756-504783.log` examined 39 tracked chrome files and found no same-site label/prose equality. A trace from actual writer output or an explicit done outcome covering this case would promote it to a Fix. No new test or issue is requested for this Nit.

## Verification and scope

- C1–C5: read `implementation/check-impl-criteria-1793274274800-223983.log` through `akrogon log`: 29 comparator/dedupe/instruction tests and 9 verify chrome cases passed. The verify cases exercise the real repair output and peer attribution. The C1 base proof `check-c1-verify-1793273984994-4169819.log` shows zero repairs instead of two. C3 peer and C4 ten-site base proofs likewise fail with zero repairs. C5 base proof fails the short-label compare and pooled-site halt cases.
- C2/C3/C5 deliberate breaks: read the kept `check-v-prose-floor-1793274052714-32999.log`, `check-v-self-pair-1793274070902-47079.log`, `check-v-peer-attr-1793274079948-50209.log`, `check-v-package-skip-1793274087937-54729.log`, and `check-v-and-pair-1793274058419-36525.log`. Each relevant break turns its planned case red. These are planning proofs, not unresolved check failures on the reviewed head.
- C6: read `implementation/check-c6-fixture-1793274397725-354450.log`: real network comparison passed over the unchanged recorded four-site chrome, with contract, boundary, negative and determinism checks passing. No recording is edited by this diff. The design explicitly leaves writer supply at N=10 unproven and requires no paid/model run here.
- Suite evidence read back: `check-suite-satellite-content-1793274307928-231808.log` has 483 pass, zero fail; `check-suite-audit-1793274383535-288667.log` includes the fixture runner and 86 pass, zero fail. `check-cheap-1793274431029-365322.log` is the configured-check evidence from the reported green `akrogon verify`, including the reviewed head/base and passing fixture-network run. No changed test/helper/fixture postdates those runs: the two test commits precede the product-only final commit. No planned runner, filter, config or lockfile was changed, and no proof-command correction was recorded. Existing green runs were reused rather than repeating the full checks.
- C7 manual judgment: Label rules name `nav_labels:<route>` and `not_found.return_link` at every length, retain the four-word floor for the remaining fields including `menu_label`, and require N distinct destination-true labels per route meaning. The enforcement paragraph correctly separates verify from the pooled-site audit and no longer claims the per-site prep gate detects repeats. F1 concerns its proof implementation, not the instruction's present meaning.
- Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the content/audit skill entry points, the changed instruction and the targeted chrome repair subroutine. The documented change agrees with the predicate, subject to N1. No `AREA.md` or index pointer changes occur in the diff. Package-skip behavior, fixture recordings, label limits and the absence of a prep-time cross-site pass match the exclusions.
- Own proof setup: `check b-review-setup: 0 implementation/check-b-review-setup-1793274554402-504548.log` ran the configured locked install before the dependency-using diagnostic. No live actions, grants, external fixtures, operator actions, or incomplete captures were involved. The earlier stdin-based `b-review-recorded-values` invocation executed no diagnostic and is not proof; the `-actual` invocation above replaces it.

## Test-Change trailers

`<target>..HEAD` is `27bad176d1491eafd8d805a81b4edca25d00dc63..7a9383a45fb41640ae45b8a41ab1e251d8d11f96`. Checked the path rule in akrogon's `src/test-files.ts`.

- `7c95d8ffee`: `.claude/skills/write-satellite-content/test/verify-network.test.ts` — trailer cites site-distinct defaults, conversion of the short-label exemption case to prose, the two-site update fixture, and criteria 1, 3, 4. These changes are justified by brief C1/C2 and preserve the prior update-cycle outcome.
- `7c95d8ffee`: `.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` — trailer cites new label/cross-class/ten-site cases. Existing assertions were retained. Supported by C1/C4 and plan D3.
- `7c95d8ffee`: `.claude/skills/write-satellite-content/test/chrome-copy-instruction.test.ts` — trailer cites new criterion-7 assertions. This is a new file, so no old-test trailer is required. Its proof approach is rejected in F1.
- `9ae57b88aa`: `.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts` — trailer cites converting the old short-label pass to short prose, distinct return links, and new halt/skip/cross-class cases. Brief C1/C2/C5 and design Correction 2 justify the changed expectation. Other historical regression assertions remain.

Trailer/head/clean-tree evidence: `check b-review-state: 0 implementation/check-b-review-state-1793274470849-397630.log`, read back with `akrogon log`.

## Disposition

Request `check.repair` with verdict `fix` for F1. N1 does not block and requests no scope expansion. No peer review was opened or consulted, no code was edited, and no commit was made during this review.

## check.repair — 2026-10-29

Input head: `7a9383a45fb41640ae45b8a41ab1e251d8d11f96`.
Repaired head: `d9eecd97dbb7a001388c16b1700c0ff122868a24`.
Read both initial reviews and handled their Fixes. Prefixes below identify the review seat because both reviews used F1.

### Repaired: A-F1, label shadowing

The right-side normalized index now keeps a repeatable entry when a later under-floor prose field has the same normalized value. It still stores prose-only values, preserving plan D3's OR comparison. Both callers use this one root index, so the repair restores the audit halt in either site order and content-verify collision rows from both sites. The same repair resolves B-N1. Search of the affected audit/content code found this index only in `compareChromeStrings`; its callers remain `checkChromeRepeat` and `findChromeCollisions`. No separate caller workaround was added.

- Reproduction commit: `0d7a2010456e7f36efa42387f96fce5dcaef1eeb`. Adds one audit-boundary test using the existing real-file fixture and cleanup helpers, with the required `Test-Change` trailer citing A-F1. No existing assertion was changed.
- Fix commit: `d9eecd97dbb7a001388c16b1700c0ff122868a24`. Changes only the shared index construction.
- Before: `check b-repair-shadow-red: 1 implementation/check-b-repair-shadow-red-1793274807197-688111.log`. With the original product code and the new reproduction, the audit returned no halt in the forward order and the test failed. The test tree was then committed unchanged.
- After: `check b-repair-shadow-green: 0 implementation/check-b-repair-shadow-green-1793274823024-715497.log`. The same test passes with six assertions covering both orders.
- Attribution: `check b-repair-attribution: 0 implementation/check-b-repair-attribution-1793274895619-794307.log`. The real parser and collision finder now report both `site-1/menu_label -> site-2/nav_labels:/services` and the reverse label row for the same duplicate-field scenario.

### Verification on the repaired head

All cited logs were read back with `akrogon log`.

- The planned audit-file proof B did not write passed, including its original 14 cases and the new reproduction: `check b-repair-audit-proof: 0 implementation/check-b-repair-audit-proof-1793274848572-737745.log` (15 pass, zero fail).
- `bun run test:satellite-content`: `check b-repair-content-suite: 0 implementation/check-b-repair-content-suite-1793274868202-737741.log` (483 pass, zero fail). This reruns C1–C4's verify and dedupe cases and the unchanged C7 test, whose proof approach remains handed off below.
- `bun run test:audit-satellite-network`: `check b-repair-audit-suite: 0 implementation/check-b-repair-audit-suite-1793274926210-737742.log`. Fixture runner passes, followed by 87 tests passing with zero failures.
- `akrogon verify` completed with `verify leaf d9eecd97dbb7a001388c16b1700c0ff122868a24: green`. The configured cheap check is kept at `implementation/check-cheap-1793274893889-771189.log`, including C6's `test:satellite-fixture-network` passing in 18.02 seconds. No merge checks were run.
- Locked setup passed before the dependency-using proofs: `check b-repair-setup: 0 implementation/check-b-repair-setup-1793274800282-676711.log`. Final committed diff and clean worktree: `check b-repair-final-state: 0 implementation/check-b-repair-final-state-1793274925445-807244.log`. The repair changes two code/test files only, and leaves the brief, design, plan, instruction and recordings unchanged.

No operator action, live action or missing proof machinery remains. A-N1 remains a non-blocking doc refinement for its author. An attempted progress inspection found the audit capture pair already consolidated into its completed log, so that inspection returned a file-not-found error; it was not a failed product check or an incomplete audit run, and the completed audit log above is the evidence.

## Handed to A

- B-F1 — Correct the planned C7 proof and remove the prose-wording test, recording judgment against the actual instruction and shared predicate. Exception: a correction of a test expectation and its planned proof belongs to A. The current instruction has already been judged correct in this review, but the invalid wording gate remains unchanged.

Next requested phase: `check.fix` for the single handoff above.

## check.review re-check — 2026-10-29

Prior reviewed base/head: `27bad176d1491eafd8d805a81b4edca25d00dc63` / `7a9383a45fb41640ae45b8a41ab1e251d8d11f96`.
Handed-off base/reviewed head: `110489c79dadb9c17d18cc8b6b110df74c923077` / `95f49fd4ca44dd3992751be1be7fca389abe3b90`.
Verdict: **ready**.

### Repair scope and earlier findings

Computed `git range-diff 27bad176d1491eafd8d805a81b4edca25d00dc63..7a9383a45fb41640ae45b8a41ab1e251d8d11f96 110489c79dadb9c17d18cc8b6b110df74c923077..95f49fd4ca44dd3992751be1be7fca389abe3b90` myself. The original three commits are equal after rebasing. Only three repair commits are added: reproduction `4d3d00bb7c`, index fix `74d17de2f1`, and wording-test deletion `95f49fd4ca`. Main's commits were not reviewed as repair. Evidence: `check b-recheck-range: 0 implementation/check-b-recheck-range-1793275240887-1103503.log`, read back with `akrogon log`.

- A-F1 and B-N1 remain resolved. The rebased index fix and reproduction have no file differences from B's previously verified `d9eecd97d` versions. The current suite also passes the two-order regression. The earlier red/green reproduction and two-sided attribution evidence therefore remain applicable.
- B-F1 is resolved. A deleted the 44-line wording test, left the instruction unchanged, and corrected plan D7/C7 to recorded judgment. The deletion has a `Test-Change` trailer citing B-F1, the function-over-form rule, and C7's replacement evidence. No other test was removed or changed by A's repair. This is the requested removal of an invalid wording gate, not removal of a behavior regression test.
- No defect introduced by the repair was found. No documented behavior changed in the repair, and no AREA/index change is involved. B holds no remaining reusable Nit. The prose/label nuance A noted is stated by the existing enforcement sentence and was explicitly considered in the C7 judgment.

Scope/unchanged-repair/deletion/clean-tree evidence: `check b-recheck-scope: 0 implementation/check-b-recheck-scope-1793275273059-1114324.log`, read back.

### C7 proof correction judgment

Read the current writer instruction and the predicate. Independently confirm all four recorded outcomes: the two label classes are refused at every length, the remaining fields including `menu_label` keep the four-word floor, N sites require N distinct destination-true labels per route meaning, and repeat enforcement belongs to verify and the pooled-site audit rather than the per-site prep gate.

The old proof command was the isolated `chrome-copy-instruction.test.ts` invocation. The replacement is recorded agent judgment in `implementation/report.md`, with the old/new mapping, reason and guard recorded in plan C7 and linked from the report. This preserves every C7 outcome and removes the prohibited wording gate. The negative judgment is concrete: the old claim that short labels are exempt contradicts `isLabelField`/`isRepeatable` and fails C7; likewise, `The audit ignores chrome_copy_repeat.` fails the enforcement judgment despite satisfying the deleted enforcement test. No product file needs to be edited to establish either contradiction. C1–C5's executable behavior cases remain present and green. This correction adds no live or model action.

### Current verification evidence

Read each log with `akrogon log`; reused these completed current-head runs instead of repeating them:

- `implementation/check-fix-suites-1793275148314-867833.log`: `bun run test:satellite-content` has 480 pass, zero fail, and `bun run test:audit-satellite-network` has 87 pass, zero fail. The verify chrome cases and audit shadowing regression are included. The content count matches A's recorded explanation: four wording tests removed and one test added by main. No remaining planned behavior case was filtered or disabled.
- `implementation/check-fix-c6-1793275164052-1017768.log`: fixture-network run passes its contract, boundary, negative and determinism checks with unchanged recordings.
- `implementation/check-cheap-1793275213948-1037639.log`: current-head configured verification evidence, including passing typechecks, scans and fixture network. No code/test changes followed these runs. No merge checks were run in this review.

Both earlier Fixes are closed. Request `merge` with verdict `ready`.

## Merge attempt — 2026-10-29: red verification handed to A

Attempt: `ca8e56f6-348d-42b8-8bf4-14a962371c00`.
Rebase target: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Tested/rejected head: `a4487f285116230bfc6abc72f6fe44c204d9e526`.
Rejected verify run: `3a5f78fc-ab54-49a5-a557-ac0f14cd3dc5`.

The command applied the rebase. Worktree is clean and HEAD matches the supplied top. B computed `git range-diff 110489c79dadb9c17d18cc8b6b110df74c923077..95f49fd4ca44dd3992751be1be7fca389abe3b90 7ecb37d31dc9091b175d1c8fc637f200e677d0df..a4487f285116230bfc6abc72f6fe44c204d9e526`: all six leaf commits are equal. Evidence: `check b-merge-state: 0 implementation/check-b-merge-state-1793275768493-1316371.log` and `check b-merge-rebase-diff: 0 implementation/check-b-merge-rebase-diff-1793275791942-1317457.log`, both read back with `akrogon log`.

### M-F1 — Review-spine pass fixtures still repeat short labels

The rejected configured command was `bun run framework:verify`, invoked by `akrogon verify --attempt ca8e56f6-348d-42b8-8bf4-14a962371c00`. It exited 1. Read `implementation/check-verify-1793275740954-1127454.log` with `akrogon log`. Its real failing tests are:

- `satellite-review spine: distinct-15 > stage 4: verify passes the distinct case with an empty envelope and synthesized coverage`.
- `satellite-review spine: distinct-15 > stage 4: a same-look pair lands the operator design entry and package drift halts stale`.

Both fail with `CHROME_COPY_REPEAT` before reaching their intended review assertions:

```text
site-2:nav_labels:/mesa-s2-jobs = site-3:nav_labels:/chandler-s3-jobs: "Services"
```

`hooks:selftest` reports 4790 pass and 2 fail. Its configured invocation is `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`. The rest of the full verification completes; the leaf's content suite has 486 pass and zero fail.

Actual source and consequence: `.claude/hooks/tests/satellite-review-spine.test.ts:325` seeds the committed `distinct-15/case` through `seedRenderedReviewCase`. The pooled site-2 and site-3 `04-content/chrome.json` files both contain nav labels `Services` and `About`. The real stage-4 `verifyRenderedReview` reruns network comparison, which now correctly refuses these short-label repeats. Thus the existing pass fixtures no longer meet the uniqueness precondition this leaf introduces, and the full merge check cannot pass. Evidence: `check b-merge-colliding-fixtures: 0 implementation/check-b-merge-colliding-fixtures-1793275835546-1319043.log`, read back, traces the exact fixture values and seeding call. Receipt identity/command evidence: `check b-merge-red-receipt: 0 implementation/check-b-merge-red-receipt-1793275774538-1316777.log`, read back.

This red is caused by the leaf's new predicate, not an unrelated base failure or intermittent error. B therefore did not repeat the four-minute full verification, run known-red, or file a base-red issue. Correcting the test-fixture contract belongs to A under the merge rule excluding test expectation corrections. B changed no code, fixture or recording and made no commit.

### Handed to A from merge

M-F1 — Reproduce the two failing stage-4 cases on the rejected head, then correct their fixture preconditions for the short-label rule while preserving the original review assertions and the real repeat gate. Do not hand-edit model recordings. Use the existing fixture provenance to determine the permitted input correction.

Narrow reproduction command, retaining the configured 30000 ms timeout and isolation:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4:'
```

Keep that command's red result on `a4487f285116230bfc6abc72f6fe44c204d9e526` and green result on the repaired head, with command/arguments, base and head recorded in `implementation/report.md`. The configured merge verification remains blocking. No push or `merged --check` was attempted.

Requested ending: `check.fix` under the supplied attempt for A to repair M-F1.

## check.review re-check of M-F1 — 2026-10-29

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Rejected/prior reviewed head: `a4487f285116230bfc6abc72f6fe44c204d9e526`.
Reviewed repair head: `ddf3525f8082b8f7a57c78ff4abd167a637fa526`.
Verdict: **fix**.

Reviewed only `a4487f2851..ddf3525f80`: one commit changing the deterministic case builder and 14 committed seed chrome files. No branch refresh occurred in this repair. The production repeat rule, prior shadowing repair, assertions and model recording files are unchanged. The recorded spine failures are repaired for the checked-in seed, but the repair introduces the builder defect below.

### M-F2 — Builder indexes the new label arrays one position too far

Location: `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts:219`.

Actual source: the documented invocation `bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case distinct-15` runs `buildCase`, whose loop at line 537 calls `authorSite(caseKind, i, config)` for `i = 1` through `15`. `authorSite` passes that same one-based number to `chromeFor` at line 435. The new code selects `JOBS_LABELS[i]` and `ABOUT_LABELS[i]`, but each array contains exactly 15 entries with indexes 0 through 14.

Consequence today: that existing regeneration path gives site-1 `Our Services`/`About Us` instead of its committed `Services`/`About`, shifts every later site's labels, and gives site-15 `undefined` for both nav labels. `JSON.stringify` omits those undefined properties, producing a chrome file without its required selected-route/root labels. The builder therefore cannot reproduce the repaired committed case and its real render/parse consumers receive invalid chrome. This directly contradicts this repair's claim that fixing the builder makes a rebuilt case satisfy the new uniqueness precondition. The existing spine proof only seeds checked-in files, so its green result cannot catch the broken producer.

Evidence, all read back with `akrogon log`:

- `check b-spine-builder-caller: 0 implementation/check-b-spine-builder-caller-1793276169645-1394845.log` traces the real 1..15 loop through `authorSite` to `chromeFor`.
- `check b-spine-builder-index: 0 implementation/check-b-spine-builder-index-1793276169493-1394728.log` reads the arrays and selector expressions from the changed source, then evaluates the actual boundary indexes. Both lists report `site-15: index=15, value=undefined (omitted by JSON.stringify)`.

Repair the indexing to match the caller's one-based numbering and the already-correct committed fixture values. Preserve the existing assertions, recordings and production repeat rule. Verify the builder's first and last site label assignments against its emitted source data, alongside the existing spine proof. No additional model action is needed for this index correction.

### Earlier finding and verification evidence

M-F1's two checked-in-seed cases are now green. Read the implementation report's rejected command/output/base/head and current reproduction command/result. The exact narrow command is unchanged:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4:'
```

`implementation/check-m-repro-1793275896853-1321927.log` shows both cases failing with `CHROME_COPY_REPEAT` on the rejected head; `implementation/check-m-repro-final-1793276040185-1329449.log` shows both passing on `ddf3525f80`. Both logs were read with `akrogon log`. The real stage-4 comparison still runs and the review assertions are unchanged.

Also read `implementation/check-cheap-1793276065247-1329847.log`, the configured-check evidence for `ddf3525f80`: checks pass, including fixture network in 11.82 seconds. This does not prove the changed builder's output, which is the gap M-F2 exposes. No checks were repeated during this review.

Fixture provenance was checked in the builder, the recording README and `satellite-review-spine.test.ts`. The changed files are deterministic seed inputs, and the spine reads recorded reviews separately. The diff edits no recording, captured page, payload, site-review or product code. No documented product behavior changed. No AREA/index or lesson file changed.

### Test-Change trailers for this repair

`ddf3525f80` carries a trailer for `build-review-cases.ts` and one for every `distinct-15/case/sites/site-{2..15}/04-content/chrome.json` changed by the commit. Their real source is M-F1's failing configured merge run and the short-label criterion. The additional site-1 trailer documents that its bytes stayed unchanged and is harmless. No existing assertion was removed or relaxed. The provenance change is supported, but its implementation remains blocked by M-F2.

State, complete trailers and diff evidence: `check b-spine-recheck-state: 0 implementation/check-b-spine-recheck-state-1793276096123-1342358.log` and `check b-spine-recheck-diff: 0 implementation/check-b-spine-recheck-diff-1793276105422-1351319.log`, read back. Worktree is clean. No code or artifact outside this review was edited by B, and no commit was made.

Request `check.repair` with verdict `fix` for the newly introduced M-F2.

## check.repair of M-F2 — 2026-10-29

Input head: `ddf3525f8082b8f7a57c78ff4abd167a637fa526`.
Repaired head: `ce138ba63478e5b7c7b2ef732d08e257042187dc`.
M-F2 is repaired. No Fix is handed to A, no operator action is open, and B holds no remaining reusable Nit.

The builder now converts the caller's one-based site number to the zero-based array index for both jobs and about labels. Searched all uses of `JOBS_LABELS`, `ABOUT_LABELS`, `chromeFor` and the extracted `caseNavLabels`; the two label lookups were the affected instances, and the builder has one call to the corrected selector. The existing fixture values and model recordings were not changed.

The earlier spine proof missed this because it reads committed seed files rather than generating their labels. To catch the actual producer defect without running the browser-building script at import time, moved only the existing label data/selection into `case-nav-labels.ts`, which the builder now calls. Added one reproduction test importing that real function and comparing its output against every committed site's parsed chrome. The test discovers the fixture sites and expected labels from disk and carries no duplicate label list.

### Commits and red/green evidence

- Reproduction commit `132389d5d`: extraction preserves the broken indexing, adds the one regression test, and records `Test-Change` trailers for the existing builder and both new test-path files, citing M-F2. No existing expectation changed.
- Fix commit `ce138ba63`: subtracts one in both array lookups, with the required `Test-Change` trailer for `case-nav-labels.ts`.
- Exact reproduction command: `bun test --isolate ./.claude/hooks/tests/rendered-review-case-labels.test.ts`.
- Before: `check b-m2-index-red: 1 implementation/check-b-m2-index-red-1793276354225-1412766.log`. It fails on site-1's shifted `Our Services`/`About Us` output against the committed `Services`/`About` values. This unchanged reproduction tree was committed before the fix.
- After: `check b-m2-index-green: 0 implementation/check-b-m2-index-green-1793276373307-1414051.log`. One test passes with 15 assertions, covering every site including the formerly undefined final entry.

### Required proof and configured verification

The existing proof B did not write also passes on the repaired committed head:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4:'
```

`check b-m2-spine-proof: 0 implementation/check-b-m2-spine-proof-1793276403119-1417673.log`: both original stage-4 cases pass, with 30 assertions. This preserves M-F1's repair and the real comparison/review behavior.

`akrogon verify` on `ce138ba63478e5b7c7b2ef732d08e257042187dc` is green. Configured check evidence is `verify cheap: 0 implementation/check-cheap-1793276418903-1417836.log`, including C6's unchanged fixture-network run passing in 12.79 seconds. No merge checks were run. Earlier C1–C5/C7 evidence is retained: their product files, instructions, tests and inputs did not change in this repair.

Setup passed before dependency-using proofs: `check b-m2-setup: 0 implementation/check-b-m2-setup-1793276354060-1412697.log`. Search/scoped diff and clean-tree evidence: `check b-m2-final-diff: 0 implementation/check-b-m2-final-diff-1793276401115-1417674.log`. All proof and configured-check logs above were read back with `akrogon log`. No live/model action was used and the reproduction creates no temporary fixtures.

Request `merge` with all current Fixes resolved.
