# Planning Brief

Imported from seed: `issues/open/canonical-redirect-body.md`

## User Intent Snapshot

- **Requested change:** Fix the deploy skill's built-in canonical-redirect helper (`createCanonicalRedirect`) so the request body it sends matches the Cloudflare dynamic-redirect **phase-entrypoint update** contract, and close the test gap that let the malformed payload ship.
- **Outcome sought:** A go-live whose configured hosts include a non-canonical redirect host creates/replaces the dynamic-redirect entrypoint at the platform without error, so the non-canonical host issues a 301 to the canonical host with path and query preserved — with no hand-built API call outside the skill.
- **Why this matters now:** Redirecting `www` to the bare domain (or vice versa) is the norm when replacing a live site; the helper fails the first time a real redirect is exercised, so go-live is not actually push-button on the common case.
- **Constraints and exclusions:** Payload/contract fix only — preserve the existing redirect rule semantics (301, host-match expression, `concat`-built target, query preservation). Do not fold in the broader cutover gaps tracked in `issues/open/go-live-cutover.md`.
- **Decision trigger:** Both consultant positions against this brief plus one rebuttal round each, then synthesis. One open decision (see Decision Framing fork 1) may need an explicit call.

## Scope

In scope (systemic, shared deploy contract):

- The request body `createCanonicalRedirect` sends to the dynamic-redirect phase-entrypoint endpoint (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, L248-279). Specifically: drop the ruleset-identity fields `name`, `kind`, `phase` that the entrypoint-update endpoint rejects; send the `rules` array (the contract's accepted body).
- Test coverage that asserts the exact request body the helper sends and exercises the populated-redirect-host path, so reintroducing a rejected field fails the suite (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).

## Non-Goals

- **The one-off, hand-built redirect created outside the skill for this launch.** That manual remediation is evidence the helper is broken, not the work.
- **The broader go-live cutover gaps in `issues/open/go-live-cutover.md`** (unsatisfiable smoke gate, greenfield assumption, non-atomic attach, occupied-zone preflight). That issue references the same defect at the contract level; this one is the narrow payload + test fix.
- **Redesigning what the redirect does.** The rule shape (301, `http.host eq <hostname>`, `concat("https://<canonical>", path)`, `preserve_query_string: true`) is already correct and stays unchanged.
- **Occupied-zone rule preservation.** Whether to merge with pre-existing zone redirect rules is bounded out of this payload fix and discussed under Decision Framing fork 1; any cross-rule preservation behavior belongs to the occupied-zone work in the sibling issue.

## Deliverables

- A corrected `createCanonicalRedirect` request body that sends only fields the phase-entrypoint update endpoint accepts (the `rules` array), dropping `name`/`kind`/`phase`, with rule semantics unchanged.
- A test that drives the populated-redirect-host path and asserts the exact request body shape against the platform's accepted contract, failing on any reintroduced rejected field.
- (Decision-dependent) Either confirmation that replace-wholesale stays the helper's behavior, or, if chosen, a GET-then-merge path — see Decision Framing fork 1.

## Inputs Reviewed

- Seed report `issues/open/canonical-redirect-body.md` (diagnosis + recommended direction).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `createCanonicalRedirect` (L248-279): builds the body with `name`/`kind`/`phase`/`rules`, PUTs to `/rulesets/phases/http_request_dynamic_redirect/entrypoint`; short-circuits `skipped_no_redirect_hosts` when only the canonical host is configured (L249-250).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — go-live call site `await client.createCanonicalRedirect(config)` (L487), after custom-domain attach and before readiness collection.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — go-live integration fetch mock returns `{ success: true, result: { id: "redirect-1" } }` for the entrypoint PUT without validating the body (L134-136); the only dedicated redirect test asserts the zero-host skip path (L899-938).
- `.claude/docs/reference-index.md` (deploy skill responsibilities; consulted partial).

## Findings

- **Endpoint is correct; only the top-level body is wrong.** `createCanonicalRedirect` already targets the dynamic-redirect phase entrypoint (`PUT /zones/{zone}/rulesets/phases/http_request_dynamic_redirect/entrypoint`). The defect is the four-field body `{ name, kind, phase, rules }`: `name`/`kind`/`phase` are *ruleset-identity* fields belonging to the create/update-a-standalone-ruleset operation, not the phase-entrypoint update, which the platform rejects (`unknown field "kind"`). Confirmed in live code (L256-259).
- **The rule payload itself matches the dynamic-redirect contract.** Each rule is `action: "redirect"` with `action_parameters.from_value = { status_code: 301, target_url: { expression: concat(...) }, preserve_query_string: true }`, `expression: http.host eq "<hostname>"`, plus `description` and `enabled` (L260-272). This is the correct dynamic-redirect rule shape and requires no change — the fix is removing the three top-level identity fields only.
- **The behavior is replace-wholesale.** The PUT sets the entire `rules` array of the phase entrypoint from `redirectHosts`. There is no GET/merge; re-running converges to the same entrypoint (idempotent). This is the existing intended semantics, not a side effect of the bug.
- **The test gap has two parts.** (1) The go-live integration mock returns success for the entrypoint PUT without inspecting the body (L134-136), so the malformed payload passes. (2) The only dedicated `createCanonicalRedirect` test exercises the skip path (single canonical host → `skipped_no_redirect_hosts`, no fetch, L899-938); no test ever drives the populated-host path or asserts the mutation body. So the bug is invisible to the suite and reproducible on every project. Confirmed.
- **Dormant-until-exercised.** Because the helper short-circuits when no non-canonical host is present (L249-250), single-host launches never hit the defect; it surfaces only on the first real redirect (the common `www`↔apex replacement case). Confirmed.

## Decision Framing

One real fork, plus settled items carried from the seed.

1. **Replace-wholesale vs GET-then-merge — OPEN (consultant-level; may need operator call).** The phase-entrypoint PUT replaces the entire `rules` array. Replace-wholesale (current behavior) is idempotent and minimal but clobbers any pre-existing `http_request_dynamic_redirect` rules already on the zone. GET-then-merge preserves them but adds a read call plus dedup logic to stay idempotent, and expands the diff beyond a payload fix. The seed asks to "decide and document" this. Lean: **keep replace-wholesale** for this narrow fix — it preserves existing semantics, stays idempotent, and matches the seed's "payload/contract fix, not a redesign" constraint; occupied-zone rule preservation is properly the sibling `go-live-cutover` issue's occupied-zone preflight, not this payload repair. Recorded as a fork because the occupied-zone reality (replacing a live site) gives it non-obvious consequences.
2. **Test placement — SETTLED (lean, open to rebuttal): dedicated client-level test.** Mirror the existing skip-path test (`test/deploy-core.test.ts` L899-938) with a populated-host sibling that captures the PUT body and asserts (a) no `name`/`kind`/`phase` keys and (b) correctly-shaped `rules`. Optionally also harden the go-live integration mock (L134-136) to reject a forbidden body so the populated-path integration test covers it too.
3. **Top-level `description` — SETTLED: omit.** The entrypoint update also accepts an optional top-level ruleset `description`, but each rule already carries its own `description`; sending `{ rules }` only is the minimal correct body.

## Detailed Checklist

### Workstream A — Correct the request body
- [ ] In `cf-rest.ts` `createCanonicalRedirect` (L251-277), remove the top-level `name`, `kind`, and `phase` fields from the PUT body; keep `rules` as the sole top-level field.
- [ ] Leave every rule field unchanged: `action: "redirect"`, `from_value.status_code: 301`, `target_url.expression: concat("https://<canonical>", http.request.uri.path)`, `preserve_query_string: true`, `expression: http.host eq "<hostname>"`, per-rule `description`, `enabled: true`.
- [ ] Preserve the skip short-circuit (`skipped_no_redirect_hosts`) and the dry-run return (`{ id: "dry-run-redirect-rule" }`) and the missing-id halt (`CANONICAL_REDIRECT_FAILED`).
- [ ] Confirm the endpoint path and `PUT` method are untouched (only the body changes).

### Workstream B — Decide replace vs merge
- [ ] Resolve Decision Framing fork 1 (replace-wholesale vs GET-then-merge) and record the chosen behavior + rationale in this brief.
- [ ] If replace-wholesale: document that the entrypoint rules are declared wholesale by the framework at cutover, and cross-reference occupied-zone preservation to `issues/open/go-live-cutover.md`.
- [ ] If GET-then-merge: add the read-then-merge path with idempotent dedup (no duplicate rules on re-run) and test it — note this expands scope beyond a payload fix.

### Workstream C — Close the test gap
- [ ] Add a `createCanonicalRedirect` populated-host test in `test/deploy-core.test.ts` that constructs the client (`dryRun: false`), installs a `fetch` capturing the PUT body, and calls the helper with `custom_domains: [canonical, redirectHost]`.
- [ ] Assert the parsed body has top-level keys exactly `["rules"]` (so reintroducing `name`/`kind`/`phase` fails).
- [ ] Assert `rules[0]` encodes the 301 status, the `http.host eq "<redirectHost>"` expression, the `concat("https://<canonical>", http.request.uri.path)` target, and `preserve_query_string: true`.
- [ ] Assert the helper returns the entrypoint ruleset id from `result.id`.
- [ ] (Optional) Harden the go-live integration mock (L134-136) to return failure when the entrypoint PUT body contains any of `name`/`kind`/`phase`, so a populated-host go-live test also guards the payload.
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

- **Seed "accepts only `{ rules }`" — sharpened.** The phase-entrypoint update endpoint accepts `rules` plus an optional top-level ruleset `description`; it rejects the ruleset-identity fields `name`/`kind`/`phase`. The seed's own hedge ("plus any field the endpoint actually accepts") anticipates this. Resolved: send `{ rules }` only, since each rule already carries its own `description`. Confirmed against `cf-rest.ts` L256-272.
- **Seed "skill documents go-live writes the canonical redirect" vs live request contract.** Confirmed: the helper targets the right endpoint but sends a body shaped for creating a standalone ruleset (`name`/`kind`/`phase`), which the entrypoint-update endpoint rejects. The advertised capability is non-functional on first real use. Diverged at `cf-rest.ts` L256-259.
- **Seed "test double returns success without body validation" vs suite.** Confirmed: `test/deploy-core.test.ts` L134-136 returns `{ success: true, result: { id: "redirect-1" } }` for the entrypoint PUT regardless of body, and the only redirect-specific test (L899-938) covers the skip path. The suite implies a working contract the live API does not honor. Diverged.
- **Scope boundary with `go-live-cutover`.** The sibling issue owns occupied-zone handling (preflight, snapshot, record swap). This issue owns only the redirect *payload* + its test. The replace-wholesale vs merge question (fork 1) sits on that boundary: rule preservation across pre-existing zone redirects is the sibling's occupied-zone concern, not this payload fix. No contradiction observed; the boundary is recorded so synthesis does not pull cutover work in.

## Addendum Log

- 2026-06-22 — Imported from seed `issues/open/canonical-redirect-body.md`; grounded against `cf-rest.ts`, `deploy-core.ts`, `test/deploy-core.test.ts`, and the reference index. Confirmed the endpoint is correct and only the top-level body fields `name`/`kind`/`phase` are rejected; confirmed the two-part test gap (unvalidated integration mock + skip-only dedicated test). Sharpened "accepts only `{ rules }`" to "rules plus optional description; identity fields rejected." Recorded the replace-wholesale vs GET-then-merge fork and bounded occupied-zone preservation to the sibling `go-live-cutover` issue.
