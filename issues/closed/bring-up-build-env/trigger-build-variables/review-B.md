# Slot B review, 2026-12-01

Base `62a67b1670a48179bf694700b76396d29fef9635`, reviewed head `198001547a3922b05beafebcb2150757484fcb23`. Verdict `fix`.

## Fixes

- **F1. Cloudflare rate limiting can leave a confirmed EmDash cutover without its original DNS records.** Go-live deletes conflicting records before `attachEmdashGoLiveConfig` calls the Builds variables PATCH (`deploy-core.ts:4086–4099,3754–3756`). Cloudflare can return HTTP 429 when concurrent API traffic on the same user or token exhausts the limit. Once retries are exhausted, `cf-rest.ts:173` throws `CF_API_RATE_LIMIT_EXCEEDED` before the setter's `BUILDS_TRIGGER_FAILED` mapping. `shouldRestoreAfter` (`deploy-core.ts:1638–1646`) skips that code, so it never attempts to recreate the records. The quota branch has the same control flow. Criterion 4 requires the failure code and restoration when the PATCH is rejected. I ran the existing real-client go-live rollback test with a temporary preload changing only its rejected PATCH fixture from HTTP 500 to 429. It received `CF_API_RATE_LIMIT_EXCEEDED`. Keep the rollback proof at the HTTP boundary and exercise the retry-exhaustion response. [Cloudflare API rate limits](https://developers.cloudflare.com/fundamentals/api/reference/limits/)
- **F2. An accepted environment variable name can disappear from both triggers.** Direct prep accepts `build_env: ["__proto__"]` under the exact name rule in criterion 1, writes it into `worker.build_env`, and the CLI's actual Bun process environment resolves an exported string for that key. In `deploy-core.ts:3043–3052`, writing that string into a plain object's inherited `__proto__` setter creates no own entry. The production serializers omit it, and static bring-up skips the preview PATCH when that is the only name. The diagnostic used both schema clauses, the real `readSecret` and the accumulator operation. Both schemas accepted it, the read succeeded, and the accumulator returned an empty key list. This violates criteria 2 and 4's requirement to send each accepted declared name. Cover the accepted key at the HTTP boundary.
- **F3. Static rerun tests can pass with the wrong PATCH contents.** T2.1 checks both bodies and their ordering on the first bring-up, then checks only per-trigger PATCH counts on the recorded-UUID rerun (`deploy-core.test.ts:15063–15088`). A rerun that sends a different body, changes a secret flag, or sends the preview values after the build POST would still pass. Criterion 2 and the plan require the same set again before the build. Compare both rerun bodies and their order against that run's build POST. The no-name/empty cases at lines 15091–15119 also filter to PATCHes, so an added preview variables GET would pass despite the criterion requiring zero preview variables calls.
- **F4. EmDash tests don't prove either required read-back comparison.** The HTTP fake echoes SITE and BUN_VERSION from the PATCH (`deploy-core.test.ts:14950–14960`). T4.1 and T4.2 prove the outgoing body and that a null secret read-back is allowed. Removing either SITE or BUN_VERSION comparison from `assertEmdashTriggerVars` (`deploy-core.ts:3019–3036`) would still pass both cases. The REST tests prove the GET and its returned values separately. Criterion 4 requires the action to check both expected values. Supply a mismatched SITE or BUN_VERSION on the real-client path and assert the resulting halt before the build for each key.

## Nits

- **F5. Schema formatting obscures the only two semantic edits.** Parsing both schemas and removing each new `build_env` property produced JSON equal to base, while the combined textual delta is 546 additions and 127 deletions. The churn has no runtime effect. A second semantic change hidden by it would raise this to a Fix.
- **F6. The prep input descriptions omit the non-dry-run and non-join conditions.** I checked both edited declarations and the unchanged bring-up and go-live procedures, quick reference, blueprint and reference index. The prose can be read as requiring values on a dry run. The dry-run and unconfirmed paths currently pass their implementation tests, and the phase docs distinguish the modes. A demonstrated workflow that refuses a valid preview on this basis would make the wording a Fix. No changed `AREA.md`, dead doc link or indexed path.

## Verification

