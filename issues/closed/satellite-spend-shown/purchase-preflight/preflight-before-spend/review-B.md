# Slot B review

Base `42c14b81ff450f05d54aa2380710c246b172c46c`  
Reviewed head `b49b86a1df6436f9abca1521e46998be6255e268`  
Verdict `fix`

## Fixes

- **F1. Preserve preflight outcomes when the purchase index rebuild fails.** An operator can edit the live purchase log during recovery from an unconfirmed registration. The domain-lane purchase-command decision C2 explicitly supports recording the invoiced `approval.registration_cost` and rerunning. A malformed edit, such as a quoted amount, makes `sumPriorSpend` throw inside the new preflight (`purchase-domains.ts:375`). The catch adds `not_run` outcomes, but the preflight then reaches the `finally` at line 554. After releasing the lock, `rebuildPurchaseIndex` reads the same log and throws a new halt without those outcomes. The managed CLI writes `site_outcomes: []`. The diagnostic `check review-b-masked-halt: 0` (`implementation/check-review-b-masked-halt-1795516145430-3034330.log`) reproduced an actual CLI exit 1 with `PURCHASE_LOG_INVALID`, an empty outcome list and the lock released. This violates the brief's requirement for every preflight halt and design correction 4. Repair should preserve the preflight halt and its context through cleanup. Cover the malformed live log at the managed output boundary.
- **F2. Correct the purchase skill's lock description.** A worker following `.claude/skills/dev-cf-domain-purchase/SKILL.md:121` is told the recorded-approval check runs inside the lock. The command it invokes reads and checks that approval at `purchase-domains.ts:304–313`, before acquiring the lock at line 350. The skill gives the worker the wrong concurrency guarantee when diagnosing a changed approval during a purchase attempt. It also keeps a separate instruction to verify per-account settings before mutation without saying what the command owns. Criterion 5 requires the prose to describe the code step. Describe the recorded approval and the locked early-check and totals step at their actual boundaries.

## Verification

- The implement `akrogon verify` leaf receipt `1288c842-45b6-4bf9-b429-7eb3a0a1d7ed` matches the reviewed head and base. Its `cheap` exit is 0 (`implementation/check-cheap-1795515889041-2978873.log`), including 351 passing wiring tests. This review used that receipt.
- The implementation's whole-file run contains the same PB cases as the individually filtered plan commands, with 52 passing cases at the reviewed head. No runner or filter change in the diff suppresses a planned case. Slot B ran the plan commands from the repo root through `akrogon run-check` using the literal PB prefixes and read the logs back. Each passed its selected case.
  - `check review-b-pb1: 0` · `implementation/check-review-b-pb1-1795516062991-3022301.log`
  - `check review-b-pb2a: 0` · `implementation/check-review-b-pb2a-1795516062978-3022302.log`
  - `check review-b-pb2b: 0` · `implementation/check-review-b-pb2b-1795516062984-3022304.log`
  - `check review-b-pb3: 0` · `implementation/check-review-b-pb3-1795516063005-3022300.log`
  - `check review-b-pb4: 0` · `implementation/check-review-b-pb4-1795516062985-3022303.log`
- The implementation report listed the purchase-suite constituents instead of a complete run of the planned alias. Slot B ran `bun run test:cf-domain-purchase` on the reviewed head. `check review-b-purchase-suite: 0` (`implementation/check-review-b-purchase-suite-1795516065090-3022305.log`) shows 26 fixture cases and 87 Bun tests green. The kept planning logs show PB1, PB2a, PB2b and PB3 red for the behavior under review. PB4's unconditional-check break produces an extra call.
- The purchase skill, quickref, per-network and per-site procedures, satellite runbook and blueprint were checked. The blueprint still points to the tracked purchase command. No AREA.md changed. A tracked-tree search under `.claude/` found no references to the removed purchase subroutine, halt code or empirical-verification file. The bare relative name `validation/preflight` is still used by unrelated skills. The purchase skill's catalog, its declared-inputs row and its references are clear. F2 covers the remaining documentation defect.
- The prerequisite's landed helper intentionally skips tokens on accounts serving only `existing` sites (`27ed8efb4e)). This review followed the brief's instruction to reuse that helper unchanged and the prerequisite's later explicit decision over the older design description of mixed-mode token reads. No paid or live calls were made.

## Test-Change trailers

Checked `origin/main..HEAD` against akrogon's `src/test-files.ts`. The four trailers cover every test path changed in the range.

