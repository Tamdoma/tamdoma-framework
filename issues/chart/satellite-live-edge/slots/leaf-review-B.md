# Leaf review, slot B: satellite-live-edge

Code read at the working tree on 2026-11-24, paths under `.claude/` unless stated. No Cloudflare API call, no `.env` read, no other slot's notes opened. My final-check defects are absorbed correctly in both designs. What follows is new.

## renewal-at-approval

### Focused check: the gate's totals refusal

The rule is sound and sits in the right place, before `resolveCheckpointGate`. Two defects in how it is built.

R1. The gate's registration total leaves out prior spend, so the gate still accepts caps the purchase refuses.

- `skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` `runPurchase`: `sumPriorSpend(networkRoot, ledgerSiteIds, approval.currency)` runs over every ledger site, live and superseded logs, before `assertPurchaseWithinCaps`.
- Design, "Open for the plan": the gate calls the totals function with "no prior spend". Correction 6 says the registration bound "keeps prior spend as today".
- Case: six sites registered in an earlier run, four pending. The gate prints 44.68 and accepts a cap of 50. The purchase preflight sums 111.70 and halts.

Smallest fix: the gate passes `sumPriorSpend(networkArtifactRoot(networkId), <all ledger site ids>, 'USD')` to the totals function and prints the prior spend as its own line. It reads log files only. Both callers then use one input shape, which closes the second "Open for the plan" item.

R2. Dollar float sums refuse a cap equal to the printed total.

- `skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` `enforceSpendCaps`: `matrix.total_cost > maxNetworkSpend`.
- Run with bun on 2026-11-24: ten additions of 10.46 give 104.60000000000002, three give 31.380000000000003. A cap of 104.60 is refused.
- This leaf makes the case likely. The operator reads the printed total and types the caps from it.

Smallest fix: the totals function sums integer cents (`Math.round(cost * 100)`, prior spend rounded the same way) and divides by 100 once before it builds each matrix. `enforceSpendCaps` stays unchanged, so correction 5 holds. The print uses the same number.

### Focused check: the intent-path halt

The rule is sound and refuses nothing new. Today `approveSatelliteGateFromIntent` calls `approveSatelliteGate(networkId, nowIso)` with no caps, and the gate throws `PURCHASE_CAPS_MISSING` when `capsRequired && caps === undefined`. The addition only keeps the quote read from running. Four guesses remain.

R3. "The existing pending-site helper" does not exist for pending `new` sites. The predicate is inline in `approveSatelliteGate` (`pendingDomainSites`, `capsRequired`) and needs the config from `readSatelliteConfig`, which the intent function does not read. Smallest fix: one local function in `resolve-gate.ts` that returns the pending `new` site ids from ledger and config, used by both functions.

R4. The halt's position is not stated. Smallest fix: first statement of step 1, inside `isCheckpointPending(gate)`, before the intent checks. Such a cycle can never be intent-approved, and the proof then needs no recorded intent or build hashes.

R5. The halt message sends the operator into a second halt. The gate's text says "need --max-network-spend and --max-account-spend". The intent CLI refuses those flags with `FROM_RECORDED_INTENT_TAKES_NO_CAPS` (`resolve-gate.ts`, the `require.main` block). Smallest fix: the intent halt's detail says to approve through the normal run, and `SKILL.md` `## Intent Approval` gets that sentence. Add that section to the owned surfaces.

R6. Criterion 3 cannot observe "the early check is never called". Only `approveSatelliteGate` gains `deps`. No in-process caller of `approveSatelliteGateFromIntent` exists. The intent tests spawn the script (`skills/admin-satellite-discard/test/fixture.ts` `runApproveIntent`), so they cannot inject. Smallest fix: the intent function takes the same `deps` and passes it on. With R4 the proof builds its ledger beside the gate's own tests.

### Other disagreements

R7. Per-account totals have no stated key. `VerifiedName` carries `site_ids` and no account. `sumPriorSpend` keys `per_account_cost` by `cf_assigned_hosting_account_id`. A gate that keyed by label would not merge with prior spend. Smallest fix: the design says the key is `account_id` from `assignedHostingAccounts(config, ledger, siteIds)` (`skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`), looked up by `site_ids`. `VerifiedName` gains no account field.

