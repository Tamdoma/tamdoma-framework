# Blind fork notes (Slot C): `renewal-shown`

Scope: `#852` — recurring yearly renewal visibility at approval, price-jump enforcement before spend, and renewal recording in `purchase_log.json`.

---

## Q1: Where does the yearly renewal figure the operator sees at approval come from, and what stops the purchase from committing a renewal above what was shown?

### 1. Pick, reason, and cost

**Pick: (b)** — Extend `early-check.ts` and the shared `assertPlannedDomainRegistrable` (`domain-purchase-core.ts`) so `init.ts`'s existing `checkEarlyDomains` keeps both `registration_cost` and `renewal_cost` (with currency and quote timestamp) on `ledger.sites[].domain`; `STATUS.html` (`gather-network-state.ts`) and `resolve-gate.ts` read and display those figures offline from the ledger; `resolve-gate.ts` snapshots each pending `new` site's approved `renewal_cost` into `purchase_approval.sites[]` alongside `name`, `mode`, and `account_id`; `purchase-domains.ts` refuses any site whose live `renewal_cost` exceeds the approved value (or is missing/non-positive).

**Systems reasoning (loops, stocks, flows):**
- **Closes the balancing loop *before* the decision point.** Today `STATUS.html` is the artifact the operator inspects to decide whether to approve and what `--max-network-spend` / `--max-account-spend` caps to pass. `resolve-gate.ts` is a single non-interactive commit command: it immediately calls `resolveCheckpointGate` and writes `current_state: approved`. Putting the renewal price only in `resolve-gate.ts` stdout (Option `a`) displays the recurring commitment *after* the operator already decided and executed `/admin-satellite-approve`—shifting #852's temporal bug one phase earlier instead of removing it. Writing the quote at `init` makes the recurring yearly cost visible in `STATUS.html` *before* the human gate opens, and again in `resolve-gate.ts` when recording the approval.
- **Preserves one home per fact (Signpost 1a) and one executable quote parser (Signpost 3a).** `init.ts:374-376` already runs `checkEarlyDomains`, and `parseDomainCheckDomains` (`domain-purchase-core.ts:591`) already parses `pricing.renewal_cost` from the live reply—`early-check.ts:165` simply discards it. Extending `RegistrableQuote` in `assertPlannedDomainRegistrable` to validate and return `renewal_cost` gives `init`, `check-domains`, and `purchase-domains` one shared quote definition with zero extra API calls.
- **Keeps the human gate offline and secret-free.** `admin-satellite-approve/scripts/resolve-gate.ts` currently makes zero network calls and reads zero `.env` secrets (`admin-satellite-approve/SKILL.md` does not even pass `--env-file`). Option `(b)` preserves that clean isolation boundary: Cloudflare outages or missing env files cannot break approval or `resolve-gate` tests.
- **Removes a whole problem class (promo vs. renewal traps).** First-year promotional TLDs (e.g., low `registration_cost`, high `renewal_cost`) become visible at `STATUS.html` review and hard-capped before any billable POST.

**Cost and what it could break or invite later:**
- **Schema surface change:** Adds an optional quote block to `ledger.schema.json` (`$defs/domain_state`), `SiteLedgerDomain`, `PurchaseApprovalSite`, and `cast-satellite-status-report`'s `network-state.schema.json` / `SiteState`.
- **Staleness window between `init` and `purchase`:** Days or weeks can pass between `init` and purchase. If a registry raises a TLD's wholesale renewal price in that window, `purchase-domains.ts` will halt (safe fail-closed), which invites the need for a clean quote-refresh path (see Pitfalls).
- **In-flight 0.4.0 ledgers / added sites:** Any 0.4.0 ledger initialized before this change lacks stored quotes on `sites[].domain` (Signpost 8a forbids migrating old networks, so only new walks carry quotes from `init`).

### 2. Rejected options

- **(a) Run `checkEarlyDomains` inside `resolve-gate.ts`:**
  - *Wrong place in the feedback loop:* `resolve-gate.ts` commits the approval immediately upon invocation; the operator has already chosen caps and issued `/admin-satellite-approve` before seeing stdout. Meanwhile `STATUS.html`—the pre-gate decision surface—remains blind to both registration and renewal cost.
  - *Breaks boundary isolation:* Drags live Cloudflare HTTP calls and every hosting account's `CF_*_API_TOKEN` secret (`--env-file` chains) into `admin-satellite-approve`, which is today a pure local verifier. A Cloudflare API blip or unexported env file now blocks human approval and forces network/secret stubs into every gate test.
  - *Redundant network call:* Leaves `init.ts` discarding `renewal_cost` from a `domain-check` call it already paid for, then repeats the exact same call at the gate.
