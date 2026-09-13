# Cloudflare Domain Purchaser Quickref

## Operator Burden First

The operator should supervise, not manually drive the workflow. Each hosting account that may buy a domain must be ready before the purchase pass, but the agent should verify and automate everything it safely can.

Minimum operator inputs:

1. Cloudflare account id.
2. Environment variable name containing that account's token.
3. A browser session the agent can inspect through Browser Core when dashboard-only setup is needed.
4. Explicit approval before legal acceptance, payment-method changes, or any real paid registration.

The agent generates `operator-readiness.json` for every project. Missing account ids, missing token env vars, and human-only Cloudflare confirmations are reported as one beginner-readable checklist instead of failing one item at a time.

Each hosting account still needs these real-world conditions:

1. Create or select the Cloudflare account assigned to the site.
2. Enroll the account in Cloudflare Registrar.
3. Accept Registrar terms of service.
4. Attach a default payment method.
5. Verify privacy/redaction defaults for the intended TLDs.
6. Mint a token with Registrar Edit, Account Read, Billing Read, Zone Edit, and DNS Edit scopes.
7. Store the token only in the environment variable named by the network config.

Expect several minutes per account for first-time setup. The skill can do dry-run availability and account-status reports before the billable smoke test, but production registration requires a real charged domain purchase.

## Browser-Guided Setup

Use the framework browser path:

1. `connectors/browser-automation` for live dashboard actions.
2. Workspace dry runs under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`.
3. Workspace project recipes under `.spec/workspaces/<workspace>/browser-automation/recipes/<recipe-id>/` after a dashboard flow repeats cleanly.
4. Global browser packs only after the framework promotion bar is met.

Do not use raw `browser-core` script calls as the normal skill path. Browser Core is the engine; the connector and recipe layer are the framework contract.

## Account Model

v1 uses same-account registration: the domain is registered on the same Cloudflare account that will host the zone. There is no central purchasing account and no cross-account nameserver delegation path.

## Modes

- `phases/per-network`: full purchase workflow for every eligible site.
- `phases/per-site`: targeted resume or repair for one site.
- `phases/dry-run-availability`: non-billable candidate generation and availability check.
- `phases/account-status-report`: read-only account inventory and labeling.
- `phases/rollback`: manual support-review instructions after a failed or unwanted purchase.

Sites with `domain.mode: "existing"` adopt the operator's zone on the assigned account without approval or spend; `domain.mode: "deferred"` skips domain work for that site.

## Dry Run

Use dry-run availability to inspect generated candidates, operator-supplied candidates, price bands, premium exclusions, and no-viable-candidate failures without advancing the ledger.

## Approval And Spend

The normal approval prompt is one network-level matrix grouped by site and account. Operator-supplied candidates are tagged. Expired-domain candidates are tagged. Spend caps run after approval and before any registration POST.

## Billable Smoke Test

The named smoke-test gate is the hard Y/N boundary. It shows the test domain, expected charge, expected duration, and cleanup note immediately before the live registration POST. Successful Cloudflare Registrar registrations are non-refundable once complete.

## Account Status Report

Account status reporting reads zones, registrar registrations, purchase indexes, and homepage outbound links. It writes `09-network/account-status-report.json` and prints contiguous per-account Markdown blocks. It never purchases, mutates zones, mutates registrations, or advances the ledger.

## Resume

`phases/per-site` treats an existing non-final `08-domain/` as resumable. Re-running an existing-mode site re-verifies the zone and atomically overwrites a non-final purchase log. Only `08-domain.failed.*/` means forensic state exists; it is ignored as resumable state and a fresh attempt preserves the sticky hosting-account assignment from the ledger.

## Flags

- `--allow-premium`: annotate premium candidates for manual purchase only.
- `--auto-approve`: allowed only for non-premium candidates within configured caps.
- `--no-partial-match`: omit partial-match candidates.
- `--refresh`: bypass account-status-report cache.
- `--include-noise-domains`: include domains from `data/noise-domains.json` in account-status heuristics.

## Security

Tokens are read from environment variables, passed only to Cloudflare API requests, and never written to purchase logs, status reports, stdout, or fixtures.
