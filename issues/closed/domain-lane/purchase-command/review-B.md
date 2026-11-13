# Slot B initial review

Date: 2026-11-12 UTC (2026-11-13 locally).
Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`.
Reviewed head: `a3af04e48ca861a3d09d0e42143a464357684be0`.
Verdict: **fix**.

Reviewed independently against brief criteria 1–6, design Q1–Q6 as corrected by C1–C7, plan D1–D23, the implementation report, the whole diff, the purchase skill/routes, blueprint, approval/account derivation, log schema, ledger writer and site transition table. No peer review read and no product files changed.

## Verification

- Read back implementation's `check impl-unit-purchase-tests: 0 implementation/check-impl-unit-purchase-tests-1794524152120-2616607.log`: 35 passing tests. Read back `implementation/check-cheap-1794524303559-2725364.log`: configured cheap check completed green on product head `d5766c38887487c3c048bafd6309ef09b19c9d6a`. The two later commits contain trailers only, with no tree changes. No reason to repeat the full checks.
- The unit log runs both planned test files plus the meta test, without excluding planned cases. Latest test/helper/fixture edits are in `d5766c3888`, before the recorded green runs. No proof-command correction, runner filtering or disabled planned test was found. The report's proof claims nevertheless exceed its assertions in F9 and its route claim in F5–F6.
- Ran the configured dependency setup under the git install lock before the additional fixture proof. No dependency changes.
- `check review-B-scenarios: 0 implementation/check-review-B-scenarios-1794524469825-2901304.log`.
- `check review-B-scenarios-final: 0 implementation/check-review-B-scenarios-final-1794524531245-2935965.log`, read back with `akrogon log`. This is an observational reproduction, not an acceptance pass: it prints the incorrect outcomes described below. It reuses the prefix helpers from `test/purchase-domains.test.ts` (`makeNetwork`, `purchaseLog`, `registrarStub`, `run`, `readJson`, `ledgerSite`) against the actual product module. Its temporary driver was removed after capture. Each temporary network is deleted in `finally`.
- Final proof scenarios: POST returning the recorded succeeded envelope; purchased ledger plus a registering log for another domain; purchased ledger plus a registering log for another pool account; building site plus registering log; normal POST followed by the recorded succeeded GET; two unlabeled sites scoped to site-2; archived negative cost beside a positive live cost; two unavailable planned domains. All transport is injected. No paid, credentialed or live Registrar operation ran.
- Grant/count audit: no grants or required env names. At review completion, 23 `check_start`, 23 `check_end` records and 23 kept check logs agree, including the two review proofs. Earlier red planning runs and the corrected handoff-schema run are represented. No unmatched run, unexplained paid activity or cleanup resource remains.
- No `AREA.md` changed. Opened the changed behavior's docs, including unchanged blueprint and adoption/zone contracts. The route defects are recorded below. No lesson removal in this diff and no reusable Nit retained.

## Fixes

### F1 — Scoped runs can bill a different account from the approval

Location: `scripts/purchase-domains.ts:295–297` (`accountFor`), with `plannedPurchaseSites` in `libraries/purchase-approval.ts`.

Source: the supported `site_id` repair/resume input on a two-site, two-account network with unlabeled sites. The gate derives accounts over the whole planned set: site-1 → acct-a, site-2 → acct-b. `checkPurchaseApproval` accepts that record. The command then recomputes assignment over only the narrowed work set, making site-2 the first round-robin site and selecting acct-a.

Evidence: final proof `scoped-account` prints approval for site-2 on acct-b, followed by domain-check and registration POST on `/accounts/acct-a/`, and a live log recording acct-a.

Consequence: a real targeted purchase spends on an account the operator did not approve and that the gate/deploy derivation does not assign to this domain. This breaks brief criterion 2 and design Q2/Q3's shared approval/assignment contract. Derive the full planned assignment before narrowing execution. Add the reproduction at the script boundary.

### F2 — A successful-looking POST bypasses the mandatory status GET

Location: `scripts/purchase-domains.ts:448–452`.

Brief criterion 2 explicitly requires a status read after every POST whatever its reply says, and design C1/plan D11 permit purchase success only from that GET. The POST branch instead calls `settleOutcome`, marks the ledger purchased and continues if the POST body has the success fields.

Evidence: final proof `post-success` gives the POST the recorded succeeded-shaped envelope and configures the status GET to return 404. The command returns success with exactly two calls (domain-check, registration POST), writes `registered`, and marks the ledger purchased. There is no GET.

Consequence: this forbidden branch records a purchase without the required confirming read. This blocks on the explicitly named criterion outcome, without claiming this unrecorded POST shape was observed live. Always enter the status poll after POST. Add the missing criterion case.

### F3 — Purchased-ledger resume bypasses log identity checks and required recovery guidance

Location: `scripts/purchase-domains.ts:322–338`.

Source: rerun after a previous purchase, with `domain.status: purchased` but state still approved, followed by a changed planned domain or hosting assignment. This is precisely the conflict/resume flow Q3 and brief criterion 5 require the command to reject. The `siteDomainReady` branch executes before `accountFor` and the domain/account comparison.

Evidence: final proofs `purchased-foreign-log` and `purchased-wrong-account` both return success and issue status GETs for the old domain or other account. They never halt `PURCHASE_LOG_OCCUPIED`. Terminal logs in this branch similarly skip the comparison.

Consequence: the command accepts a live log belonging to another purchase and proceeds with a contradictory planned domain/account. Even the fresh-path occupied halt omits the old status/cost, both-account explanation, and the required distinct supersede versus restore-assignment/re-approve steps. Criterion 5 requires those steps, not just the code. Run the identity comparison before every work-set log use and surface the Q3 guidance. Test both purchased-ledger branches.

### F4 — Reconcile can call Registrar from an illegal site state

Location: `scripts/purchase-domains.ts:326–328,359–362,373`.

Source: rerun of an unfinished registration after a site re-enters `building`, a real site transition in the state table. The transition check is only on the fresh purchase path, after both reconcile paths.

Evidence: final proof `illegal-reconcile` starts with state building and a registering log, makes a status GET, writes registered/purchased and returns success. `canTransitionSiteState('building','domain_ready')` is false.

Consequence: brief criterion 5/design Q2's pre-call transition condition is bypassed, leaving a purchased result whose required next state is illegal. Check this condition before reconcile as well as fresh API work. Existing C5 coverage exercises only the no-log branch.

### F5 — Blueprint still selects the single-site route for a network handoff

Location: `.claude/workspaces/seo/blueprints/satellite-network-v2.md:81–84` and `subroutines/phases/per-site.md` required `site_id`.

Source: normal `per-site-domain-purchase` dispatch and the changed update-replay handoffs (e.g. `run-satellite-update-replay.ts:1513,1835`) supply network paths and no `site_id`. The blueprint still says `route: per-site`. The skill maps that route to `phases/per-site`, which now declares site_id required.

Consequence: network dispatch loads the targeted instructions with a missing required site id instead of running the new command once for the network. Plan D19 explicitly requires `route: default` (mapped to per-network), and brief criterion 6 requires the blueprint to point to the command. It does neither. The report acknowledges leaving the old route but provides no contract correction. Change the route as planned and verify the actual dispatch/context boundary. The C6 test merely checks that the old phase name exists, so it cannot detect this defect.

### F6 — Route omits the required resume branches and readiness completion rule

Location: `subroutines/phases/per-network.md` “Route order per newly registered site” and `subroutines/phases/per-site.md:2`.

Source: the ordinary crash boundary after the command writes domain.status purchased while current_state remains approved, and the boundary after `writeTerminalPurchaseState` writes domain_ready while the ledger state write has not happened. Both boundaries are explicitly named in criterion 6/design C7.

The new route gives one unconditional zone/NS/write chain after command return, then says “Reruns skip sites whose domain is already ready.” It never distinguishes registered/zone_ready logs from domain_ready logs with an unready ledger, nor states that completion requires every planned current_state to be ready. The targeted route also only describes a command returning registered and gives no domain_ready resume branch.

Consequence: purchased-status sites can be skipped before zone/state completion, or an already domain_ready log can unnecessarily repeat zone/NS work and fail instead of repairing only the ledger. Implement C7(b,c)'s branches and the explicit completion rule, preserving approval/attempts and the index update. The existing token-order assertions and `toContain('current_state')` do not prove these outcomes.

### F7 — Normal success drops the confirming reply, and reruns erase earlier attempts

Location: `scripts/purchase-domains.ts:121–133,153–159,213–232,439–455`.

Source: normal registration using the committed recorded status reply, followed by an interrupted run's reconcile. `pollRegistration` returns succeeded/failed/action_required before appending that read. POST attempts store a state/error summary rather than the reply, and reconcile starts a new attempt array instead of preserving the log's earlier attempts. Immediate failed/unreadable reconcile reads are not recorded at all.

Evidence: final proof `ordinary-success-attempts` makes POST then succeeded status GET, but its registered log contains only `{kind:registration-post,error:CF_REPLY_UNREADABLE}`. The actual success GET is absent. The reconcile source at lines 221–232 starts its new array without reading the prior registration_response.attempts.

Consequence: the purchase record loses the only confirming response and can erase the original POST evidence precisely when the operator must resolve an ambiguous charge. Design C1 requires the POST reply stored as an attempt, Q5 retains each workflow read, and C7(b) preserves attempts. Preserve the raw reply/error context and prior attempt history, including terminal reads. Add a boundary assertion on the resulting record.

### F8 — Archived spend logs bypass schema validation

Location: `libraries/domain-purchase-core.ts:973–997`.

Source: Q3's operator invoice edit and supersede flow. Unlike live-log reads, the spend reader accepts any JSON object and reads its cost/account without the schema. Thus an archived log with a negative registration_cost (schema minimum 0), invalid status or missing account is trusted or assigned to invented account `unknown`.

Evidence: final proof `invalid-superseded-cost` uses a valid live 15 USD record plus a superseded -100 USD record and a 20 USD cap. The command accepts the schema-invalid archive and POSTs another 11.17 USD purchase, even though the valid prior plus quote is 26.17 USD. No schema error names the archived file.

Consequence: schema-invalid spend input can reduce totals or evade the recorded-account cap. Design C2 explicitly requires validation of every log read; brief criterion 4 requires schema failure naming the file. Validate archived records through the existing schema boundary before spend calculation, preserving the explicit cost-less-adoption/unknown-cost rules. Add the archived-log boundary case.

### F9 — C3 proof cannot detect missing superseded spend, failed exclusion or account attribution

Location: `test/purchase-domains.test.ts`, test “C3: prior non-failed logs over the cap halt before any POST”, and implementation report C3 proof claims.

Brief criterion 3 names cumulative live/superseded spend and recorded-account caps as required outcomes. The sole script over-cap case has live costs 55 + 40, superseded cost 12, failed cost 999, quote 11.17, network cap 100 and account cap 60. It asserts only the generic cap code and zero registration POSTs.

Even skipping the superseded 12 leaves 106.17 > 100, so the test stays green. Counting the failed 999 also leaves the same code, so that defect stays green. Misattributing accounts is hidden by the network breach. The helper composition test also breaches both caps together; the retained fixture runner checks cap arithmetic but does not exercise reading prior logs. No test catches the criterion's superseded-only or recorded-account-only failure, and no assertion tests failed records being excluded at the boundary.

Consequence: required C3 outcomes remain unverified despite the report claiming that removing superseded or counting failed changes the outcome. Add isolating cases with the existing fixture tools: a superseded amount that alone changes allow to deny, a failed amount whose inclusion changes allow to deny, and an account-only breach using recorded log accounts. This is missing proof of named outcomes, not a request for general coverage.

### F10 — Multiple site halts are discarded and NETWORK_INCOMPLETE is unreachable

Location: `scripts/purchase-domains.ts:458–479` and CLI catch `:523–533`.

Source: a normal network run with two planned names becoming unavailable. Each halt is appended only to in-memory arrays. At exit `throw halts[0]` discards every other site's result. `unready` is populated only alongside `halts`, so its NETWORK_INCOMPLETE branch cannot execute. The CLI writes one FAILED log fact with only the first message and no per-site outcomes.

Evidence: final proof `multiple-halts` shows checks for both site-1 and site-2, but the sole exposed failure is site-1's PLANNED_DOMAIN_UNAVAILABLE and site-2's artifact directory is empty.

Consequence: the operator gets no record or pending list for the second failed site, although the route says halts are recorded per site and the run ends NETWORK_INCOMPLETE naming them. Design Q2/plan D17 require recording site halts and reporting an incomplete work set. Persist all site outcomes and make the aggregate failure reachable while retaining original codes/context. Add the two-site boundary reproduction.

## Test-Change trailer audit

Listed from `b0af6392815c5a48566cdb238d8aacf0ceddc851..HEAD`, interpreted by substance against the path rule in the installed akrogon's `src/test-files.ts`:

| Commit | Exact path named | Cited source and judgment |
|---|---|---|
| `a3af04e48c` | `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` | Brief's registering-first log/reconcile behavior. This is a frozen planning stub converted to product code, not a test path under the path rule. Source supports the change. |
| `a3af04e48c` | `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` | Brief's command entry point. Also a product path, not a test path. Source supports replacing the stub. |
| `a3af04e48c` | `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` | Plan D23 note claims round-robin fixture and Bun generic corrections. The actual D23 text concerns handoff inputs, but the cited real `pickHostingAccount` derivation and report explain the fixture correction. Compared the correction with the actual full-set account derivation. It restores a valid fixture without weakening its assertion. The generic is type-only. No new behavior case was added after the latest green test run. F1 covers the separate scoped derivation defect. |
| `11f51a2e16` | `.claude/hooks/tests/validate-handoff-schema.test.ts` | Plan D23 input additions/removals. New per-site required input is consistent with its targeted purpose, but blueprint wiring must change as F5 requires. New artifact-root bindings follow the new declared input. |
| `11f51a2e16` | `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` | Removed renderer/legacy/candidate surfaces and registrable/caps split. Brief/design support removing old-unit cases and moving behavior to runPurchase. Required proof shortfalls are identified in the Fixes, including F9. |
| `11f51a2e16` | `.claude/skills/dev-cf-domain-purchase/test/run-fixtures-meta.test.mjs` | Removed candidate-generation corruption target. The design removes that behavior and plan D21 explicitly repoints the corruption proof to retained idempotency coverage. Accepted. |
| `11f51a2e16` | `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | Removed candidate/lookup/rename/hold surfaces and refreshed fixed halt codes. Supported by brief/design and plan D18/D21, regardless of the trailer's mismatched local decision numbers. Retained tests still exercise cap arithmetic. |
| `11f51a2e16` | `.claude/skills/dev-cf-domain-purchase/test/traceability-matrix.md` | Legacy approval-matrix document removed with its lane, supported by plan D18. A test-segment path under the path rule, although the content is documentation. Accepted. |

