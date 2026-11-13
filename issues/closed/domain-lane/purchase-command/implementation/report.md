# purchase-command — implementation report (slot A, serial-solo)

Base `b0af639281` → head `d5766c3888` (test commit `d02eb02fa8` precedes it).
Mode: serial-solo — plan.md declares one unit, so A implemented directly with no workers.

## Changed files and reasons

- `scripts/purchase-domains.ts` — the command (D15): handoff `{network_config_path, ledger_path, network_root, site_id?}` → approval check → per-site domain-check/caps → `registering` log write → one POST → bounded status poll → `registered` + `domain.status: purchased`; reconcile from log; lock; index rebuild; log facts.
- `libraries/domain-purchase-core.ts` — live-shape parsers (`parseDomainCheckDomains` on `result.domains[]`, `parseRegistrationStatus` requiring `success:true` + `result.state`), `assertPlannedDomainRegistrable`, `assertPurchaseWithinCaps`, `registrationSucceeded`, `LivePurchaseLog` + `readLivePurchaseLog`/`writeLivePurchaseLog`, `sumPriorSpend`/`spendFromPurchaseLogRecord`, `acquirePurchaseLock`/`releasePurchaseLock`, `rebuildPurchaseIndex`; new HALT_CODES; `DomainPurchaseHalt` messages now carry the code; deleted `lookupExisting`, `registrationRequestWithLookupRetry`, `haltWithRename`, `generateSlugCandidates`, `slugify`, `validateCandidateFormat`, `prefilterAvailability`, `plannedDomainCandidate`, `assertPlannedDomainPurchasable`, `assertAvailabilityStillRegistrable`, `SlugInput`, `FormatCheck`.
- `libraries/purchase-approval.ts` — kept the approval surface (`sitesNeedingPurchase`, `siteDomainReady`, `DOMAIN_READY_STATES`/`DOMAIN_READY_STATUSES` now exported, `assignedHostingAccounts`, `plannedPurchaseSites`, `purchaseApprovalFor`, `checkPurchaseApproval`, `SpendCaps`); deleted `runRendererPurchase`, `RendererPurchaseDeps`/`Options`/`Result`, `PurchaseSiteOutcome`, `pendingNetworkDomains`, `assertNetworkPurchaseComplete`, `parseAvailabilityResult`, `checkAvailabilityRequest`, `registerDomainRequest`, `registrarPurchaseDeps`, `haltOutcome`, the re-export of `buildApprovalMatrix`/`enforceSpendCaps`.
- Deleted: `scripts/register-legacy-domain.ts`, `libraries/legacy-purchase-approval.ts`, `data/legacy-purchase-approval.schema.json`, `data/operator-supplied-candidates.schema.json`, `data/slug-template-rules.json`, `subroutines/prep/generate-slug-candidates.md`, `test/traceability-matrix.md`.
- Docs rewritten per D19: `SKILL.md` (network_root required, description/table/checklist), `subroutines/phases/{per-network,per-site,dry-run-availability}.md`, `connectors/cf-registrar-register.md`, `prep/{adopt-existing-zone,operator-approve,check-availability}.md`, `validation/{preflight,verify-activation,post-purchase}.md`, `kit/quickref.md`.
- `test/purchase-approval.test.ts` — pruned to the kept surface; added a `sitesNeedingPurchase`/`siteDomainReady`/`assignedHostingAccounts` test and a split-gate (`assertPlannedDomainRegistrable` × `assertPurchaseWithinCaps`) test.
- `test/run-fixtures.ts` — deleted the four removed-surface checks, refreshed the HALT_CODES expectation.
- `test/run-fixtures-meta.test.mjs` — corruption target moved to the idempotency case.
- `test/purchase-domains.test.ts` — two corrections committed with the product code: `accountOf` fixture must mirror `pickHostingAccount` round-robin (even-numbered sites → acct-b), and the `outcome.ok` assertion needed a `boolean` generic for bun's literal overload.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — D23 rows updated; `dev-cf-domain-purchase/phases/per-site:site_id` added to `KNOWN_REQUIRED_OPTIONAL_CONFLICTS`; four `network_root` bindings added to `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS`.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `network_root` added to the three `per-site-domain-purchase` handoffs.
- `package.json` — `test:cf-domain-purchase:unit` now runs both test files.

## Plan refinements (implementation notes)