- Current committed head and clean worktree confirmed with Git. `git diff --check` passed. No deploy suite, hooks suite or runner filters changed in the branch.
- Reviewed the kept final suite receipts. `bun run test:cf-workers-deploy` ran 669 tests across 11 files with zero failures (`implementation/check-impl-proof-cf-workers-deploy-1796134812369-748975.log`). `bun run hooks:verify` exited 0 and ran the new handoff case (`implementation/check-impl-proof-hooks-verify-1796134921550-760466.log`). `bun run validators:verify-secret-env` passed and also ran in the green cheap suite. The implementation report ties the green `akrogon verify` receipt to the reviewed SHA (`implementation/check-setup-1796134932778-880333.log`, `implementation/check-cheap-1796134971808-880333.log`).
- Read the deliberate-break logs for reserved names, missing preview PATCH, late read, missing EmDash entries and missing escaped redaction. The two direct redaction runs supply red exits after the earlier combined shell command swallowed its exit. The saved test runs are newer than their affected files. No criterion proof command was replaced.
- B diagnostics read back through `akrogon log`: `check review-b-golive-patch-429: 1 implementation/check-review-b-golive-patch-429-1796135219267-951771.log`; `check review-b-build-env-string-keys: 0 implementation/check-review-b-build-env-string-keys-1796135270891-962352.log`. The latter exited normally and printed that the accepted key was lost. No live or paid call ran. The earlier N3 observation covers a single preview secret write and authenticated cleanup, with mixed production bodies covered by fake transport as designed.

## Test-Change trailers in origin/main..HEAD

- `1418fbc553`, deploy-core test — adds the new brief cases and preview transport stubs. The existing production handlers still match the same route.
- `1418fbc553`, emdash-profile test — adds entries-form/secret-setter cases from criteria 2 and 4. Existing legacy setter coverage remains.
- `1418fbc553`, validate-handoff-schema test — adds the optional declaration and passing-handoff assertions required by criterion 1.
- `c4e72547ce`, deploy-core test — adds the EmDash dry-run case required by criteria 3 and 4.
- `b6f50c79ae`, deploy-core test — fixes new fixtures against real consumers. `workerSettings` parses `bindings`, unconfirmed go-live really calls `dnsRecords`, and the previous placeholder address is preserved by `recordAlreadyCorrectForWorker`. The assertions are unchanged.
- `f3f65b4a3a`, deploy-core test — adapts fake clients to the actual entries call and preserves observed fake events. Updates the existing source assertion to the criterion-2 call site, as the plan anticipated.
- `f3f65b4a3a`, emdash-profile test — adds the required fake interface member without changing existing assertions.
- `198001547a` has no trailer. Its verifier change is under `scripts/` and outside the changed-file rule in `src/test-files.ts`. The implementation report gives an older SHA for the first red-first commit. The current commit is `1418fbc553` and the current proof receipts are independent of that reference.

## check.repair, 2026-12-01

Repair starts from reviewed head `198001547a3922b05beafebcb2150757484fcb23`. B owns A’s schema-formatting Fix (F5 here), the criterion 2 test correction (F3) and the missing criterion 4 read-back cases (F4). The schema edit preserves parsed contracts, and the test edits exercise unchanged product behavior.

### Handed to A

- **F1** — EmDash go-live rejects the variables PATCH with HTTP 429 after retries and skips DNS restoration. The product fix needs a new regression proof for retry exhaustion and restoration. The existing HTTP 500 test passes on the broken head and cannot accept that repair. The review diagnostic gives the fail-before error code and the linked source traces the rollback gate.
- **F2** — `readBuildEnvValues` drops the accepted `__proto__` environment key. The product repair needs a new real-client PATCH test carrying the key. Existing HTTP tests exercise ordinary keys and pass on the broken head.

### Repaired by B

- **F5**, `2bf5e98dce` — Retained only the criterion 1 `build_env` clause in each schema. Before, the diff against the reviewed base was 546 insertions and 127 deletions across both files. After, it is 9 insertions and 0 deletions in each. Both parsed schemas equal their reviewed-head versions. The existing suite still validates prep output, reserved names, duplicates and the empty list.
- **F3**, `e60f1c2678` — The criterion 2 HTTP test now scopes observations to each run, compares parsed request bodies for both trigger UUIDs, and requires both rerun PATCHes ahead of that run's build POST. The omitted and empty cases now assert zero preview variables requests of any method and exactly one production PATCH with only SITE. The old assertions checked cumulative counts and filtered out all GETs. With the preview secret flags deliberately set false only on the recorded-UUID rerun, the old suite passed (`check repair-f3-old-broken-retry: 0 implementation/check-repair-f3-old-broken-retry-1796135786796-1057560.log`, 669 tests). The first run had all target cases green and an unrelated service-worker capture timing failure (`check repair-f3-old-broken: 1 implementation/check-repair-f3-old-broken-1796135741703-1045285.log`). That failure was inconsistent on the same-scope green retry. The corrected test fails at parsed-body equality with the same deliberate break.
- **F4**, `c2d0be639d` — Added SITE and BUN_VERSION mismatch cases for criterion 4 in the existing real-client go-live suite, using its fake HTTP read-back. Each asserts `BUILDS_TRIGGER_FAILED` names the affected variable and that no build POST occurred. Both cases fail when the comparisons are bypassed.