No assertion was changed solely to hide a known product failure. Existing required outcome gaps remain blocking as listed above. The C6 prose-token tests are not evidence of route execution or completion.

## Operator actions

None. All Fixes are within the existing authorized fixture-only implementation scope. No operator permission or live API proof is needed.

## 2026-11-13 check.repair — slot B

Repair start: `a3af04e48ca861a3d09d0e42143a464357684be0`.
Repair head: `2dba713d88623be5689463a782388315fe729534`.
Read both initial reviews. A F1 is the same finding as B F5. No design or brief changed, no live operation ran, and no existing test expectation was edited. All six behavior reproductions were committed separately before their product fix, each with a source-bearing Test-Change trailer. The only tests B added are those six bug reproductions.

### Repairs and evidence

Log paths below are relative to this leaf's `implementation/`. Each was read back with `akrogon log`. Red/green commands use `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts -t 'F<n>:'`; full, unfiltered planned tests follow them.

| Finding | Reproduction commit | Fix commit | Kept red → green check lines |
|---|---|---|---|
| F1 | `69d96b06dd` | `f647475e58` | `check repair-F1-red: 1 check-repair-F1-red-1794524806043-3128583.log` → `check repair-F1-green: 0 check-repair-F1-green-1794524815255-3133731.log` |
| F2 | `a244b10348` | `6fc1048668` | `check repair-F2-red: 1 check-repair-F2-red-1794524825381-3145170.log` → `check repair-F2-green: 0 check-repair-F2-green-1794524832645-3149253.log` |
| F3 | `cb9c41ae6e` | `fb2fc33bad` | `check repair-F3-red: 1 check-repair-F3-red-1794524847912-3155165.log` → `check repair-F3-green: 0 check-repair-F3-green-1794524865359-3169296.log` |
| F4 | `ad6b40ce7f` | `94b0eb617b` | `check repair-F4-red: 1 check-repair-F4-red-1794524875976-3182707.log` → `check repair-F4-green: 0 check-repair-F4-green-1794524884635-3194060.log` |
| F7 | `7d65ff49a5` | `9e407e6129` | `check repair-F7-red: 1 check-repair-F7-red-1794524949680-3268983.log` → `check repair-F7-green: 0 check-repair-F7-green-1794524985631-3311221.log` |
| F8 | `b800db39fc` | `2dba713d88` | `check repair-F8-red: 1 check-repair-F8-red-1794525007731-3340385.log` → `check repair-F8-green: 0 check-repair-F8-green-1794525034313-3376676.log` |

