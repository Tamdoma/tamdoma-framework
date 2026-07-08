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

1. Reshaped `ensure-mockup-host` command: read lifecycle state, then the Fork C three-way branch — report-and-exit when a serving `mockup_host` is active; safe re-PUT for absent or same-host pending state (report `dns_target` + status, no blocking poll); explicit typed command error on a differing pending host (never framework-driven replacement).
2. New `refresh-mockup-host` command (agent-run, guarded write): POST refresh; success `promoted: false` on `setup_needed`/`dns_pending`/`cert_pending`, success `promoted: true` on `active`, non-zero command failure on `status: "failed"` (propagated as `LENS_RUNNER_COMMAND_FAILED`); surface `status`/`hostname_status`/`ssl_status`/`last_error`/`dns_target`.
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

## Judge Synthesis

Both consultants converged on the same shape (repoint in place, one agent-run `refresh-mockup-host`, shared `parseLensMockupHostname` boundary, `ensure-domain` untouched as a distinct surface) and, after one rebuttal round plus an operator-requested deeper debate, on identical resolutions to all three forks. There is no residual decision fork for the operator. The three forks resolve as follows:

- **Fork A — `refresh-mockup-host` write guard → guarded write command.** Refresh persists Cloudflare status and can promote `partners.mockup_host` (`partnerMockupHostname.ts:277-302`), so it is a mutation. The framework's convention is that every mutation is a guarded write command (`index.ts:32`), and the agent passes `--confirmed-by-user true` programmatically, so the guard costs no real friction against the 10/min budget. Add it to `writeCommands` (and `credentialTolerantCommands`, `commands:`). Consistency with the write-guard family beats a read-shaped exemption.
- **Fork B — non-promoting refresh → mixed exit contract.** `setup_needed`/`dns_pending`/`cert_pending` are successful wait-state results carrying `promoted: false`, `status`, `hostname_status`, `ssl_status`, `last_error`, `dns_target`; the agent decides whether to re-run. `active` with non-null `mockup_host` is success with `promoted: true`. `status: "failed"` is a **command-level failure** — an HTTP 200 refresh whose parsed lifecycle status is `failed` becomes a non-zero command failure carrying full lifecycle context (`status`/`hostname`/`hostname_status`/`ssl_status`/`last_error` + the refresh route), never an `{ ok: true, status: "failed" }` artifact the subroutine must reinterpret. The connector propagates the existing `LENS_RUNNER_COMMAND_FAILED` halt code (`scripts/libraries/connector-halt-codes.ts`) — no new halt code, and `MOCKUP_HOST_UNREACHABLE` stays reserved for the later HTTPS reachability/identity probe. HTTP envelopes (`404 HOSTNAME_NOT_FOUND`, `429 RATE_LIMITED`, `502 CLOUDFLARE_ERROR`) keep flowing through `LensHttpError`. The dividing line is convergence: pending states can still converge after operator DNS action or cert propagation; `failed` is a terminal Cloudflare condition that continuing the loop would only hide.
- **Fork C — existing pending-but-not-promoted row → three-way branch (not "always PUT").** `ensure-mockup-host` reads lifecycle state first (`GET /partner/mockup-hostname`), then: report-and-exit when a serving `mockup_host` is already active; safe re-PUT only when no lifecycle row exists **or** the pending row's `hostname` equals `--host` (server returns `statusJson` with no Cloudflare call when `existing.hostname === hostname`, `partnerMockupHostname.ts:139-140`); fail with an explicit typed command error naming both hostnames and the dashboard/operator replacement path when a pending row holds a **different** hostname. The rejected "always PUT" path would issue a blind PUT against a differing pending host, which the Lens server honors by creating a new custom hostname and deleting the superseded one — exactly the framework-driven replacement this issue lists as a non-goal. The mandatory GET-before-decide is a single-purpose guard ("ensure this host is the provisioned one, or refuse"), not multi-mode behavior.

Transient-state consumption (the piece neither rebuttal pinned, settled here): the wait between provisioning and promotion is modeled as the subroutine's own first-class HALT/WAIT step, mirroring the existing operator id-paste pause (`provision.md:51-65`), **not** as a status-branch inside a command. The new `provision.md` step reads: `ensure-mockup-host` reports the CNAME target and exits success → the subroutine HALTs in a WAIT state telling the operator to add the CNAME and re-invoke → the re-invoked run calls `refresh-mockup-host`, which exits success on a pending status (agent may re-run within the 10/min budget) and fails hard only on `failed`. This keeps both pending-wait and failure ergonomics in the subroutine's existing vocabulary rather than inventing a status-branching control path in the command.

## Detailed Checklist

### Workstream 1 — Shared lifecycle types/helpers (`integrations/lens/shared.ts`)

- [ ] Add `MockupHostnameStatus` union (`none | setup_needed | dns_pending | cert_pending | active | failed`).
- [ ] Add `LensMockupHostnameResponse` (snake_case wire shape) and `LensMockupHostname` (parsed) interfaces covering all eight response fields.
- [ ] Add `parseLensMockupHostname` following the existing `parseLensPartner`/`parseLensDomain` pattern (no runtime guards beyond the boundary parse).
- [ ] Reuse `lensProvisioningRequestJson` + `LensHttpError` for typed error context; do not add a parallel request helper.

### Workstream 2 — Repoint `ensure-mockup-host` (`commands/ensure-mockup-host.ts`)

