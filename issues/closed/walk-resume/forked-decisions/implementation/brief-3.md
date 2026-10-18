# Worker brief 3: legacy approval gate

Worktree: `/home/ivan/.akrogon/worktrees/framework/forked-decisions-u3`

## 1. Goal

Build the legacy 0.3.0 recorded-approval gate and registration entry point (plan D4, D5): `libraries/legacy-purchase-approval.ts`, `data/legacy-purchase-approval.schema.json`, `scripts/register-legacy-domain.ts`, and two exports in `libraries/purchase-approval.ts`. The thirteen committed `legacy 0.3.0:` tests in `test/purchase-approval.test.ts` go green; every existing test stays green.

## 2. Acceptance criteria

`bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` is the spec. Read the committed `legacy 0.3.0:` tests (bottom of file) before writing anything; they define:

1. Missing record file or schema-invalid file → `PURCHASE_APPROVAL_MISSING`, zero Cloudflare calls.
2. Record row differing from the run's recomputed plan on `domain` or `account_id` → `PURCHASE_APPROVAL_STALE` with `context.site_id`, zero Cloudflare calls (the domain/account compare happens before any network call).
3. `price` or `currency` differing from fresh availability → `PURCHASE_APPROVAL_STALE` naming the site, no registration POST (the domain-check call itself happens).
4. Matching record → `runLegacyRegistration` returns `{status:'registered', domain}` and exactly one `POST /registrar/registrations`; availability was re-checked first.
5. Record without `max_network_spend`/`max_account_spend` → `PURCHASE_CAPS_MISSING`, no POST.
6. Recorded+computed price over recorded caps → `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, no POST.
7. Fresh availability says unavailable → `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE`, no POST.
8. Ledger site whose `domain` is absent or `mode !== 'new'` → `PURCHASE_APPROVAL_STALE` naming it, zero calls.
9. `readLegacyPurchaseApproval` returns the record; `legacyPurchaseApprovalPath(ledgerPath)` → `<dirname(ledgerPath)>/legacy-purchase-approval.json`.
10. `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` still exits 0 (existing library self-test; `purchase-approval.ts` must not regress).

## 3. Read-first

- `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` — your spec, especially `registrarFetcher`, `legacyApprovalRecord`, `writeLegacyApproval`, `registrationPost`, and the thirteen new tests.
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` — mirror `runRendererPurchase`'s ordering; `registerDomainRequest` and `checkAvailabilityRequest` currently private — export them (implementation unchanged).
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `DomainPurchaseHalt`, `effectiveSiteDomain`, `assertAvailabilityStillRegistrable` (halt code it throws is `PLANNED_DOMAIN_UNAVAILABLE`; remap to `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE` for legacy), `buildApprovalMatrix`, `enforceSpendCaps`, `writeAtomic`, `validateAgainstSchemaBoundary`/`JsonObjectSchema`, `FetchLike`, `Result`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — types `SatelliteNetworkConfig`, `NetworkLedger`, `SiteLedgerDomain`, `PurchaseSelection` comes from `src/generated/domain-purchase-types`.
- `assignedHostingAccounts` in `purchase-approval.ts` — resolves the run's planned account per site; reuse it.
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (`cloudflareTransport`) and `.claude/skills/_shared/libraries/secret-env/index.ts` (`resolveSecret`) — CLI wiring only.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (no other unit touches these):
- `.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts` (new)
- `.claude/skills/dev-cf-domain-purchase/data/legacy-purchase-approval.schema.json` (new)
- `.claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts` (new)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (export `checkAvailabilityRequest`, `registerDomainRequest` — no other change)

Record (sidecar, not the 0.4.0 schema — it adds per-site price/currency):

```json
{ "_schema_version": "1.0.0", "network_id": "...", "recorded_at": "<ISO>",
  "max_network_spend": 100, "max_account_spend": 60,
  "sites": [{"site_id":"s","domain":"d","account_id":"a","price":10,"currency":"USD"}] }
```

