# Position

Codex's implementation position is to carry the planning synthesis forward without reopening it: implement Fix A exactly as settled, then let implementation synthesis rewrite `implementation/plan.md` from the approved planning decision because the current implementation brief is still only scaffold text.

The root implementation bug is still present on disk: `index-from-sitemap.md` says the subroutine submits the validated list but its request JSON template still writes `"urls": []`, so the implementation must make the literal template carry the already validated sitemap `<loc>` entries instead of relying on executor interpretation. (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`)

The runner should remain a submitter, not a sitemap reader or host validator, because the subroutine explicitly owns the Host Guard and the runner currently accepts `IndexRequest` with `mode` plus `urls` and batches `request.urls` directly. (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)

The empty-list halt belongs as the first executable check inside `runIndexUrls`, before `createMonkeyIndexerRestClient()`, because the current code creates the REST client and runs health/credit preflights even when `batchesFor(request.urls)` produces zero batches. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)

Use `"EMPTY_URL_LIST"` in the existing shared `MonkeyIndexerHaltCode` union rather than adding a runner-local parallel type: `RunnerHalt.code` already uses `MonkeyIndexerHaltCode`, and the runner already emits non-HTTP runner conditions through that taxonomy such as `MISSING_ENV`, `HEALTH_PREFLIGHT_FAILED`, and `PARTIAL_REJECT`. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`; `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`)

# Recommended Direction

Make the implementation as a tight five-surface patch:

1. Add `"EMPTY_URL_LIST"` to `MonkeyIndexerHaltCode`, with no other REST-client behavior change. (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`)
2. Add a small `emptyUrlListHalt` helper in `run-index-urls.ts` using the existing `haltFrom`/`halted` pattern, then return `halted(emptyContract(request, 0), emptyUrlListHalt())` as the first statement of `runIndexUrls` when `request.urls.length === 0`. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)
3. Update `index-from-sitemap.md` so step 6 instructs writing every validated `<loc>` entry into `urls`, and step 10 halts unless `submitted.length` equals the extracted `<loc>` count after a non-halted runner result. (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`)
4. Update `whole-skill-default.md` so the Direct Mode template models a populated `urls` list instead of a copyable empty array. (`.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`)
5. Update `SKILL.md` so the runner contract states that `mode` is provenance-only and that empty `urls` halts with `EMPTY_URL_LIST`. (`.claude/skills/dev-index-urls/SKILL.md`)

For tests, add two cases to the existing runner test file: empty `urls` in `direct` mode and empty `urls` in `sitemap` mode should both return `status: "halted"`, `halt.code: "EMPTY_URL_LIST"`, and leave the recorded mock request list empty. The current mock helper records every call pushed through `globalThis.fetch`, so `expect(requests).toHaveLength(0)` is the cleanest proof that no health, credit, or submit request happened. (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`; `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`)

Verification should use the existing package scripts: `bun run test:index-urls-runner`, `bun run hooks:typecheck`, and a scoped `rg` check for stale copyable `"urls": []` request templates under `.claude/skills/dev-index-urls`. (`package.json`)

# Risks

- The largest implementation risk is accidentally making the runner smart about sitemap semantics. That would cross the Host Guard boundary and broaden the issue beyond the settled plan. (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)
- Reusing `INVALID_INPUT` would blur local caller misuse with Monkey Indexer HTTP 422 responses, because the REST mapping already reserves `INVALID_INPUT` for status 422. (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`)
- Leaving the empty-list guard after client creation would make the failure depend on local secrets or API availability, which defeats the deterministic no-network acceptance criterion. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)
- Fixing only the sitemap subroutine would leave Direct Mode documentation modeling the same empty-array footgun. (`.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`)

# Simpler Alternative

The only simpler code patch would be to fix `index-from-sitemap.md` and skip the runner guard. I do not recommend it, because the current runner accepts zero URLs as success by construction: zero batches produce an accepted empty contract, so any future empty request template or caller bug can still become a false success. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)

# Checklist

- [ ] Treat `implementation/plan.md` synthesis as a migration from the settled planning decision, not as a new decision pass.
- [ ] Add `"EMPTY_URL_LIST"` to `MonkeyIndexerHaltCode` only.
- [ ] Add a runner-local empty-list halt helper using the existing `RunnerHalt` shape.
- [ ] Make the empty-list branch the first executable branch in `runIndexUrls`, before client creation and preflights.
- [ ] Preserve existing `RunnerContract` shape and one-line stdout JSON behavior.
- [ ] Update `index-from-sitemap.md` step 6 to carry the validated `<loc>` list and step 10 to check submitted count equality.
- [ ] Update `whole-skill-default.md` so its Direct Mode template is populated.
- [ ] Update `SKILL.md` with provenance-only `mode` wording and the new halt code.
- [ ] Add direct and sitemap empty-list tests with zero recorded fetches.
- [ ] Run `bun run test:index-urls-runner`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run a scoped `rg` check for stale `"urls": []` request templates under `.claude/skills/dev-index-urls`.

## Rebuttal Addendum

Claude's implementation position agrees with the core Codex direction: carry the planning synthesis forward, keep the runner a submitter, add the first-statement empty-list halt, update both markdown templates, document provenance-only `mode`, and verify with the dedicated runner tests plus typecheck. I adopt Claude's useful sharpening that the empty-list tests should assert `expect(requests).toHaveLength(0)` rather than only "no `/submit` request", because the mock records every fetch and the acceptance criterion is no health, `/me`, or submit traffic at all. (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`; `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`)

I also agree with Claude that implementation can proceed types first, runner gate second, tests third, prose last. That order is practical because `RunnerHalt.code` already depends on `MonkeyIndexerHaltCode`, the current `runIndexUrls` body creates batches and then calls `createMonkeyIndexerRestClient()`, and the new tests can prove the guard executes before any network-capable path. (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`; `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`)

Two details should stay non-binding in synthesis. First, Claude's suggestion to place `"EMPTY_URL_LIST"` as the first union member is fine as a local preference, but it should not become an execution requirement. The union is a type list, not an ordered runtime dispatch table; `haltCodeFor` maps HTTP responses explicitly, while runner helper calls use literal codes directly through `haltFrom`. (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`; `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`)

Second, Claude is right to worry about example-entry literalism, but I would tighten the remedy: the markdown request examples should show a populated array without real-looking submit-ready URLs. The current bug came from a copyable JSON block with `"urls": []`, and both subroutines still have that shape; replacing it with realistic example URLs risks a different literal-copy failure. Prefer imperative prose that says the file must contain every validated or supplied URL, plus a JSON block using obvious placeholder strings such as `"<validated-loc-1>"` / `"<validated-loc-2>"` or `"<url-1>"` / `"<url-2>"`, never `[]` and never real domains. (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`)

No larger fork remains from Claude's independent position. The implementation synthesis should mostly convert the approved planning brief into an execution-grade `implementation/plan.md`, with Claude's zero-fetch assertion and ordering details folded in, and without reopening the planning-settled boundaries around Host Guard ownership, `mode` provenance, or shared halt-code placement. (`issues/open/url-index-sitemap/planning/plan.md`; `.claude/skills/dev-index-urls/SKILL.md`)

## Addendum Log

- 2026-07-02: Scaffold created during seed import.
- 2026-07-02: Codex independent implementation position written from the implementation scaffold, approved planning synthesis, and grounded live `dev-index-urls` surfaces.
- 2026-07-02: Codex implementation rebuttal written against Claude's independent implementation position; no peer rebuttal text read or answered.
