# Position

The planning brief is correctly scoped as a payload contract repair, not a redirect-system redesign. `createCanonicalRedirect` already owns the canonical redirect behavior and already targets the zone phase-entrypoint URL; the live mismatch is the request body, which includes standalone-ruleset identity fields while using the entrypoint update endpoint. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The right planning decision is to keep the helper's existing replace-wholesale behavior and fix the body to the smallest valid entrypoint update shape: `JSON.stringify({ rules })`. Cloudflare's current phase-entrypoint update guidance says the entrypoint update call must include all rules to keep and shows the `PUT /rulesets/phases/<phase>/entrypoint` body as a `rules` array; that aligns with keeping replacement semantics in this narrow issue. [Cloudflare Ruleset Engine phase-entrypoint docs](https://developers.cloudflare.com/ruleset-engine/basic-operations/add-rule-phase-rulesets/)

The rule objects themselves should not change. The helper already emits a dynamic redirect rule with `action: "redirect"`, `status_code: 301`, `target_url.expression` using `concat("https://<canonical>", http.request.uri.path)`, `preserve_query_string: true`, and a host-match expression for each non-canonical hostname. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The test gap is real and local. The existing go-live fetch stub accepts the entrypoint PUT without inspecting the body, and the dedicated canonical redirect test only covers the no-redirect-host skip path. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Recommended Direction

Implement the narrow fix:

- In `createCanonicalRedirect`, remove only the top-level `name`, `kind`, and `phase` fields from the entrypoint PUT body.
- Keep the endpoint, method, dry-run return, skip return, missing-id halt, and every rule-level redirect field unchanged.
- Add a populated-host REST client test beside the existing skip-path test that captures the PUT body and asserts the exact top-level shape is `rules` only.
- Assert the important rule semantics in that test: redirect action, 301 status, host-match expression, canonical-host `concat(...)` target, and query preservation.

I would not add GET-then-merge in this issue. The live helper is already called as part of go-live after domain attachment and before readiness evidence is collected, so widening this fix into occupied-zone rule preservation would pull in cutover policy that the brief explicitly assigns to the sibling go-live issue. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I would also avoid introducing a new helper abstraction for body construction unless the test becomes awkward without it. The existing method has one narrow body-construction problem, and the existing test file already contains the right placement pattern for REST client behavior. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Risks

- **Hidden behavior expansion:** GET-then-merge would be safer for zones with unrelated existing redirect rules, but it also adds read failure modes, dedup policy, and ownership questions. That belongs with occupied-zone cutover planning, not this payload repair.
- **Weak assertion shape:** A test that merely expects success or checks one rule field could still miss reintroduced top-level identity fields. The body assertion should fail if any top-level key besides `rules` appears.
- **False confidence from integration stubs:** The existing go-live stub can continue accepting malformed payloads unless the new populated-host client test is exact. Hardening the integration stub is useful only if it stays small and does not duplicate the client-level assertion.
- **Contract drift:** Cloudflare docs show separate shapes for creating a ruleset and updating a phase entrypoint. The implementation should stay tied to the endpoint it actually uses, not copy the create-ruleset example that includes `name`, `kind`, and `phase`. [Cloudflare Single Redirects API docs](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/)

# Simpler Alternative

The simplest acceptable implementation is a one-line body-shape change plus one focused populated-host test. Do not add merge logic, preflight reads, broad go-live integration rewrites, or redirect rule redesign.

If implementation wants one extra guard, harden the existing go-live fetch stub to reject `name`, `kind`, or `phase` on the entrypoint PUT. That should remain secondary to the client-level body test because the client-level test is the direct contract.

# Checklist

- [ ] Change only the `createCanonicalRedirect` PUT body from `{ name, kind, phase, rules }` to `{ rules }`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- [ ] Preserve the existing `redirectHosts.length === 0` skip behavior. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- [ ] Preserve the existing dynamic redirect rule fields and return/halt behavior. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- [ ] Add a populated-host canonical redirect test next to the current skip-path test. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- [ ] In that test, capture the entrypoint PUT request body and assert the sorted top-level keys equal `["rules"]`.
- [ ] Assert the first rule's host expression, redirect action, 301 status, canonical-host target expression, and query preservation.
- [ ] Run the focused deploy-core test file after implementation, plus the repo's relevant typecheck command if available.
- [ ] Leave replace-wholesale behavior documented in the planning synthesis unless the operator explicitly chooses merge behavior.

## Rebuttal Addendum

Claude's independent position lands on the same core judgment: this issue should delete the three rejected top-level identity fields from `createCanonicalRedirect`, preserve the existing redirect rule objects, and keep replace-wholesale behavior instead of adding GET-then-merge. That agreement is well grounded in the live helper and its call site: the method already owns the entrypoint PUT body, and go-live already calls it as a single cutover step after domain attachment. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I agree with Claude's file-local consistency argument. Other REST client methods send only the fields their endpoint accepts, so reducing this entrypoint update to `JSON.stringify({ rules })` is not merely "smaller"; it restores the same endpoint-specific body discipline already used nearby. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The one synthesis tightening I would make is around the optional go-live integration mock hardening. Claude is right that rejecting `name`, `kind`, or `phase` in the shared go-live stub can be a useful second guard, but it should not become part of the required fix unless it stays frictionless. The required regression guard should remain the dedicated populated-host client test because it directly exercises `createCanonicalRedirect`, captures the PUT body, and can assert the exact top-level key set without coupling the body contract to broader go-live fixture behavior. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

I would carry Claude's "no top-level description" point into synthesis as settled. Cloudflare's phase-entrypoint update guidance shows the entrypoint PUT body as a `rules` array and warns that the update includes every rule to keep; adding optional metadata is unnecessary for this repair and would weaken the test's ability to pin the smallest accepted shape. [Cloudflare Ruleset Engine phase-entrypoint docs](https://developers.cloudflare.com/ruleset-engine/basic-operations/add-rule-phase-rulesets/)

Net: Claude's position strengthens the case for the same minimal implementation. The merged planning decision should be: `{ rules }` only, existing rule semantics unchanged, replace-wholesale explicitly documented, populated-host client test required, integration-mock hardening optional and secondary.

### Operator-Requested Rebuttal Of Rebuttal

Claude's rebuttal usefully sharpens the rationale without changing the decision. I agree that the Cloudflare update documentation should be treated as mechanical endpoint evidence, not as policy permission to overwrite unrelated customer-owned rules. The current helper already performs a wholesale phase-entrypoint PUT from `redirectHosts`, and this issue's planning brief explicitly excludes occupied-zone preservation; that scope boundary is the reason to keep replacement semantics here. The Cloudflare Ruleset Engine update docs confirm two narrower mechanics only: the endpoint update body must not carry immutable identity fields such as `name` or ruleset type, and PUT updates replace the full rules list. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` [Cloudflare Ruleset Engine update docs](https://developers.cloudflare.com/ruleset-engine/rulesets-api/update/)

I also agree Claude is right to close the abstraction escape hatch. My earlier "unless the test becomes awkward" wording was meant as caution against premature extraction, not as a real option for this codebase. The live method builds sibling request bodies inline, and the existing tests already use `globalThis.fetch` to capture request behavior, so the implementation plan should say no body-builder helper, no new abstraction, and no movement of rule construction out of `createCanonicalRedirect`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

On integration mock hardening, Claude's blast-radius caveat is the right final shape. The shared go-live fixture may reject forbidden keys as a secondary guard only if the change is additive and leaves every other fixture path unchanged; if that shared fixture starts creating noise, omit the hardening. The required guard remains the populated-host client test with exact top-level keys `["rules"]`, because it is the direct regression test for the broken request body. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Net after the second round: no reopened fork. Synthesis should close Decision Framing fork 1 as "keep replace-wholesale for this narrow payload fix," grounded in existing helper behavior plus issue scope, while documenting occupied-zone rule preservation as out of scope for the sibling cutover issue.

## Addendum Log

- 2026-06-22 - Placeholder scaffold created during seed import; awaiting Codex's independent planning position.
- 2026-06-22 - Codex wrote the independent planning position from `planning/plan.md`, configured grounding docs, live `createCanonicalRedirect` code, the go-live call site, deploy-core tests, and current Cloudflare Ruleset Engine docs.
- 2026-06-22 - Codex wrote the planning rebuttal addendum against Claude's independent position, confirming convergence on the narrow `{ rules }` body repair and tightening the optional integration-mock hardening as secondary scope.
- 2026-06-22 - Codex wrote the operator-requested rebuttal-of-rebuttal note, accepting Claude's scope-boundary sharpening while keeping the same minimal `{ rules }` repair and direct populated-host client test as the required guard.
