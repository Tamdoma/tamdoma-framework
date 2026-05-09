---
parent_skill: dev-cf-domain-purchase
---

# Cloudflare Registrar Register

Register an approved domain through `POST /accounts/{account_id}/registrar/registrations` with a persisted idempotency key written before the POST.

Treat `201 Created` and `202 Accepted` as expected outcomes. Poll `GET /accounts/{account_id}/registrar/registrations/{domain_name}/registration-status` until `succeeded`, `failed`, `action_required`, `blocked`, or timeout. Stop immediately on `action_required` or `failed` and surface the response body.
