# Implementation Brief — mockup-host-provisioning

Planning source: `issues/open/mockup-host-provisioning/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Repoint the Lens connector's `ensure-mockup-host` command off the retired `PATCH /v1/partner { mockup_host }` write onto the deployed Cloudflare-for-SaaS mockup-hostname lifecycle, add an agent-run `refresh-mockup-host` command, and update every framework surface that still names the retired write.
- **Execution outcome sought:** `ensure-mockup-host` provisions via `PUT /v1/partner/mockup-hostname` and reports the CNAME target; `refresh-mockup-host` drives `POST /v1/partner/mockup-hostname/refresh` until `partners.mockup_host` is promoted; docs, subroutines, and tests describe that same flow.
- **Why this implementation matters now:** The current write path 400s against production for any host-less partner, so the framework-owned `/v1` bridge is broken and every doc/subroutine naming it propagates a dead flow.
- **Constraints and exclusions:** `tamdoma-lens` is authoritative and out of scope (framework only consumes the deployed `/v1` contract); the operator's DNS CNAME step stays human (framework prints the CNAME target, never touches DNS); no partner-auth fallback and no D1 break-glass automation; `upload` and the mockups publishing routes are untouched; the master-mirror admin surface (`/v1/partners/{partnerId}/mockup-hostname`, scope `partners.manage`) is not wired — use the partner-self surface with the partner key.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every mutation routes through the existing `lensProvisioningRequestJson` + `LensHttpError` layer and the single `parseLensMockupHostname`; add no parallel request or parse path.
- **Execution trigger:** Implementation synthesis is complete; the plan is execution-ready once the operator approves.

## Implementation Scope

Framework-owned Lens bridge surfaces plus the connector docs/subroutines/tests that encode the retired direct `mockup_host` write:

- `integrations/lens/shared.ts` — new lifecycle parse family.
- `integrations/lens/commands/ensure-mockup-host.ts` — repoint onto the lifecycle three-way branch.
- `integrations/lens/commands/refresh-mockup-host.ts` — **new** agent-run guarded write command.
- `integrations/lens/commands/ensure-domain.ts` — null-host prerequisite hint text only.
- `integrations/lens/index.ts` — registry, `writeCommands`, `credentialTolerantCommands`.
- `integrations/lens/config.yaml` — `commands:` list.
- `integrations/lens/README.md` — bootstrap order, command docs, scope table.
- `integrations/tests/lens.test.ts` — `ensure-mockup-host` block, new `refresh-mockup-host` block, registry + guard assertions.
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` — Step 3 + env-precondition table + first-class CNAME HALT/WAIT.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` — `mockupHost === null` next-step hint.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — `START_URL_NOT_ALLOWED` prerequisite hint.
- `.claude/skills/dev-lens-connector/SKILL.md` — provision-row input description and `MOCKUP_HOST_UNREACHABLE` guidance.

## Non-Goals

- No changes in `tamdoma-lens`.
- No DNS automation — print the CNAME target; the operator adds the record.
- No hostname *replacement* of an active or differing pending host from the framework; replacement stays a dashboard/operator action.
- No D1 break-glass automation and no partner-auth fallback that bypasses the lifecycle.
- No changes to `upload`, the mockups publishing routes, or the annotation/pull/resolve surfaces.
- The master-mirror admin surface is not wired.
- No new halt code; `MOCKUP_HOST_UNREACHABLE` stays reserved for the later HTTPS reachability/identity probe.

## Deliverables

1. `shared.ts` lifecycle parse family: `MockupHostnameStatus` union, `LensMockupHostnameResponse` (snake_case wire, 8 fields), `LensMockupHostname` (parsed camelCase), `parseLensMockupHostname`.
2. Reshaped `ensure-mockup-host`: GET lifecycle, then the Fork C three-way branch (report-and-exit active / safe re-PUT absent-or-same-host / typed command error on differing pending host).
3. New `refresh-mockup-host` (agent-run guarded write): POST refresh; mixed exit (`promoted:false` pending, `promoted:true` active, thrown command failure on parsed `failed`).
4. Registry + config wiring for `refresh-mockup-host`.
5. Updated `ensure-domain` prerequisite hint (guard logic unchanged).
6. Updated `README.md` (bootstrap order, command docs, scope table; retired `PATCH /v1/partner` mockup_host references removed).
7. Updated `dev-lens-connector` subroutines (`provision.md`, `doctor.md`, `publish.md`) and `SKILL.md`.
8. Rewritten/added `lens.test.ts` coverage; whole lens suite + `hooks:typecheck` green.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a repoint plus one new sibling command — not a new provisioning subsystem. No new abstraction, request layer, or error type beyond the one genuinely new verb (`refresh-mockup-host`), justified because no existing lens command advances a lifecycle.

## Judge Synthesis

Both consultants wrote the same execution spine against the same approved planning brief (the implementation brief was a placeholder both planned to migrate here): six ordered steps, repoint-in-place, one new agent-run `refresh-mockup-host`, shared `parseLensMockupHostname` boundary, `ensure-domain` guard left intact with only its hint refreshed, and `provision.md` owning the CNAME wait as a first-class HALT/WAIT. Both rebuttals then converged further. Two refinement points and one micro-fork resolve as follows, all folding into the ordered structure below.

- **Refinement 1 — response envelope is a bare object (settled, no longer open).** Claude flagged verifying whether the GET/PUT/refresh body is bare or `{ mockup_hostname: {...} }`. Codex's rebuttal answered it against the live handler: the lifecycle fields come back as a bare object from `statusJson` (`tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`). The parse type and the test fixtures lock the bare-object shape directly; no wrapper key.
- **Refinement 2 — validate `status` at the parser boundary, and only there.** Both sides agree `status` is a control-flow discriminant (it decides `failed` vs. pending-success), so `parseLensMockupHostname` validates `status` against the six-member union and throws on an unrecognized value — mirroring `parseLensApiKeyReveal`'s validating style (`integrations/lens/shared.ts:145-174`). The other seven fields follow the trusting field-map style of `parseLensPartner` (`integrations/lens/shared.ts:352-358`). Codex's sharpening is adopted: the validation lives *inside the parser only*; command bodies trust the parsed union and must not repeat `typeof`/`in`/nullable guards the parser already resolved (consistent with the no-redundant-guards rule).
- **Micro-fork — does `refresh-mockup-host`'s `404` message name `ensure-mockup-host`?** Claude's independent position wanted the `404 HOSTNAME_NOT_FOUND` message to name `ensure-mockup-host` as the prerequisite. Codex objected: `LensHttpError` already carries method, route, status, code, message, and request body (`integrations/lens/shared.ts:370-396`), so rewriting the message means catching and re-throwing a typed HTTP error — a catch-and-rewrite the plan and the global error-handling rules both discourage. **Resolved toward Codex on evidence:** `LensHttpError` propagates literally with no catch/rewrite; the "run `ensure-mockup-host` first" prerequisite guidance lives in `provision.md`/`doctor.md`/`publish.md`/README prose and the runner-facing halt report, not in the command's exception string. The operator still learns the prerequisite — from the subroutine/doc layer where operator-facing hints belong.

No residual decision fork remains for the operator.

## Risks

- **QA/repro — dead-contract test assertions.** The `ensure-mockup-host` block asserts PATCH `/v1/partner` and inspects a PATCH body (`integrations/tests/lens.test.ts:957-981`); the three registry-list assertions are exact-match (`lens.test.ts:452-469`); the confirmation-guard loop iterates "all four ensure commands" (`lens.test.ts:701-707`). Any left unchanged fails the suite against the retired contract, or fails to cover the new write command.
- **Systems/regression — bootstrap-ordering shift (load-bearing, not cosmetic).** Post-repoint, `mockup_host` stays null until refresh promotion, and `ensure-domain` throws when `partner.mockupHost` is null (`integrations/lens/commands/ensure-domain.ts:50-54`). The real order becomes provision → CNAME → refresh-until-active → `ensure-domain`. If only the hint text changes but the README/`provision.md` documented order does not, operators run `ensure-domain` too early and misread it as broken provisioning. Track the ordering rewrite as a correctness item with the same weight as the command repoint.
- **Security.** No new secret surface — the partner-key exchange is unchanged (`integrations/lens/shared.ts:189-202`); lifecycle fields (`hostname`, `dns_target`, statuses) are not secrets. Keep artifacts plaintext-free; add no key material to the new artifacts.
- **Scale — refresh rate limit.** `POST .../refresh` is rate-limited 10/min (`cf-hostname-refresh`). The command POSTs once and returns, so the framework cannot exhaust it; `provision.md` must describe operator/DNS-triggered re-invocation, never timer-based polling.
- **Intent/root-cause.** The failure this issue exists to kill is a partial fix that repoints the command but leaves README/subroutines naming the retired PATCH. The doc/subroutine sweep is part of "done," not follow-up.
- **DRY/patch-vs-refactor.** Risk of a second bespoke request/parse path. Everything routes through `lensProvisioningRequestJson` + `LensHttpError` (`integrations/lens/shared.ts:429-462`) and the single `parseLensMockupHostname`. Add no parallel helper.

## Ordered Execution Structure

### Step 1 — `shared.ts` lifecycle parse family

- [x] Add next to `parseLensPartner`/`parseLensDomain` (`integrations/lens/shared.ts:340-358`):
  - [x] `MockupHostnameStatus` union: `'none' | 'setup_needed' | 'dns_pending' | 'cert_pending' | 'active' | 'failed'`.
  - [x] `LensMockupHostnameResponse` (bare snake_case wire object, all eight fields: `status`, `hostname`, `dns_target`, `mockup_host`, `hostname_status`, `ssl_status`, `last_checked_at`, `last_error`).
  - [x] `LensMockupHostname` (parsed camelCase).
  - [x] `parseLensMockupHostname(raw)`: validate `status` against the union and throw on an unrecognized value (mirror `parseLensApiKeyReveal`, `shared.ts:145-174`); field-map the other seven fields trustingly (nullable via `?? null`, matching `parseLensPartner`). Validation lives only here; commands trust the parsed union.
- [x] Reuse `lensProvisioningRequestJson` + `LensHttpError` for typed error context (`shared.ts:429-462`); add no parallel request helper.

### Step 2 — repoint `ensure-mockup-host` (`integrations/lens/commands/ensure-mockup-host.ts`)

- [x] Keep the `--host` trim/guard (`ensure-mockup-host.ts:11-14`) and the `['partner.read', 'partner.write']` exchange (`:16`) — scopes already match the lifecycle exactly.
- [x] Replace the body with `GET /partner/mockup-hostname` → `parseLensMockupHostname`.
- [x] Fork C three-way branch (read lifecycle state, then branch before any PUT):
  - [x] `mockupHost !== null` (serving/active) → report-and-exit `updated: false` (preserve the never-overwrite posture at `:22-29`); **delete the "authorized PATCH /v1/partner" line at `:24`**.
  - [x] Row absent (`status === 'none'` / `hostname === null`) **or** `hostname === host` → `PUT /partner/mockup-hostname { hostname: host }` (server returns `statusJson` with no Cloudflare call on same-host, `partnerMockupHostname.ts:139-140`); print `dns_target` + `status`.
  - [x] `hostname` present and `!== host` → `throw new Error(...)` naming both the existing pending hostname and the requested `--host` plus the dashboard/operator replacement path; do **not** PUT.
- [x] Artifact records `hostname`, `dns_target`, `status`, `hostname_status`, `ssl_status`, `updated`.
- [x] Let `400 HOSTNAME_INVALID` / `409 HOSTNAME_TAKEN` propagate as the `LensHttpError` the request helper already throws (`shared.ts:449-459`); no catch.

### Step 3 — new `refresh-mockup-host` (`integrations/lens/commands/refresh-mockup-host.ts`)

- [x] Mirror the sibling command shape (session exchange → request → artifact → return). Exchange `['partner.write']`; `POST /partner/mockup-hostname/refresh`; `parseLensMockupHostname`.
- [x] Branch on parsed `status`:
  - [x] `active` with non-null `mockupHost` → success `promoted: true`.
  - [x] `setup_needed` / `dns_pending` / `cert_pending` → success `promoted: false` (wait states), reporting `status`, `hostnameStatus`, `sslStatus`, `lastError`, `dnsTarget`.
  - [x] `failed` → `throw new Error(...)` carrying `status`, `hostname`, `hostnameStatus`, `sslStatus`, `lastError`, and the refresh route, so the runner surfaces a command failure the subroutine maps to `LENS_RUNNER_COMMAND_FAILED`. No new halt code, no `{ ok: true, status: 'failed' }` artifact.
- [x] `404 HOSTNAME_NOT_FOUND` / `429 RATE_LIMITED` / `502 CLOUDFLARE_ERROR` propagate literally as `LensHttpError` — no catch-and-rewrite. The "run `ensure-mockup-host` first" prerequisite guidance lives in the subroutine/doc/halt-report layer, not the exception string.

### Step 4 — registry + config wiring

- [x] `integrations/lens/index.ts`: import and register `refresh-mockup-host` in `commands` (sorts between `pull` and `resolve` for the keys test); append to `writeCommands` (`:32`, per Fork A) and `credentialTolerantCommands` (`:34`).
- [x] `integrations/lens/config.yaml`: add `refresh-mockup-host` to `commands:` (`config.yaml:23-35`).

### Step 5 — prerequisite/doc surfaces

- [x] `ensure-domain.ts:50-53`: update the null-host error to name the lifecycle provision → CNAME → refresh flow; guard logic unchanged.
- [x] `README.md`: rewrite the bootstrap order (`ensure-project` → paste id → `ensure-mockup-host` (PUT, get CNAME) → operator adds CNAME → `refresh-mockup-host` until active → `ensure-domain` → `ensure-review-link`); update the `ensure-mockup-host` command doc; add `refresh-mockup-host`; add both to the scope table; remove the retired `PATCH /v1/partner` mockup_host references.
- [x] `provision.md`: rewrite Step 3 and the env-precondition table; model the CNAME wait as a first-class subroutine HALT/WAIT mirroring the Step-2 operator id-paste pause (`provision.md:51-65`) — `ensure-mockup-host` reports the CNAME and exits → HALT/WAIT for the operator to add the CNAME and re-invoke → the re-run drives `refresh-mockup-host` until promotion, HALTing `LENS_RUNNER_COMMAND_FAILED` only on `failed`. No status-branching control path inside a command; no timer-based polling promise.
- [x] `doctor.md`: update the `mockupHost === null` next-step hint to the new flow.
- [x] `publish.md`: update the `START_URL_NOT_ALLOWED` prerequisite hint.
- [x] `SKILL.md`: update the provision-row input description and the `MOCKUP_HOST_UNREACHABLE` guidance where it names the retired write; keep `MOCKUP_HOST_UNREACHABLE` reserved for the HTTPS probe.

### Step 6 — tests (`integrations/tests/lens.test.ts`)

- [x] Rewrite the `ensure-mockup-host` describe block (`lens.test.ts:952-1003`): assert PUT to `/v1/partner/mockup-hostname` (not PATCH `/v1/partner`), `dns_target` reporting, already-active report-and-exit, same-host safe re-PUT, and the differing-pending-host throw-with-no-PUT.
- [x] Add a `refresh-mockup-host` describe block: promotion (`active` → `mockup_host` set, `promoted: true`), wait (`dns_pending` → `promoted: false`), `failed` → non-zero command failure, `404`/`429`/`502` typed `LensHttpError`.
- [x] Fixtures use the bare-object lifecycle response shape (no `{ mockup_hostname: {...} }` wrapper).
- [x] Update the three registry assertions (`lens.test.ts:437-471`) for the new command, and extend the confirmation-guard test (`lens.test.ts:701-707`) to cover `refresh-mockup-host` (rename off "four ensure commands" since refresh is not an ensure verb).
- [x] Run `bun test integrations/tests/lens.test.ts` green; run `bun run hooks:typecheck` clean.

## Review Addendum

QA reviewer pass completed against the active worktree `issues/worktrees/mockup-host-provisioning`.

- [x] Contract compliance reviewed against the implementation brief and changed files.
- [x] No blocking findings found.
- [x] `ensure-review-link.ts` change reviewed as an in-place prerequisite-hint refresh for `START_URL_NOT_ALLOWED`, not a new control path.
- [x] Verification rerun: `bun test integrations/tests/lens.test.ts` passed with 56 pass / 0 fail.
- [x] Verification rerun: `bun run hooks:typecheck` passed.
- [x] Retired direct-write grep rerun; no `PATCH /v1/partner` / `mockup_host` direct-write guidance remains under `integrations` or `.claude/skills/dev-lens-connector`.

## Regression Checklist

- [x] Idempotent no-op when a serving host is already active (never overwrite).
- [x] Plaintext-free artifacts/logs (no secret material in the new artifacts).
- [x] `partner.read`/`partner.write` scope minimalism per command (no scope creep).
- [x] `ensure-domain`'s existing `mode: exact` domain-allowlist behavior and its `409 DOMAIN_EXISTS` idempotency preserved.
- [x] The generic `_internal` request/auth layer and other integrations stay untouched.
- [x] No framework surface still instructs or performs a direct `mockup_host` write through `PATCH /v1/partner`.
- [x] `MOCKUP_HOST_UNREACHABLE` not overloaded onto lifecycle refresh failure.
- [x] Whole lens suite green; `hooks:typecheck` clean.

## Rollout Notes

- Behavior-visible operator change: the working provisioning order is now provision → operator CNAME → refresh-until-active → domain. The README/`provision.md` ordering rewrite must ship in the same change as the command repoint, or operators hit the `ensure-domain` null-host throw and misread it.
- No migration residue: the retired PATCH path is deleted, not left dormant. Grep for `PATCH /v1/partner` mockup_host references before closing to confirm none remain.

## Done Means

The connector takes a host-less partner from "no mockup host" to "host set and serving" using the lifecycle contract production actually exposes; `refresh-mockup-host` reports whether `partners.mockup_host` was promoted; and no framework doc, command, subroutine, or test still encodes the retired direct `mockup_host` write. The lens suite and `hooks:typecheck` are green.

## Grounding Anchors

- `integrations/lens/shared.ts`
- `integrations/lens/commands/ensure-mockup-host.ts`
- `integrations/lens/commands/ensure-domain.ts`
- `integrations/lens/index.ts`
- `integrations/lens/config.yaml`
- `integrations/lens/README.md`
- `integrations/tests/lens.test.ts`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`
- `tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts` (read-only evidence)

