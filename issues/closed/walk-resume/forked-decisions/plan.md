# Plan: forked-decisions

Debate: off (`debate: "no"`). Synthesis is direct from the brief and locked design.

## Design decisions resolved

**Open for the plan (record file and shape):** the legacy 0.3.0 approval record is `legacy-purchase-approval.json`, written beside the network ledger in the same directory as `ledger_path`. It is not the 0.4.0 `purchase_approval` schema: it adds per-site `price` and `currency` (from availability at approval time), which the 0.4.0 record does not carry.

```json
{
  "_schema_version": "1.0.0",
  "network_id": "...",
  "recorded_at": "<ISO>",
  "max_network_spend": 25,
  "max_account_spend": 60,
  "sites": [
    { "site_id": "...", "domain": "...", "account_id": "...", "price": 12, "currency": "USD" }
  ]
}
```

The fork writes only the shaped matrix (step 4 of the legacy contract in `per-network.md`) and emits `HALT: PURCHASE_APPROVAL_MISSING` per `.claude/workflow/orchestrator/halt.md`. The parent collects the operator's answer and writes the record; the re-dispatched fork's registration entry point reads it. Caps fields are required for the legacy record (any pending new-mode site can bill).

## Decisions

- **D1 — Frontmatter gate.** New blocking finding kind `forked_tools` in `.claude/hooks/scripts/scan-skill-shape.ts`: for every skill whose frontmatter `context` is `fork`, `AskUserQuestion` in `tools` or `allowed-tools` (either comma-separated string or YAML array) is a blocking violation. The scanner already reads every `SKILL.md` under `.claude/skills/` and runs in `checks` (`skills:scan` inside `framework:verify:cheap`). No prose/word ban, per design.
- **D2 — Live-tree proof.** A new test scans the real repo root: fork skills must emit zero `forked_tools` violations; planted fixture skills make the same check fail (string form, array form, tools-only, allowed-tools-only).
- **D3 — Workers-setup contract.** Its runtime already routes operator items into the five-class readiness report and already HALTs a mutating step missing approval (`MISSING_APPROVAL` in `runSmokeHandoff`); existing tests prove it. This leaf removes `AskUserQuestion` from both frontmatter lists and rewrites asking prose as report/HALT only.
- **D4 — Legacy approval record.** `libraries/legacy-purchase-approval.ts` (new) owns the record type, the `data/legacy-purchase-approval.schema.json` boundary schema, `legacyPurchaseApprovalPath(ledgerPath)`, `readLegacyPurchaseApproval`, `writeLegacyPurchaseApproval`, `buildLegacyApprovalMatrix`, and the check. Caps coverage uses the existing `buildApprovalMatrix`/`enforceSpendCaps`; `PURCHASE_CAPS_MISSING` when the record lacks caps; missing file or schema-invalid file halts `PURCHASE_APPROVAL_MISSING`; any site row differing from the run's computed plan (domain, account, price, currency) halts `PURCHASE_APPROVAL_STALE` with `context.site_id`.
- **D5 — Legacy registration entry point.** `scripts/register-legacy-domain.ts` exports `runLegacyRegistration(options)` plus an `import.meta.main` CLI wiring `cloudflareTransport().fetch` and `resolveSecret`. Order inside the function: read/validate record → assert the ledger site is pending new-mode (else `PURCHASE_APPROVAL_STALE` naming it) → resolve account via `assignedHostingAccounts` → re-run availability → `assertAvailabilityStillRegistrable` (remapped to `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE`) → compare record row to computed plan → caps check → `registerDomainRequest`. `registerDomainRequest` and `checkAvailabilityRequest` move to exports in `purchase-approval.ts` (the design names it "the existing registerDomainRequest").
- **D6 — Halt codes.** All reused from `HALT_CODES`; none added.
- **D7 — Connector contract.** `connectors/cf-registrar-register.md` calls `bun .claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts <input-json>` for legacy-contract new-mode registrations and never builds the POST itself. The 0.4.0 contract still registers through `runRendererPurchase`; `cf-registrar-register.md` names both lanes so the connector is one entry point. `per-network.md` legacy step 4 becomes: fork shapes the matrix through `prep/operator-approve.md`, HALTs `PURCHASE_APPROVAL_MISSING`, parent writes `legacy-purchase-approval.json` beside the ledger, re-dispatched fork registers through the entry point. `prep/operator-approve.md` drops "present"/"Halt if the operator declines" for: shape the matrix, emit it for the parent, and let the record enforce caps.
- **D8 — Orchestrator doc.** `interaction-checkpoints.md` "Mid-Execution Question Protocol" gains one sentence: `AskUserQuestion` applies to inline skills only; `context: fork` skills report or HALT, per the frontmatter scan.
- **D9 — No new ask surfaces.** `_template/SKILL.md` already shows `allowed-tools` without `AskUserQuestion`; leave it. `dev-cf-domain-purchase/SKILL.md` description and process text replace "collects one operator approval round"/"approval boundary" phrasing with the parent-collected record; `dev-cf-workers-setup/SKILL.md` Purpose and checklist describe report/HALT only.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` — the 0.4.0 record/check the legacy gate mirrors but does not reuse
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `effectiveSiteDomain`, `assertAvailabilityStillRegistrable`, `buildApprovalMatrix`, `enforceSpendCaps`, `DomainPurchaseHalt`, `HALT_CODES`
- `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` — registrar stub (lines ~98-160) to reuse for counting POSTs
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `PurchaseApproval`, `SiteLedgerDomain`, `SatelliteNetworkConfig`
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkLedgerPath` (sidecar directory convention)
- `.claude/hooks/scripts/scan-skill-shape.ts` and `.claude/hooks/tests/scan-skill-shape.test.ts` — scanner + fixture test harness
- `.claude/workflow/orchestrator/halt.md` — HALT signal format the fork emits
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — existing `MISSING_APPROVAL` behavior
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test` needs `./` prefix on file paths
- `learnings/history/2026-10-16-stash-shared-across-worker-worktrees.md` — workers use WIP commits, never `git stash`

## Interfaces

```ts
// libraries/legacy-purchase-approval.ts (new)
export interface LegacyPurchaseApprovalSite { site_id: string; domain: string; account_id: string; price: number; currency: string; }
export interface LegacyPurchaseApproval {
  _schema_version: '1.0.0';
  network_id: string;
  recorded_at: string;
  max_network_spend?: number;
  max_account_spend?: number;
  sites: LegacyPurchaseApprovalSite[];
}
export function legacyPurchaseApprovalPath(ledgerPath: string): string;
export function readLegacyPurchaseApproval(approvalPath: string): Promise<Result<LegacyPurchaseApproval, DomainPurchaseHalt>>; // MISSING on ENOENT or schema-invalid
export function writeLegacyPurchaseApproval(approvalPath: string, record: LegacyPurchaseApproval): Promise<void>;
export function buildLegacyApprovalMatrix(config: SatelliteNetworkConfig, ledger: NetworkLedger, siteIds: string[], accounts: Map<string, CfHostingPoolEntry>, availability: (siteId: string) => AvailabilityResult): LegacyPurchaseApproval; // pure shaper for the HALT matrix

