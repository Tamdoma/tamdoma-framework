# Position

Codex supports the planning brief's core direction: repoint the existing `ensure-mockup-host` command onto the partner-self mockup-hostname lifecycle, add a separate `refresh-mockup-host` runner command, and update the connector prose so the operator DNS step is modeled as an explicit wait between provisioning and promotion. The current framework command still reads `GET /partner` and writes `PATCH /partner { mockup_host }`, while the Lens lifecycle exposes `GET/PUT /partner/mockup-hostname` and `POST /partner/mockup-hostname/refresh`; the framework must consume that lifecycle rather than trying to preserve the retired direct field write. `integrations/lens/commands/ensure-mockup-host.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

The plan is correctly scoped to the Lens integration and `dev-lens-connector` surfaces. `ensure-domain` should remain a separate project-domain allowlist command because it registers the already-promoted partner `mockup_host` under `mode: exact`; only its prerequisite guidance is stale. `integrations/lens/commands/ensure-domain.ts`; `integrations/lens/README.md`

The one planning correction I would carry into synthesis is to make the "differing pending host" branch explicit. The brief says replacement of an active or differing pending host is out of scope, but the Workstream 2 checklist currently says "else PUT" after active-host handling. Implementation should first read lifecycle state, then:

- report-and-exit when `mockup_host` is already active;
- safe re-PUT only when no lifecycle row exists or the pending row's `hostname` equals the requested host;
- fail with an explicit command error when a pending row exists for a different hostname, naming both hostnames and the operator/dashboard replacement path.

That keeps illegal replacement out of the framework while preserving the safe same-host no-op guaranteed by Lens. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

# Recommended Direction

Resolve Fork A by adding `refresh-mockup-host` to `writeCommands`, `credentialTolerantCommands`, `commands`, and `config.yaml`. Refresh is not read-shaped: the Lens handler persists Cloudflare status, can promote `partners.mockup_host`, and is documented as requiring `partner.write`. The runner already treats mutating integration commands as explicit-confirmation commands, and `dev-lens-connector` already states that write commands are dispatched with `--confirmed-by-user true`. `integrations/lens/index.ts`; `integrations/lens/README.md`; `.claude/skills/dev-lens-connector/SKILL.md`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

Resolve Fork B with a mixed exit contract:

- `dns_pending`, `cert_pending`, and `setup_needed` are successful command results with `promoted: false`, `status`, `hostname_status`, `ssl_status`, `last_error`, and `dns_target` in the artifact. They are wait states, not command failures.
- `active` with non-null `mockup_host` is successful with `promoted: true`.
- `failed` is a command-level failure because continuing to poll cannot converge without operator correction. The error should include `status`, `hostname`, `hostname_status`, `ssl_status`, `last_error`, and the refresh route so the connector can propagate `LENS_RUNNER_COMMAND_FAILED` without adding a new halt code.
- HTTP errors such as `404 HOSTNAME_NOT_FOUND`, `429 RATE_LIMITED`, and `502 CLOUDFLARE_ERROR` should continue through `LensHttpError`.

This keeps transient DNS/cert waits ergonomic for an agent loop while avoiding a success-shaped result for an unrecoverable lifecycle status. `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; `integrations/lens/shared.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/openapi.json`

Resolve Fork C by making PUT the command's ensuring act for absent or same-host pending state. GET-only for a same-host pending row would make `ensure-mockup-host` more like a status command and would split the command's purpose. The server already returns status without a Cloudflare call when `existing.hostname === hostname`, so same-host PUT is both idempotent and semantically honest. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

Implementation should add the lifecycle parser in `integrations/lens/shared.ts` using the existing boundary-parse style, then wire commands and docs in place. Do not introduce a separate integration, a separate credential model, direct Lens fetches from `dev-lens-connector`, DNS automation, D1 repair automation, or upload/review-link behavior changes. `integrations/docs/integration-contract.md`; `integrations/lens/shared.ts`; `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`

# Risks

The main behavioral risk is accidentally allowing replacement of a pending hostname. Lens supports replacement server-side, but the planning brief excludes framework-driven replacement, so the framework command must detect a differing pending `hostname` before issuing PUT. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

The second risk is overloading the existing `MOCKUP_HOST_UNREACHABLE` halt. A `failed` lifecycle status is not an HTTPS reachability-probe failure; it is a runner command failure from refresh. Mapping it through `LENS_RUNNER_COMMAND_FAILED` preserves the current halt-code inventory and keeps `MOCKUP_HOST_UNREACHABLE` reserved for the probe/identity checks. `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`

The third risk is creating a polling loop that burns the 10/min refresh bucket. The subroutine docs should say the agent may re-run refresh after operator DNS action and normal propagation waits, but should not promise timer-based polling or automatic retries. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/openapi.json`; `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`

# Simpler Alternative

The smaller alternative is to update only `ensure-mockup-host` to PUT and tell operators to use the Lens dashboard for refresh. I do not recommend it. It would fix initial provisioning but leave the framework without an agent-run promotion check, so `connectors/provision` could not deterministically know when `ensure-domain` and publish are safe to continue. The dedicated refresh command is the lowest extra surface that closes the lifecycle loop while staying inside the existing runner-command architecture. `integrations/docs/integration-contract.md`; `integrations/lens/README.md`

# Checklist