## Doc/Code Tensions

- `integrations/lens/shared.ts:352-358` `parseLensPartner` is a trusting field-map and `:370-396` `LensHttpError` already carries method/route/status/code/message/requestBody — **confirmed**: this is why `refresh-mockup-host`'s `404` propagates literally (a catch-and-rewrite to name `ensure-mockup-host` would duplicate context the typed error already carries) and why `parseLensMockupHostname` validates only the `status` discriminant while field-mapping the rest.
- Lifecycle response is a bare object from `statusJson` (`tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`) — **confirmed** during the rebuttal round: no `{ mockup_hostname: {...} }` wrapper; the parse type and fixtures lock the bare shape.
- `integrations/lens/commands/ensure-domain.ts:50-54` throws when `partner.mockupHost` is null — **confirmed** as the bootstrap-ordering constraint that makes the README/`provision.md` ordering rewrite load-bearing, not cosmetic.

## Addendum Log

- Placeholder file created during import of `issues/open/mockup-host-provisioning.md`.
- Implementation synthesis: both consultants converged on the same six-step spine against the approved planning brief. Folded in two settled refinements (bare-object response envelope, confirmed against the live handler; validate `status` at the parser boundary only, commands trust the parsed union) and resolved one micro-fork toward Codex on evidence (`refresh-mockup-host`'s `404` propagates `LensHttpError` literally with no catch-and-rewrite; prerequisite guidance lives in the subroutine/doc/halt-report layer). No residual fork for the operator. Rewrote `implementation/plan.md` from the placeholder into the execution brief.
- QA reviewer pass: reviewed the worktree implementation against the brief, found no blocking findings, marked completed implementation/regression checklist items, and recorded green `bun test integrations/tests/lens.test.ts`, `bun run hooks:typecheck`, and retired-PATCH grep verification.