export interface LegacyRegistrationOptions {
  config: SatelliteNetworkConfig;
  ledger: NetworkLedger;                  // 0.3.0 contract asserted by caller contract
  siteId: string;
  pendingNewSiteIds?: string[];           // per-network pass passes all new-mode sites; defaults to [siteId]
  approvalPath?: string;                  // defaults to legacyPurchaseApprovalPath(ledgerPath input)
  ledgerPath: string;
  fetcher?: FetchLike;
  resolveToken: (account: CfHostingPoolEntry) => string;
}
export function runLegacyRegistration(options: LegacyRegistrationOptions): Promise<PurchaseSiteOutcome>;
// throws DomainPurchaseHalt on every stop; returns {status:'registered',...} on success

// scripts/register-legacy-domain.ts — CLI on import.meta.main:
//   bun scripts/register-legacy-domain.ts <input-json>
//   input: { config_path, ledger_path, site_id, pending_new_site_ids?, approval_path?, log_path, emit_matrix_path? }
//   writes DONE|HALT lines to log_path; emit_matrix_path writes buildLegacyApprovalMatrix output then exits non-zero

// libraries/purchase-approval.ts — now exports (implementation unchanged):
export { checkAvailabilityRequest, registerDomainRequest }
```

## File/criterion checklist

### Wave 1 — three disjoint units (no shared files, no shared test resource, no cross-dependency)

**U1 `forked-tools-scan`** — proves criteria 1 (listing) and 2 (planted failure).
- Owns: `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/scan-skill-shape.test.ts`.
- Change: `FindingKind` + `FINDING_CLASSIFICATION` gain `forked_tools: 'blocking'`; new `checkForkedTools(skill, root)` applied to every discovered skill; parse `tools`/`allowed-tools` frontmatter for `AskUserQuestion` when `context === 'fork'`.
- Landed-red tests already committed by A: T-fork-tools-string, T-fork-tools-array, T-fork-allowed-tools, T-inline-ask-ok, T-fork-clean-ok, plus `forked-decisions: real tree has no forked_tools violations` (red until U2 lands).

**U2 `skill-contract-text`** — proves criteria 1 (prose) and 3 (contract).
- Owns: `.claude/skills/dev-cf-workers-setup/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/prep/operator-approve.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`.
- Changes: drop `AskUserQuestion` from `tools` and `allowed-tools` in both SKILL.mds; rewrite asking prose to report/HALT and parent-collected record; legacy step 4 = matrix + HALT + parent-written `legacy-purchase-approval.json`; connector routes legacy new-mode registrations through `scripts/register-legacy-domain.ts` and never builds the POST; `interaction-checkpoints.md` scopes `AskUserQuestion` to inline skills.
- No product code; proof is the U1 live scan plus `test:cf-workers-setup` regression.

**U3 `legacy-approval-gate`** — proves criteria 4 and (with U2's doc change) keeps 5 green.
- Owns: `.claude/skills/dev-cf-domain-purchase/libraries/legacy-purchase-approval.ts` (new), `.claude/skills/dev-cf-domain-purchase/data/legacy-purchase-approval.schema.json` (new), `.claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts` (new), `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (export `checkAvailabilityRequest`, `registerDomainRequest` only), `.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`.
- Landed-red tests already committed by A (all in `purchase-approval.test.ts`, using the existing `registrarFetcher` stub and a 0.3.0 ledger fixture): missing record → `PURCHASE_APPROVAL_MISSING`, 0 registrar calls; mismatched domain/account/price/currency → `PURCHASE_APPROVAL_STALE` naming the site, 0 calls; matching record → registered, 1 registration POST; record without caps → `PURCHASE_CAPS_MISSING`, 0 calls; price over recorded caps → `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, 0 calls; flipped availability → `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE`, 0 POSTs; non-new ledger site → `PURCHASE_APPROVAL_STALE` naming it.

Docs touched: `interaction-checkpoints.md` (one line). No other agent/human doc affected.

## Verification map

| Criterion | Proof | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (no `AskUserQuestion` listed) | `scanRepo()` over the live tree emits no `forked_tools` finding for `dev-cf-workers-setup` or `dev-cf-domain-purchase`; today both flag | `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` | seconds | either SKILL.md or the scanner changes |
| 2 (planted fork fails) | fixture root with `context: fork` + `AskUserQuestion` in `tools` (string and array) and `allowed-tools` exits 1 with `forked_tools`; inline skill listing it exits 0 | same file | seconds | scanner or frontmatter utils change |
| 3 (workers-setup contract) | review against done-criteria; `MISSING_APPROVAL` and five-class readiness already proven | `bun test ./.claude/skills/dev-cf-workers-setup/test/` | seconds | `setup-core.ts` change |
| 4 (legacy record gate) | registrar stub call counts: 0 POSTs on missing/mismatched record, 1 on match; STALE error context names the site | `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` | seconds | legacy library, entry point, or record schema change |
| 5 (0.4.0 unchanged) | existing renderer tests incl. all-ready skip stay green | `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` and `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | seconds | `purchase-approval.ts` or `domain-purchase-core.ts` change |

