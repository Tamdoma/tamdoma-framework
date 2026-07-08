# Planning Brief — mockup-host-provisioning

Imported seed: `issues/open/mockup-host-provisioning.md`

## User Intent Snapshot

- **Requested change:** Make the Lens connector's partner mockup-host provisioning lane work against production again by repointing it onto the deployed Cloudflare-for-SaaS mockup-hostname lifecycle, and update every framework surface that still names the retired direct `mockup_host` write.
- **Outcome sought:** A framework command provisions a partner mockup hostname through `PUT /v1/partner/mockup-hostname`, surfaces the CNAME target Lens returns, and an agent-run command advances promotion through `POST /v1/partner/mockup-hostname/refresh` until `partners.mockup_host` is written — with docs and `dev-lens-connector` subroutines describing that same flow.
- **Why this matters now:** `ensure-mockup-host`'s write path now 400s against production (the `mockup_host` field was removed from `PATCH /v1/partner`), so the framework-owned `/v1` bridge is broken for any host-less partner, and every doc/subroutine that names it propagates a dead flow.
- **Constraints and exclusions:** Lens-side (`tamdoma-lens`) is authoritative and out of scope; the operator's DNS CNAME step stays human; no partner-auth fallbacks or D1 break-glass automation; the `upload` command and mockups publishing routes are untouched.
- **Decision trigger:** The four command-shape forks are resolved (operator grill, this pass); planning is ready for the dual-consultant positions and one rebuttal round before synthesis.

## Scope

Framework-owned Lens bridge surfaces that encode "provision `mockup_host` by PATCHing `/v1/partner`":

- `integrations/lens/commands/ensure-mockup-host.ts` — the retired `PATCH /partner { mockup_host }` write path (repoint onto the lifecycle).
- `integrations/lens/commands/refresh-mockup-host.ts` — **new** agent-run command wrapping `POST /v1/partner/mockup-hostname/refresh` and reporting promotion status.
- `integrations/lens/commands/ensure-domain.ts` — prerequisite hint text at `ensure-domain.ts:50-53` pointing at the retired flow.
- `integrations/lens/index.ts` — command registry, `writeCommands`, `credentialTolerantCommands`.
- `integrations/lens/config.yaml` — `commands:` list.
- `integrations/lens/README.md` — bootstrap sequence, command docs, scope table.
- `integrations/tests/lens.test.ts` — the `ensure-mockup-host` describe block (PATCH-based) plus registry assertions and the four-write-command guard test.
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` — Step 3 (`ensure-mockup-host`) and the env-precondition table.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` — the `mockupHost === null` next-step hint.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — the `START_URL_NOT_ALLOWED` prerequisite hint naming `ensure-mockup-host`.
- `.claude/skills/dev-lens-connector/SKILL.md` — provision-row input description and the `MOCKUP_HOST_UNREACHABLE` halt guidance.

## Non-Goals

- No changes in `tamdoma-lens`; the framework only consumes the deployed `/v1` contract.
- No DNS automation — the framework prints the CNAME target and the operator adds the record.
- No hostname *replacement* of an active or differing pending host from the framework; replacement stays a dashboard/operator action.
- No D1 break-glass automation and no partner-auth fallback that bypasses the lifecycle.
- No changes to `upload`, the mockups publishing routes, or the annotation/pull/resolve surfaces.
- The master-mirror admin surface (`/v1/partners/{partnerId}/mockup-hostname`, scope `partners.manage`) is not wired; the framework uses the partner-self surface with the partner key.

## Deliverables

1. Reshaped `ensure-mockup-host` command: PUT the hostname through the lifecycle, report `dns_target` + status, exit (no blocking poll); safe re-PUT of the same host; report-and-exit when a serving `mockup_host` is already active.
2. New `refresh-mockup-host` command (agent-run): POST refresh, report whether promotion wrote `mockup_host`, surface `status`/`hostname_status`/`ssl_status`/`last_error`.
3. Shared parse helpers for the `MockupHostname` lifecycle response in `integrations/lens/shared.ts`.
4. Registry + config wiring for both commands (guards, credential-tolerance, `commands:` list).
5. Updated `ensure-domain` prerequisite hint text.
6. Updated `README.md` (bootstrap order, command docs, scope table).
7. Updated `dev-lens-connector` subroutines (`provision.md`, `doctor.md`, `publish.md`) and `SKILL.md`.
8. Updated/added `lens.test.ts` coverage for the lifecycle statuses and the new command; whole lens suite green.