- F1: account simulation now receives the full planned site set before site_id narrows execution. The regression buys scoped site-2 and compares the actual account with the gate approval.
- F2: removed the POST-success shortcut. The regression presents succeeded on POST and 404 on GET, requiring pending and a registering log after one registration POST.
- F3: removed the purchased-ledger bypass, so every unfinished site's log passes the common ownership comparison. Both domain/account conflicts, at registering/registered, halt before calls. The halt includes recorded status/cost, both accounts, and separate supersede versus restore-assignment/re-approval guidance. Failed logs keep Q3's account-mismatch exception.
- F4: moved the existing transition check ahead of all resume branches. Both planned/purchased ledger statuses with a building site now halt before reconcile.
- F7: terminal status reads and POST replies retain raw bodies, failed reads retain the transport error including response body/status, and reconcile appends to prior attempts rather than replacing them. The regression covers initial purchase, a subsequent 404 reconcile and later recorded success, comparing preserved history after each run.
- F8: the spend reader now reuses readLivePurchaseLog for every live/archive file and takes the validated recorded account directly. Invalid archived negative cost halts naming the file before registration. Added one dated plan implementation note identifying design C2's every-log schema requirement, which the spend-specific plan text had not stated explicitly.

F5/A F1 product/docs repair: `3e993e11fc` changes the blueprint from `route: per-site` to `route: default` and names `scripts/purchase-domains.ts` as the once-per-network command. Before: the phase selected the route requiring site_id. After: the live route resolver returns `{route:'default', entries:['phases/per-network']}`. Evidence: `check repair-route-qualified: 0 check-repair-route-qualified-1794525219305-3585907.log`, using parseBlueprintPhases and resolveRouteEntries against `seo/satellite-network-v2`. An earlier ad-hoc probe used a bare blueprint name without an active workspace and returned null (`check repair-route: 1 check-repair-route-1794525136086-3499185.log`); the corrected probe supplies the qualified identity and changes no product or planned proof command. The existing blueprint snapshot still needs A's expectation correction below.

