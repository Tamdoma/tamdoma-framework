# Blind fork notes (Slot C): `route-preflight`

Scope: `#853` — aligning what the purchase route actually checks before spend with its documented contract, and deciding whether run-start preflight replaces the per-site `domain-check` loop call.

---

## Q1: What does "the purchase route runs its own preflight" run?

### 1. Pick, reason, and cost

**Pick: (a)** — Before the first billable registration POST, `purchase-domains.ts` runs the existing read-only `checkEarlyDomains` over the pending `new` work set (verifying every assigned account's token exists, every planned `new` domain is live-registrable at `tier: "standard"` with valid `registration_cost` + `renewal_cost`, and currency matches `approval.currency`), checks total projected spend against both caps and each site's live `renewal_cost` against its approved renewal quote, and halts run-scoped with zero spend on any failure. Delete `validation/preflight.md`, its catalog row (`SKILL.md:87`), its checklist line (`SKILL.md:140`), and the three `operator_confirmation_required` entries in `data/empirical-verification-decisions.json` (updating or deleting its schema—see Pitfalls). Keep the existing decline stop (#628: `CF_REGISTRATION_REJECTED` stops the run immediately on the first failed POST with 0 USD spent).

**Systems reasoning (loops, stocks, flows):**
- **Eliminates a phantom-contract noise loop by removal, not addition.** Today `SKILL.md` and `validation/preflight.md` mandate a manual per-account confirmation ritual (payment method, registrant contact, Registrar agreement, Browser Core recipes) that `phases/per-network.md` and `purchase-domains.ts` never invoke—and that `SKILL.md:69` ("This skill never asks the operator") explicitly contradicts. Removing the dead prose and making the real code preflight the sole definition (Signpost 3a + Signpost 4a) kills the drift at its root.
- **Closes a real partial-spend gap in `purchase-domains.ts`.** Right now `purchase-domains.ts:343-490` resolves tokens (`resolveToken`) and calls `domain-check` *inside* the per-site loop. On a 10-site network, sites 1–5 can spend $55.85 before site-6 hits a missing `CF_*_API_TOKEN` (which throws an unhandled `SecretHalt`, not even in `RUN_SCOPED_HALTS`), an unavailable domain, a currency mismatch, or a network-cap breach. Running `checkEarlyDomains` + full-run cap/renewal checks *before* site-1's POST converts mid-run partial spend into zero-spend fail-fast.
- **Avoids rubber-stamp theater on a failure mode preflight cannot prevent.** In #853, Cloudflare declined the charge with `billing_auth_failed: Failed to charge your payment method`, and #628 stopped at site-1 with 0 USD spent; the same network succeeded 4 days later. Issuer/card authorization failures happen at charge time—even an operator who has a card on file cannot prove a charge won't be declined until the POST runs. Standing design forbids per-item operator stops standing in for checks; #628 already bounds the blast radius to zero spend.

**Cost and what it could break or invite later:**
- A misconfigured account (missing default registrant contact, unaccepted Registrar ToS, or declined card) still surfaces at the first live POST (`CF_REGISTRATION_REJECTED`, 0 USD spent) rather than before the POST, leaving one `failed` `purchase_log.json` on site-1 that must be moved to `superseded-*` before retry.
- Deleting the three entries from `data/empirical-verification-decisions.json` breaks `data/empirical-verification-decisions.schema.json` (which marks all three keys `required`) unless the schema is updated or the dead file pair is removed cleanly.

### 2. Rejected options

- **(b) Wire `validation/preflight.md` into `phases/per-network.md` (per-account operator confirmations):**
  - *Per-item operator stop (violates standing design & operator values):* Demands 3 confirmations × 10 accounts = 30 attestations per network. This creates a reinforcing rubber-stamp loop where operators click through boilerplate while real issuer declines (`billing_auth_failed`) still happen at POST time.
  - *Contradicts skill contract:* `dev-cf-domain-purchase/SKILL.md:69` states the skill never asks the operator and only halts; wiring interactive confirmation collection or Browser Core dashboard scraping into the purchase route adds fragile, unverified machinery for a check #853 itself admits cannot prove a charge will succeed.
- **(c) As (a) plus an API read of each account's billing profile for a payment method:**
  - *Wrong token scope & wrong causal mechanism:* Cloudflare's billing/payment-method endpoints require Billing permissions (`Billing Read`/`Billing Write`) that hosting-pool tokens are not known to hold (re-scoping every account token across the pool). Even if readable, confirming a payment method object exists on file still does not predict `billing_auth_failed` (issuer decline, insufficient funds, fraud block, expired card) nor verify registrant contact / ToS acceptance.
  - *Unprovable under pending N2:* Cannot be verified against live Cloudflare while N2 is pending.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/SKILL.md` (catalog, Purpose, Validation Checklist) & `subroutines/phases/per-network.md` | 2026-11-24 | `SKILL.md` lists `validation/preflight` ("Before any domain purchase pass") and checklist "Account preflight completes before registration", while `per-network.md` and `per-site.md` never mention it, and `SKILL.md:69` states "This skill never asks the operator." |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md`, `data/empirical-verification-decisions.json`, `data/empirical-verification-decisions.schema.json` | 2026-11-24 | All three checks (`registrar_enrollment_check`, `billing_payment_methods_check`, `contacts_redaction_check`) are `operator_confirmation_required` placeholders from a 2026-05-09 docs-only fixture; zero TypeScript files import or read `empirical-verification-decisions.json`, though its schema marks those three keys `required`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (`runPurchase`) & `libraries/early-check.ts` (`checkEarlyDomains`) | 2026-11-24 | `purchase-domains.ts` currently resolves tokens and runs `domain-check` inside the per-site loop (`SecretHalt` is not in `RUN_SCOPED_HALTS`), whereas `checkEarlyDomains` already checks all tokens first (zero calls on missing token) and batches `domain-check` per account. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/registrar/registrar-api/ (`dateModified: 2026-09-16`) | 2026-11-24 | Confirms billing profile/payment method, default registrant contact, and Domain Registration Agreement are dashboard-configured account prerequisites (`dash.cloudflare.com/<ACCOUNT_ID>/billing/payment-info` and `/domains/registrations`), not API-verifiable via Registrar token scope. |
| `better-than-training` (primary docs) | Cloudflare API billing endpoints (`GET /accounts/{account_id}/billing/profile`, `POST /accounts/{account_id}/billing/profile/payment-method`, `PUT /accounts/{account_id}/payment-methods/{id}`) via developers.cloudflare.com search | 2026-11-24 | Billing/payment-method endpoints require Billing token permissions (`Billing Write` for payment-method management), separate from Registrar/Workers/Zone scopes. |
| `operator` | `INTAKE.md` (#853) & `forks/signposts.md` (Signposts 3a, 4a, 7a; N2 pending) | 2026-11-23 | On `gill-aesthetic-lodi-ca-2026-11`, `billing_auth_failed` stopped at site-1 with 0 USD spent (#628) and succeeded on retry; #853 notes a preflight confirmation would not prove a charge succeeds. |

### 4. Pitfalls and removals

1. **`empirical-verification-decisions.schema.json` breaks if only the JSON entries are deleted.**
   - *Removal (part of option):* Either remove those three keys from `required`/`properties` in `empirical-verification-decisions.schema.json` alongside `empirical-verification-decisions.json`, or—cleaner—delete the entire dead `empirical-verification-decisions.{json,schema.json}` pair and the prose reference in `subroutines/connectors/cf-zone-resolve.md:7` (since `domain-ready.ts` already hard-codes explicit lookup and no runtime code reads the JSON).
2. **`checkEarlyDomains` checks tokens for `existing`-mode sites too, which `purchase-domains.ts` does not need.**
   - *Removal (part of option):* Look at `early-check.ts:88-111`: it reads tokens for every site in `workSet` before filtering `site.domain.mode === 'new'` at line 119. When `purchase-domains.ts` invokes `checkEarlyDomains`, pass only pending `new`-mode sites (or exclude `existing` sites / skip preflight when no pending `new` site will POST) so an existing-only site without a loaded token cannot spuriously halt `purchase-domains.ts`.
3. **Live-log exclusion mismatch between `check-domains.ts` and `purchase-domains.ts`.**
   - *Removal (part of option):* `check-domains.ts` puts any site whose `purchase_log.json` exists into `liveLogSiteIds`. In `purchase-domains.ts`, sites with `status: 'planned' | 'approved'` *will* POST (lines 410-411), whereas sites with `registering | registered | zone_ready | domain_ready | failed` will *not* POST (lines 388-409). Build `liveLogSiteIds` in `purchase-domains.ts` from logs whose status is NOT `planned`/`approved`, and handle `failed` logs with the existing site-scoped behavior rather than failing the preflight.
4. **Site-scoped repair (`--site-id` / `phases/per-site`) blocked by an unrelated broken site.**
   - *Removal (part of option):* Pass `siteId: options.siteId` into `checkEarlyDomains` so single-site repair preflights only that site.
5. **Reconciling a `registering` log still needs its account token even when no fresh POST will run.**
   - *Removal (done-criterion):* Test that a rerun with only `registering` logs reconciles cleanly (resolving the log's token) and does not run a spurious `domain-check` on an already-submitted domain.
6. **Whole-network cap check before site-1 POST.**
   - *Removal (part of option):* Sum `prior` (`sumPriorSpend`) plus all preflight-verified pending `new` quotes per account and network-wide *before* entering the POST loop so a cap breach on site-8 halts with 0 USD spent instead of after buying sites 1–7.

### 5. Unasked questions and missed options

- **Unasked question 1:** Is `data/empirical-verification-decisions.json` (plus `empirical-verification-decisions.schema.json` and `resolveZoneBranch` in `domain-purchase-core.ts`) completely dead weight now that `domain-ready.ts` always does explicit zone lookup and `registration_status_endpoint` is hard-coded in `purchase-domains.ts`? Removing the whole file pair instead of surgically pruning 3 keys leaves less dead stock behind.
- **Unasked question 2:** When site-1 fails with `billing_auth_failed` (`CF_REGISTRATION_REJECTED`, 0 USD spent), the operator currently has to manually rename `08-domain/purchase_log.json` to `superseded-<domain>-<utc>.json` before retrying. Is that manual rename still desirable for a confirmed `billing_auth_failed` where Cloudflare returned `state: "failed"` (definitively 0 spent), or does it stay as a safety friction so operators always inspect failed logs?
- **Missed option:** Add one-time account onboarding verification (confirming payment method, registrant contact, and Registrar agreement once *per Cloudflare account* when adding the account to the team hosting ledger, NOT per network / per purchase run). That shifts the human-only prerequisite from an O(networks × sites) repeating tax to an O(accounts) once-per-account setup check—directly honoring the standing design rule ("a step physically requiring the operator is a human-only prerequisite").

---

## Q2: Should the preflight's quotes serve the cap check, removing the per-site domain-check call that `purchase-domains.ts` makes right before each POST, or does the per-site re-check stay?

### 1. Pick, reason, and cost

**Pick: (b)** — The run-start `checkEarlyDomains` preflight quotes serve both the whole-run cap/renewal check and each site's per-POST cap check and log write; delete the duplicate per-site `POST /registrar/domain-check` call inside `purchase-domains.ts` (lines 430–440). Keep `sumPriorSpend` + `assertPurchaseWithinCaps` immediately before each POST as the spend-ledger invariant.

**Systems reasoning (loops, stocks, flows):**
- **One executable check path instead of two (Signpost 3a + operator value: removal over addition).** Keeping `(a)` means `purchase-domains.ts` calls `checkEarlyDomains` at `t=0`, discards the verified quotes it just received, and 50ms later runs a second copy of `cfApiRequest("registrar-domain-check") → parseDomainCheckDomains → assertPlannedDomainRegistrable` inside the per-site loop. Removing lines 430–440 collapses all domain-check networking and parsing into `early-check.ts` alone.
- **Reduces mid-run failure surface *after* spend starts.** Under `(a)`, doubling `domain-check` calls inside the billable loop creates a second chance for a transient Cloudflare 429 or 5xx (`CF_REGISTRAR_OUTAGE`) to abort the run on site-6 *after* sites 1–5 have already spent money. Under `(b)`, all `domain-check` calls complete with 0 USD spent before site-1 ever POSTs, cutting Registrar API calls in half on 1-site-per-account networks (and up to 20× on batched accounts).
- **The TOCTOU difference between `(a)` and `(b)` is negligible in practice, and `(a)` is not atomic anyway.**
  - Cloudflare's `POST /registrar/registrations` accepts no `max_price` parameter; even a check 200ms before POST has a theoretical TOCTOU window.
  - A 10-site `purchase-domains.ts` run takes ~1–2 minutes (recorded `registration-status-succeeded.json` completed in 10s; there is no inter-site sleep in `purchase-domains.ts`). Standard wholesale TLD prices change on annual/scheduled registry notices, not minute-to-minute, and a domain already sat unpurchased for hours/days between `init` and purchase.
  - If a domain *is* registered by a third party during that 60-second window, Cloudflare's registration workflow fails cleanly with `domain_unavailable` and 0 USD charged.
  - Cloudflare's Registrar API guidance ("Always call the `Check` endpoint immediately before registration") specifically contrasts `domain-check` (live registry) against `domain-search` (cached discovery)—and calling `domain-check` at the start of the same `purchase-domains.ts` run satisfies that directly.

**Cost and what it could break or invite later:**
- **Future pacing/jitter hazard:** If a future change ever adds multi-minute or multi-hour spacing between site registrations *inside* one `purchase-domains.ts` invocation, a run-start quote could age meaningfully before later sites POST.
- **Doc/checklist update:** `SKILL.md:141` ("Availability is re-checked immediately before every registration POST") and `per-network.md` step 2 must be updated to describe the run-start preflight quote accurately (otherwise we re-create the exact doc-vs-code drift we just removed in Q1!).

### 2. Rejected options

- **(a) Keep the per-site `domain-check` re-check right before each POST:**
  - *Redundant code and double API calls:* Duplicates `domain-check` request/parse/error handling inside `purchase-domains.ts` right after `checkEarlyDomains` already fetched the exact same live registry replies seconds earlier in the same process.
  - *Mid-run outage exposure:* Adds an unnecessary network failure point inside the post-spend loop (sites 2–10) where a transient `domain-check` error leaves a half-purchased network for negligible marginal price safety over a 1–2 minute run.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (lines 72-73, 425-490) | 2026-11-24 | No inter-site sleep exists in `purchase-domains.ts`; lines 430–440 repeat the exact `/registrar/domain-check` → `parseDomainCheckDomains` → `assertPlannedDomainRegistrable` sequence that `early-check.ts:125-165` already runs. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/registration-status-succeeded.json` | 2026-11-24 (recorded 2026-11-11) | `created_at: 12:49:25Z`, `updated_at: 12:49:35Z` — typical registration settles in ~10 seconds. |
| `better-than-training` (inspected code) | `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (lines 355-359) | 2026-11-24 | Fresh networks enforce 1 distinct Cloudflare account per site (`INIT_HOSTING_ACCOUNT_COLLISION`), so `(a)` doubles `domain-check` calls (2N instead of N); batched accounts save up to 20×. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/registrar/registrar-api/ (`dateModified: 2026-09-16`) | 2026-11-24 | Contrasts cached `domain-search` with live `domain-check` (accepts up to 20 domains per request); `POST /registrar/registrations` carries no client-side price-cap parameter. |
| `operator` | `INTAKE.md` (operator values) & `forks/signposts.md` (Signposts 3a, 4a) | 2026-11-23 | Explicit instruction: remove redundancies rather than adding duplicate checks; one executable definition every side imports. |

### 4. Pitfalls and removals

1. **Quote loss or string-vs-number drift between `early-check.ts` and `purchase-domains.ts`.**
   - *Removal (part of option):* Have `checkEarlyDomains`'s `VerifiedName` carry the validated `RegistrableQuote` fields (`registration_cost`, `renewal_cost`, `currency`—or numeric + raw strings) returned by `assertPlannedDomainRegistrable`, so `purchase-domains.ts` indexes verified quotes by `site_id` without re-parsing strings.
2. **Stale preflight quotes if inter-site pacing is ever introduced inside `purchase-domains.ts`.**
   - *Removal (part of option):* Record `checked_at` on the preflight run (or enforce a simple max-age guard, e.g. re-check only if `Date.now() - checkedAt > 10 * 60 * 1000`—zero extra calls in normal runs, automatic safety net if someone adds long sleeps later).
3. **Per-site `sumPriorSpend` + `assertPurchaseWithinCaps` accidentally removed along with `domain-check`.**
   - *Removal (done-criterion):* Keep `sumPriorSpend` + `assertPurchaseWithinCaps` before every POST (in addition to the pre-loop whole-network cap check) so concurrent/partial log state can never bypass spend caps; assert this in `purchase-domains.test.ts` (including verifying total `domain-check` count equals 1 per account batch, not 2N).
4. **Prose drift in `SKILL.md:141` and `per-network.md` step 2.**
   - *Removal (done-criterion):* Update both docs in the same leaf so the documented contract matches the code's run-start preflight.

### 5. Unasked questions and missed options

- **Unasked question:** Should `checkEarlyDomains` also surface HTTP 401/403 token-scope failures distinctly from transient 5xx/network failures in its `EarlyCheckProblem` output? Today `early-check.ts:136` puts both into `kind: 'could_not_verify'`; distinguishing `token_rejected` (401/403) from `could_not_verify` (5xx/timeout) tells the operator immediately whether to fix a token vs. retry.
- **Missed option:** A **max-age fallback** hybrid (use the preflight quote for every POST within e.g. 10 minutes of `checked_at`, and only re-call `domain-check` if a slow poll/future sleep pushed the run past the freshness window). It delivers `(b)`'s zero-duplication normal path while automatically neutralizing the only credible TOCTOU scenario.
