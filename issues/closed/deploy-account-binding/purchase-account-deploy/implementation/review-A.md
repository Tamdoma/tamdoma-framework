# Review A: purchase-account-deploy — check.review

Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Reviewed head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`.

## Evidence

- Diff `5f400c0e5f..155e9a1137`: 12 files, +316/-47. All paths inside the plan's unit maps (deploy-core.ts, preflight/index.ts, purchase-approval.ts comment, 6 docs, 3 test files).
- `check dc1-network-binding: 1`, `check dc2345-deploy-core-r2: 1`, `check v1-ledger-membership-order: 1`, `check v4-log-guards: 1`, `check v4b-propagation-guard: 1`, `check v6-label-selection: 1` — red reproductions on base, discarded.
- `check u1-landed-deploy: 0` (80 pass), `check u3-landed-docs: 0` (skills:scan), `check deploy-suite: 0` (174 pass / 0 fail, `test:cf-pages-deploy` on reviewed head).
- `akrogon verify` — `verify leaf 155e9a11379874e23fd349ef66f6aa9d77cb751b: green`.

## Findings

No AREA.md files in the diff; no doc-path pointers changed. Doc pages describing the changed behavior (SKILL.md, quickref, preflight.md, per-site.md, both pick-*.md) were read against the diff: claims now match the code — deploy prep binds `cf_assigned_hosting_account_id`, `POOL_ACCOUNT_DRIFT` names conflicting ids, `DOMAIN_NOT_READY` covers missing/invalid log and incomplete propagation. The picker subroutine's retained rotation/sticky text is correctly scoped as pre-purchase allocation.

Code trace confirms the design's locked order: `findLedgerSite` (`INVALID_HANDOFF`) → `readDomainPurchaseLog` boundary validation → pool `account_id` match (first entry) → `resolveAccount` (`MISSING_ENV`) → env-id drift → ledger-id drift; all under `validation/preflight`, all before any Cloudflare call. `pickHostingAccount` import and the `DOMAIN_NOT_READY` purchase-vs-resolved comparison are gone; `reconcilePendingSite` inherits through `prepareRun` unchanged; `existingSkippedDeployLog` compares against `run.account.resolved_account_id`, which is now the bound account. No rotation strategy, per-site override, or label is read for selection anywhere in deploy prep; no fallback pick.

Test changes have cited sources: `sticky strategy` and `pool account drift` expectations changed because design decision 1a replaces pick-and-compare with binding (the brief names the real source — issue #555's stalled-site shift). Boundary/ordering tests (null body, missing propagation, missing/empty id, INVALID_HANDOFF precedence) catch today's TypeError crash and MISSING_ENV ordering defects shown red on base.

## Grants

None used; no covered operations launched.

## Verdict

ready