- `42827a6b33` · `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` · the seam stub and new PB cases match brief criteria 1–4.
- `c449471237` · `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` · the list expectation changes. The brief explicitly requires dropping `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE`, and the exported code is removed in the same commit.
- `988f86f0c4` · `.claude/hooks/tests/validate-handoff-schema.test.ts` · the declared-inputs row is removed in the same commit as its subroutine. The brief explicitly requires that removal.
- `b49b86a1df` · `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` · `checkEarlyDomains` batches per account, so the two assigned accounts produce two calls in PB2a. The fresh purchase writer always includes registration cost, and `spendFromPurchaseLogRecord` permits a cost-free non-failed log only for an adoption. The updated C4/C5 fixture records model the supported purchased and registering logs while keeping their outcome assertions. Current-head proof includes all changed cases.

## check.repair · 2026-11-24

Slot A reported two Nits and no additional Fixes. This pass repaired F2 and routed F1 to A.

- **F2 fixed in `c29bbb5232bd77ef7bc56b975f21fc4bcdb7e360`.** Before, Step 1 said the command ran “the recorded-approval check, the early domain check, and the spend-cap totals check inside its lock.” It now says the command “checks the recorded approval for pending work before acquiring the purchase lock” and “runs the early domain check and checks the spend totals under the lock before any registration POST” when a new-mode site still needs purchase work. This agrees with `purchase-domains.ts:304–313,350–376` and removes the standalone per-account verification instruction. The criterion 5 diff contains only this paragraph. `check review-b-repair-handoff-schema: 0` (`implementation/check-review-b-repair-handoff-schema-1795516277269-3055004.log`) passed 305 checks. The product, purchase tests and their inputs for criteria 1–4 did not change in this pass.

### Handed to A

- **F1.** Preserve the preflight halt and its site outcomes when cleanup encounters the same malformed live log. The repair needs both product code and a red-first CLI regression. The existing malformed-live-log test checks only the code and filename after the site is marked purchased, the archive test does not exercise the live-index read, and the existing managed CLI test does not exercise this preflight halt. Reuse its managed CLI fixture to assert the original halt and every in-scope site as `not_run`, with the lock released. The review diagnostic above shows the empty outcome list on the rejected implementation.

## check.review re-check · 2026-11-24

Base `42c14b81ff450f05d54aa2380710c246b172c46c`  
Prior reviewed head `b49b86a1df6436f9abca1521e46998be6255e268`  
Reviewed head `2f6dfb803a5f0b448b8d8f22bf67ad88b9d202c1`  
Verdict `fix`

The branch kept its base. The repair diff contains B's Step 1 correction, A's PB5 regression test and A's cleanup change. No AREA.md changed.

- **F1 confirmed fixed for the reported case.** The managed CLI keeps both `not_run` outcomes and releases the lock when the malformed live log stops preflight. `check pb5-red: 1` (`implementation/check-pb5-red-1795516881953-3484183.log`) shows the original empty list on the test-only commit `45360ea7f1`. The implementation's `pb5-green` predates the final lint amendment, so B reran the test on `2f6dfb803a`. `check recheck-b-pb5: 0` (`implementation/check-recheck-b-pb5-1795517667482-3935945.log`) passes.
- **F2 confirmed fixed.** `SKILL.md:121` matches when the purchase command checks recorded approval and acquires its lock.

### Fix introduced by the repair