- [ ] Keep the plan's lifecycle direction: `ensure-mockup-host` uses `GET/PUT /partner/mockup-hostname`; `refresh-mockup-host` uses `POST /partner/mockup-hostname/refresh`.
- [ ] Add an explicit different-pending-host branch to the synthesized planning checklist before implementation begins.
- [ ] Register `refresh-mockup-host` as a guarded write command and credential-tolerant partner command.
- [ ] Treat transient refresh statuses as successful wait-state reports and `failed` as a command-level failure with full lifecycle context.
- [ ] Preserve `ensure-domain` as a separate project-domain allowlist command and update only its stale prerequisite text.
- [ ] Update `dev-lens-connector` prose so provisioning is project creation, id paste, hostname PUT, operator CNAME wait, refresh until promotion, domain allowlist, then key/review state.
- [ ] Cover active, absent, same-host pending, different-host pending, transient refresh, failed refresh, `404`, and `429` in `integrations/tests/lens.test.ts`.
- [ ] Verify with `bun test integrations/tests/lens.test.ts` and `bun run hooks:typecheck` during implementation.

## Rebuttal Addendum

Claude's position reaches the same main shape I would synthesize: keep this a repoint, not a new integration; add exactly one sibling `refresh-mockup-host` command because refresh is the only route that can promote `partners.mockup_host`; register it as a guarded write command; keep transient DNS/cert states as reportable wait states rather than command failures. That matches the integration runner contract and the Lens lifecycle handler: commands are declared through the Lens module, mutating commands belong in `writeCommands`, and refresh persists Cloudflare status before optionally promoting the serving host. `integrations/docs/integration-contract.md`; `integrations/lens/index.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

I would tighten one part of Claude's Fork C recommendation before synthesis. "Always PUT" is correct only for the absent-row and same-host pending cases. The Lens server intentionally supports replacing a different pending hostname by creating a new Cloudflare custom hostname and deleting the superseded pending request, but the planning brief explicitly excludes framework-driven replacement of an active or differing pending host. The framework command should therefore read lifecycle status, compare the pending `hostname` to `--host`, and fail with an explicit operator-action message when they differ instead of issuing PUT. `issues/open/mockup-host-provisioning/planning/plan.md`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

On Fork B, I agree with Claude's pending-state posture and would make the synthesized wording more concrete: `setup_needed`, `dns_pending`, and `cert_pending` are successful wait-state command results with `promoted: false`; `active` with a non-null `mockup_host` is successful with `promoted: true`; `failed` should be a command-level failure carrying lifecycle context, not a new connector halt code. That lets `connectors/provision` propagate the existing runner failure path while keeping `MOCKUP_HOST_UNREACHABLE` reserved for the HTTPS reachability probe. `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

I also agree with Claude's complexity ceiling. The implementation plan should not add a poller, dashboard substitute, direct D1 repair, partner-auth fallback, or a second request layer. The smallest codebase-fitting change is still shared lifecycle parsing in `shared.ts`, a repointed `ensure-mockup-host`, a single `refresh-mockup-host`, registry/config wiring, targeted docs/subroutine updates, and Lens test rewrites. `integrations/lens/shared.ts`; `integrations/lens/commands/ensure-mockup-host.ts`; `integrations/lens/config.yaml`; `integrations/tests/lens.test.ts`

## Rebuttal-of-Rebuttal Addendum

Claude's rebuttal-of-rebuttal removes the only major disagreement: the blind "always PUT" branch is withdrawn, and the correct planning contract is now the three-way branch Codex proposed. The synthesized plan should say `ensure-mockup-host` reads lifecycle state first, reports an already-serving `mockup_host`, safely PUTs only for absent state or same-host pending state, and fails before PUT when the pending `hostname` differs from `--host`. The server-side same-host no-op is real, but a different pending hostname would enter the replacement path the planning brief excludes. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

The remaining nuance is the `refresh-mockup-host` result contract for lifecycle `status: "failed"`. I agree with Claude's concession that the connector should surface `LENS_RUNNER_COMMAND_FAILED`, and I would make the command mechanism explicit: an HTTP 200 refresh response whose parsed lifecycle status is `failed` should become a non-zero command failure, not an `{ ok: true, status: "failed" }` artifact that `provision.md` must reinterpret. The Lens connector contract says runner failures propagate command context and are never wrapped success-shaped, and the halt inventory already has `LENS_RUNNER_COMMAND_FAILED` for dispatched command failures while reserving `MOCKUP_HOST_UNREACHABLE` for the later HTTPS probe. `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`

That still leaves `setup_needed`, `dns_pending`, and `cert_pending` as successful wait-state reports with `promoted: false`, because those states can converge after the operator adds DNS or after certificate propagation. The dividing line is convergence: pending states tell the agent to wait and refresh later; `failed` means Cloudflare has reported a terminal lifecycle condition and continuing the same loop would hide the real operator repair. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/openapi.json`

## Addendum Log

- Replaced placeholder with Codex independent planning position for `issues/open/mockup-host-provisioning/planning/plan.md`, grounded in the Lens integration runner, dev-lens-connector prose, and the app-side mockup-hostname lifecycle.
- Added Codex rebuttal against Claude's independent planning position, agreeing on the two-command lifecycle shape while narrowing the different-pending-host branch and refresh failure semantics for synthesis.
- Added Codex rebuttal-of-rebuttal after Claude conceded the differing-pending-host branch, pinning `status: "failed"` refresh responses as non-zero runner command failures rather than success-shaped artifacts.
