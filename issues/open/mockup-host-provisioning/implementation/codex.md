# Position

Codex's independent implementation position is that the execution plan should be built directly from the synthesized planning brief, because `implementation/plan.md` is still placeholder text and is not execution-ready on its own. The implementation should stay narrow: reshape the existing Lens integration command lane instead of adding a parallel provisioning subsystem.

The root code fact is unchanged from planning: `ensure-mockup-host` currently reads `GET /partner` and writes `PATCH /partner { mockup_host }`, while production's mockup-host lifecycle is the partner-self `/v1/partner/mockup-hostname` surface with `GET`, `PUT`, and `POST .../refresh` routes. `integrations/lens/commands/ensure-mockup-host.ts`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/openapi.json`; `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

The safest implementation shape is to reuse the existing command architecture: command files under `integrations/lens/commands/`, shared response/request helpers in `integrations/lens/shared.ts`, registry ownership in `integrations/lens/index.ts`, and declared commands in `integrations/lens/config.yaml`. The integration contract already makes `config.yaml` the declared command list and `index.ts` the behavior owner, so the new `refresh-mockup-host` command belongs in both places and in `writeCommands`. `integrations/docs/integration-contract.md`; `integrations/lens/shared.ts`; `integrations/lens/index.ts`; `integrations/lens/config.yaml`

# Recommended Direction

Implement in this order:

1. Add typed lifecycle parsing in `integrations/lens/shared.ts`.
2. Repoint `ensure-mockup-host` onto `GET /partner/mockup-hostname` plus the planning-approved three-way branch.
3. Add `integrations/lens/commands/refresh-mockup-host.ts` as a guarded, credential-tolerant write command.
4. Wire the registry and config.
5. Update Lens README and `dev-lens-connector` provisioning/doctor/publish prose.
6. Rewrite the affected Lens tests around the lifecycle surface.

For `ensure-mockup-host`, the branch should be explicit and single-purpose: active `mockup_host` reports no-op; absent lifecycle row or same-host pending row issues `PUT /partner/mockup-hostname { hostname }`; different pending hostname throws a typed command error before any PUT. The server treats same-host PUT as a no-op, but different-host PUT is replacement behavior, which planning excluded from the framework lane. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

For `refresh-mockup-host`, pending statuses should be successful wait-state reports with `promoted: false`; `active` plus non-null `mockup_host` should be success with `promoted: true`; parsed `status: "failed"` from an HTTP 200 lifecycle response should be a thrown command failure carrying route, status fields, hostname, and `last_error`. HTTP error envelopes should continue through `LensHttpError`, which already preserves method, route, status, code, and request body context. `integrations/lens/shared.ts`; `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`

Documentation should describe the actual operator loop: `ensure-mockup-host` returns the CNAME target, the subroutine enters a first-class WAIT/HALT for the operator DNS step, then re-invocation runs `refresh-mockup-host` until promotion. `MOCKUP_HOST_UNREACHABLE` remains the later HTTPS probe failure, not the lifecycle refresh failure. `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

# Risks

- The implementation brief has not been migrated from planning yet. If synthesis does not rewrite it before execution, implementers may miss the three-way pending-host branch or the `status: "failed"` command-failure rule. `issues/open/mockup-host-provisioning/implementation/plan.md`; `issues/open/mockup-host-provisioning/planning/plan.md`
- Adding `refresh-mockup-host` only to code, but not to `config.yaml`, will fail the integration command contract and leave the runner unable to dispatch it. `integrations/docs/integration-contract.md`; `integrations/lens/config.yaml`
- Treating `status: "failed"` as success-shaped output pushes terminal Cloudflare failure handling into markdown prose instead of the runner's existing `LENS_RUNNER_COMMAND_FAILED` path. `.claude/skills/dev-lens-connector/SKILL.md`
- A blind PUT against a different pending hostname would accidentally implement framework-driven replacement, which the planning synthesis marks as a non-goal. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`; `issues/open/mockup-host-provisioning/planning/plan.md`
- Test fixtures currently assert the retired PATCH behavior, so partial implementation can look locally green if those assertions are not rewritten around the lifecycle responses. `integrations/tests/lens.test.ts`

# Simpler Alternative