Interfaces (match the committed tests' usage exactly — read their imports):

```ts
// libraries/legacy-purchase-approval.ts
export interface LegacyPurchaseApprovalSite { site_id: string; domain: string; account_id: string; price: number; currency: string; }
export interface LegacyPurchaseApproval {
  _schema_version: '1.0.0'; network_id: string; recorded_at: string;
  max_network_spend?: number; max_account_spend?: number;
  sites: LegacyPurchaseApprovalSite[];
}
export function legacyPurchaseApprovalPath(ledgerPath: string): string;
export function readLegacyPurchaseApproval(approvalPath: string): Promise<Result<LegacyPurchaseApproval, DomainPurchaseHalt>>; // MISSING on absent or schema-invalid file
export function writeLegacyPurchaseApproval(approvalPath: string, record: LegacyPurchaseApproval): Promise<void>;
export function buildLegacyApprovalMatrix(config, ledger, siteIds, accounts, availability: (siteId: string) => AvailabilityResult): LegacyPurchaseApproval;

export interface LegacyRegistrationOptions {
  config: SatelliteNetworkConfig;
  ledger: NetworkLedger;
  siteId: string;
  ledgerPath: string;
  pendingNewSiteIds?: string[];   // per-network pass may pass all new-mode sites; default [siteId]
  approvalPath?: string;          // default: legacyPurchaseApprovalPath(ledgerPath)
  fetcher?: FetchLike;            // default: cloudflareTransport().fetch
  resolveToken: (account: CfHostingPoolEntry) => string;
}
export function runLegacyRegistration(options): Promise<PurchaseSiteOutcome>; // throws DomainPurchaseHalt
```

Ordering inside `runLegacyRegistration` (this order makes the tests' call-count assertions true):
1. `readLegacyPurchaseApproval` — MISSING on absent/invalid (context: site_id where the field exists).
2. Resolve the ledger site; absent, or `domain` null / mode not `new` → STALE `{site_id}`. Account assigned via `assignedHostingAccounts(config, ledger, [siteId])`; recorded `domain`/`account_id` vs plan → STALE `{site_id}` (still before any fetch).
3. Fresh availability via `checkAvailabilityRequest(fetcher, token, account, domain)`; not registrable → `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE` (remap from `PLANNED_DOMAIN_UNAVAILABLE`).
4. Recorded `price`/`currency` vs fresh availability pricing → STALE `{site_id}`.
5. Caps: record lacks both caps → `PURCHASE_CAPS_MISSING`; build the `ApprovalMatrix` from the record's rows for `pendingNewSiteIds` (each row → `PurchaseSelection` with `site_id`, `account_id`, `domain`, `registration_cost: price`, `currency`) and `enforceSpendCaps(matrix, record.max_network_spend, record.max_account_spend)`; breach propagates `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`.
6. `registerDomainRequest(fetcher, token, account, domain)`; on `ok` return `{site_id, status:'registered', domain, registration_cost: price, currency, terminal_status}`.

`PurchaseSiteOutcome` is already exported from `purchase-approval.ts`; import and reuse it (don't duplicate the type).

CLI `scripts/register-legacy-domain.ts`: `import.meta.main` gate; argv `[input-json-path]`; input `{config_path, ledger_path, site_id, pending_new_site_ids?, approval_path?, log_path, emit_matrix_path?}`; reads config+ledger JSON; `resolveToken` = `resolveSecret(account.api_token_env)`; on `emit_matrix_path` writes `buildLegacyApprovalMatrix` output there and exits 2 (parent-recovery path); on halt writes `HALT: <code>: <message>` + context JSON line to `log_path` and exits 1; on success writes `DONE` + outcome line to `log_path` and exits 0.

Schema file: `additionalProperties: false`, required `_schema_version`, `network_id`, `recorded_at`, `sites`; caps optional numbers; site rows required all five fields, `currency` string, `price` number. Validate with the core `validateAgainstSchemaBoundary`/`JsonObjectSchema` machinery (no new validator dep).

## 5. Do-not

- Do not edit any test file — the thirteen tests are the spec; a wrong or red expectation is a mismatch returned to A. Exception: none.
- Do not touch `domain-purchase-core.ts` (no new halt codes needed — all codes already exist), `per-network.md`, `per-site.md`, SKILL.mds, or the connector docs (sibling unit 2 owns docs). Exception: none.
- Do not write the ledger; the entry point returns an outcome and mutates no ledger. Do not add idempotency keys (matches the existing A-N1 note in purchase-approval.ts).
- Do not refactor `purchase-approval.ts` beyond the two exports. No new dependencies, no `.env` reads outside `resolveSecret`.
- Reason: scope per plan; mismatch names the conflicting requirement and smallest correction.

## 6. Ordered steps

1. Read the thirteen committed tests and the two library files end to end.
2. Write `data/legacy-purchase-approval.schema.json`.
3. Write `libraries/legacy-purchase-approval.ts` (record type, path, read/write, matrix builder, `runLegacyRegistration`).
4. Export `checkAvailabilityRequest` and `registerDomainRequest` from `purchase-approval.ts`.
5. Write `scripts/register-legacy-domain.ts` CLI.
6. Run the test file; iterate to green.
7. Run `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`; must exit 0.
8. Commit your owned files in one commit (tests were already committed by A).

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` (must end fully green)
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` (expect `exit 0` / all pass)

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All `legacy 0.3.0:` tests green, whole file green, self-test green, owned files committed; report the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
