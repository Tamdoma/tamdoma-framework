# Planning Brief

Imported from seed: `issues/open/canonical-redirect-body.md`

## User Intent Snapshot

- **Requested change:** Fix the deploy skill's built-in canonical-redirect helper (`createCanonicalRedirect`) so the request body it sends matches the Cloudflare dynamic-redirect **phase-entrypoint update** contract, and close the test gap that let the malformed payload ship.
- **Outcome sought:** A go-live whose configured hosts include a non-canonical redirect host creates/replaces the dynamic-redirect entrypoint at the platform without error, so the non-canonical host issues a 301 to the canonical host with path and query preserved — with no hand-built API call outside the skill.
- **Why this matters now:** Redirecting `www` to the bare domain (or vice versa) is the norm when replacing a live site; the helper fails the first time a real redirect is exercised, so go-live is not actually push-button on the common case.
- **Constraints and exclusions:** Payload/contract fix only — preserve the existing redirect rule semantics (301, host-match expression, `concat`-built target, query preservation). Do not fold in the broader cutover gaps tracked in `issues/open/go-live-cutover.md`.
- **Decision trigger:** Both consultant positions plus one rebuttal round each (plus an operator-requested second round) are complete and synthesized below. No open decision remains; the phase awaits the operator's approval to begin implementation planning.

## Scope

In scope (systemic, shared deploy contract):

