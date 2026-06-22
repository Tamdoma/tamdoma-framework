# Implementation Brief

Imported from seed: `issues/open/canonical-redirect-body.md`
Inherits planning decisions from: `../planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Correct the `createCanonicalRedirect` request body to match the Cloudflare dynamic-redirect phase-entrypoint update contract — drop the ruleset-identity fields `name`/`kind`/`phase`, send `rules` as the sole top-level field — and add a test that asserts that body.
- **Execution outcome sought:** A populated-redirect-host go-live writes the 301 redirect at the platform without error; a regression test fails if any rejected top-level field is reintroduced.
- **Why this implementation matters now:** The helper fails on the common `www`↔apex redirect, forcing manual API calls outside the framework on real launches.
- **Constraints and exclusions:** Payload/contract fix only; preserve every rule field, the endpoint, the `PUT` method, the skip short-circuit, the dry-run return, and the `CANONICAL_REDIRECT_FAILED` halt. Keep replace-wholesale; no GET-then-merge. Do not pull in `issues/open/go-live-cutover.md` work. No new body-builder abstraction.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation planning, one rebuttal round each, and synthesis are complete; both consultant positions fully converge with no open fork. The execution structure below is final and awaits the operator's approval to begin implementation (`I-synth → I-ready`).

## Implementation Scope

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `createCanonicalRedirect` (L248-279): remove the three top-level identity fields from the PUT body (L257-259), leaving `rules` (L260-272) as the sole top-level field.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — add a dedicated populated-host body-assertion test beside the skip-path test (L899-938); optionally and additively harden the shared go-live entrypoint stub (L134-135).

## Non-Goals

- Rule-semantics changes (the 301 / host-match / `concat` target / `preserve_query_string` shape is correct and stays byte-for-byte).
- Endpoint, method, skip short-circuit, dry-run return, or `CANONICAL_REDIRECT_FAILED` halt changes.
- GET-then-merge or any occupied-zone rule preservation — that is the sibling `issues/open/go-live-cutover.md` issue's job.
- A top-level `description` on the body (each rule already carries its own; `{ rules }` is the minimal accepted shape).
- A new body-builder helper or any extraction of rule construction out of `createCanonicalRedirect`.
- Any other `go-live-cutover` work (smoke gate, greenfield assumption, non-atomic attach, occupied-zone preflight).

## Deliverables

- Corrected `createCanonicalRedirect` request body in `cf-rest.ts`: `JSON.stringify({ rules: redirectHosts.map(...) })` with the rule objects unchanged.
- A new populated-host client-level test in `deploy-core.test.ts` that captures the PUT body and asserts top-level keys are exactly `["rules"]`, asserts the `rules[0]` encoding, and asserts the returned ruleset id.
- The existing skip-path test (L899-938) preserved unchanged.
- (Optional, additive only) Hardened go-live entrypoint stub that fails on a forbidden-field body — included only if it leaves every other `prepareLiveGoLiveFixture` consumer green.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The required surface is exactly two: the body literal in `cf-rest.ts` and one new test in `deploy-core.test.ts`. The body stays an inline literal like its sibling methods; no abstraction is introduced.

## Risks

- **Over-fixing into a redesign.** The only line that changes in `cf-rest.ts` is the body literal. Rule fields (L260-272), the endpoint path (L253), the `PUT` method (L255), the skip short-circuit (L250), the dry-run return (L276), and the `CANONICAL_REDIRECT_FAILED` halt (L278) all stay byte-for-byte. A diff touching any of those exceeds the issue.
- **Weak, positive-only assertion.** Asserting only that `rules` is present, or only that the rule fields are correct, would still pass if `name`/`kind`/`phase` returned. The negative guard — top-level keys are *exactly* `["rules"]` — is what makes the test real and is required, not optional.
- **Body is a JSON string.** The captured `init.body` is the `JSON.stringify` output, so the test must `JSON.parse` it before asserting; asserting against the raw string is brittle.
- **Global `fetch` bleed between tests.** `deploy-core.test.ts` assigns `globalThis.fetch` per test and never restores it (e.g. the fixture at L123, the skip-path test at L901). The new test must install its own stub at the top of its body, mirroring the skip-path test, so it neither inherits a prior stub nor leaks into the next test.
- **Shared-fixture blast radius (optional step only).** The entrypoint stub lives inside `prepareLiveGoLiveFixture` (L98-139), which many go-live tests reuse. Hardening it risks perturbing siblings; the step is additive-only (reject on `name`/`kind`/`phase`, otherwise unchanged) and is dropped the instant any sibling go-live test breaks.
- **Replace-wholesale clobbers a pre-existing zone redirect.** If the target zone already held `http_request_dynamic_redirect` rules, the PUT drops them. This is the existing, intended cutover behavior, not introduced here; occupied-zone preservation is explicitly deferred to `go-live-cutover`.

## Ordered Execution Structure

Ordered so the contract guard lands with the fix and nothing required depends on the optional wiring guard.

### Step 1 — Body fix (`cf-rest.ts`, required)

- In `createCanonicalRedirect`, delete the `name` (L257), `kind` (L258), and `phase` (L259) properties from the `JSON.stringify({ ... })` argument so the body becomes `JSON.stringify({ rules: redirectHosts.map(...) })`.
- Do not reformat or otherwise touch the `rules` mapper (L260-272) or any rule field: `action: "redirect"`, `from_value.status_code: 301`, `target_url.expression: concat("https://${config.worker.canonical_host}", http.request.uri.path)`, `preserve_query_string: true`, `expression: http.host eq "${hostname}"`, per-rule `description`, `enabled: true`.
- Leave the endpoint path (L253), the `PUT` method (L255), the `redirectHosts.length === 0` skip return (L250), the dry-run `{ id: "dry-run-redirect-rule" }` (L276), and the `CANONICAL_REDIRECT_FAILED` halt (L278) unchanged.

### Step 2 — Required client test (`deploy-core.test.ts`)

- Add a populated-host `createCanonicalRedirect` test immediately after the skip-path test (L899-938). Reuse that test's `createCfRestClient({...}, false)` settings block verbatim (the second positional argument is `dryRun: false`).
- Install a `fetch` stub at the top of the test body that captures `init.body` for the entrypoint-PUT URL (`/rulesets/phases/http_request_dynamic_redirect/entrypoint`) and returns `{ success: true, result: { id: "redirect-1" } }`. Do not rely on any prior stub.
- Call the helper with `custom_domains: [canonical, redirectHost]` and `canonical_host` set to the canonical (redirect host distinct), e.g. `custom_domains: ["www.example.test", "example.test"]`, `canonical_host: "www.example.test"`.
- Assert `Object.keys(JSON.parse(body))` deep-equals `["rules"]` — the negative guard that fails the instant `name`/`kind`/`phase` (or any other top-level field) is reintroduced. Sorting is immaterial with a single key; an exact single-key set is the requirement.
- Assert `rules[0]` encodes `action: "redirect"`, `action_parameters.from_value.status_code === 301`, `target_url.expression === 'concat("https://<canonical>", http.request.uri.path)'`, `preserve_query_string === true`, and `expression === 'http.host eq "<redirectHost>"'`.
- Assert the helper returns `"redirect-1"` (the stubbed `result.id`).

### Step 3 — Verification

- `bun run hooks:typecheck` clean (or the deploy skill's test command) — confirm the change compiles.
- Run the `dev-cf-workers-deploy` test file; the new test passes and the unchanged skip-path test (L899-938) still passes.
- Confirm the `deploy-core.ts` call site (L487) is the only caller of `createCanonicalRedirect`, so no other body-shape consumer exists.

### Step 4 — Optional, additive (drop if it perturbs siblings)

- If added, harden the entrypoint-PUT stub inside `prepareLiveGoLiveFixture` (L134-135) to return a `success: false` response when the captured body contains any of `name`/`kind`/`phase`. Sequence it strictly after Step 1 so every existing go-live test stays green (post-fix bodies no longer carry those fields).
- This guards a *different layer* than the client test — it proves `runGoLive` (L487) surfaces a rejected body as a halt bottoming out in `CANONICAL_REDIRECT_FAILED` (L278), an orchestration/wiring property — so it is *secondary*, not redundant. Drop it the instant any other `prepareLiveGoLiveFixture` consumer breaks; the client test fully pins the contract on its own.

## Review Addendum

- **Two test guards, two layers (synthesis resolution).** The required client test owns the **contract** (the body shape). The optional mock hardening, if added, owns the **wiring** (that a rejected body halts `runGoLive`). They assert different things, so the mock hardening is secondary and additive, never a substitute for the client test and never required.
- **Cloudflare doc scope (synthesis resolution).** The external phase-entrypoint guidance settles only the *mechanical* fact that the PUT overwrites the whole `rules` array. It does **not** license clobbering pre-existing foreign zone rules. Replace-wholesale is kept here on the **scope boundary** (occupied-zone preservation belongs to `go-live-cutover`), not on the doc.
- **No abstraction escape hatch.** The new test captures the body through the same `globalThis.fetch` seam the integration fixture already uses (L123), not a body-builder seam, so no extraction is needed for ergonomics. The body stays an inline literal like its siblings (`attachCustomDomain` L232-237 sends only its endpoint's fields).

## Regression Checklist

- [ ] `createCanonicalRedirect` PUT body has `rules` as its only top-level field; no `name`/`kind`/`phase`.
- [ ] Every rule field, the endpoint path, the `PUT` method, the skip short-circuit, the dry-run return, and the `CANONICAL_REDIRECT_FAILED` halt are byte-for-byte unchanged.
- [ ] New populated-host test asserts top-level keys are exactly `["rules"]` (reintroducing any rejected field fails it).
- [ ] New test asserts the `rules[0]` 301 / host-match / `concat` target / `preserve_query_string` encoding and the returned `"redirect-1"`.
- [ ] Skip-path test (L899-938) still passes unchanged.
- [ ] `bun run hooks:typecheck` clean; the deploy test file passes.
- [ ] `deploy-core.ts` L487 confirmed as the only caller of the helper.
- [ ] (If Step 4 taken) every other `prepareLiveGoLiveFixture` consumer stays green; otherwise the optional hardening is dropped.

## Rollout Notes

- No flag, migration, or staged ramp. The fix is a payload correction plus a test; it takes effect on the next go-live that configures a non-canonical redirect host.
- Single-host launches are unaffected (the skip short-circuit at L250 returns before any fetch).
- Replace-wholesale is unchanged behavior: re-running go-live converges the entrypoint to the same `rules` array (idempotent). Occupied-zone rule preservation remains deferred to `issues/open/go-live-cutover.md`.

## Done Means

The corrected body ships with a test that fails on any reintroduced rejected top-level field, the populated-host path is exercised at the client level, and a real go-live with a non-canonical host writes the 301 redirect (path and query preserved) without manual intervention.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `../planning/plan.md`

## Doc/Code Tensions

- **Inherited from planning, re-confirmed this synthesis pass.** The buggy body (`cf-rest.ts` L256-259 carries `name`/`kind`/`phase` above the `rules` mapper), the blind entrypoint stub (`deploy-core.test.ts` L134-135 returns success without inspecting the body, inside the shared `prepareLiveGoLiveFixture` L98-139), the skip-only dedicated test (L899-938), and the single call site (`deploy-core.ts` L487, folded into `canonical_redirect_status` L509) were all re-read and confirmed live during this pass. No new divergence observed during the implementation synthesis grounding pass.
- **`globalThis.fetch` is never restored between tests** (assigned at L123 in the fixture and at L901 in the skip-path test). This is a test-file convention, not a defect; the new test must install its own stub. Confirmed during this pass.

## Addendum Log

- 2026-06-22 — Implementation scaffold seeded from `issues/open/canonical-redirect-body.md` during planning import. Provisional until planning is approved.
- 2026-06-22 — Implementation synthesis. Both implementation consultant positions and both rebuttal addendums fully converged with no open fork; re-confirmed the cited contracts against live `cf-rest.ts` (L248-279), `deploy-core.test.ts` (L98-139, L899-938), and `deploy-core.ts` (L487-509). Removed the stale scaffold warning and "Pending" placeholders; finalized the ordered execution structure (Step 1 body fix → Step 2 required client test → Step 3 verification → Step 4 optional additive mock hardening). Recorded the two-layer test rationale (client test owns the contract, optional mock hardening owns the wiring), the scope-boundary grounding for keep-replace-wholesale, and the no-abstraction decision. Phase stays `I-synth` awaiting approval to execute.