- **F3. Report a distinct purchase-index failure alongside an in-flight halt.** A buyer can run the normal managed purchase route in a checkout whose generated `09-network` directory is read-only while the ledger and per-site output folders are writable. If the first site's registration succeeds and a later Registrar workflow rejects payment, `settleOutcome` persists both updates before throwing `CF_REGISTRATION_REJECTED`. The end-of-run index write then fails in `domain-purchase-core.ts:206–210,926–935`. At `purchase-domains.ts:561–568`, the new catch saves the index error in a local variable. The in-flight throw skips the statement that would surface it, and the CLI failure output at lines 638–650 only carries the registration halt. The operator sees no filesystem error or index path, although `phases/per-network.md` step 6 requires the index rebuild and `phases/account-status-report.md` step 3 reads the index. A status report can therefore read a stale index after an actual registration without the purchase failure report identifying that the index is stale. The read-only directory is reachable through the caller-supplied `network_root`, and this is a distinct failure from F1's duplicate malformed-log read. `check recheck-b-index-write: 0` (`implementation/check-recheck-b-index-write-1795517701988-3938726.log)) used the real filesystem and purchase runner with simulated Registrar replies. The test-only head surfaced `EACCES`. The repair surfaced only `CF_REGISTRATION_REJECTED` with no cause. Both had a registered site and an unchanged index. Preserve the primary halt and outcomes while surfacing the independent index failure with its path and error. This is a regression in the existing index rebuild contract and violates the rule against silently dropping an error.

### Evidence and trailer

- The final leaf verify receipt `6b69deea-31e8-4f34-854c-f4ff3243e51f` matches the reviewed head, tree and base. `cheap` exited 0 (`implementation/check-cheap-1795517477075-3778641.log`). This review used that current receipt.
- On the final amended head, the plan's individually selected PB1/PB2a/PB2b/PB3/PB4 each passed. Read-back logs are `implementation/check-recheck-b-pb1-1795517667413-3935944.log`, `implementation/check-recheck-b-pb2a-1795517667426-3935943.log`, `implementation/check-recheck-b-pb2b-1795517667424-3935948.log`, `implementation/check-recheck-b-pb3-1795517667471-3935949.log` and `implementation/check-recheck-b-pb4-1795517667413-3935946.log`. `check recheck-b-purchase-suite: 0` (`implementation/check-recheck-b-purchase-suite-1795517669791-3935947.log`) passed 26 fixtures and 88 Bun tests. No live or paid calls occurred.
- `45360ea7f1` carries the only new `Test-Change:` trailer and names the exact `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` path. It cites the operator's hand-edit recovery path from F1. The diff adds PB5 and retains all prior cases, settings and assertions.

## check.repair round 2 · 2026-11-24

Reviewed head `2f6dfb803a5f0b448b8d8f22bf67ad88b9d202c1`. F3 is the sole open Fix. The earlier repair taught the cleanup to preserve the primary halt, which closes F1 when both reads fail on the same malformed log. The same catch discards unrelated failures from the index rebuild, which is F3. PB5 exercises the duplicate malformed-log case. DS1 exercises Registrar refusal with a writable index. The index fixtures exercise writes without a simultaneous purchase halt. The kept diagnostic `check recheck-b-index-write: 0` (`implementation/check-recheck-b-index-write-1795517701988-3938726.log`) confirms the separate filesystem failure disappears at the reviewed head. No existing committed test asserts that both failures reach the caller.

### Handed to A

- **F3.** The cleanup code and a red-first regression must change together. Reuse the purchase runner and Registrar fixtures to cover a successful site followed by a registration refusal and a separate index write failure. Assert the primary halt and its site outcomes, the independent index failure with its error and path, and lock release. Keep PB5 green.

## check.review re-check round 2 · 2026-11-24

Base `42c14b81ff450f05d54aa2380710c246b172c46c`  
Prior reviewed head `2f6dfb803a5f0b448b8d8f22bf67ad88b9d202c1`  
Reviewed head `aafcb66eb76b7e69e6a80ffd23a4efc7591b0595`  
Verdict `ready`

- **F3 closed.** The repair preserves `CF_REGISTRATION_REJECTED` and its site outcomes when rebuilding the index independently fails. PB6 verifies that the halt exposes the index path and `EACCES`, the first site is `done`, the second is `failed`, and the lock is released. The managed CLI uses the halt's message and outcomes in its failure report. A rebuild error alone still propagates after cleanup. `check pb6-red: 1` (`implementation/check-pb6-red-1795518020320-4042480.log`) failed on the now-reported `EACCES` assertion at the test-only commit `2d24f9af97`. `check round2-b-pb6: 0` (`implementation/check-round2-b-pb6-1795518305772-4085958.log`) passes on the repaired head.
- **F1 and F2 remain closed.** `check round2-b-pb5: 0` (`implementation/check-round2-b-pb5-1795518305786-4085960.log`) confirms the malformed live log still preserves every `not_run` outcome and releases the lock. The skill's approval and lock description remains accurate. The per-network procedure and account-status-report pointer still match the paths used. The repair changes no docs or AREA.md. No new blocking findings.
- The plan's individually selected PB1, PB2a, PB2b, PB3 and PB4 passed on the repaired head. Kept logs are `implementation/check-round2-b-pb1-1795518305732-4085955.log`, `implementation/check-round2-b-pb2a-1795518305730-4085956.log`, `implementation/check-round2-b-pb2b-1795518305733-4085961.log`, `implementation/check-round2-b-pb3-1795518305773-4085959.log` and `implementation/check-round2-b-pb4-1795518305732-4085957.log`. Read-back of `check f3-suite: 0` (`implementation/check-f3-suite-1795518140013-4051831.log`) shows 89 Bun tests and 27 fixture cases. The report's fixture count is off by one. The `cheap` verify receipt `ab9f4dcd-16e3-4258-8784-0c978d642421` matches the reviewed head, tree and base and exited 0 (`implementation/check-cheap-1795518164586-4052421.log`). No live or paid calls.
- The branch kept its base. The only new `Test-Change:` trailer is on `2d24f9af97`, names `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, and cites F3's supported route with a read-only index directory. PB6 is added without changing existing cases, assertions or runner settings.