## Red evidence (run through `akrogon run-check`)

- `check forked-tools-scan: 1` — `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`: 43 pass, 3 fail, all `Expected exit 1, got 0` on the planted `context: fork` + `AskUserQuestion` fixtures because `forked_tools` does not exist yet. Log: `implementation/check-forked-tools-scan-1792263473477-3375318.log`.
- `check legacy-approval-gate: 1` — `bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`: `Cannot find module '../libraries/legacy-purchase-approval'` at import. Log: `implementation/check-legacy-approval-gate-1792263476270-3375633.log`.
- `check workers-setup-contract: 0` — `bun test ./.claude/skills/dev-cf-workers-setup/test/`: 22 pass, criterion 3's existing proof is already green. Log: `implementation/check-workers-setup-contract-1792263478523-3375759.log`.

## Notes

- Brief criterion 3 says "a mutating step whose required approval or input is missing HALTs naming it before mutation." `runSmokeHandoff` already does this (`MISSING_APPROVAL`); the leaf change is contract wording only.
- The design's "legacy contract" (`per-network.md`) is the only owned subroutine surface; `per-site.md` inherits the connector change implicitly through `cf-registrar-register.md` and needs no edit.
- `runLegacyRegistration` performs no ledger mutation: writes stay the orchestrator's job in `per-network.md` prose, matching the existing 0.4.0 split where `runRendererPurchase` returns outcomes without writing the ledger.
- No billable call, live account, or secret is used by any proof; the registrar stub serves all Cloudflare endpoints.
- No env names required; `akrogon status` shows no `Missing:` lines.

## Implementation notes

- 2026-10-17 check.repair: rewrite the remaining operator-ask instructions in workers-setup `connectors/browser-automation.md` and domain-purchase `validation/preflight.md` as report/HALT outcomes, as brief criterion 1 requires neither fork to ask the operator and design decision 1 routes asking prose to a report or HALT.
