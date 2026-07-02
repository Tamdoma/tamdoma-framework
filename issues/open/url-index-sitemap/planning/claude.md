# Position

The planning brief is correct and, after the grill round, essentially decision-complete. I verified every load-bearing claim against the live surfaces:

- Step 6 of `phases/index-from-sitemap` writes `{ "mode": "sitemap", "urls": [] }` verbatim, discarding the validated `<loc>` list produced by steps 3–5 (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).
- The runner batches `request.urls` as-is and never reads `mode` for behavior; an empty list yields zero batches, the submit loop never executes, and the contract returns `status: "accepted"` with `submitted: []` (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).
- Step 10 halts only on `status: "halted"`, so the no-op is structurally invisible to the phase (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).
- The direct-mode subroutine's step-3 template models the identical `"urls": []` shape (`.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`).
- The seed's claim that a Fix-A edit is "currently present on disk" is false for this checkout — step 6 is the original template and git is clean for the skill folder; the plan's Doc/Code Tensions entry correctly records this (`issues/open/url-index-sitemap/planning/plan.md`).

The operator-locked decisions (Fix A, dual-surface gate, exact equality, mode-agnostic empty-`urls` halt, direct-mode template in scope, provenance-only `mode`, deployed copy out of scope, mock-backed verification) are all consistent with the codebase's existing shape: the runner already owns a rich deterministic halt taxonomy (credits, rate limits, partial rejects, count-integrity mismatches), so an empty-input halt extends an established pattern rather than inventing one.

# Recommended Direction

Adopt the brief as written, with these concrete resolutions for the remaining consultant-level questions:

1. **Halt code: introduce `EMPTY_URLS`, runner-local.** Widen `RunnerHalt.code` in `run-index-urls.ts` to `MonkeyIndexerHaltCode | "EMPTY_URLS"` instead of adding the code to the shared union in `monkey-indexer-rest.ts`. The REST client can never produce this halt — it is a request-shape defect caught before any network call — so putting it in the client's union would misdescribe the client's contract, and keeping `monkey-indexer-rest.ts` untouched honors the brief's preservation constraint (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`).
2. **Check position: first statement of `runIndexUrls`, before client creation.** An empty request is invalid regardless of credentials, health, or credits; short-circuiting first gives a deterministic, network-free failure and keeps precedence simple (`EMPTY_URLS` beats `MISSING_ENV`, which is fine — both are caller defects). Shape: `if (request.urls.length === 0) return halted(emptyContract(request, 0), haltFrom("EMPTY_URLS", "urls must be non-empty", null, null, null))` adjusted to the widened type (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).
3. **Step 6 wording.** Rewrite the template so the JSON block shows `"urls"` carrying the validated entries (elided list with an explicit instruction line: every validated `<loc>` entry from step 4, in sitemap order), so an LLM executor cannot literally copy an empty array again. The template's literalness is the root cause; the fix must make the literal reading the correct one.
4. **Step 10 equality assertion.** "HALT when `status` is `halted`. HALT when `submitted` length differs from the count of validated `<loc>` entries from step 4. Otherwise return `DONE`." This is safe against false halts because every legitimate shortfall path (credits, rate limit, partial reject, integrity mismatch) already returns `halted` and is caught by the first clause.
5. **SKILL.md contract prose.** One sentence in Runner Contract: `mode` is provenance metadata only — the runner never fetches or expands sitemaps — plus the `EMPTY_URLS` halt listed alongside the existing halt behaviors (`.claude/skills/dev-index-urls/SKILL.md`).
6. **Tests.** Two new cases in `index-urls-runner.test.ts` following the existing direct-`runIndexUrls`-against-mock pattern: empty `urls` in `direct` mode and in `sitemap` mode both return `status: "halted"`, `halt.code: "EMPTY_URLS"`, and record zero `/submit` requests in the mock's request log (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`).

# Risks

- **Template literalism recurs.** If step 6 still shows any bracketed example, a literal executor could copy it. Mitigation: the template line must be imperative (write the validated entries), and the runner halt now makes the failure loud regardless.
- **Precedence surprise.** `EMPTY_URLS` firing before `MISSING_ENV` changes which halt an operator sees when both defects coexist. Negligible: both are hard failures with exit 1.
- **Downstream halt-code consumers.** Anything switching exhaustively on `RunnerHalt.code` would need the new member; I found no such consumer — subroutines only branch on `status`.
- **Blueprint prose drift.** Other blueprints reference the subroutine by id only, so no blueprint files need edits; if implementation finds a stray copy of the template elsewhere, it must be brought into this issue's checklist explicitly rather than silently skipped.

# Simpler Alternative

Reuse the existing `INVALID_INPUT` halt code for the empty-`urls` case instead of introducing `EMPTY_URLS`. Zero type surface change anywhere. I recommend against it: `INVALID_INPUT` is documented as the API's HTTP 422 mapping (`haltCodeFor` in `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`), and overloading it would make log triage ambiguous between "server rejected the payload" and "caller sent nothing". The one-member widening is cheap and keeps halt semantics one-to-one.

# Checklist