- Per-site domain-check (design "immediately before each POST") won over the plan's "one domain-check per run": the check runs inside the per-site loop right before that site's spend-sum/POST.
- Site halts are recorded and the run continues; the run re-throws the first recorded halt, else `NETWORK_INCOMPLETE`. A `domain_ready`/`live`/`deploying`/`handed_off` site (ready via `current_state`) skips without the missing-log check; `PURCHASE_LOG_MISSING` applies to sites claimed ready only by `domain.status`.
- Existing-mode sites never read a live log branch except an adopted `domain_ready` log (ledger-write finish); anything else under an existing site is `PURCHASE_LOG_OCCUPIED` only when domain/account mismatch.
- Reconcile resolves the token through the pool entry matching the log's recorded account, not the fresh assignment.

## Commands and results (kept via akrogon run-check)

- `check impl-unit-purchase-tests: 0 implementation/check-impl-unit-purchase-tests-1794524152120-2616607.log` — 35 pass / 0 fail (27 criterion + 8 approval tests).
- `check impl-run-fixtures: 0 implementation/check-impl-run-fixtures-1794524153864-2620627.log` — 32 PASS.
- `check impl-meta-test: 0 implementation/check-impl-meta-test-1794524154352-2620860.log` — PASS.
- `check impl-hooks-typecheck: 0 implementation/check-impl-hooks-typecheck-1794524163390-2623540.log` — tsc clean.
- `check impl-handoff-schema-test: 0 implementation/check-impl-handoff-schema-test-1794524209453-2676369.log` — 294 pass / 0 fail.
- `check impl-skills-scan: 0 implementation/check-impl-skills-scan-1794524211743-2681728.log` — compliant=96 failures=0.
- `check impl-skills-typecheck: 0 implementation/check-impl-skills-typecheck-1794524217199-2682288.log` — clean.
- `check impl-own-modules: 0 implementation/check-impl-own-modules-1794524226558-2694044.log`.
- `check impl-lint: 0 implementation/check-impl-lint-1794524228788-2694451.log` — exit 0; pre-existing warnings in untouched files.
- `check impl-cheap-suite: 0 implementation/check-impl-cheap-suite-1794524219498-2687557.log` — `test:cf-domain-purchase` + `test:sb-cf-domain-meta` green.
- `akrogon verify` on `d5766c3888` → `verify leaf d5766c38887487c3c048bafd6309ef09b19c9d6a: green` (bun install + guard + framework:verify:cheap). ~6 min.

## Criterion proof map

