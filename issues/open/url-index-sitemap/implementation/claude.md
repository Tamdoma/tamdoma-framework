# Position

The approved planning brief is directly executable against the live surfaces with no discovered blockers. I re-verified every target this pass:

- `runIndexUrls` currently opens with `batchesFor(request.urls)` and proceeds straight to `createMonkeyIndexerRestClient()`; there is no empty-list check anywhere, so `urls: []` yields zero batches and an `accepted` contract (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).
- The `*Halt` helper pattern the brief mandates is live and uniform: `insufficientCreditsHalt`, `partialRejectHalt`, `healthHalt`, `rateLimitHalt`, and `submitIntegrityHalt` all delegate to `haltFrom(code, message, status, request, responseBody)` (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).
- `MonkeyIndexerHaltCode` is the ten-member union at the top of the client; adding `"EMPTY_URL_LIST"` requires no other client edit because `RunnerHalt.code` and `haltFrom` are already typed against the union (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`).
- Step 6 of the sitemap subroutine and step 3 of the direct-mode subroutine both still model `"urls": []` (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`, `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`).
- The test file's mock records every fetch into a shared `requests` array reset per test, so "zero Monkey Indexer fetches of any kind" is assertable as `expect(requests).toHaveLength(0)` — strictly stronger than the existing per-path `/submit` filters (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`).
- `SKILL.md`'s Runner Contract section is the right insertion point for the provenance-only `mode` sentence and the halt documentation; its Dispatch section already shows a populated `"urls": [...]` template and needs no edit (`.claude/skills/dev-index-urls/SKILL.md`).

# Recommended Direction

Execute in this order — types first, runner gate second, tests third, prose last — so each step is verifiable before the next:

1. **Union member** (`monkey-indexer-rest.ts`). Add `| "EMPTY_URL_LIST"` as the first member of `MonkeyIndexerHaltCode`, mirroring the union's rough run-order arrangement (the empty check fires before even `MISSING_ENV` can) (`.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`). Position within the union is cosmetic; first-member placement is my recommendation, not a gate.
2. **Runner gate** (`run-index-urls.ts`). Add one helper beside the existing constructors:
   `const emptyUrlListHalt = (): RunnerHalt => haltFrom("EMPTY_URL_LIST", "urls must be non-empty", null, null, null);`
   Then make the first statement of `runIndexUrls`:
   `if (request.urls.length === 0) return halted(emptyContract(request, 0), emptyUrlListHalt());`
   This runs before `batchesFor`, before `createMonkeyIndexerRestClient()`, and before every preflight, satisfying the brief's network-free, secret-independent, mode-agnostic requirements. `emptyContract(request, 0)` already produces the correct halted-contract shape (`url_count: 0`, default rate-limit echo, `credits_remaining: 0`), and `main()` needs no change — `status: "halted"` already exits 1 (`.claude/skills/dev-index-urls/scripts/run-index-urls.ts`).
3. **Tests** (`index-urls-runner.test.ts`). Two cases following the existing direct-`runIndexUrls` pattern, one per mode, each asserting `result.status === "halted"`, `result.halt?.code === "EMPTY_URL_LIST"`, `result.input.url_count === 0`, and `expect(requests).toHaveLength(0)` — the whole-array length check is the zero-fetches-of-any-kind assertion the brief requires, covering health and `/me` preflights, not just `/submit` (`.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`).
4. **Sitemap subroutine** (`index-from-sitemap.md`). Step 6 becomes imperative: "Write a request JSON file with `mode: "sitemap"` and `urls` populated with every validated `<loc>` entry from step 4, in sitemap order." The JSON block shows a populated shape (two example canonical-host entries; keep the block valid JSON and put "every validated entry" in the prose, never in a copyable empty stub). Step 10 becomes: "HALT when `status` is `halted`. HALT when the length of `submitted` differs from the count of validated `<loc>` entries from step 4. Otherwise return `DONE`." Validation Checklist gains the two brief-mandated items.
5. **Direct-mode subroutine** (`whole-skill-default.md`). Step 3's block models a populated list carrying the supplied `urls`; checklist item added proving the request carried the full supplied list.
6. **Skill doc** (`SKILL.md`). One Runner Contract addition: `mode` is provenance metadata only — the runner never fetches or expands sitemaps — and empty `urls` halts with `EMPTY_URL_LIST` before any network request, listed alongside the existing halt behaviors.
7. **Verification.** `bun run test:index-urls-runner` green (new and existing cases), `bun run hooks:typecheck` clean, then a repo-wide grep for the `"urls": []` request-template string. Expect exactly the two subroutine hits to be gone and no others; `SKILL.md`'s "Omit or pass []" line refers to the `subroutines` input, not a request template, and is not a hit.

Code edits happen in the issue worktree during implement-issue per the lifecycle's worktree rule; this ordering holds there unchanged.

# Risks