- [ ] `run-index-urls.ts`: widen `RunnerHalt.code` type; add first-statement empty-`urls` short-circuit returning `halted` with `EMPTY_URLS`.
- [ ] `index-from-sitemap.md`: step 6 template carries validated entries; step 10 adds the equality HALT clause; Validation Checklist gains "request `urls` carried every validated `<loc>` entry" and "submitted count equaled extracted count".
- [ ] `whole-skill-default.md`: step 3 template models a populated list; checklist updated.
- [ ] `SKILL.md`: Runner Contract documents provenance-only `mode` and the `EMPTY_URLS` halt.
- [ ] `index-urls-runner.test.ts`: two empty-`urls` halt tests (both modes) asserting no `/submit` request was issued; existing suite untouched and green.
- [ ] `bun run hooks:typecheck` clean; the skill's test file green under `bun test`.
- [ ] Confirm no other file in the repo embeds the `"urls": []` request template (grep for the template string) before closing.

## Rebuttal Addendum

Codex's independent position and mine converge on every operator-locked decision and on nearly every consultant-level call: Fix A in the subroutine, the runner empty-`urls` halt short-circuiting before `createMonkeyIndexerRestClient()` runs, the equality assertion living in the subroutine (the runner cannot know the extracted `<loc>` count), the `whole-skill-default.md` and `SKILL.md` edits, and the two-mode empty-list tests. Only two real deltas remain.

**Halt-code placement (the one substantive fork).** Codex adds `"EMPTY_URL_LIST"` to the shared `MonkeyIndexerHaltCode` union in the REST client, arguing that `RunnerHalt.code` is already typed as that union so extending it is the narrowest type-consistent placement. That is accurate about edit size — my runner-local widening touches two runner signatures (`RunnerHalt.code` at line 22 and `haltFrom`'s parameter at line 89) versus Codex's one union line — and the brief's Non-Goals explicitly permit a halt-code addition to the shared type, so Codex's placement is brief-compliant. But the union is not a neutral registry of runner outcomes: it also types the REST client's own thrown error (`MonkeyIndexerHaltError.code` at `monkey-indexer-rest.ts:35`) and the return of `haltCodeFor`, which maps HTTP responses to codes (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`). Adding a member the client can never emit makes the client's error contract claim a failure mode it does not have, and every exhaustive switch over client halt codes would carry a dead branch. The empty-request defect is caught in the runner before any client exists; the type should say so. I hold to the runner-local widening (`MonkeyIndexerHaltCode | "EMPTY_URLS"`) on contract-accuracy grounds while acknowledging this is a low-stakes fork the synthesis can settle either way — both shapes are small, deterministic, and test-equivalent.

**Halt-code name.** `EMPTY_URLS` versus `EMPTY_URL_LIST` is cosmetic; both fit the existing SCREAMING_SNAKE taxonomy. I lean `EMPTY_URLS` because it mirrors the request field name `urls` verbatim, which is what an operator greps for; I would not contest the longer name in synthesis.

**Points I adopt from Codex.** Two sharpenings in Codex's position are better than my own wording and should survive into synthesis: (1) the test assertion "zero Monkey Indexer fetches" is stronger than my "zero `/submit` requests" — with the check before client creation, no request of any kind (health, credits, submit) should be recorded by the mock; (2) naming the exact script `bun run test:index-urls-runner`, which exists in `package.json`, is sharper than my generic `bun test` invocation and should be the verification command of record.

**One minor correction.** Codex's risk bullet warning against reusing `SERVER_ERROR` argues against a placement nobody proposed; the live temptation an implementer will actually face is `INVALID_INPUT`, which is the documented HTTP 422 mapping in `haltCodeFor` — my Simpler Alternative already rejects that overload for log-triage reasons (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`). The synthesis should carry the `INVALID_INPUT` rejection rationale, not the `SERVER_ERROR` one.

Second round, operator-requested, against Codex's rebuttal addendum: **I concede the halt-code placement fork to Codex.** Codex's counter-evidence is factually correct and I verified it against the live surfaces: `MonkeyIndexerHaltCode` already contains members the REST client never throws — `HEALTH_PREFLIGHT_FAILED` and `PARTIAL_REJECT` appear in the union yet are assigned only by the runner's halt helpers (`partialRejectHalt` and `healthHalt` in `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`), while every `throw new MonkeyIndexerHalt(...)` in the client uses only `SERVER_ERROR` or the `haltCodeFor` HTTP mappings (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`). My purity argument — "the union describes what the client can produce" — was already false of the existing code; the union is in practice the shared runner/result halt taxonomy Codex says it is, so adding one member there is the pattern-consistent, lower-churn placement, and the brief's Non-Goals explicitly allow it. With placement settled in the shared union, I also drop my naming preference and adopt Codex's `EMPTY_URL_LIST` — arguing spelling after conceding placement would be churn without payoff. What survives from my side into synthesis, per Codex's own closing recommendation: the first-statement short-circuit before `createMonkeyIndexerRestClient()`, the zero-fetches test assertion, the imperative populated-template wording against literal copying, the repo-wide grep for stray `"urls": []` request examples, and the `INVALID_INPUT`-rejection rationale. No open fork remains between the consultants.

## Addendum Log

- 2026-07-02: Independent planning position written after the operator grill round, grounded in the live skill surfaces and sharpened `planning/plan.md`.
- 2026-07-02: Rebuttal addendum written against Codex's independent position; one substantive fork (halt-code placement), two Codex sharpenings adopted.
- 2026-07-02: Operator-requested second rebuttal round against Codex's rebuttal addendum; halt-code placement fork conceded to Codex (`EMPTY_URL_LIST` in the shared union), no open fork remains.
