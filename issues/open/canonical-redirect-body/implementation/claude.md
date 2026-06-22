# Position

The planning decision is settled and I treat it as fixed inherited context, not something to reopen: send `{ rules }` only, keep replace-wholesale, require a populated-host client test, treat integration-mock hardening as optional. The implementation job is to turn that into the smallest correct change a reviewer can verify.

The change is genuinely two-surface and small. The body defect is three literal properties — `name`, `kind`, `phase` — sitting directly above the `rules` array in `createCanonicalRedirect`; deleting them leaves `rules` as the sole top-level field and touches nothing else. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

Everything around the body stays byte-for-byte: the endpoint path, the `PUT` method, the `redirectHosts.length === 0` skip returning `skipped_no_redirect_hosts`, the dry-run `{ id: "dry-run-redirect-rule" }` result, and the `CANONICAL_REDIRECT_FAILED` halt on a missing id. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The test is the real work. The skip-path test is the exact placement and construction template to mirror: it builds the client with `createCfRestClient({...}, false)` (the second positional argument is `dryRun: false`), assigns its own `globalThis.fetch`, and calls the helper with a single-host config. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

The wiring layer already runs end-to-end but is blind to the body: `runGoLive` calls the helper at exactly one call site and folds its return into `canonical_redirect_status` evidence. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` The shared go-live fixture stubs the entrypoint PUT with a fixed success result and never inspects the body. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` That blind stub is why the malformed payload shipped, and why the client-level body assertion — not the integration mock — is the load-bearing regression guard.

# Recommended Direction

Three required steps, one optional, ordered so the contract guard lands with the fix and nothing depends on the optional wiring guard.

1. **Body fix.** In `createCanonicalRedirect`, delete the `name`, `kind`, and `phase` properties from the `JSON.stringify({ ... })` argument so the body becomes `JSON.stringify({ rules: redirectHosts.map(...) })`. Do not reformat or otherwise touch the `rules` mapper. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

2. **Required client test.** Add a `createCanonicalRedirect` populated-host test immediately after the skip-path test. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` Reuse the skip-path test's client settings block verbatim; change only the config passed to the helper so `custom_domains` is `[canonical, redirectHost]` with `canonical_host` set to the canonical and the redirect host distinct. Install a `fetch` stub that records `init.body` for the entrypoint-PUT URL and returns `{ success: true, result: { id: "redirect-1" } }`. Assert:
   - `Object.keys(JSON.parse(body)).sort()` deep-equals `["rules"]` — the negative guard that fails the instant `name`/`kind`/`phase` (or any other top-level field) is reintroduced.
   - `rules[0]` encodes `action: "redirect"`, `action_parameters.from_value.status_code === 301`, `target_url.expression === 'concat("https://<canonical>", http.request.uri.path)'`, `preserve_query_string === true`, and `expression === 'http.host eq "<redirectHost>"'`.
   - the helper returns `"redirect-1"` (the stubbed `result.id`).

3. **Verification.** Run the deploy skill's test file; confirm the new test and the unchanged skip-path test both pass, then run the repo typecheck. Confirm the `deploy-core.ts` call site is the only caller, so no other body-shape consumer exists. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

4. **Optional, last.** If added, harden the shared fixture's entrypoint-PUT stub to return a `success: false` response when the captured body contains any of `name`/`kind`/`phase`. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` Sequence it strictly after step 1 so every existing go-live test stays green (post-fix bodies no longer carry those fields). Drop it if it perturbs any other `prepareLiveGoLiveFixture` consumer — the client test already fully pins the contract.

# Risks

- **Global `fetch` bleed between tests.** The file reassigns `globalThis.fetch` per test and does not restore it. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` The new test must assign its own stub at the top of the test body, matching the skip-path test, so it neither inherits a prior stub nor leaks into the next test.
- **Weak positive-only assertion.** Asserting only that `rules` is present, or only that the rule fields are correct, would still pass if `name`/`kind`/`phase` returned. The sorted exact-keys assertion is what makes the guard real; it is required, not optional.
- **Body is a JSON string.** The stub receives `init.body` as the `JSON.stringify` output, so the test must `JSON.parse` it before asserting; asserting against the raw string is brittle.
- **Shared-fixture blast radius (optional step).** `prepareLiveGoLiveFixture` is consumed by many go-live tests. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` Adding body inspection there risks perturbing siblings; it is gated on the full test file staying green and is droppable.
- **No behavior change is intended.** Removing the three fields must not alter the rule array, the skip return, the dry-run return, or the halt; a diff that touches any of those exceeds the issue.

# Simpler Alternative

Ship only steps 1–3 and omit the optional fixture hardening entirely. The client-level test captures the body through the same `globalThis.fetch` seam the integration fixture uses and asserts the exact top-level key set, so it is a complete and direct regression guard on its own. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` The fixture-hardening step guards a second layer — that a rejected body surfaces as a halt through `runGoLive` — but that layer is already covered structurally by the helper's `CANONICAL_REDIRECT_FAILED` halt on a missing id. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` The lowest-net-complexity path is the two-surface change with one new test.

# Checklist

### Step 1 — Body fix (`cf-rest.ts`)
- [ ] Delete the `name`, `kind`, and `phase` properties from the `createCanonicalRedirect` PUT body literal; leave `rules` as the sole top-level field.
- [ ] Leave the `rules` mapper, every rule field, the endpoint path, the `PUT` method, the skip return, the dry-run return, and the `CANONICAL_REDIRECT_FAILED` halt unchanged.