- The request body `createCanonicalRedirect` sends to the dynamic-redirect phase-entrypoint endpoint (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, L248-279). Specifically: drop the ruleset-identity fields `name`, `kind`, `phase` that the entrypoint-update endpoint rejects; send the `rules` array (the contract's accepted body).
- Test coverage that asserts the exact request body the helper sends and exercises the populated-redirect-host path, so reintroducing a rejected field fails the suite (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).

## Non-Goals

- **The one-off, hand-built redirect created outside the skill for this launch.** That manual remediation is evidence the helper is broken, not the work.
- **The broader go-live cutover gaps in `issues/open/go-live-cutover.md`** (unsatisfiable smoke gate, greenfield assumption, non-atomic attach, occupied-zone preflight). That issue references the same defect at the contract level; this one is the narrow payload + test fix.
- **Redesigning what the redirect does.** The rule shape (301, `http.host eq <hostname>`, `concat("https://<canonical>", path)`, `preserve_query_string: true`) is already correct and stays unchanged.
- **Occupied-zone rule preservation.** Whether to merge with pre-existing zone redirect rules is bounded out of this payload fix (see Decision below); any cross-rule preservation behavior belongs to the occupied-zone work in the sibling issue.

## Deliverables

- A corrected `createCanonicalRedirect` request body that sends only fields the phase-entrypoint update endpoint accepts (the `rules` array), dropping `name`/`kind`/`phase`, with rule semantics unchanged.
- A dedicated populated-redirect-host test that captures and asserts the exact request body shape against the platform's accepted contract, failing on any reintroduced rejected top-level field.
- Confirmation, recorded in this brief, that replace-wholesale stays the helper's behavior; occupied-zone rule preservation is deferred to the sibling `go-live-cutover` issue (no GET-then-merge path is added here).

## Inputs Reviewed

- Seed report `issues/open/canonical-redirect-body.md` (diagnosis + recommended direction).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `createCanonicalRedirect` (L248-279): builds the body with `name`/`kind`/`phase`/`rules`, PUTs to `/rulesets/phases/http_request_dynamic_redirect/entrypoint`; short-circuits `skipped_no_redirect_hosts` when only the canonical host is configured (L249-250). Sibling `attachCustomDomain` (L228-245) sends only the fields its endpoint accepts.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — go-live call site `await client.createCanonicalRedirect(config)` (L487), after custom-domain attach (L473-476) and before readiness collection (L488).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — go-live integration fetch mock returns `{ success: true, result: { id: "redirect-1" } }` for the entrypoint PUT without validating the body (L134-135, inside the shared `prepareLiveGoLiveFixture` L98-139); the only dedicated redirect test asserts the zero-host skip path (L899-938).
- `.claude/docs/reference-index.md` (deploy skill responsibilities; consulted partial).
- Synthesis pass evaluated both consultant positions and both rebuttal addendums plus the operator-requested second round: `planning/claude.md`, `planning/codex.md`.

## Findings

- **Endpoint is correct; only the top-level body is wrong.** `createCanonicalRedirect` already targets the dynamic-redirect phase entrypoint (`PUT /zones/{zone}/rulesets/phases/http_request_dynamic_redirect/entrypoint`). The defect is the four-field body `{ name, kind, phase, rules }`: `name`/`kind`/`phase` are *ruleset-identity* fields belonging to the create/update-a-standalone-ruleset operation, not the phase-entrypoint update, which the platform rejects (`unknown field "kind"`). Confirmed in live code (L256-259).
- **The rule payload itself matches the dynamic-redirect contract.** Each rule is `action: "redirect"` with `action_parameters.from_value = { status_code: 301, target_url: { expression: concat(...) }, preserve_query_string: true }`, `expression: http.host eq "<hostname>"`, plus `description` and `enabled` (L260-272). This is the correct dynamic-redirect rule shape and requires no change — the fix is removing the three top-level identity fields only.
- **The behavior is replace-wholesale.** The PUT sets the entire `rules` array of the phase entrypoint from `redirectHosts` (L260). There is no GET/merge; re-running converges to the same entrypoint (idempotent). This is the existing intended semantics, not a side effect of the bug.
- **The body discipline is a file-local convention this method violates.** Sibling mutating methods send only the fields their endpoint accepts — `attachCustomDomain` PUTs `{ hostname, service, environment, zone_id }` to `/workers/domains` (L232-237). `createCanonicalRedirect` is the lone outlier over-sending a body shaped for a different operation. The fix restores the file's established contract grain.
- **The test gap has two parts.** (1) The go-live integration mock returns success for the entrypoint PUT without inspecting the body (L134-135), so the malformed payload passes. (2) The only dedicated `createCanonicalRedirect` test exercises the skip path (single canonical host → `skipped_no_redirect_hosts`, no fetch, L899-938); no test ever drives the populated-host path or asserts the mutation body. So the bug is invisible to the suite and reproducible on every project. Confirmed.
- **Dormant-until-exercised.** Because the helper short-circuits when no non-canonical host is present (L249-250), single-host launches never hit the defect; it surfaces only on the first real redirect (the common `www`↔apex replacement case). Confirmed.

## Judge Synthesis

Both consultants reached the same root-cause framing independently and converged completely across two rebuttal rounds. Weighed through the six planning lenses and host-codebase fit, the merged decision is unambiguous; there is no fork left for the operator to call.

- **Intent / DRY / Systems.** Both positions land on the same minimal change: delete the three top-level identity fields, keep `rules` as the sole top-level field, and leave every rule field, the endpoint, the `PUT` method, the skip short-circuit, the dry-run return, and the `CANONICAL_REDIRECT_FAILED` halt untouched. This restores the file's own body-discipline convention (`attachCustomDomain` L232-237) rather than adding a new path — the strongest host-codebase-fit argument, raised by Claude and affirmed by Codex.
- **Fork 1 — replace-wholesale vs GET-then-merge — RESOLVED: keep replace-wholesale.** Both consultants chose replace-wholesale, and the rebuttals sharpened *why*: it is the smallest diff, it is idempotent (re-running go-live converges), and — the load-bearing reason — occupied-zone rule preservation is the sibling `go-live-cutover` issue's job, not this payload repair. Claude's Round 1 caution (carried into Round 2) is adopted: the external Cloudflare doc settles only the *mechanical* fact that the phase-entrypoint PUT overwrites the whole `rules` array; it does **not** license clobbering pre-existing foreign zone rules. The decision rests on the scope boundary, not the doc. Scale/Security lens: replacing foreign rules on an occupied zone is a real risk, but it is pre-existing behavior and is explicitly owned elsewhere; importing merge logic here would duplicate that issue's preflight responsibility on the wrong surface.
- **Test placement — SETTLED: dedicated client-level test, with optional mock hardening guarding a different layer.** Both require a populated-host client test that captures the PUT body and asserts the *negative* — top-level keys are exactly `["rules"]`, so reintroducing any rejected field fails. QA lens, taking Claude's Round 2 refinement: the client test owns the **contract** (body shape), while the optional integration-mock hardening, if added, owns the **wiring** (that `runGoLive` surfaces a rejected body as a halt at the L487 call site, bottoming out in the L278 `CANONICAL_REDIRECT_FAILED`). They guard different layers, so the mock hardening is *secondary*, not *redundant* — but it stays optional and additive-only because `prepareLiveGoLiveFixture` (L98-139) is shared by many go-live tests; it is dropped the instant it perturbs a sibling.
- **No new abstraction.** Both agree, and the rebuttals closed the escape hatch fully: the new test captures the body through the same `globalThis.fetch` seam the integration fixture already uses (L123-138), not a body-builder seam, so no extraction is needed for ergonomics. The body stays an inline literal like its siblings.
- **Top-level `description` — SETTLED: omit.** The endpoint also accepts an optional top-level ruleset `description`, but each rule already carries its own; `{ rules }` only is the minimal correct body and keeps the test pinning the smallest accepted shape.

## Decision

Implement the narrow payload + test fix, replace-wholesale retained:

1. **Body:** In `createCanonicalRedirect`, change the PUT body from `{ name, kind, phase, rules }` to `{ rules }`. The `rules` array and every rule field stay byte-for-byte; endpoint, method, skip short-circuit, dry-run return, and the `CANONICAL_REDIRECT_FAILED` halt are unchanged.
2. **Semantics:** Keep replace-wholesale. Record in this brief that the entrypoint rules are declared wholesale by the framework at cutover; occupied-zone rule preservation is out of scope and deferred to `issues/open/go-live-cutover.md`. No GET-then-merge.
3. **Test (required):** Add a dedicated populated-host client-level test mirroring the skip-path test (L899-938) that captures the PUT body and asserts top-level keys are exactly `["rules"]`, asserts `rules[0]` encodes the 301 + `http.host eq "<redirectHost>"` + `concat("https://<canonical>", http.request.uri.path)` + `preserve_query_string: true`, and asserts the returned ruleset id.
4. **Test (optional, additive):** Harden the go-live integration mock (L134-135) to fail when the entrypoint PUT body contains any of `name`/`kind`/`phase`, guarding the wiring — included only if it does not perturb shared go-live fixtures, dropped otherwise.

This decision is final and ready to approve; no user choice remains.

## Detailed Checklist

### Workstream A — Correct the request body
- [ ] In `cf-rest.ts` `createCanonicalRedirect` (L256-273), remove the top-level `name`, `kind`, and `phase` fields from the PUT body; keep `rules` as the sole top-level field.
- [ ] Leave every rule field unchanged: `action: "redirect"`, `from_value.status_code: 301`, `target_url.expression: concat("https://<canonical>", http.request.uri.path)`, `preserve_query_string: true`, `expression: http.host eq "<hostname>"`, per-rule `description`, `enabled: true`.
- [ ] Preserve the skip short-circuit (`skipped_no_redirect_hosts`, L250), the dry-run return (`{ id: "dry-run-redirect-rule" }`, L276), and the missing-id halt (`CANONICAL_REDIRECT_FAILED`, L278).
- [ ] Confirm the endpoint path and `PUT` method are untouched (only the body changes).

### Workstream B — Record replace-wholesale (fork resolved)
- [ ] Document in this brief that replace-wholesale is the chosen, retained behavior: the entrypoint rules are declared wholesale by the framework at cutover.
- [ ] Cross-reference occupied-zone rule preservation to `issues/open/go-live-cutover.md`; do **not** add a GET-then-merge path in this issue.

### Workstream C — Close the test gap
- [ ] Add a `createCanonicalRedirect` populated-host test in `test/deploy-core.test.ts` that constructs the client (`dryRun: false`), installs a `fetch` capturing the PUT body and returning `{ success: true, result: { id: "redirect-1" } }`, and calls the helper with `custom_domains: [canonical, redirectHost]`.
- [ ] Assert the parsed body has top-level keys exactly `["rules"]` (so reintroducing `name`/`kind`/`phase` fails).
- [ ] Assert `rules[0]` encodes the 301 status, the `http.host eq "<redirectHost>"` expression, the `concat("https://<canonical>", http.request.uri.path)` target, and `preserve_query_string: true`.
- [ ] Assert the helper returns the entrypoint ruleset id from `result.id`.
- [ ] (Optional, additive) Harden the go-live integration mock (L134-135) to return failure when the entrypoint PUT body contains any of `name`/`kind`/`phase`. This guards the wiring (a rejected body halts `runGoLive`), not the contract. Include only if it leaves every other `prepareLiveGoLiveFixture` (L98-139) consumer unchanged; drop it otherwise — the client test fully pins the contract.
- [ ] Preserve the existing skip-path test (L899-938) unchanged.

### Workstream D — Verification
- [ ] `bun run hooks:typecheck` clean (or the skill's test command) — confirm the change compiles.
- [ ] Run the `dev-cf-workers-deploy` test file; new body assertion passes, skip-path test still passes.
- [ ] Confirm no other caller depends on the old body shape (only `deploy-core.ts` L487 calls the helper).

## Acceptance Criteria

- The helper's request body to the phase-entrypoint endpoint contains no fields the endpoint rejects (no `name`/`kind`/`phase`); the sole top-level field is `rules`.
- A test exercises the populated-redirect-host path and asserts the request body shape; reintroducing `name`/`kind`/`phase` (or any rejected top-level field) fails that test.
- The existing skip-path behavior (`skipped_no_redirect_hosts`, no fetch) is preserved and still tested.
- Operationally (verified at a real go-live, not in unit tests): a go-live whose configured hosts include a non-canonical redirect host creates the redirect without error, and the non-canonical host returns a 301 to the canonical host with path and query preserved.
- The fix holds for any blueprint performing a go-live with a canonical host, since the helper is shared.

## Done Means

The built-in canonical-redirect helper sends a phase-entrypoint update body the Cloudflare API accepts (`rules` only), so a go-live with a non-canonical host writes the 301 redirect without manual intervention — and a test asserts that exact body so the rejected-field regression cannot ship again.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/docs/reference-index.md`
- `issues/open/go-live-cutover.md`
- `issues/config.yaml`

## Doc/Code Tensions

- **Seed "accepts only `{ rules }`" — sharpened.** The phase-entrypoint update endpoint accepts `rules` plus an optional top-level ruleset `description`; it rejects the ruleset-identity fields `name`/`kind`/`phase`. The seed's own hedge ("plus any field the endpoint actually accepts") anticipates this. Resolved: send `{ rules }` only, since each rule already carries its own `description`. Confirmed against `cf-rest.ts` L256-272 during the synthesis pass.
- **Seed "skill documents go-live writes the canonical redirect" vs live request contract.** Confirmed: the helper targets the right endpoint but sends a body shaped for creating a standalone ruleset (`name`/`kind`/`phase`), which the entrypoint-update endpoint rejects. The advertised capability is non-functional on first real use. Diverged at `cf-rest.ts` L256-259; re-confirmed during synthesis.
- **Seed "test double returns success without body validation" vs suite.** Confirmed: `test/deploy-core.test.ts` L134-135 returns `{ success: true, result: { id: "redirect-1" } }` for the entrypoint PUT regardless of body, inside the shared `prepareLiveGoLiveFixture` (L98-139), and the only redirect-specific test (L899-938) covers the skip path. The suite implies a working contract the live API does not honor. Diverged; re-confirmed during synthesis.
- **Scope boundary with `go-live-cutover`.** The sibling issue owns occupied-zone handling (preflight, snapshot, record swap). This issue owns only the redirect *payload* + its test. The replace-wholesale vs merge question sat on that boundary and is resolved (keep replace-wholesale) on the scope boundary, not on the external Cloudflare doc — the doc settles only the mechanical overwrite fact, not the policy of clobbering foreign rules. No contradiction observed; the boundary is recorded so this fix does not pull cutover work in.

## Addendum Log

- 2026-06-22 — Imported from seed `issues/open/canonical-redirect-body.md`; grounded against `cf-rest.ts`, `deploy-core.ts`, `test/deploy-core.test.ts`, and the reference index. Confirmed the endpoint is correct and only the top-level body fields `name`/`kind`/`phase` are rejected; confirmed the two-part test gap (unvalidated integration mock + skip-only dedicated test). Sharpened "accepts only `{ rules }`" to "rules plus optional description; identity fields rejected." Recorded the replace-wholesale vs GET-then-merge fork and bounded occupied-zone preservation to the sibling `go-live-cutover` issue.
- 2026-06-22 — Planning synthesis. Both consultant positions, both rebuttal addendums, and the operator-requested second round fully converged; re-confirmed the cited contracts against live `cf-rest.ts`, `deploy-core.ts`, and `test/deploy-core.test.ts`. Closed Decision Framing fork 1 as keep-replace-wholesale on the scope-boundary grounding (not the external doc); folded the comparison into `## Judge Synthesis` + `## Decision`; recorded the client test as the required contract guard and the integration-mock hardening as an optional, additive wiring guard. No user choice remains; phase awaits approval to begin implementation planning.
