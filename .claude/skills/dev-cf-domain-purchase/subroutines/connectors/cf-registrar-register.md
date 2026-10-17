---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Registrar Register

This connector never builds the registration POST itself. The lane depends on the ledger contract read through `ledgerBuildContract(ledger)`.

- Renderer lane (ledger `_schema_version: 0.4.0`): `runRendererPurchase` in `libraries/purchase-approval.ts` performs the recorded-approval check, the availability recheck, and the registration POST.
- Legacy lane (ledger `_schema_version: 0.3.0`): for legacy-contract new-mode registrations call `bun .claude/skills/dev-cf-domain-purchase/scripts/register-legacy-domain.ts <input-json>`. The script reads `legacy-purchase-approval.json` beside the ledger file, matches it against the recomputed plan, and then performs the POST below.

## Registration POST

`POST /accounts/{account_id}/registrar/registrations` with a persisted idempotency key written before the POST.

Treat `201 Created` and `202 Accepted` as expected outcomes. Poll `GET /accounts/{account_id}/registrar/registrations/{domain_name}/registration-status` until `succeeded`, `failed`, `action_required`, `blocked`, or timeout. Stop immediately on `action_required` or `failed` and surface the response body.