- C1 (live reply shapes): parser tests over `test/fixtures/recorded/` + script tests asserting `registering`-before-POST, success triple, currency/tier/price gates.
- C2 (scope): one pending new-mode site buys through recorded replies; skipped surfaces get zero Registrar calls; stale/missing approval halts before calls.
- C3 (caps across runs): prior non-failed logs (live + `superseded-*`, failed excluded, adopted-zero, cost-less → `PURCHASE_COST_UNKNOWN`, wrong currency → `CF_BILLING_CURRENCY_MISMATCH`) halt `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` before any POST.
- C4 (reconcile): registering + succeeded → `registered`, no POST; uncompleted/mismatched/success:false/unreadable/non-2xx/thrown → `CF_REGISTRATION_PENDING` keeping `registering`; failed → `failed` + `CF_REGISTRATION_REJECTED` until superseded; action_required names the action; hand-edited terminal logs finish ledger only.
- C5 (precondition halts): `PURCHASE_LOG_OCCUPIED`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOCK_HELD`, `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_LEGACY_CONTRACT`, `PURCHASE_LOG_INVALID`, `SATELLITE_SITE_NOT_FOUND`.
- C6 (removed surface): grep-absence test over `.claude/` for all twelve banned literals; per-network ordering pins `cf-zone-resolve → verify-activation → writeTerminalPurchaseState → write-site-state domain_ready → post-purchase`.
- C7(c): `domain_ready`-log rerun writes `domain.status: purchased` only; `current_state` untouched (asserted in test).

## Known limitations / unverified

- No live Cloudflare call was made; all evidence replays recorded fixtures + stubbed fetchers, per the brief's replay rule.
- `domain-check`/`registration-status` shapes beyond the recorded fields (e.g. `blocked` workflow state, premium tiers) follow the same parser rules but have no recorded fixture; `action_required`, `failed`, unknown states, and envelope variants are covered by hand-written negatives per the OpenAPI shape.
- `per-site-domain-purchase` blueprint route label left as `per-site` (route map unchanged); the phase now runs the command.

## Refresh log

- Implement-start rebase: no-op (branch already at tip).
- Implement-end rebase: no-op; head `d5766c3888`.

## check.fix repairs (2026-11-13, slot A)

Reviewed base `b0af639281`, prior reviewed head `a3af04e48`; handed-off base `b0af639281`, handed-off head `6e771aa5ca` (rebase: no-op, branch already at tip). Repaired the four items B handed to A; B's own F1–F8 repairs stand untouched.

| Item | Commits | Evidence |
|---|---|---|
| F5 blueprint expectation | `190f70c97a` | `check fix-blueprint: 0 implementation/check-fix-blueprint-1794525613826-3818726.log` — `expectedPhasesV2` row now `route: 'default'`, matching the repaired blueprint and plan D19. |
| F9 + F10 tests | `c3e773a5d7` | Three criterion-3 isolation cases (superseded-only allow→deny, failed-exclusion allow→deny, recorded-account-only breach) plus the two-unavailable-site F10 reproduction and site-scoped `runHalt` reconciliations. Deliberate-break evidence: `check fix-f9-superseded-red: 1`, `check fix-f9-failed-red: 1`, `check fix-f9-account-red: 1` — each new case fails on its own targeted product break and nowhere else. |
| F10 product | `6e771aa5ca` | `check fix-f10-red: 1 implementation/check-fix-f10-red-1794525745265-3854782.log` (8 fails on unfixed product: site codes lost, NETWORK_INCOMPLETE unreachable) → `check fix-f10-green: 0 implementation/check-fix-f10-green-1794525740833-3854039.log` (37 pass). Site outcomes now persist on `DomainPurchaseHalt.site_outcomes` and in log-facts units; run-scoped halts keep their own codes per the route's halt list. |

Post-repair proofs on `6e771aa5ca`:
- `check fix-full-tests: 0` — 45 pass / 0 fail across both unit files.
- `check fix-run-fixtures: 0` — fixture runner green.
- `check fix-meta-real: 0` — corruption meta-test green (correct runner: `bun run test:sb-cf-domain-meta`; an earlier bare `bun test` invocation ran 0 tests and is not proof).
- `check fix-typecheck: 0` — skills:typecheck green.

### Proof-command correction (V1, criterion: handoff-schema suite)

- Old command: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — red on 5s hook/test timeouts in `handoff-schema-write-destination` and `work.parallel_max` setup (`check repair-handoff: 1`, `check repair-handoff-retry: 1`), a runner-timeout cause outside this leaf; the leaf's own expectations pass.
- New command: `bun test --timeout 30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts` — same file, same 294 cases, no filtering or skipping.
- Equivalence evidence: `check fix-handoff-break-red: 1` — a deliberate `expect(false)` case inserted in the same file fails under the corrected command (295 ran, 1 fail); reverted. `check fix-handoff-corrected: 0` — 294 pass / 0 fail.

## check.fix — red merge wake (2026-11-13, slot A, attempt 2c86fd6d-6b0a-4342-bc9a-3ddab76849e2)

Rejected run: merge `framework:verify` on rebased top `70a66041f32847e09789e9cf4af557401904f75c`, target/base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Rejected command `bun run framework:verify` (merge scope, kept at `implementation/check-verify-1794528455890-1040210.log`): sole failure `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` "capture enforces its settle bound while a page task blocks the order proof" — elapsed 2569ms vs its <1800ms bound, 581/582 else passing. The first merge attempt's motion-probe CDP timeout cleared on the same unchanged head's retry, so the second attempt's failure is the operative one.

Reproducing run on the rejected head (required by the check.fix-after-red-merge rule):
- `check capture-settle-rejected: 0 implementation/check-capture-settle-rejected-1794528555783-1443376.log` — `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound...'` → **1 pass / 0 fail** in 573.89ms.

Judgment: not leaf-caused, not a product defect, no proof-command correction. The leaf diff touches no workers-deploy code, the test, its timing bound, page-measure or browser deps; the same command on the same head completes 4.4× under the bound outside full-suite load. The two distinct failures across two merge verifies (CDP timeout, then elapsed bound) are environmental timing flake under the full-suite run, consistent with a known-red result that produced no head/base agreement (base already holds a whole-green receipt).

No code changed in this pass. `akrogon verify` rerun below supplies the check.review receipt on `70a66041f3`.