R8. Criterion 5's proof sits in a file this leaf does not own. "The existing purchase-command test" is `skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, listed only under preflight-before-spend, which runs second. Smallest fix: add the file to this leaf's owned surfaces.

R9. Criterion 5 says "every log's `approval` block holds the quoted `renewal_cost`". The field is optional, and `reconcileRegistering` settles `registering` logs written before the change, which have no such field (signpost 8a). Smallest fix: "every log written by a fresh registration".

R10. Criteria 2, 5, 6 and 7 name tests: "existing `resolve-gate` tests green", "own assertions in the existing purchase-command test", "existing `check-domains` test green with the entry added", "existing `check-domains` tests green". Smallest fix: state the behaviour and leave the proof's place to the plan. For 6: "the launch-line rule covers the approve line".

R11. `## Process` wording asks the session to know the site mode before it runs. "When a pending site is `new`, run without caps" needs a ledger read first. Smallest fix: "Run without caps. On `PURCHASE_CAPS_MISSING`, show the printed figures, ask for the caps, run again." A network with no pending `new` site approves on the first run, as today.

### Guess points (small)

- G1. The gate's halt code for an early-check problem is not named. Say `EARLY_CHECK_FAILED`, as `skills/arch-plan-satellite-network/scripts/init.ts` throws it, and say no totals print when a problem exists.
- G2. `enforceSpendCaps` hard-codes its two messages. Say the totals function builds the "yearly renewal" halt itself with the same code.
- G3. `VerifiedName.price` is a string with one reader, the print in `skills/dev-cf-domain-purchase/scripts/check-domains.ts`. Say the two numbers replace it, so no second copy stays.
- G4. The reject reason for a missing renewal is not named. `parseDomainCheckDomains` maps a missing `renewal_cost` to `''`. Give it its own reason string, so the operator can tell it from `unpriced`.

## preflight-before-spend

P1. A file outside the owned surfaces fails when `preflight.md` is deleted.

- `hooks/tests/validate-handoff-schema.test.ts` `LEAF_DECLARED_INPUTS`: the row `{ skill: 'dev-cf-domain-purchase', entry: 'validation/preflight', required: ['network_config_path', 'ledger_path'] }`.
- The test "leaf single-entry manifests resolve every touched subroutine declared keys" expects `loadSubroutineInputs` to resolve that manifest.
- Criterion 5 checks "no file in the skill", so it passes while this test fails.

Smallest fix: add the file to the owned surfaces and delete the row. Criterion 5 says "no file under `.claude/`".

P2. "Inside the purchase lock" leaves the release to guess. `runPurchase` has `acquirePurchaseLock(lockPath, now); try { for (...) } finally { releasePurchaseLock(lockPath); ... }`. A preflight placed between the acquire and the `try` leaves the lock file on a halt, and the next run halts `PURCHASE_LOCK_HELD`. Smallest fix: say "inside the `try` whose `finally` releases the lock".

P3. The seam's default is not specified, and two token seams of different shape exist. `RunPurchaseOptions.resolveToken(account): Promise<string>` and `EarlyCheckDeps.readToken(envVar): SecretRead` (`libraries/early-check.ts`). The early check defaults to currency `'USD'`, while the loop passes `approval.currency`. Smallest fix: the default is `(input) => checkEarlyDomains(input, { fetcher, expectedCurrency: approval.currency })`, and `resolveToken` is not reused. Criterion 1's proof injects a `missing_token` problem. The token read itself is already proven at `checkEarlyDomains`.

P4. The criteria and a binding mechanism disagree on test count, and two criteria name tests. The mechanism says "one purchase test case". Criteria 1, 2 and 3 each ask for an own test. Criterion 4 names "existing existing-mode purchase test" and criterion 5 "existing skill tests green". The cap arithmetic of criterion 2 is already proven at the totals function in renewal-at-approval. Smallest fix: criteria state behaviour only. Here criterion 2 needs to show one thing, that the registration matrix includes prior spend.

### Guess points (small)

- G1. Say which site ids `sumPriorSpend` gets: `ledgerSiteIds`, as the loop passes today.
- G2. The live-log set is by file existence. The loop sends a fresh POST for a site whose log is `planned` or `approved` (`runPurchase`, the comment "pre-POST artifacts"). Nothing writes those statuses today, so no fix under signpost 8a. Record it in the design so the plan does not find it as a surprise.

## Epic and issue stubs

none