F6 docs repair: `62b32e7bf3`. Before: one unconditional post-purchase chain and “Reruns skip sites whose domain is already ready.” After: registered/zone_ready plus an unready current_state runs zone → NS → terminal log/index write → ledger state → post-purchase, preserving approval and attempts; domain_ready plus an unready current_state runs only ledger state and post-purchase; skip/completion depend on current_state membership in DOMAIN_READY_STATES. Both network and targeted route pages now state those branches. Reviewed the saved route texts directly as design's route proof requires, and the original C6 tests still pass.

### Current planned and integration proofs

All commands ran on committed repair head `2dba713d88`. This keeps original planned proofs separate from B's added reproductions.

- `check repair-planned-purchase: 0 check-repair-planned-purchase-1794525049876-3394062.log`: `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`, 41 pass, 0 fail. Includes every original C1–C6 case and approval test unchanged, plus the six reproductions.
- `check repair-fixtures: 0 check-repair-fixtures-1794525047875-3394083.log`: the unchanged fixture runner passes, including terminal/nonterminal/schema write rules, spend arithmetic and existing-mode adoption.
- `check repair-meta: 0 check-repair-meta-1794525047918-3394089.log`: the unchanged corruption meta test passes.
- `check repair-types: 0 check-repair-types-1794525053656-3394087.log`: skills:typecheck passes.
- `check repair-purchase-types: 0 check-repair-purchase-types-1794525094247-3449420.log`: local tsc, strict ES2022/bundler flags, directly checks purchase-domains.test.ts and its imported product code. This supplements skills:typecheck, whose configured file list does not explicitly include the new command.
- `check repair-blueprint: 1 check-repair-blueprint-1794525137470-3499186.log`: `bun run test:satellite-network-blueprint` has exactly the `blueprint-v2-frontmatter` failure. The runner's expectedPhasesV2 row at line 71 still literally expects route per-site, contradicting plan D19's default route. Other blueprint fixture checks pass. This is a leaf-caused expectation correction, handed to A rather than weakened by B.
- `check repair-handoff: 1 check-repair-handoff-1794525092567-3394088.log`: original planned handoff-schema suite ends with 287 pass, two hook timeout failures in handoff-schema-write-destination. Same command and arguments retried once: `check repair-handoff-retry: 1 check-repair-handoff-retry-1794525154904-3475457.log`, 286 pass, the same two hook timeouts plus the work.parallel_max unreadable-pool test timeout. Both commands ended with Bun's own summary, not a killed/incomplete runner. No hook runtime or fixture implementation changed in this repair; write-destination's beforeAll copies whole skill/schema/workflow trees and exceeded the runner's 5s allowance. This is still red, not claimed passing or covered.
- Followed the red-check rule with `akrogon verify --known-red`: `verify leaf 2dba713d88623be5689463a782388315fe729534: green`, configured `check cheap: 0 check-cheap-1794525235398-3543047.log`. That verifies the configured checks only and does not clear the separate red handoff or blueprint commands. No head/base agreement is claimed for those commands and no base-red issue was filed. The handoff proof-command correction stays with A.

47 starts, 47 ends and 47 kept check logs agree after this pass, including earlier leaf activity. No covered operation, fixture resource or paid activity. No unmatched run or unfinished process. Temporary fixture networks were cleaned by the tests. Product worktree is clean, git diff --check passes, and the brief/design remain unchanged.

### Handed to A

- **F5/A F1, remaining verification:** correct the existing `expectedPhasesV2` purchase row in `.claude/workflow/scripts/test-satellite-network-blueprint.ts:71` from per-site to default, citing plan D19/brief criterion 6, then rerun `bun run test:satellite-network-blueprint`. Exception: correction of an existing test expectation. Product route already repaired in `3e993e11fc` and confirmed through the live resolver.
- **F9:** criterion 3 lacks isolating superseded-only, failed-exclusion and recorded-account-only cases. Use the existing makeNetwork/purchaseLog/registrarStub helpers and Bun test runner. Exception: proof lacks only cases the existing tools can run. Do not change the claimed outcomes or introduce proof machinery.
- **F10:** finish persistent per-site halt reporting and the NETWORK_INCOMPLETE aggregate result while retaining each site's original code/context. The current runHalt expectations assert the direct per-site code on the outer thrown error, whereas Q2/D17 require the aggregate result for unfinished site work. Exception: the aggregate repair requires reconciling/correcting existing error expectations, which B cannot change. Use the two-unavailable-site reproduction recorded in initial review; keep the explicit criterion 3–5 halt outcomes represented rather than weakening them.
- **V1, handoff proof-command correction:** `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` remains red on unrelated 5s test/hook timeouts after its one same-scope retry. Exception: needed proof-command correction under plan.synthesis's equivalence guard. A should record old/new command, reason, same tests/cases and deliberate-break evidence in implementation/report.md, using the existing runner's timeout control if appropriate, then obtain a full green run. The logs above preserve the current red evidence. Configured cheap is green and does not substitute for this proof.