### Step 2 — Required client test (`deploy-core.test.ts`)
- [ ] Add the populated-host test directly after the skip-path test; reuse its `createCfRestClient({...}, false)` settings block.
- [ ] Pass a config with `custom_domains: [canonical, redirectHost]` and `canonical_host` = canonical (redirect host distinct).
- [ ] Install a `fetch` stub that captures `init.body` for the entrypoint PUT and returns `{ success: true, result: { id: "redirect-1" } }`.
- [ ] Assert `Object.keys(JSON.parse(body)).sort()` deep-equals `["rules"]`.
- [ ] Assert `rules[0]`: 301 status, `http.host eq "<redirectHost>"`, `concat("https://<canonical>", http.request.uri.path)` target, `preserve_query_string: true`.
- [ ] Assert the helper returns `"redirect-1"`.

### Step 3 — Verification
- [ ] Run the `dev-cf-workers-deploy` test file; new test passes, skip-path test (L899-938) still passes.
- [ ] Run the repo typecheck.
- [ ] Confirm the `deploy-core.ts` call site is the only caller of `createCanonicalRedirect`.

### Step 4 — Optional, additive
- [ ] Only if clean: harden the entrypoint-PUT stub in `prepareLiveGoLiveFixture` to fail on `name`/`kind`/`phase` in the body; run the full file; drop if any sibling go-live test breaks.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on the entire execution core, and on the same host-codebase grounding. We both call for a literal deletion of the three top-level identity fields from the `createCanonicalRedirect` body, with the endpoint, `PUT` method, dry-run return, skip return, `CANONICAL_REDIRECT_FAILED` halt, and every rule field left byte-for-byte unchanged. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` We both require exactly one direct populated-host client test beside the skip-path test that captures `globalThis.fetch`, parses the body, asserts the top-level key set is exactly `["rules"]`, asserts the 301 / `http.host eq "<redirectHost>"` / `concat("https://<canonical>", http.request.uri.path)` / `preserve_query_string` rule encoding, and asserts the returned `redirect-1`. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` And we both reject any body-builder helper or GET-then-merge as out of scope. There is no fork to resolve.

Codex makes one correct catch my own position did not surface: the implementation brief is still stale scaffold text. It literally reads "Scaffold only. Planning is not yet approved" with an "Ordered Execution Structure — Pending" placeholder, even though the lifecycle phase is `I-draft` and the planning brief carries a finalized decision. `issues/open/canonical-redirect-body/implementation/plan.md` Codex is right that executing from that scaffold risks losing the finalized decisions (replace-wholesale retained, fixture hardening optional). I adopt this: it is properly the implementation synthesis pass's job to rewrite `implementation/plan.md` into a real execution brief that inherits the planning decision before any code is touched — not an execution-time fix.

On the optional fixture hardening we land in the same functional place — not required, the client test is the load-bearing guard — but Codex's stricter default is the cleaner one, and I move toward it. My independent position listed the hardening as an optional "step 4"; Codex would leave `prepareLiveGoLiveFixture` untouched unless synthesis deliberately promotes it. Codex's framing is better grounded: that fixture stubs the entrypoint PUT blindly precisely because its purpose is go-live wiring, not body validation. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` The wiring layer it would guard — a rejected body surfacing as a failure through `runGoLive` — already bottoms out structurally in the `CANONICAL_REDIRECT_FAILED` halt. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` So the default should be: leave the shared fixture alone; synthesis may promote the hardening, but it is not part of the recommended path.

Two operational notes to carry into synthesis, neither a disagreement. First, the file assigns `globalThis.fetch` directly and never restores it between tests, so Codex's "capture `globalThis.fetch`" instruction is correct only if the new test installs its own stub at the top of its body — otherwise it inherits or leaks a stub. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` Second, on the negative key-set assertion: Codex asserts `Object.keys(parsedBody)` equals `["rules"]` without sorting, which is fully robust here because exactly one key is expected — my `.sort()` was defensive habit, not a real requirement; we agree this exact-set check is the assertion that actually catches a reintroduced field.

Net: full convergence on the code change and the required test, plus Codex's stale-scaffold catch adopted as a synthesis prerequisite, plus a shared move to leaving the fixture untouched by default. Implementation synthesis can finalize the execution brief without a user choice.

## Addendum Log

- 2026-06-22 — Placeholder scaffold created during seed import; awaiting implementation phase.
- 2026-06-22 — Claude wrote the independent implementation position from `implementation/plan.md` and the inherited `planning/plan.md` decision, grounded against live `cf-rest.ts` (`createCanonicalRedirect` body + sibling `attachCustomDomain` discipline), the `deploy-core.ts` call site, and the `deploy-core.test.ts` go-live fixture and skip-path test. Did not read `implementation/codex.md`.
- 2026-06-22 — Claude wrote the implementation rebuttal addendum against Codex's independent position; re-confirmed the `cf-rest.ts` body + `CANONICAL_REDIRECT_FAILED` halt and the shared go-live fixture's blind entrypoint stub. Recorded full convergence, adopted Codex's stale-scaffold catch as a synthesis prerequisite, and moved to leaving `prepareLiveGoLiveFixture` untouched by default. Did not read Codex's rebuttal addendum.
