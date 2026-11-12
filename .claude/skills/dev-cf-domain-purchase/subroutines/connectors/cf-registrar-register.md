---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Registrar Register

This connector never builds a registration POST itself. The only billable path is the purchase command, `scripts/purchase-domains.ts`: it performs the recorded-approval check, the per-POST availability and caps recheck, writes `purchase_log.json` as `registering`, and then issues the POST.

## Registration POST

`POST /accounts/{account_id}/registrar/registrations` with `{domain_name, auto_renew: true}`, sent once with no retry — an unconfirmed request is resolved by the status poll, never by a second POST.

Treat `201 Created` and `202 Accepted` as expected outcomes. Poll `GET /accounts/{account_id}/registrar/registrations/{domain_name}/registration-status` until the recorded shape `completed: true` + `state: "succeeded"` + `context.domain_name` equal to the requested name, or a terminal `failed` / `action_required`, or the bounded-attempts timeout (`CF_REGISTRATION_PENDING`, log stays `registering`). Stop immediately on `action_required` or `failed` and surface the recorded `error` block.