No operator-only action is open. F1–F4/F6–F8 are repaired with current proofs; F5's product repair is complete but its existing expectation remains red. F9/F10 and the listed validation corrections remain required before merge. Request check.fix for A, with no merge verdict in this pass.

Phase guard: the first check.fix request refused the two frozen planning product paths until fresh Test-Change citations followed their latest touches. Added empty citation commit `ad5435d4d92cbbb5f76e374092099f7c0e7af265`. Its tree is identical to `2dba713d88`, so all current proof results still apply. No test expectations or product code changed in this commit. Final handoff head: `ad5435d4d92cbbb5f76e374092099f7c0e7af265`.

## 2026-11-13 check.review — repair re-check

Verdict: **fix**, one new repair-introduced blocker, F11.

Prior reviewed base/head: `b0af6392815c5a48566cdb238d8aacf0ceddc851` / `a3af04e48ca861a3d09d0e42143a464357684be0`.
B's repair handoff head: `ad5435d4d9`.
A's reported handed-off base/head: the same base / `6e771aa5ca9a17aa61dd59fbdbca9c834f982ef2`.
Reviewed head: `6e771aa5ca9a17aa61dd59fbdbca9c834f982ef2`.

Re-read the skill/references, brief, design, plan and current report. Reviewed the repair diff only, retaining the previous B repair's evidence. Independently computed the required range-diff: `check recheck-range: 0 implementation/check-recheck-range-1794525887930-4032878.log`. It shows the original four commits unchanged and the B/A repairs appended, with no rewritten original commit or main-branch commit to review. The rebase was the reported no-op. A's three new commits are `190f70c97a`, `c3e773a5d7`, `6e771aa5ca`.

### Earlier findings and proof judgment

- F1–F4, F6–F8: B's product repairs remain in place. Current full test evidence includes all six regression cases, with the expected F2/F7 aggregate-wrapper adjustment described below.
- F5/A F1: resolved. `190f70c97a` corrects only the blueprint expected route from per-site to default, matching plan D19 and the repaired blueprint. Read `check fix-blueprint: 0 implementation/check-fix-blueprint-1794525613826-3818726.log`; the actual blueprint fixture suite passes.
- F9: resolved. The new superseded-only case has network cap 100, prior live 88, quote 11.17, and superseded 12, so omitting the superseded record now changes deny to allow. The failed-exclusion case succeeds at 99.17 only while the failed 50 is excluded. The account-only case has network cap 1000 and recorded acct-a cost 90 plus quote 11.17 against account cap 100, independently asserting acct-a. Read the three deliberate-break logs in full: `check-fix-f9-superseded-red-1794525752227-3860815.log`, `check-fix-f9-failed-red-1794525754494-3864018.log`, `check-fix-f9-account-red-1794525757039-3866533.log`. Each fails its intended outcome, not loading or compilation.
- F10: the in-memory aggregation repair is confirmed. Site failures retain their codes/messages/context on site_outcomes, later available sites still buy, and NETWORK_INCOMPLETE is reachable. Run-scoped halts retain their own codes and stop. The new three-site reproduction plus reconciled expectations run red on the prior product (`check fix-f10-red: 1 implementation/check-fix-f10-red-1794525745265-3854782.log`, 29 pass/8 fail) and green after the fix (`check fix-f10-green: 0 implementation/check-fix-f10-green-1794525740833-3854039.log`, 37 pass). Read both logs. The change from direct site-code expectations to an aggregate wrapper keeps assertions on each original site code and the log's state/call behavior; it is supported by Q2/D17 rather than deleting those checks. Its new CLI persistence wiring has the separate F11 defect below.
- V1: accept the proof-command correction. The report records old `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`, new `bun test --timeout 30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts`, and the outside-leaf 5s timeout cause. The same unchanged file runs all 294 original cases with no filtering/skipping. Read back `check fix-handoff-corrected: 0 implementation/check-fix-handoff-corrected-1794525768534-3870331.log`, 294 pass/0 fail, and `check fix-handoff-break-red: 1 implementation/check-fix-handoff-break-red-1794525778854-3876052.log`, 294 pass plus the one deliberately failing probe. The probe is absent from the final diff. The correction meets the same-cases and red-detection equivalence guard.

Current evidence read back with akrogon log: `check fix-full-tests: 0 implementation/check-fix-full-tests-1794525785379-3896943.log` (45 pass/0 fail, after all retained product/test edits); `check fix-run-fixtures: 0 implementation/check-fix-run-fixtures-1794525787356-3901677.log`; `check fix-meta-real: 0 implementation/check-fix-meta-real-1794525799281-3918689.log`; `check fix-typecheck: 0 implementation/check-fix-typecheck-1794525794813-3903415.log`. The earlier `fix-meta` Bun test command ran zero tests and is correctly excluded by A's report. No configured full-check rerun is needed for this fix verdict.

Opened the purchase route and unchanged log-facts contract to follow the changed CLI output. No AREA.md changed, no lesson removal, and no new unrelated product area was reviewed.

### F11 — Repair writes invented log-facts units, breaking ordinary managed purchase runs

Introduced by `6e771aa5ca`, location `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts:536–542,554,564` (`unitsFor` and both writeLogFacts calls).