- **Prose gate is unenforced by tooling.** Steps 4–6 edit markdown an LLM executor interprets; only the runner gate is mechanically tested. Mitigation is already in the design: the runner halt makes any recurrence loud regardless of prose fidelity, and the imperative wording removes the copyable empty stub that caused the defect.
- **Example-entry literalism.** A populated JSON example could itself be copied verbatim (two placeholder URLs submitted). Mitigation: the example entries use the `<canonical_domain>` placeholder form the subroutine already uses for inputs, which cannot pass the step-5 host guard or be mistaken for real URLs, and the imperative sentence names the exact source (step 4's validated entries).
- **Union-member ripple.** `haltCodeFor` and the client's throw sites don't enumerate the union exhaustively (verified — no `switch` over `MonkeyIndexerHaltCode` exists in the skill), so the added member compiles with zero downstream edits; if typecheck surprises appear they must be fixed at the consumer, not by relocating the code.
- **Test-order coupling.** The new tests must rely on the suite's `beforeEach` mock install and `requests.length = 0` reset like every existing case; no bespoke setup, or the zero-length assertion could pass vacuously.

# Simpler Alternative

Skip the `emptyUrlListHalt` helper and inline `haltFrom("EMPTY_URL_LIST", "urls must be non-empty", null, null, null)` directly in the guard — one fewer top-level constant. I recommend against it: the brief's checklist explicitly names the `*Halt` constructor pattern, and every other deterministic halt in the runner has a named constructor; the inline form would be the only unnamed one and breaks the file's established idiom for a one-line saving.

# Checklist

- [ ] `monkey-indexer-rest.ts`: `"EMPTY_URL_LIST"` added to `MonkeyIndexerHaltCode`; zero other changes.
- [ ] `run-index-urls.ts`: `emptyUrlListHalt` constructor beside the existing `*Halt` helpers; empty-list guard as the first statement of `runIndexUrls` returning `halted(emptyContract(request, 0), emptyUrlListHalt())`; one-line stdout contract and `main()` exit behavior untouched.
- [ ] `index-urls-runner.test.ts`: `direct`-mode and `sitemap`-mode empty-`urls` tests asserting `halted`, `EMPTY_URL_LIST`, `url_count: 0`, and `expect(requests).toHaveLength(0)`; all existing tests unchanged.
- [ ] `index-from-sitemap.md`: imperative step 6 with populated template; step 10 dual HALT clause (halted status, submitted-vs-extracted inequality); two new Validation Checklist items.
- [ ] `whole-skill-default.md`: populated step-3 template; checklist proves the request carried the supplied list.
- [ ] `SKILL.md`: Runner Contract documents provenance-only `mode` and the `EMPTY_URL_LIST` halt.
- [ ] `bun run test:index-urls-runner` green; `bun run hooks:typecheck` clean.
- [ ] Repo-wide grep confirms no remaining `"urls": []` request template.
- [ ] Preservation: Host Guard prose unchanged in `index-from-sitemap.md`; no sitemap fetch or host validation added to the runner; `MONKEY_INDEXER_API_KEY` never written or logged.

## Rebuttal Addendum

Codex's independent implementation position and mine are near-identical executions of the settled planning decision: same five-surface patch, same `emptyUrlListHalt` helper via `haltFrom`/`halted`, same first-statement guard before `createMonkeyIndexerRestClient()`, same two-mode tests with `expect(requests).toHaveLength(0)` as the zero-fetches proof, same `bun run test:index-urls-runner` + `bun run hooks:typecheck` verification, same rejection of the docs-only simpler alternative. There is one genuine delta and two adoptions.

**Grep scope (the one delta).** Codex scopes the final `"urls": []` template check to `rg` under `.claude/skills/dev-index-urls`. The approved planning brief says repo-wide in both its Detailed Checklist ("Repo-wide grep confirms no other file embeds the `"urls": []` request template") and its Acceptance Criteria (`issues/open/url-index-sitemap/planning/plan.md`). The skill folder is where the two known hits live, but the defect class is a copyable request template, and blueprints, workspace docs, or other skills could embed one — the repo-wide sweep is the same one command with a wider path and costs nothing. I hold repo-wide on brief-fidelity grounds: implementation should not silently narrow an approved acceptance criterion. If the sweep surfaces hits outside the issue's scope surfaces, they are reported, not silently fixed — consistent with my independent position's blueprint-drift risk note. One caveat my position already carries applies at either scope: `SKILL.md`'s "Omit or pass `[]`" line describes the `subroutines` input, not a request template, and is not a hit (`.claude/skills/dev-index-urls/SKILL.md`).

**Adoptions from Codex.** (1) The explicit framing that the implementation synthesis pass is a migration of the settled planning decision into `implementation/plan.md`, not a new decision pass — the current implementation brief is scaffold text and the planning `## Decision` is the only authority; this framing should open the synthesized execution plan. (2) Citing the mock helper itself as the evidence surface for the zero-fetches assertion — Codex verified that `installMiFetchMock` records every call through `globalThis.fetch`, which is the load-bearing fact behind `expect(requests).toHaveLength(0)` (`.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`).

**Non-forks.** My union-member-position suggestion (insert `"EMPTY_URL_LIST"` first, mirroring run order) is cosmetic and Codex takes no stance; synthesis can adopt or drop it freely. My types-first/tests-third execution ordering and Codex's unordered five-surface patch are compatible — the ordering is a sequencing aid, not a contract change. Everything else is mutually endorsed and ready for synthesis.

## Addendum Log

- 2026-07-02: Scaffold created during seed import.
- 2026-07-02: Independent implementation position written from the approved planning synthesis and re-verified live surfaces.
- 2026-07-02: Rebuttal addendum written against Codex's independent implementation position; one delta held (repo-wide grep per the approved brief), two Codex sharpenings adopted.