- [ ] Keep the `--host` requirement and the `partner.read`/`partner.write` exchange.
- [ ] Read current lifecycle via `GET /partner/mockup-hostname` (not `GET /partner`).
- [ ] Read lifecycle state first, then branch (Fork C three-way):
  - [ ] `mockup_host` already set (serving/active) → report-and-exit, `updated: false` (preserve the existing idempotent no-op posture; drop the retired "authorized PATCH /v1/partner" correction guidance from the log at `ensure-mockup-host.ts:24`).
  - [ ] No lifecycle row, or a pending row whose `hostname` equals `--host` → `PUT /partner/mockup-hostname { hostname }` (safe no-op status report on the same-host pending row).
  - [ ] Pending row holds a **different** hostname → fail with an explicit typed command error naming both hostnames and the dashboard/operator replacement path; do **not** PUT (a blind PUT triggers framework-driven replacement, a non-goal).
- [ ] Print `dns_target` (the CNAME target) and the returned `status`; artifact records `hostname`, `dns_target`, `status`, `hostname_status`, `ssl_status`.
- [ ] Map `400 HOSTNAME_INVALID` / `409 HOSTNAME_TAKEN` to their propagated typed `LensHttpError` (no swallow).

### Workstream 3 — New `refresh-mockup-host` (`commands/refresh-mockup-host.ts`)

- [ ] Exchange `partner.write`; `POST /partner/mockup-hostname/refresh`.
- [ ] `setup_needed`/`dns_pending`/`cert_pending` → success with `promoted: false`, reporting `status`, `hostname_status`, `ssl_status`, `last_error`, `dns_target` (Fork B wait states).
- [ ] `active` with non-null `mockup_host` → success with `promoted: true`.
- [ ] `status: "failed"` (parsed from an HTTP 200 refresh) → non-zero command failure carrying full lifecycle context, so the connector propagates `LENS_RUNNER_COMMAND_FAILED` (no new halt code; `MOCKUP_HOST_UNREACHABLE` stays reserved for the HTTPS probe).
- [ ] Handle `404 HOSTNAME_NOT_FOUND` (no host provisioned yet — name `ensure-mockup-host`), `429 RATE_LIMITED` (surface the 10/min bucket), and `502 CLOUDFLARE_ERROR` as typed `LensHttpError`.

### Workstream 4 — Registry + config wiring

- [ ] `index.ts`: register `refresh-mockup-host`; add to `credentialTolerantCommands`; add to `writeCommands` per Fork A.
- [ ] `config.yaml`: add `refresh-mockup-host` to `commands:`.

### Workstream 5 — Prerequisite/doc surfaces

- [ ] `ensure-domain.ts:50-53`: update the null-host error to name the lifecycle provision → CNAME → refresh flow.
- [ ] `README.md`: rewrite the bootstrap order (`ensure-project` → paste id → `ensure-mockup-host` (PUT, get CNAME) → operator adds CNAME → `refresh-mockup-host` until active → `ensure-domain` → `ensure-review-link`); update the `ensure-mockup-host` command doc; add `refresh-mockup-host`; add both to the scope table; remove the retired `PATCH /v1/partner` mockup_host references (lines ~79, 113, 117; the Old-mapping table's PATCH note if present).
- [ ] `provision.md`: rewrite Step 3 and the env-precondition table; model the CNAME wait as a first-class subroutine HALT/WAIT step mirroring the Step-2 operator id-paste pause (`provision.md:51-65`) — `ensure-mockup-host` reports the CNAME target and exits → HALT/WAIT for the operator to add the CNAME and re-invoke → the re-run calls `refresh-mockup-host` until promotion, HALTing `LENS_RUNNER_COMMAND_FAILED` only on `failed`. Do not add a status-branching control path inside a command, and do not promise timer-based polling of refresh.
- [ ] `doctor.md`: update the `mockupHost === null` next-step hint to the new flow.
- [ ] `publish.md`: update the `START_URL_NOT_ALLOWED` prerequisite hint.
- [ ] `SKILL.md`: update the provision-row input description and the `MOCKUP_HOST_UNREACHABLE` guidance if it names the retired write.

### Workstream 6 — Tests (`integrations/tests/lens.test.ts`)

- [ ] Rewrite the `ensure-mockup-host` describe block: assert PUT to `/v1/partner/mockup-hostname` (not PATCH `/v1/partner`), `dns_target` reporting, already-active report-and-exit, same-host safe re-PUT.
- [ ] Add a `refresh-mockup-host` describe block: promotion path (`active` → `mockup_host` set, `promoted: true`), non-promoting wait path (`dns_pending` → success `promoted: false`), `failed` → non-zero command failure, `404`/`429`/`502` typed errors.
- [ ] Cover the `ensure-mockup-host` differing-pending-host branch: assert a typed command error and no PUT when the pending `hostname` differs from `--host`.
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
- Planning synthesis: both consultants (plus one rebuttal round and an operator-requested rebuttal-of-rebuttal) converged with no residual fork. Folded Fork A (guarded write), Fork B (mixed exit; `failed` → `LENS_RUNNER_COMMAND_FAILED`), and Fork C (three-way branch, replacing the flagged "else PUT" gap) into Decision Framing, added `## Judge Synthesis`, and pinned transient-state consumption to a Step-2-style subroutine HALT/WAIT in `provision.md`.
