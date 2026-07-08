# Seeded Issue

## User Intent Snapshot

The operator wants the Lens connector's partner mockup-host provisioning to work against production again: production Lens replaced direct `mockup_host` writes with a Cloudflare-for-SaaS mockup-hostname lifecycle, and the framework still encodes the retired write path.

## Observed Symptom

Production Lens deployed the mockup-hostname lifecycle (`/v1/partner/mockup-hostname` GET/PUT/DELETE plus `POST .../refresh`; master mirror under `/v1/partners/{partnerId}/mockup-hostname`). The live openapi now lists only `name`, `logo`, `primary_color`, and `default_notify_emails` as `PATCH /v1/partner` body fields — `mockup_host` is gone, and only refresh promotion advances `partners.mockup_host`. The framework's `ensure-mockup-host` command still provisions by PATCHing `mockup_host` when it is null, so its write path now fails with `400 VALIDATION` against production; only its already-set read/no-op path still works. Verified live on 2026-07-08 during the `wire-lens-review:lens-upload-command` serving verification (the operator provisioned the host through the new Lens dashboard panel instead; details in that leaf's implementation-plan Doc/Code Tensions).

## Expected Behavior

The connector's provisioning lane takes a partner from "no mockup host" to "host set and serving" using the contract production actually exposes: submit the hostname through the mockup-hostname lifecycle, surface the CNAME target Lens returns, and poll/refresh until promotion writes `partners.mockup_host`. Docs and skill subroutines describe that same flow.

## Violated Intent

`integrations/lens/` is the framework-owned bridge to the versioned `/v1` API; its commands and docs must track the live production contract. A provisioning command whose write path 400s against production violates that bridge contract, and every doc or subroutine naming it as the prerequisite propagates the dead flow.

## Why This Is Systemic

The retired write is not confined to one command: `ensure-mockup-host` performs it, `ensure-domain` names it as the prerequisite for host-less partners, the integration README documents it in the bootstrap sequence, and the `dev-lens-connector` skill's doctor/provision/publish subroutines plus fixture runner treat "run ensure-mockup-host" as the repair path for a missing host. The shared contract — how the framework provisions a partner mockup host — changed upstream, and every framework surface encoding the old contract is now wrong together.

## Broken Systemic Contract

"The framework provisions a partner's `mockup_host` by PATCHing `/v1/partner` when the value is null." Production replaced this with: "hostnames are provisioned through the mockup-hostname lifecycle; `partners.mockup_host` is written only by refresh promotion; there is deliberately no API route that writes it directly" (break-glass repair is a direct D1 update, operator-only).

## Scope Of The Problem

- `integrations/lens/commands/ensure-mockup-host.ts` — the retired PATCH write path.
- `integrations/lens/commands/ensure-domain.ts` — prerequisite hint text pointing at the retired flow.
- `integrations/lens/README.md` — bootstrap sequence and command documentation for host provisioning.
- `.claude/skills/dev-lens-connector/` — doctor/provision/publish subroutines and the fixture runner, wherever they instruct running `ensure-mockup-host` as the missing-host repair.

## Recommended Direction

Repoint rather than retire: reshape `ensure-mockup-host` (or a successor command) onto the mockup-hostname lifecycle — PUT the hostname, report the returned CNAME target and status, and expose the refresh/status check so an agent can confirm promotion — keeping the existing ensure-command idempotence posture (already-active host is a report-and-exit, never an overwrite; hostname replacement stays a dashboard/operator action). Update `ensure-domain`'s prerequisite hint, the README bootstrap sequence, and the `dev-lens-connector` subroutine/fixture references to describe the lifecycle flow, including the operator-side CNAME step that the framework cannot perform. Pin the lifecycle contract (routes, scopes, status vocabulary such as `dns_pending`/`active`/`failed`, rate limit on refresh) from the live openapi during planning.

## Acceptance Criteria

- A framework command provisions a partner mockup hostname against production via the mockup-hostname lifecycle and reports the CNAME target and promotion status truthfully.
- No framework surface still instructs or performs a direct `mockup_host` write through `PATCH /v1/partner`.
- `ensure-domain` and the `dev-lens-connector` subroutines name the working prerequisite flow.
- Connector fixtures/tests cover the lifecycle statuses the command can surface, and the existing lens test suite stays green.

## Constraints And Exclusions

- The Lens-side implementation (`tamdoma-lens` repo) is authoritative and out of scope; the framework only consumes the deployed `/v1` contract.
- The operator's DNS action (creating the CNAME at the partner's DNS provider) stays a human step; the framework surfaces instructions, it does not touch DNS.
- No partner-auth fallbacks that bypass the lifecycle; no direct D1 break-glass automation.
- The `upload` command and mockups publishing routes are unaffected and out of scope.

## Sanitized Evidence Summary

During live serving verification of the mockup publish lane, the framework's host-provisioning command could no longer perform its write: the production API had removed the direct partner-field write in favor of a hostname lifecycle with verification and promotion. The operator completed provisioning through the product dashboard instead, proving the lifecycle works while the framework's lane encodes the retired contract.

## Grounding Anchors

- `integrations/lens/commands/ensure-mockup-host.ts`
- `integrations/lens/commands/ensure-domain.ts`
- `integrations/lens/README.md`
- `integrations/lens/config.yaml`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`
- Live production `GET /v1/openapi.json` (mockup-hostname routes; PATCH `/v1/partner` schema)
- Sibling repo (read-only evidence): `tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`, `tamdoma-lens/docs/partner-mockup-hostnames.md`, `tamdoma-lens/docs/operations.md`

## Doc/Code Tensions

- `integrations/lens/README.md` documents `ensure-mockup-host` as "sets the partner's `mockup_host` only when it is currently unset" via the runner — the live production API no longer exposes any direct write; only refresh promotion advances the value.
- `ensure-mockup-host`'s own error guidance ("correct a wrong value in the Lens UI or via an authorized `PATCH /v1/partner` outside the runner") names a PATCH capability production has removed.