## Inputs Reviewed

- Imported seed `issues/open/mockup-host-provisioning.md`.
- Operator grill answers (this pass): repoint in place; PUT + report + exit; dedicated agent-run refresh command; provision + safe re-PUT of the same host only.
- Live framework code: `ensure-mockup-host.ts`, `ensure-domain.ts`, `shared.ts`, `index.ts`, `config.yaml`, `README.md`, `integrations/tests/lens.test.ts`.
- Authoritative Lens source (read-only): `tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`, `workers/api/src/v1Routes.ts`, `workers/api/src/openapi.json`, `docs/partner-mockup-hostnames.md`, `docs/operations.md`.

## Findings — Pinned Production Contract

Partner-self surface (the framework uses the partner key; each route's required scope in parens):

| Method | Route | Scope | Behavior |
| --- | --- | --- | --- |
| GET | `/v1/partner/mockup-hostname` | `partner.read` | Status read; never calls Cloudflare. Returns the `MockupHostname` shape. |
| PUT | `/v1/partner/mockup-hostname` | `partner.write` | Body `{ "hostname": string }` (maxLength 300). Provisions via Cloudflare for SaaS; returns `dns_target` (CNAME target). Serving switches only after refresh promotion. |
| POST | `/v1/partner/mockup-hostname/refresh` | `partner.write` | Reads live Cloudflare status, persists it, and **promotes** `partners.mockup_host` when hostname + cert are both active. **The only write path for `mockup_host`.** Rate limit 10/min (`cf-hostname-refresh`). |
| DELETE | `/v1/partner/mockup-hostname` | `partner.write` | Clears the lifecycle row and `mockup_host`. Not wired by this issue. |

`MockupHostname` response fields (`statusJson`, `partnerMockupHostname.ts:91-103`): `status`, `hostname`, `dns_target`, `mockup_host`, `hostname_status`, `ssl_status`, `last_checked_at`, `last_error`.

Derived `status` vocabulary (`deriveLensStatus`, `partnerMockupHostname.ts:46-59`): `none`, `setup_needed`, `dns_pending`, `cert_pending`, `active`, `failed`.

Error envelopes on PUT: `400 HOSTNAME_INVALID` (apex/port/≥3 labels/under Lens zone), `400 VALIDATION` (missing `hostname`), `409 HOSTNAME_TAKEN`, `502 CLOUDFLARE_ERROR`, `500 HOSTNAME_PERSIST_FAILED`. On refresh: `404 HOSTNAME_NOT_FOUND`, `502 CLOUDFLARE_ERROR`, `429 RATE_LIMITED`.

Positive confirmations (no divergence):

- `ensure-mockup-host` already requests scopes `partner.read`, `partner.write` (`ensure-mockup-host.ts:16`) — **exactly** the lifecycle's scope needs. No scope change is required; the new refresh command needs the same `partner.write`.
- Re-PUT of the same hostname is a safe no-op server-side: `setHostname` returns `statusJson` without any Cloudflare call when `existing.hostname === hostname` (`partnerMockupHostname.ts:139-140`). This backs the grilled "provision + safe re-PUT of same host" decision.
- `ensure-domain` targets a **different** surface — the project `domains` allowlist (`POST /projects/{id}/domains`, `mode: exact`), not the mockup-hostname lifecycle. It still functions once `mockup_host` is promoted; only its null-host hint text is stale. It is not being retired.
- Break-glass repair for `mockup_host` is a direct D1 update, operator-only (`docs/operations.md:172-177`); there is deliberately no API route that writes it directly.

## Decision Framing

Resolved by the operator grill (this pass) — carried as settled, not re-opened:

- **Command identity:** Repoint `ensure-mockup-host` in place onto the lifecycle (keep the name; config/README/subroutine references stay valid).
- **Completion posture:** `ensure-mockup-host` PUTs, reports `dns_target` + `status`, and exits — no blocking poll (avoids the 10/min refresh budget and multi-hour DNS/cert waits; matches the existing single-pass ensure-* + operator-pause model).
- **Refresh surface:** A dedicated `refresh-mockup-host` command wraps `POST .../refresh`; it is **agent-run** (the agent drives provision → prompt operator for CNAME → refresh until promotion), not an operator-only step.
- **Write scope:** Provision when there is no serving host; safe re-PUT when the pending row already holds the same requested hostname; report-and-exit when a serving `mockup_host` is already active; never replace an active or differing host.

Open forks for the consultants to resolve:

1. **Fork A — `refresh-mockup-host` write guard.** Refresh mutates server state (persists CF status; can promote `mockup_host`), so it fits the `writeCommands` `--confirmed-by-user true` guard family. But the agent may need to poll it repeatedly under the 10/min limit, and a guard on every poll is friction. Option space: (a) add it to `writeCommands` (guarded, agent passes the flag each call); (b) treat it as a read-shaped status advance and leave it unguarded like `partner`. Weigh against the framework's write-guard convention (`index.ts:32`) and the "any mutation is guarded" posture.
2. **Fork B — reporting of a non-promoting refresh.** When refresh returns `dns_pending`/`cert_pending`/`failed` (no promotion), decide the command's exit contract: plain success reporting the live status (agent decides whether to re-run), vs. a distinct non-zero/typed signal for `failed` so an orchestrating subroutine can HALT. Ground against the connector halt-code vocabulary (`scripts/libraries/connector-halt-codes.ts`, `MOCKUP_HOST_UNREACHABLE`).
3. **Fork C — how `ensure-mockup-host` handles an existing pending-but-not-promoted row.** Re-PUT same host (safe no-op status report) vs. GET-only status report. Both avoid a Cloudflare call server-side; decide which is the command's single-purpose contract so it never silently drifts toward multi-mode behavior.

## Detailed Checklist

### Workstream 1 — Shared lifecycle types/helpers (`integrations/lens/shared.ts`)

- [ ] Add `MockupHostnameStatus` union (`none | setup_needed | dns_pending | cert_pending | active | failed`).
- [ ] Add `LensMockupHostnameResponse` (snake_case wire shape) and `LensMockupHostname` (parsed) interfaces covering all eight response fields.
- [ ] Add `parseLensMockupHostname` following the existing `parseLensPartner`/`parseLensDomain` pattern (no runtime guards beyond the boundary parse).
- [ ] Reuse `lensProvisioningRequestJson` + `LensHttpError` for typed error context; do not add a parallel request helper.

### Workstream 2 — Repoint `ensure-mockup-host` (`commands/ensure-mockup-host.ts`)

- [ ] Keep the `--host` requirement and the `partner.read`/`partner.write` exchange.
- [ ] Read current lifecycle via `GET /partner/mockup-hostname` (not `GET /partner`).
- [ ] If `mockup_host` is already set (serving/active) → report-and-exit, `updated: false` (preserve the existing idempotent no-op posture; drop the retired "authorized PATCH /v1/partner" correction guidance from the log at `ensure-mockup-host.ts:24`).
- [ ] Else `PUT /partner/mockup-hostname { hostname }`; on the same-host pending row this is a safe no-op status report (Fork C).
- [ ] Print `dns_target` (the CNAME target) and the returned `status`; artifact records `hostname`, `dns_target`, `status`, `hostname_status`, `ssl_status`.
- [ ] Map `400 HOSTNAME_INVALID` / `409 HOSTNAME_TAKEN` to their propagated typed `LensHttpError` (no swallow).

### Workstream 3 — New `refresh-mockup-host` (`commands/refresh-mockup-host.ts`)

- [ ] Exchange `partner.write`; `POST /partner/mockup-hostname/refresh`.
- [ ] Report `status`, whether `mockup_host` is now set (promotion happened), `hostname_status`, `ssl_status`, `last_error`.
- [ ] Handle `404 HOSTNAME_NOT_FOUND` (no host provisioned yet — name `ensure-mockup-host`) and `429 RATE_LIMITED` (surface the 10/min bucket) as typed errors.
- [ ] Resolve Fork A (guard) and Fork B (non-promoting exit contract) per synthesis.

### Workstream 4 — Registry + config wiring

- [ ] `index.ts`: register `refresh-mockup-host`; add to `credentialTolerantCommands`; add to `writeCommands` per Fork A.
- [ ] `config.yaml`: add `refresh-mockup-host` to `commands:`.

### Workstream 5 — Prerequisite/doc surfaces

- [ ] `ensure-domain.ts:50-53`: update the null-host error to name the lifecycle provision → CNAME → refresh flow.
- [ ] `README.md`: rewrite the bootstrap order (`ensure-project` → paste id → `ensure-mockup-host` (PUT, get CNAME) → operator adds CNAME → `refresh-mockup-host` until active → `ensure-domain` → `ensure-review-link`); update the `ensure-mockup-host` command doc; add `refresh-mockup-host`; add both to the scope table; remove the retired `PATCH /v1/partner` mockup_host references (lines ~79, 113, 117; the Old-mapping table's PATCH note if present).
- [ ] `provision.md`: rewrite Step 3, the env-precondition table, and add the refresh/CNAME operator-wait step.
- [ ] `doctor.md`: update the `mockupHost === null` next-step hint to the new flow.
- [ ] `publish.md`: update the `START_URL_NOT_ALLOWED` prerequisite hint.
- [ ] `SKILL.md`: update the provision-row input description and the `MOCKUP_HOST_UNREACHABLE` guidance if it names the retired write.

### Workstream 6 — Tests (`integrations/tests/lens.test.ts`)

- [ ] Rewrite the `ensure-mockup-host` describe block: assert PUT to `/v1/partner/mockup-hostname` (not PATCH `/v1/partner`), `dns_target` reporting, already-active report-and-exit, same-host safe re-PUT.
- [ ] Add a `refresh-mockup-host` describe block: promotion path (`active` → `mockup_host` set), non-promoting path (`dns_pending`), `404`/`429` typed errors.
- [ ] Update the registry test (`module registers all commands`) and the four-write-command guard test for the new command per Fork A.
- [ ] Run `bun test integrations/tests/lens.test.ts` green; run `bun run hooks:typecheck`.

### Preservation constraints (must not regress)

- Idempotent no-op when a serving host is already active (never overwrite).
- Plaintext-free artifacts/logs (no secret material).
- The `partner.read`/`partner.write` scope minimalism per command.
- `ensure-domain`'s existing `mode: exact` domain-allowlist behavior and its 409 `DOMAIN_EXISTS` idempotency.
- The generic `_internal` request/auth layer and other integrations stay untouched.

## Acceptance Criteria

- `ensure-mockup-host` provisions a partner mockup hostname against production via `PUT /v1/partner/mockup-hostname` and reports the CNAME target and status truthfully; it no longer PATCHes `/v1/partner`.
- `refresh-mockup-host` advances/confirms promotion via `POST .../refresh` and reports whether `partners.mockup_host` was written.
- No framework surface still instructs or performs a direct `mockup_host` write through `PATCH /v1/partner`.
- `ensure-domain` and the `dev-lens-connector` subroutines name the working provision → CNAME → refresh prerequisite flow.
- `lens.test.ts` covers the lifecycle statuses the commands surface, and the whole lens suite plus `hooks:typecheck` stay green.

## Done Means

The connector takes a host-less partner from "no mockup host" to "host set and serving" using the lifecycle contract production actually exposes, and no framework doc, command, subroutine, or test still encodes the retired direct `mockup_host` write.

## Grounding Anchors

- `integrations/lens/commands/ensure-mockup-host.ts`
- `integrations/lens/commands/ensure-domain.ts`
- `integrations/lens/shared.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts` (read-only evidence)
- `tamdoma-lens/workers/api/src/v1Routes.ts` (read-only evidence)
- `tamdoma-lens/workers/api/src/openapi.json` (read-only evidence)
- `tamdoma-lens/docs/partner-mockup-hostnames.md` (read-only evidence)
- `tamdoma-lens/docs/operations.md` (read-only evidence)

## Doc/Code Tensions

- `integrations/lens/commands/ensure-mockup-host.ts:31-36` PATCHes `/v1/partner { mockup_host }` — **diverged**: the live `PATCH /v1/partner` schema no longer accepts `mockup_host` (openapi lists only `name`, `logo`, `primary_color`, `default_notify_emails`); this write 400s in production.
- `integrations/lens/commands/ensure-mockup-host.ts:24` error guidance names an "authorized `PATCH /v1/partner`" capability — **diverged**: production removed that write; only refresh promotion advances `mockup_host`.
- `integrations/lens/README.md` (lines ~113, 79, 117) documents the direct `mockup_host` write and its scope — **diverged** from the live lifecycle contract.
- `integrations/lens/commands/ensure-mockup-host.ts:16` requests scopes `partner.read`, `partner.write` — **confirmed** sufficient for the mockup-hostname lifecycle (no scope change needed).
- `integrations/lens/commands/ensure-domain.ts` (project `domains` allowlist, `mode: exact`) — **confirmed** to be a distinct surface from the mockup-hostname lifecycle; only its null-host prerequisite hint is stale.

## Addendum Log

- Imported from `issues/open/mockup-host-provisioning.md`; ran an operator planning-grill pass (one round, four command-shape forks) and sharpened scope, deliverables, decision framing, and acceptance against the pinned production contract.