The full deliberate-break run executed 671 tests across 11 files. Its only failures were F3's rerun body assertion and the two F4 cases (`check repair-f3-f4-deliberate-break: 1 implementation/check-repair-f3-f4-deliberate-break-1796135877089-1079194.log`, 32.27s). Both temporary runtime edits were restored. The repair commits change no runtime TypeScript.

Criterion proofs passed on handoff head `c2d0be639d1967cff62c4c1d9fd3fe30480beaaf`:

- `check repair-proof-cf-workers-deploy: 0 implementation/check-repair-proof-cf-workers-deploy-1796135926967-1098553.log` — `bun run test:cf-workers-deploy`, 671 pass, 0 fail, all 11 files in 34.80s.
- `check repair-proof-hooks-verify: 0 implementation/check-repair-proof-hooks-verify-1796136012561-1098551.log` — `bun run hooks:verify`, including the prep handoff validation case.
- `check repair-proof-secret-env: 0 implementation/check-repair-proof-secret-env-1796135920492-1126088.log` — `bun run validators:verify-secret-env`.

Worktree clean. No live or paid call ran. Slot A owns F1 and F2 with their regression proofs.

## check.review after check.fix, 2026-12-01

Base `62a67b1670a48179bf694700b76396d29fef9635`, prior reviewed head `198001547a3922b05beafebcb2150757484fcb23`, B repair handoff `c2d0be639d1967cff62c4c1d9fd3fe30480beaaf`, reviewed head `6b0d35f0437d37262dcb019838ca39e933b1c99e`. Verdict `fix`.

Range-diff from the recorded base confirms no rebase or changed prior commits. The added commits are B's schema and test repairs (`2bf5e98dce`, `e60f1c2678`, `c2d0be639d)) and A's red-first tests and product fix (`2e9a97c0f7`, `6b0d35f043`). Worktree is clean and the repair diff passes `git diff --check`.

### Earlier findings

- **F1** — The new HTTP-boundary test turns exhausted PATCH 429 retries into `BUILDS_TRIGGER_FAILED`, observes the DNS delete followed by recreation of the original record, and records zero build POSTs. The red receipt, `implementation/check-fix-repro-red-1796136673292-1322675.log`, shows the original `CF_API_RATE_LIMIT_EXCEEDED` halt. The fixed path passes. See F7 for a separate effect introduced by the repair.
- **F2** — `Object.fromEntries` creates an own property for the accepted `__proto__` name. The test drives prep and both static PATCHes and checks the own key, value and secret flag. The red receipt, `implementation/check-fix-repro-red-proto-1796136682893-1325262.log`, shows the missing preview PATCH on the unfixed head. The fixed path passes.
- **F3–F5** remain closed. The final suite includes the strengthened rerun and EmDash read-back cases, and the schema delta remains one new clause per file.

### Fix introduced by the repair