**Real source:** the existing network purchase dispatch in `.claude/workflow/scripts/run-satellite-update-replay.ts:1513–1529,1835–1851` runs one network session with network paths and log_path, without work.items. This matches the blueprint/default route's once-per-network contract. `contextFromHandoff` in `.claude/hooks/infrastructure/log-facts.ts:413–428` derives dispatched unit IDs only from work.items, yielding an empty unit set for these real handoffs. `checkContext` at lines 181–197 and the documented log-facts contract at line 501 require exactly that set and reject invented IDs.

The repair instead maps every purchase site_outcome into a log-facts unit whose unit_id is site_id. A normal site-1 therefore becomes an undeclared unit in a dispatch that has no work units. `writeLogFacts` calls parseLogFacts with the registered dispatch context before writing, so this is a real CLI contract failure, not an assertion-style concern.

**Proof:** `check recheck-cli-log-contract-actual: 1 implementation/check-recheck-cli-log-contract-actual-1794526021755-4130892.log`, read back in full. After configured dependency setup under the install lock, the proof reused makeNetwork/purchaseLog/registrarStub from the planned test fixture, called actual runPurchase on a bought site's registered log, derived context through actual contextFromHandoff for the standard default-route handoff with no work.items, and applied the CLI's exact site-outcome-to-unit mapping to the real log reader. Registrar calls: 0. Original empty units are accepted. The generated site-1 done unit fails:

> log-facts-unresolved: units must list exactly the dispatched unit ids; extra unit ids: site-1

The proof driver and fixture network were created under the run's TMPDIR and removed through finally/context-manager cleanup. The first `recheck-cli-log-contract` attempt passed a Python program over stdin, which run-check did not forward, and executed no scenario; its empty exit-0 log is not proof. The actual command above passes the driver through python3 -c and produces the concrete rejection.

**Consequence today:** on a successful registered-site purchase/resume under a real managed dispatch, the DONE write throws UnresolvedLogFacts; the CLI catch then treats that as a generic failure and writes FAILED with empty units, so a completed purchase is reported failed. On a DomainPurchaseHalt with site_outcomes, the FAILED log write itself rejects the same extra IDs, masking the original site result and leaving its required record unwritten. Unmanaged unit tests bypass this context check, which explains the green 45-case suite.

**Criterion/gap:** plan D1's handoff outputs.log_path/writeLogFacts contract and F10's required durable per-site outcomes. Keep log-facts units equal to the actual dispatched work set. Persist per-site results through a permitted output/log representation rather than making site IDs into dispatch units. Add the smallest regression at the CLI/log-writer boundary using a registered no-work.items handoff, covering success and site failure. The existing log-facts writer/context APIs are available; no missing proof machinery, live action or operator access is involved.

### New Test-Change trailer judgment

| Commit | Paths and source | Judgment |
|---|---|---|
| `190f70c97a` | `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; plan D19/brief criterion 6 | Accepted: the old route expectation contradicts the settled network dispatch. |
| `c3e773a5d7` | `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`; F9 criterion-3 isolation and F10/Q2/D17 aggregation | Accepted: new isolation cases have concrete deliberate-break evidence; changed site-error expectations still assert every original per-site code and retain state/call assertions. |
| `6e771aa5ca` | `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` and `scripts/purchase-domains.ts`; F10 outcome transport/CLI | Accepted source for these frozen planning product paths, which do not match the ordinary test-file path rule. The source does not excuse the introduced log contract defect F11. |

No product edits or commits in this review. 65 check starts, 65 ends and 65 kept logs agree, including both probe attempts and the range-diff. No paid/live operation, no grant or operator-only action, no unfinished process, and a clean product worktree. Verdict fix solely for F11, which was introduced by the repair. Request check.repair for B.

## 2026-11-13 check.repair — F11

Repair start: `6e771aa5ca9a17aa61dd59fbdbca9c834f982ef2`.
Reproduction commit: `88477b7cc`.
Fix/head: `16a11cc1f29ca57dc618c6d79a5ee833af5e24d7`.

F11 is repaired. Removed unitsFor and checked every CLI log write: both the DONE and FAILED paths now keep dispatch units empty, as the network handoff requires. Each writes a JSON log body with summary and the full site_outcomes array, retaining result, code, message and context. No dispatcher contract, handoff input, brief, design or prior expectation changed. No fallback, dependency or production guard was added.

Why the prior F10 repair missed it: its reproduction exercised runPurchase and inspected the in-memory error, without running the CLI's writer against a registered dispatch context. The new single regression covers the actual command, preloads the existing openDeclaredOutputWindow API against an isolated .spec, confirms that the handoff resolves to zero dispatched units, and executes both registered-log success and failed-log error paths without Registrar calls. It asserts process status, parseable DONE/FAILED facts with empty units, and the persisted per-site result and failed run's original code/context. The window, handoff, log and preload are all fixture-owned and cleaned in finally. Searching unitsFor and CLI units/site_outcomes writes found the two affected write sites; both now use the same permitted body representation.

Before product edits:
- `check repair-F11-cli-red: 1 implementation/check-repair-F11-cli-red-1794526285627-40860.log` — actual registered CLI exits 1 where success requires 0, rejecting extra unit id site-1 inside writeLogFacts.
- The earlier drafting run `check repair-F11-red: 1 implementation/check-repair-F11-red-1794526244246-31650.log` reproduced rejection in the reader, but its absolute handoff reference did not resolve a managed context. The fixture was corrected before the reproduction commit to use the framework's logical /.spec handoff reference; the final red command above exercises the actual registered CLI. Neither run changed product code.

After the fix:
- `check repair-F11-green: 0 implementation/check-repair-F11-green-1794526302629-44694.log` — both actual CLI paths pass, 12 assertions.
- `check repair-F11-planned: 0 implementation/check-repair-F11-planned-1794526328430-54583.log` — the planned, unfiltered `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`, 46 pass/0 fail. All original planned criterion cases and A's F9/F10 proofs remain unchanged and pass alongside the regression.
- `check repair-F11-handoff: 0 implementation/check-repair-F11-handoff-1794526329492-54589.log` — accepted corrected command `bun test --timeout 30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts`, 294 pass/0 fail.
- `check repair-F11-types: 0 implementation/check-repair-F11-types-1794526328795-54588.log` — strict local TypeScript check of purchase-domains.test.ts and its product imports passes.

Each cited log was read back with akrogon log. All post-fix runs used committed head 16a11cc1f and are later than the final retained test/fixture change. Configured dependency setup ran under the install lock before the proof. Earlier green fixture/meta/blueprint proofs remain applicable because their inputs did not change in this fix. The final merge move will run configured verification on this head.

The reproduction commit's Test-Change cites F11's real network dispatch source. The product commit's Test-Change supplies the fresh citation required for the frozen command path and names the zero-work-items log contract. Only one reproduction test was added for F11, and no existing expectation changed. Product worktree is clean and git diff --check passes.

71 starts, 71 ends and 71 kept check logs agree before the merge move. No covered/paid/live operation, no operator action, no unfinished process or temporary fixture remains. No reusable Nit is retained. All initial/re-check Fixes are now resolved; nothing is handed to A. Request merge.

Final merge verification: the first phase request correctly required a fresh receipt, so ran akrogon verify on committed head `16a11cc1f29ca57dc618c6d79a5ee833af5e24d7`. Result: `verify leaf 16a11cc1f29ca57dc618c6d79a5ee833af5e24d7: green`; configured `check cheap: 0 implementation/check-cheap-1794526426654-76298.log`, read back with akrogon log. No code changed after the proof runs. Final check start/end/log counts: 73/73/73. Retrying the merge phase with the green receipt.

## 2026-11-13 merge — red wake, attempt 2c86fd6d-6b0a-4342-bc9a-3ddab76849e2

The command applied the rebase; no fetch, rebase, code edit or commit by this merge seat. Target/base: `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Prior holder head: `16a11cc1f29ca57dc618c6d79a5ee833af5e24d7`. Current applied/tested top: `70a66041f32847e09789e9cf4af557401904f75c`, clean worktree.