- **(c) Fixed boilerplate notice at gate, log `renewal_cost` after purchase:**
  - *Open loop on spend:* Telling the operator "renews yearly at Cloudflare's renewal price" without a number violates Signpost 7a ("approval shows yearly renewal cost") and provides zero defense against promo-vs-renewal asymmetry or unexpected TLD renewal costs.
  - *Post-hoc logging cannot undo non-refundable billing:* Cloudflare Registrar registrations are non-refundable once completed; recording `renewal_cost` after the POST only documents an unapproved recurring obligation.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`runInit`) | 2026-11-24 | `init.ts` already calls `checkEarlyDomains` on fresh networks before writing the ledger and discards `early.verified`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`parseDomainCheckDomains`, `assertPlannedDomainRegistrable`) & `libraries/early-check.ts` (`checkEarlyDomains`) | 2026-11-24 | `parseDomainCheckDomains` already extracts `pricing.renewal_cost`; `assertPlannedDomainRegistrable` validates only `registration_cost`, and `early-check.ts` drops `renewal_cost` when pushing `VerifiedName`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/domain-check-available.json` | 2026-11-24 (recorded 2026-11-07/11) | Live Cloudflare `domain-check` reply carries `pricing: { currency: "USD", registration_cost: "11.17", renewal_cost: "11.17" }`. |
| `better-than-training` (inspected code) | `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` & `SKILL.md` | 2026-11-24 | `resolve-gate.ts` makes zero network/env calls and commits `resolveCheckpointGate` + `writeNetworkState('approved')` in one non-interactive run. |
| `better-than-training` (inspected code) | `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`, `render-site-table.ts`, `render-per-site-card.ts` | 2026-11-24 | `STATUS.html` is rendered purely offline from local config/ledger/artifacts; currently renders zero cost or renewal fields. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`purchaseApprovalFor`, `checkPurchaseApproval`) & `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` | 2026-11-24 | `purchase_approval.sites[]` already snapshots `site_id`, `name`, `mode`, `account_id` from the ledger plan and rejects drift with `PURCHASE_APPROVAL_STALE`; `additionalProperties: false` on both `domain_state` and `purchase_approval`. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/registrar/registrar-api/ (`dateModified: 2026-09-16`) | 2026-11-24 | Confirms `domain-check` returns `registration_cost` and `renewal_cost`, and states "Registrations are non-refundable once they complete successfully." |
| `operator` | `INTAKE.md` (#852) & `forks/signposts.md` (Signposts 1a, 3a, 7a, 8a) | 2026-11-23 | Operator learned of recurring yearly charges only post-purchase; `STATUS.html` had 0 occurrences of "renew"; Signpost 7a locks `auto_renew` on with renewal cost shown at approval. |

### 4. Pitfalls and removals

1. **Missing or malformed `renewal_cost` in live `domain-check` reply slips past `assertPlannedDomainRegistrable`.**
   - *Removal (part of option):* Validate `pricing.renewal_cost` as a finite positive number inside `assertPlannedDomainRegistrable` (returning `PLANNED_DOMAIN_UNAVAILABLE` with reason `renewal_unpriced` when missing/invalid) and include `renewal_cost` on `RegistrableQuote`. Both `early-check` and `purchase-domains` inherit the check automatically.
2. **Stale/missing ledger quote on an in-flight 0.4.0 network or after a registry renewal-price rise leaves the network stuck or silently unguarded.**
   - *Removal (part of option + done-criterion):* Fail closed in `resolve-gate.ts` (and `purchase-domains.ts`) if any pending `new` site lacks a recorded `renewal_cost` quote (do not default to `registration_cost` or skip the check). Emit a remediation message naming `check-domains.ts` (or a small `--write-quotes` refresh mode on `check-domains.ts` when the network is pre-approved) so an operator can refresh quotes, re-render `STATUS.html`, and re-approve with the updated visible figure.
3. **Approval-time staleness bypass if `ledger.sites[].domain` quote is edited after approval.**
   - *Removal (part of option):* Snapshot `renewal_cost` onto `purchase_approval.sites[]` inside `purchaseApprovalFor` and verify it in `checkPurchaseApproval` (matching `name`/`mode`/`account_id`). `purchase-domains.ts` compares the live quote against `approval.sites[]`'s recorded `renewal_cost` and halts run-scoped (e.g., `PURCHASE_RENEWAL_COST_EXCEEDED`) before any POST if `live.renewal_cost > approved.renewal_cost`.
4. **Floating-point comparison bugs (`11.17` vs `11.170000000000002`) or currency mismatch.**
   - *Removal (part of option):* Compare integer cents (`Math.round(cost * 100)`, matching existing `registration_cost_cents` in `domain-purchase-core.ts:601`) and check `currency === approval.currency`.
5. **Existing-mode sites should not require quotes.**
   - *Removal (done-criterion):* Only `mode === 'new'` sites carry quotes on `sites[].domain` and `renewal_cost` on `purchase_approval.sites[]`; `existing`-mode adoption remains quote-free and cap-free.
6. **`STATUS.html` schema validation (`network-state.schema.json`) and `verify-satellite-vocabulary-enums.ts` breakage.**
   - *Removal (done-criterion):* Keep the new ledger/state quote fields optional in schemas so existing/frozen fixtures stay valid, and run the existing `ledger-schema`, `cast-satellite-status-report`, and `resolve-gate` suites.

### 5. Unasked questions and missed options

- **Unasked question 1:** Should the operator also see a **network-level annual renewal total** (and per-account yearly renewal total) in `STATUS.html` and `resolve-gate.ts`, not only per-domain renewal figures? A 10-site network at $11.17/site is a $111.70/yr recurring stock; showing the sum prevents mental-arithmetic errors when approving.
- **Unasked question 2:** Should `approveSatelliteGateFromIntent` (`--from-recorded-intent`, `resolve-gate.ts:253`) ever approve a cycle with pending `new` sites? Today it rejects caps (`FROM_RECORDED_INTENT_TAKES_NO_CAPS`), which implicitly rejects pending `new` sites—confirming that invariant holds with renewal quotes ensures intent approval can never silently approve a new recurring charge.
- **Missed option:** A `--max-annual-renewal` (or `--ack-annual-renewal <usd>`) CLI flag on `admin-satellite-approve` mirroring `--max-network-spend`. Today the operator must actively type the Year-1 caps to prove they saw them; requiring an explicit renewal total/cap flag (or at minimum checking that `STATUS.html` / gate displays it) would turn renewal approval from passive display into active typed confirmation—worth weighing against operator friction.

---

## Q2: What does the purchase log record about renewal, given that the recorded `registration-status` reply carries neither `auto_renew` nor `expires_at`?

### 1. Pick, reason, and cost

**Pick: (a)** — Write `registration_response.auto_renew_requested` (from the single shared boolean passed to the `POST /registrar/registrations` body) and `approval.renewal_cost` (the live quoted renewal cost validated before the POST) into `purchase_log.json`; populate `registration_response.auto_renew_returned` and `registration_response.expires_at` from `result.context.registration.{auto_renew, expires_at}` whenever a reply carries them, and `null` otherwise. No new API call.

**Systems reasoning (loops, stocks, flows):**
- **Zero post-spend failure surface.** Under `(b)`, a new GET runs *after* money has already been charged. If that GET fails (beta endpoint change, 403 scope gap, transient 5xx), the command faces a bad dilemma: either fail the site after billing (stranding a succeeded registration) or swallow the failure and write `null` anyway—collapsing back to `(a)` while carrying extra code and failure modes.
- **Honors the recorded evidence and pending N2.** Live Cloudflare `registration-status` replies on both `ankle-and-foot-surgery-llc` (2026-11-11, 10/10 sites, `test/fixtures/recorded/registration-status-succeeded.json`) and `gill-aesthetic-lodi-ca-2026-11` (2026-11-23, 10/10 sites) omitted `context.registration`, even though Cloudflare's docs (`dateModified: 2026-09-16`) show `context.registration.{auto_renew, expires_at}` in the example. That proves the live beta API diverges from docs—making an unproven `GET /registrar/registrations/{domain_name}` under pending N2 speculative.
- **Closes the audit/teardown stock with zero new outside dependencies.** Recording `auto_renew_requested: true` (from the exact boolean serialized into the POST body, never a duplicated literal) plus `approval.renewal_cost` gives downstream consumers (status reports, cost tracking, decommission) ground truth on what the framework requested and committed to pay yearly, while still opportunistically capturing `auto_renew_returned` and `expires_at` if Cloudflare starts populating `context.registration` in `registration-status`.

**Cost and what it could break or invite later:**
- `auto_renew_returned` and `expires_at` will be `null` on real registrations until Cloudflare includes `context.registration` in `registration-status` (or a later read-only consumer fetches them after N2 lands).
- **Hidden downstream mismatch discovered in inspected code:** `admin-satellite-network-decommission/scripts/teardown-core.ts:68` types `auto_renew_returned?: boolean` at the *top level* of `PurchaseLog` instead of under `registration_response`, and does not read `registration_response.auto_renew_requested`. If decommission relies solely on `auto_renew_returned`, it will see `unknown` instead of warning that auto-renew was requested on.

### 2. Rejected options

- **(b) Add a post-success `GET /accounts/{account_id}/registrar/registrations/{domain_name}`:**
  - *Unverified external contract under pending N2:* Cloudflare's Registrar API is explicitly beta ("This is the first beta release of the Registrar API") and already diverged from docs on `registration-status`. Shipping a new API call without a live N2 read risks a schema/scope failure on real runs.
  - *Wrong place in the lifecycle:* Adding an extra network call inside the billable `purchase-domains.ts` critical path expands the post-billing failure window for metadata (`expires_at`, `auto_renew`) that is not needed to complete purchase or deploy. If ever needed after N2, it belongs in a read-only phase (`domain-ready.ts` or decommission's `retire-domain`), not in the billing command.

### 3. Evidence

| Tier | Source | Date | Finding |
|---|---|---|---|
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/registration-status-succeeded.json` & `README.md` | 2026-11-24 (recorded 2026-11-11) | Real live reply has `context: { domain_name }` only; no `context.registration`, `auto_renew`, or `expires_at`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` & `libraries/domain-purchase-core.ts` (`LivePurchaseLog`, `TerminalPurchaseLog`) | 2026-11-24 | `registration_response` already allows `auto_renew_requested: boolean`, `auto_renew_returned: boolean \| null`, `expires_at: string \| null`. `approval` has `additionalProperties: false` and needs optional `renewal_cost`. |
| `better-than-training` (inspected code) | `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` (`settleOutcome`, `reconcileRegistering`, `runPurchase`) | 2026-11-24 | Passes literal `auto_renew: true` in POST body, never writes `auto_renew_requested`, `auto_renew_returned`, or `expires_at` on `registering` or settled logs. |
| `better-than-training` (inspected code) | `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` (`PurchaseLog` interface) & `subroutines/connectors/retire-domain.md` | 2026-11-24 | `teardown-core.ts` expects `auto_renew_returned` at top level and `retire-domain.md` must emit a hard warning when auto-renew is on. |
| `better-than-training` (primary docs) | https://developers.cloudflare.com/registrar/registrar-api/ (`dateModified: 2026-09-16`) | 2026-11-24 | Docs show `context.registration.{auto_renew, expires_at}` in `registration-status` and `result.{auto_renew, expires_at}` in `GET /registrar/registrations/{domain_name}`, and confirm the Registrar API is beta and `auto_renew` defaults to `false` unless explicitly passed. |
| `operator` | `INTAKE.md` (#852) & `forks/signposts.md` (N2 pending, Signpost 7a) | 2026-11-23 | All 10 purchase logs on `gill-aesthetic-lodi-ca-2026-11` lacked renewal fields; N2 (Cloudflare read) is pending. |

### 4. Pitfalls and removals

1. **Crash mid-POST loses `auto_renew_requested` during `reconcileRegistering`.**
   - *Removal (part of option):* Write `auto_renew_requested` (from the single shared `AUTO_RENEW` constant passed to the POST payload) into `liveLog` *before* the POST (or preserve `log.registration_response?.auto_renew_requested` across every `settleOutcome` branch: `succeeded`, `failed`, `action_required`, `timeout`) so a reconciled rerun never drops it.
2. **`purchase-log.schema.json` rejects `approval.renewal_cost` (`additionalProperties: false`).**
   - *Removal (part of option):* Add `renewal_cost: { "type": "number", "minimum": 0 }` as an optional property on `approval` in `purchase-log.schema.json` and `LivePurchaseLog`/`TerminalPurchaseLog` (optional so pre-existing purchase logs stay schema-valid).
3. **`domain-ready.ts` overwriting `purchase_log.json` must preserve renewal fields.**
   - *Removal (done-criterion):* `domain-ready.ts:192-198` spreads `...log`, so `approval.renewal_cost` and `registration_response.*` survive automatically; assert this in a test from `purchase-domains` through `domain-ready`.
4. **Silent mismatch between `purchase_log.json` and decommission's `retire-domain`.**
   - *Removal (done-criterion or follow-up seed):* Document in the contract (and fix or seed for `admin-satellite-network-decommission`) that consumers reading auto-renew status from `purchase_log.json` must read `registration_response.auto_renew_returned ?? registration_response.auto_renew_requested`—never top-level `auto_renew_returned` alone.

### 5. Unasked questions and missed options

- **Unasked question:** When `POST /registrar/registrations` returns `201 Created` (completed synchronously within Cloudflare's 10s wait window), does the POST reply itself ever carry `context.registration.{auto_renew, expires_at}` even if the subsequent `registration-status` poll doesn't? `purchase-domains.ts:475-487` currently parses the POST reply only to log `reply_state` and then unconditionally polls `registration-status`; checking both the POST attempt and the terminal status reply for `context.registration` costs ~3 lines and captures the fields if either carries them.
- **Missed option:** Record `auto_renew_returned` / `expires_at` via a read-only enrichment in `domain-ready.ts` once N2 is granted (keeping `purchase-domains.ts` untouched and zero-risk). Not needed now under pending N2, but cleaner than `(b)` if exact `expires_at` is ever required for automated renewal reminders.
