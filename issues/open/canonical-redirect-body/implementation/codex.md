# Position

Codex's implementation position is to make this an intentionally narrow contract repair: edit only the `createCanonicalRedirect` request body and add one populated-host client test that proves the body shape. The implementation brief is still scaffold text that says planning is not approved, but lifecycle state is now `I-draft` and the planning brief has a final decision; implementation synthesis should rewrite the brief from that planning decision before execution. `issues/open/canonical-redirect-body/implementation/plan.md`; `issues/open/canonical-redirect-body/planning/plan.md`

The code change should be a literal deletion of the three top-level identity fields from the JSON body passed to the existing entrypoint `PUT`. The endpoint, method, dry-run value, skip return, missing-id halt, and every rule field should remain unchanged because the live helper already targets `/rulesets/phases/http_request_dynamic_redirect/entrypoint` and already builds the desired redirect rule semantics. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

The required regression test should sit beside the existing REST canonical redirect skip-path test and drive the populated-host path directly through `createCfRestClient(...).createCanonicalRedirect(...)`. It should capture `globalThis.fetch`, parse the request body, assert top-level keys are exactly `["rules"]`, assert the redirect rule still encodes 301, `http.host eq "<redirectHost>"`, `concat("https://<canonical>", http.request.uri.path)`, and `preserve_query_string: true`, and assert the returned id is `redirect-1`. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

I do not recommend making the shared `prepareLiveGoLiveFixture` reject malformed redirect bodies in this implementation pass unless synthesis deliberately promotes it. That fixture is used by broader go-live tests, while the needed contract guard is smaller and cleaner as a direct client test. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Recommended Direction

1. Rewrite the implementation plan during synthesis so it no longer reads as a provisional scaffold and instead carries the final planning decision into an execution checklist.
2. In `cf-rest.ts`, change the `body: JSON.stringify({...})` object in `createCanonicalRedirect` so it contains only `rules: redirectHosts.map(...)`.
3. Preserve the existing `rules` array expression byte-for-byte unless formatting changes are required by the formatter.
4. Add one direct populated-host test in `deploy-core.test.ts` immediately near the skip-path test.
5. Run the focused deploy test file plus the repository typecheck command listed by the final implementation plan.

This fits the codebase because neighboring REST methods build endpoint-specific JSON bodies inline, and this repair restores that local pattern instead of introducing a body-builder helper or a second redirect path. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

# Risks

- The implementation plan is stale as written: it still says planning is not approved even though the lifecycle phase is `I-draft`. If execution starts from the scaffold without synthesis, the contractor could miss the final planning decisions around replace-wholesale behavior and optional fixture hardening. `issues/open/canonical-redirect-body/implementation/plan.md`; `issues/open/canonical-redirect-body/planning/plan.md`
- A test that only checks success would repeat the current blind spot. The test must assert the negative contract - no `name`, no `kind`, no `phase`, and no extra top-level fields - not just that Cloudflare returns `redirect-1`. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- Hardening `prepareLiveGoLiveFixture` is tempting but riskier than the required client test because the fixture is shared by go-live integration tests whose purpose is not request-body validation. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- Adding GET-then-merge, a helper extraction, or a new abstraction would exceed the approved scope and duplicate the occupied-zone concerns left to the sibling cutover issue. `issues/open/canonical-redirect-body/planning/plan.md`

# Simpler Alternative

The simplest acceptable implementation is: remove `name`, `kind`, and `phase` from `createCanonicalRedirect`, add the direct populated-host body assertion test, and stop. That is the path I recommend.

The simpler-but-insufficient alternative is to remove the fields without adding the test. That would fix today's code but leave the same suite blind spot that allowed the regression.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it inherits the finalized planning decision instead of the scaffold warning.
- [ ] In `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, remove top-level `name`, `kind`, and `phase` from the `createCanonicalRedirect` request body.
- [ ] Keep the `rules` mapping unchanged, including status code, dynamic target expression, query preservation, host expression, description, and enabled flag.
- [ ] Keep the existing entrypoint path, `PUT` method, dry-run id, skip-path return, and `CANONICAL_REDIRECT_FAILED` halt unchanged.
- [ ] In `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, add a direct populated-host `createCanonicalRedirect` test beside the skip-path test.
- [ ] Capture the outgoing fetch body in that test and assert `Object.keys(parsedBody)` is exactly `["rules"]`.
- [ ] Assert the first rule preserves the planned redirect semantics and that the helper returns `redirect-1`.
- [ ] Leave `prepareLiveGoLiveFixture` unchanged unless implementation synthesis explicitly requires the optional wiring guard.
- [ ] Run the focused deploy test file and the repo typecheck command selected by the final implementation plan.

## Rebuttal Addendum

Claude's independent implementation position converges with mine on the execution core: do not reopen planning, delete only the three rejected top-level identity fields from `createCanonicalRedirect`, keep the endpoint/`PUT`/skip/dry-run/halt/rule semantics unchanged, and make the direct populated-host client test the required regression guard. `issues/open/canonical-redirect-body/planning/plan.md`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

I would adopt Claude's sharper test mechanics into synthesis. The new test should sit immediately after the existing skip-path test, assign its own `globalThis.fetch`, capture `init.body`, parse the JSON string, assert the sorted top-level keys are exactly `["rules"]`, assert the 301 host-match redirect rule, and assert the returned id is `redirect-1`. That strengthens the test contract without expanding the implementation surface. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Claude is also right that any optional shared-fixture hardening must be sequenced after the body fix and dropped if it perturbs other go-live tests. My position remains that the fixture hardening should not be required by default: `prepareLiveGoLiveFixture` is a shared wiring fixture, while the direct client test is the smallest contract test for this defect. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

The only nuance I would preserve for synthesis is that the `CANONICAL_REDIRECT_FAILED` path does not by itself prove malformed-body wiring through `runGoLive`; it proves the helper halts when Cloudflare omits `result.id`. That does not change the recommendation, because `deploy-core.ts` has only one production caller and the required client test pins the outgoing body at the source. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`

So the merged implementation plan should carry Claude's practical test cautions forward, rewrite the stale implementation scaffold, and still keep the execution contract to two required surfaces: `cf-rest.ts` body deletion plus the direct populated-host body assertion test. `issues/open/canonical-redirect-body/implementation/plan.md`; `issues/open/canonical-redirect-body/planning/plan.md`

## Addendum Log

- 2026-06-22 - Placeholder scaffold created during seed import; awaiting implementation phase.
- 2026-06-22 - Codex wrote the initial independent implementation position from the synthesized planning brief and live deploy surfaces; recommended the minimal body deletion plus direct populated-host contract test, with shared fixture hardening left out of the required path.
- 2026-06-22 - Codex wrote the implementation rebuttal against Claude's independent position; recorded full convergence, adopted Claude's concrete test mechanics and sequencing caution, and kept shared fixture hardening optional rather than required.