- **F7. Rollback error remapping changes the recorded halt code for legacy trigger operations.** Before `6b0d35f043`, the shared request wrapper classified exhausted HTTP 429 as `CF_API_RATE_LIMIT_EXCEEDED` and quota failures as `CF_ACCOUNT_QUOTA_EXHAUSTED`. The new catch covers both the PATCH and the GET in `cf-rest.ts:188–222`, and the two-argument `setTriggerBuildVariables` caller delegates through it. A live EmDash upgrade with an installed Bun version different from its recorded version and a production trigger calls that setter (`dev-build-emdash/scripts/run-upgrade.ts:1214–1229`). When that request hits Cloudflare's documented rate limit, `cmdRun` now writes the generic `BUILDS_TRIGGER_FAILED` to the upgrade record's `error.code` (lines 381–383, 1445–1454). A static SITE-only bring-up also now writes the generic code if its variables read-back hits the same limit (`cf-rest.ts:348–353`, `deploy-core.ts:265,3352`). The redacted message and HTTP status survive, but the structured failure category no longer distinguishes rate limits or quota. This breaks the preserved legacy setter behavior in the design's leaf architecture and the scope stated in plan repair decision F1-D1. Keep the criterion 4 rollback classification on the EmDash cutover path and preserve the legacy callers' halt codes. The real-client fake-transport probe observed six 429 PATCH attempts for the upgrade setter, a successful SITE PATCH followed by six 429 read-back GETs, and a quota rejection on the upgrade setter. All three incorrectly produced `BUILDS_TRIGGER_FAILED`. [Cloudflare API rate limits](https://developers.cloudflare.com/fundamentals/api/reference/limits/)

### Evidence and trailer check

- `implementation/check-fix-repro-green-1796137049250-1378430.log` has both reproductions green after the product fix. The planned deploy command ran all 673 tests across 11 files with no failures (`implementation/check-fix-full-deploy-1796137083158-1379329.log`). The current-head leaf verify receipt is green with setup and cheap logs `implementation/check-setup-1796137095301-1390403.log` and `implementation/check-cheap-1796137132287-1390403.log`. Cheap includes the unchanged handoff declaration test and secret verifier, whose full prior proofs are recorded above. No live or paid call ran.
- `check review-b-legacy-trigger-errors: 0 implementation/check-review-b-legacy-trigger-errors-1796137240994-1429792.log` records the failure codes emitted by the real client with a fake HTTP transport. Exit 0 means the diagnostic collected its observations.
- B's `e60f1c2678` and `c2d0be639d` trailers match criteria 2 and 4 and their preserved assertions. A's `2e9a97c0f7` trailer cites the two real failure paths and adds the reproductions with prior expectations intact. `6b0d35f043` touches product files only. No `AREA.md` or documentation pointer changed in the repair. The upgrade procedure leads to the real command and the deploy quick reference lists the separate halt codes.

## check.repair, 2026-12-01, round 2

Reviewed and handed-off head `6b0d35f0437d37262dcb019838ca39e933b1c99e`, base `62a67b1670a48179bf694700b76396d29fef9635`. F7 is the only open Fix. F1's DNS rollback proof passes. F7 is the separate regression from normalizing failures at the shared setter boundary.

### Handed to A

- **F7** — Preserve the original structured rate-limit and quota codes for legacy trigger operations while keeping `BUILDS_TRIGGER_FAILED`, DNS restoration, and no build on the confirmed EmDash cutover rejection path. This needs a product change plus a new HTTP-boundary regression proof. The unchanged legacy setter tests exercise successful serialization and read-back only. The existing 429 cutover test protects F1 but passes with the legacy callers broken. The saved real-client diagnostic `implementation/check-review-b-legacy-trigger-errors-1796137240994-1429792.log` captures the failing outcomes for the legacy BUN_VERSION PATCH (429 and quota) and the SITE-only read-back GET (429).

No B-owned repair this round. The committed head and proof inputs are unchanged since review. The previous planned proofs still apply at this head.

## check.review after check.fix, 2026-12-01, round 2

Base `62a67b1670a48179bf694700b76396d29fef9635`, prior reviewed head `6b0d35f0437d37262dcb019838ca39e933b1c99e`, reviewed head `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`. Verdict `nits`, suitable for merge.

The range-diff confirms the same base and ten unchanged prior commits. Reviewed additions are red-first commit `64cdf6d628` and repair `15ff5c808d`. The worktree is clean and the repair diff passes `git diff --check`.

- **F7 closed.** `cf-rest.ts` matches `c2d0be639d` byte for byte. The shared setter and SITE-only wrapper now propagate their existing rate-limit and quota codes. The three new real-client cases fail with the generic code before repair and pass after it. The `Test-Change:` trailer on `64cdf6d628` cites F7; all three cases are additive and prior expectations are intact. An independent SITE-only check also confirms that one successful PATCH followed by six 429 GETs throws `CF_API_RATE_LIMIT_EXCEEDED` with status 429 (`check review-b-site-only-readback-429: 0 implementation/check-review-b-site-only-readback-429-1796137913104-1579740.log`).
- **F1 remains closed.** The rate-limit/quota remap now lives in `assertEmdashTriggerVars`, called by EmDash bring-up and cutover. The cutover regression still verifies `BUILDS_TRIGGER_FAILED`, DNS recreation and zero build POSTs. The same saved suite passes the earlier F2–F4 cases and the F5 schema fix remains in place.
- **F6 remains a non-blocking wording nit.** It is specific to the optional input descriptions. I found no new documentation conflict or reusable nit in this repair. The upgrade procedure still points to the same entry point, the deploy quick reference still lists the separate halt codes, and the repair changes no documentation or `AREA.md`.

Evidence read back with `akrogon log`: `implementation/check-fix2-repro-red-1796137553756-1502741.log` shows all three F7 cases failing on the old behavior. `implementation/check-fix2-repro-green-1796137736809-1536104.log` shows all three and the F1 cutover test green. The planned deploy command ran all 676 tests across 11 files with zero failures (`implementation/check-fix2-full-deploy-1796137773379-1536788.log`, 29.61s). The current-head leaf verify receipt is green (`implementation/check-setup-1796137775269-1549122.log`, `implementation/check-cheap-1796137798983-1549122.log`), including skills typecheck, handoff declaration and the secret verifier. The previously verified full hooks proof for the prep inputs remains applicable. No live or paid call ran.