The simpler acceptable alternative is not to add a command abstraction beyond `refresh-mockup-host`: keep lifecycle parsing in `shared.ts`, keep command behavior in the two command files, and let `provision.md` own the wait loop. Do not introduce a general custom-hostname manager, a polling engine, a dashboard replacement helper, or a D1 repair lane for this issue.

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it inherits the synthesized planning checklist instead of the placeholder brief.
- [ ] Add `MockupHostnameStatus`, response/parsed types, and `parseLensMockupHostname` in `integrations/lens/shared.ts`.
- [ ] Update `ensure-mockup-host` to read `GET /partner/mockup-hostname`, branch before mutation, PUT only absent/same-host pending states, and artifact `dns_target` plus lifecycle status fields.
- [ ] Add `refresh-mockup-host` with `POST /partner/mockup-hostname/refresh`, pending success, promoted success, and thrown failure on parsed `failed`.
- [ ] Register `refresh-mockup-host` in `integrations/lens/index.ts`, `writeCommands`, `credentialTolerantCommands`, and `integrations/lens/config.yaml`.
- [ ] Update `ensure-domain`'s null-host prerequisite message without changing its domain-allowlist behavior.
- [ ] Update `integrations/lens/README.md` and the three connector subroutines so prose matches provision -> CNAME WAIT -> refresh -> domain -> review-link.
- [ ] Update `dev-lens-connector/SKILL.md` only where the input description or halt-code guidance still implies the retired write path.
- [ ] Rewrite `integrations/tests/lens.test.ts` coverage for command registry, guard requirements, same-host pending PUT, different-host pending refusal, refresh pending/promoted/failed paths, and LensHttpError propagation.
- [ ] Verify with `bun test integrations/tests/lens.test.ts` and `bun run hooks:typecheck`.

## Rebuttal Addendum

Claude's implementation position is directionally aligned with the planning synthesis and with the live Lens/framework surfaces. I agree with its dependency order: shared lifecycle parsing first, `ensure-mockup-host` repoint second, new `refresh-mockup-host` third, then registry/config/docs/tests. That order matches the existing integration shape and avoids a parallel request layer. `integrations/lens/shared.ts`; `integrations/lens/index.ts`; `integrations/docs/integration-contract.md`

The strongest useful addition in Claude's position is the reminder to verify the lifecycle response envelope before implementation. The live Lens handler returns the lifecycle fields as a bare object from `statusJson`, not as `{ mockup_hostname: ... }`, so the framework parser and tests should lock that bare-object contract directly. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`

I would narrow two points before synthesis turns this into the execution plan:

1. Keep `LensHttpError` propagation literal. Claude says the refresh command's `404` message should name `ensure-mockup-host` as the prerequisite, but doing that in TypeScript would require catching and rewriting a typed HTTP error that already carries method, route, status, code, message, and request body. The planning synthesis says HTTP envelopes should continue through `LensHttpError`, while prerequisite guidance belongs in `provision.md`, `doctor.md`, `publish.md`, README prose, and the runner-facing halt report. `integrations/lens/shared.ts`; `issues/open/mockup-host-provisioning/planning/plan.md`; `.claude/skills/dev-lens-connector/SKILL.md`
2. Validate the lifecycle `status` at the parser boundary, but do not let that become a broader defensive parse layer inside command bodies. Claude's discriminant point is right: `status` drives the `failed` versus pending-success branch, so an unknown status should throw before a command can classify it. The implementation plan should say this validation lives inside `parseLensMockupHostname`, with commands trusting the parsed union afterward; command code should not repeat `typeof`, `in`, or nullable guards that the parser already resolved. `integrations/lens/shared.ts`

Those refinements leave the core implementation unchanged: GET lifecycle before any PUT, same-host pending is safe, different-host pending is a typed command failure with no PUT, `refresh-mockup-host` is a guarded write command, pending statuses are successful wait states, parsed `failed` is a thrown command failure, and the connector keeps `MOCKUP_HOST_UNREACHABLE` reserved for the HTTPS probe. `D:/Code/Tamdoma/tamdoma-lens/workers/api/src/handlers/partnerMockupHostname.ts`; `integrations/lens/index.ts`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`

## Addendum Log

- Wrote Codex's independent implementation position from the placeholder implementation brief, the synthesized planning brief, and live Lens/framework grounding; did not read Claude's implementation position.
- Wrote Codex's implementation rebuttal against Claude's independent implementation position; did not read or answer Claude's rebuttal addendum.