Land's red verification run `b7294e61-0302-4ad2-86be-8edd38c5629b` invoked exactly `bun run framework:verify`, scope merge, and ended exit 1 with its own complete runner summary. Read its kept output through `akrogon log implementation/check-verify-1794527792663-590221.log`. The receipt lists only `(script) test:motion-probe` as failing. All 12 motion-probe Playwright tests passed; the subsequent local blepsis probe stage processed reveal/accordion/drawer/disconnected, then failed for fade in page-measure.mjs at the CDP call:

> error: CDP Emulation.setFocusEmulationEnabled timed out

The leaf diff against the applied base contains no motion-probe runner, page-measure, browser configuration, browser dependency or lockfile change. package.json only adds the purchase-domains test file to the purchase unit command. No plausible cause in this leaf's diff. Following the lifecycle red-with-no-cause rule: rerun the same merge verification once on this unchanged top through `akrogon verify --attempt 2c86fd6d-6b0a-4342-bc9a-3ddab76849e2`. No proof-command correction or test expectation change is made.

The one unchanged-head retry also ended red: run `1155c7df-040a-4860-9646-f646a438481d`, exact command `bun run framework:verify`, tested top `70a66041f32847e09789e9cf4af557401904f75c`, base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Kept output: `implementation/check-verify-1794528455890-1040210.log`, read through akrogon log. Motion-probe now passed, including all five blepsis pages and its visibility unit tests. The retry's sole failure is a different unchanged test in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10657`, `capture enforces its settle bound while a page task blocks the order proof`:

> Expected: < 1800
> Received: 2569

The workers-deploy suite ended with its own summary (581 pass/1 fail), and the full framework run completed normally with exit 1. The leaf changes no workers-deploy capture code, its test, timing bound, shared page-measure code or browser dependency. No plausible cause in this leaf's diff. The original motion-probe failure is inconsistent, but the full retry is not green and cannot clear merge. Running the required `akrogon verify --attempt 2c86fd6d-6b0a-4342-bc9a-3ddab76849e2 --known-red` on the same unchanged top before choosing the prescribed ending. No test expectation or proof command is corrected at merge.

Known-red result: `verify known-red 70a66041f32847e09789e9cf4af557401904f75c: fail` (exit 1). The base has an existing whole-green merge receipt, so the verifier correctly did not run another base pass: base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`, run `1a89947f-4fa6-4869-b21e-c4954835f2f0`, command `bun run framework:verify`, exit 0. A green base cannot cover this red head. No head/base known-red agreement is possible here, and no base-red issue was filed.

Merge ending: check.fix, not merged. The original motion/CDP failure cleared on retry, but the current capture timing failure blocks. No file was edited in the product worktree, no test was weakened, no push or merged --check was attempted. The rebased top remains `70a66041f32847e09789e9cf4af557401904f75c` and descends from the recorded target `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`.

A's required narrow reproduction on the rejected head is:

```sh
akrogon run-check --name capture-settle-rejected -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a page task blocks the order proof'
```

This preserves the configured workers-deploy runner flags and selects the failing test at the real boundary; do not rerun the whole framework merge suite on run-check. Judge whether the timing failure is a product defect or needs a proof-command correction under the plan.synthesis equivalence rule. The test's own 300000ms allowance does not explain its failed elapsed-time assertion. Keep the rejected command/logs, target/head, reproducing red evidence (for a product repair), and corrected/rerun evidence in implementation/report.md as the merge-repair workflow requires. Purchase tests themselves passed 46/46 during the failed full retry. No operator permission or widened live action is needed for the recorded fixture reproduction.

## 2026-11-13 check.review — after red-merge handback

Verdict: **ready for a new merge verification**, not a green merge receipt.

Prior rejected/reviewed head and current head are identical: `70a66041f32847e09789e9cf4af557401904f75c`. Base remains `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. A made no code, test, fixture, configuration or dependency change and no refresh/rebase in this pass. `git diff 70a66041f32847e09789e9cf4af557401904f75c..HEAD` is empty and the worktree is clean. Consequently there is no new repair commit or main-branch change to review, and no range-diff refresh condition to exercise.

Re-read the required skill/references, brief/design, plan, current report and the prior merge record. The report preserves the rejected full command `bun run framework:verify`, its base/head, the 2569ms versus <1800ms failure, and the successful narrow rerun on that same rejected head. Read back `check capture-settle-rejected: 0 implementation/check-capture-settle-rejected-1794528555783-1443376.log`: the actual capture test `capture enforces its settle bound while a page task blocks the order proof` passes with all five assertions in 573.89ms, 1 pass/0 fail. The narrow runner retains --isolate and --timeout=30000; it selects the failing test rather than replacing the full merge suite. The test's elapsed bound and product code are unchanged.

This is neither a product repair nor a proof-command correction. The report's environmental-flake explanation is a causal hypothesis supported by the two different timing failures and this isolated pass, not evidence that the full-suite command is now green. No fail-before product-repair requirement or proof-command equivalence substitution is claimed. The rejected full-suite receipts and the failed known-red judgment remain recorded above. The narrow pass does not clear or replace them.

Read back the new configured leaf verification: run `bbe35f21-a38d-43e4-8a10-02ac8f01ed38`, scope leaf, same head/tree, command `bun run framework:verify:cheap`, exit 0; kept log `implementation/check-cheap-1794528614201-1447176.log`. All original purchase criteria and F1–F11 repairs remain unchanged. Their earlier proofs still apply, including 46 passing purchase tests on the rebased head during the full merge retry. No documented behavior changed, AREA.md changed, test expectation was weakened, or new Test-Change trailer is needed for this empty diff.

No new concrete defect was introduced, and no unresolved leaf-owned criterion needs another repair. Return to merge to require a fresh full merge verification under a new held attempt; do not land on the green leaf receipt or narrow test alone. No new reusable Nit, operator action, covered operation or resource cleanup. The audit agrees at 80 check starts, 80 ends and 80 kept logs. No product edits or commits by this review seat.

## 2026-11-13 merge — red wake, attempt 5da3c8b2-fa28-4006-9802-3d9ba57aaa6e

The command applied the rebase onto `a6f4f7379a0326a5f19c3e98a3fd298165bf8150`; prior holder head `70a66041f32847e09789e9cf4af557401904f75c`, applied/tested top `917c8811715f82720cc2b0ad3b2aedec8f878d4e`. Clean worktree. Range-diff of `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe..70a66041f32847e09789e9cf4af557401904f75c` against `a6f4f7379a0326a5f19c3e98a3fd298165bf8150..917c8811715f82720cc2b0ad3b2aedec8f878d4e` shows all 24 leaf commits equivalent. No fetch, rebase, product edit or commit by this seat.

Land run `ca61b8f8-81e9-407b-a807-a9c3aeae07c5` ran exactly `bun run framework:verify`, merge scope, exit 1. Read back `implementation/check-verify-1794529683910-1813424.log` through akrogon log. Its only failed titles are in `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts`:

- `private browser boundary > after a font check ends its private browser and runtime are gone; the version read cleans up the same way`: line 399, assertion `private browser port observed while held`, expected not null, received null.
- `private browser boundary > the private launch picks CDP_BROWSER_BINARY, then CHROME_PATH, then the pinned Chromium — never PATH — and chromeVersion is its --version`: capture-chain-evidence.ts:207, `CHAIN_FONT_REFUSED site-2 http://127.0.0.1:37141/: browser navigation failed: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:37141/`.

The satellite runner ended with its own complete summary: 201 pass / 2 fail, 203 tests across 37 files. The framework command completed normally with exit 1. The leaf diff changes no private-browser test, font-check capture implementation, browser dependency, lockfile or runtime helper. package.json changes only the purchase test list. No plausible cause in this leaf's diff. Following the shared rule, run exactly one full merge retry on this unchanged head: `akrogon verify --attempt 5da3c8b2-fa28-4006-9802-3d9ba57aaa6e`. No test expectation or proof-command correction. No grants or live Registrar calls apply.

The required unchanged-head full retry is green: run `4f08899b-83d0-4dde-92d6-efe4531874c9`, exact command `bun run framework:verify`, scope merge, exit 0, tested head `917c8811715f82720cc2b0ad3b2aedec8f878d4e`, tree `c5547a7d051a5f24f4cf6cd3d87a53197dbdc53e`, target/base `a6f4f7379a0326a5f19c3e98a3fd298165bf8150`. Kept output `implementation/check-verify-1794530425743-2139805.log` read back through akrogon log. Both previously failing private-browser titles pass; satellite-network finishes 203 pass / 0 fail and workers-deploy finishes 582 pass / 0 fail. The previously rejected capture-settle test passes at 592.34ms. Purchase unit proofs finish 46 pass / 0 fail and the fixture runner passes. Full runner ends normally and the verifier prints `verify merge 917c8811715f82720cc2b0ad3b2aedec8f878d4e: green`.

Judgment: initial run `ca61b8f8-81e9-407b-a807-a9c3aeae07c5` is **inconsistent**, cleared only by the full identical-command, identical-head retry, not a narrowed proof. No known-red cover or base-red filing is needed. No product changes or new test citations. No advisory failure, reusable Nit, grant use, live Registrar call, operator action or resource cleanup in this pass. Proceed to merged --check, then the command-owned push. Completion owner's briefs read: purchase-command and early-check under domain-lane.

Final gate: `akrogon phase purchase-command merged --slot B --check --attempt 5da3c8b2-fa28-4006-9802-3d9ba57aaa6e` returned `ok`, exit 0, on the tested head. No trailer repair was required. Calling the command-owned merge/push with this same attempt and head.
