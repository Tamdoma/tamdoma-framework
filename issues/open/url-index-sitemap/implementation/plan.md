# Implementation Brief

This brief is a migration of the settled planning decision in `issues/open/url-index-sitemap/planning/plan.md` into an execution plan. Planning's `## Decision` is the sole decision authority; nothing here reopens it.

## Inherited Intent Snapshot

- Requested change: Make `phases/index-from-sitemap` actually submit the validated sitemap `<loc>` list to Monkey Indexer, and make an empty-`urls` runner invocation a deterministic halt instead of an `accepted` no-op.
- Execution outcome sought: Fix A applied across five framework surfaces plus tests — subroutine templates carry the real URL lists, the runner halts on empty `urls` in every mode before any network call, and the phase can no longer return `DONE` on a zero-URL submission.
- Why this implementation matters now: the defect is a guaranteed silent no-op on every blueprint run reaching the `url-indexing` phase; `longisland-officecleaning.com` (164 URLs) already went unindexed because of it.
- Constraints and exclusions: runner stays a dumb submitter (no sitemap fetch, no host validation — Host Guard stays in the subroutine); `mode` remains provenance-only; `monkey-indexer-rest.ts` changes by exactly one union member; deployed project copies out of scope; no live indexer call for acceptance.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — here: reuse `haltFrom`/`halted`/`emptyContract` and the `*Halt` constructor idiom; add nothing else.
- Execution trigger: Operator approval of this execution brief (I-synth → I-ready), then implement-issue runs the ordered steps in the issue worktree.

## Implementation Scope

- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` — one union member.
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` — halt constructor + first-statement guard.
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` — two new tests.
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` — step 6 template, step 10 exit contract, Validation Checklist.
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md` — step 3 template, checklist.
- `.claude/skills/dev-index-urls/SKILL.md` — Runner Contract prose.

## Non-Goals

Inherited verbatim from planning: no Fix B (runner never fetches/expands/host-validates sitemaps), no REST-client behavior change beyond the union member, no `mode` behavioral branching, no deployed-copy reconciliation, no live submission for acceptance, no new blueprint phases or skills.

## Deliverables

Everything in planning's `## Deliverables`, executed as the ordered steps below, plus the synthesized consultant refinements: the zero-fetches-of-any-kind test assertion, obvious non-copyable placeholder strings in both markdown templates, and the repo-wide template grep as the closing check.

## Risks

- Prose gate is unenforced by tooling: steps 4–6 edit markdown an LLM executor interprets; the runner halt is the mechanical backstop that makes any recurrence loud regardless of prose fidelity.
- Example-entry literalism: a populated JSON example can itself be copied verbatim. Remedy (synthesized): the example arrays use obvious placeholder strings — `"<validated-loc-1>"` / `"<validated-loc-2>"` in the sitemap template, `"<url-1>"` / `"<url-2>"` in the direct-mode template — never `[]` and never real-looking domains, with imperative prose naming the exact source list.
- Union-member ripple: no exhaustive `switch` over `MonkeyIndexerHaltCode` exists in the skill, so the added member compiles with zero downstream edits; any typecheck surprise is fixed at the consumer, not by relocating the code.
- Test-order coupling: the new tests must rely on the suite's `beforeEach` mock install and `requests.length = 0` reset like every existing case — no bespoke setup, or the zero-length assertion passes vacuously.

## Ordered Execution Structure

Execute types first, runner gate second, tests third, prose last, so each step is verifiable before the next. All code edits happen in the issue worktree during implement-issue; consult artifacts and lifecycle state stay in the primary checkout.

1. **Union member** (`monkey-indexer-rest.ts`). Add `| "EMPTY_URL_LIST"` to `MonkeyIndexerHaltCode`. Position within the union is a non-binding local preference (the union is a type list, not an ordered dispatch table); no other client change.
2. **Runner gate** (`run-index-urls.ts`). Add beside the existing `*Halt` constructors:
   `const emptyUrlListHalt = (): RunnerHalt => haltFrom("EMPTY_URL_LIST", "urls must be non-empty", null, null, null);`
   Make the first statement of `runIndexUrls`:
   `if (request.urls.length === 0) return halted(emptyContract(request, 0), emptyUrlListHalt());`
   This runs before `batchesFor`, before `createMonkeyIndexerRestClient()`, and before every preflight — deterministic, network-free, secret-independent, mode-agnostic. `emptyContract(request, 0)` already yields the correct halted-contract shape (`url_count: 0`, default rate-limit echo, `credits_remaining: 0`); `main()` needs no change (`halted` already exits 1). One-line stdout JSON contract unchanged.
3. **Tests** (`index-urls-runner.test.ts`). Two cases following the existing direct-`runIndexUrls` pattern — empty `urls` in `direct` mode and in `sitemap` mode — each asserting `result.status === "halted"`, `result.halt?.code === "EMPTY_URL_LIST"`, `result.input.url_count === 0`, and `expect(requests).toHaveLength(0)`. The whole-array length check is the zero-fetches-of-any-kind proof: `installMiFetchMock` records every call through `globalThis.fetch` before routing, so it covers health and `/me` preflights, not just `/submit`. All existing tests unchanged.
4. **Sitemap subroutine** (`index-from-sitemap.md`). Step 6 becomes imperative: write a request JSON file with `mode: "sitemap"` and `urls` populated with every validated `<loc>` entry from step 4, in sitemap order. The JSON block stays valid JSON and shows a populated array of obvious placeholders (`"<validated-loc-1>"`, `"<validated-loc-2>"`); "every validated entry" lives in the prose, never as a copyable empty stub. Step 10 becomes: HALT when `status` is `halted`; HALT when the length of `submitted` differs from the count of validated `<loc>` entries from step 4; otherwise return `DONE`. Validation Checklist gains "Request `urls` carried every validated `<loc>` entry" and "Submitted count equaled extracted count". Host Guard prose untouched.
5. **Direct-mode subroutine** (`whole-skill-default.md`). Step 3's block models a populated list using `"<url-1>"` / `"<url-2>"` placeholders with imperative prose naming the supplied `urls` as the source; checklist wording proves the request carried the full supplied list.
6. **Skill doc** (`SKILL.md`). Runner Contract addition: `mode` is provenance metadata only — the runner never fetches or expands sitemaps — and empty `urls` halts with `EMPTY_URL_LIST` before any network request, listed alongside the existing halt behaviors. The Dispatch section already shows a populated template and needs no edit.
7. **Verification.** Run `bun run test:index-urls-runner` (new and existing cases green) and `bun run hooks:typecheck` (clean), then a repo-wide grep for the `"urls": []` request-template string. Expected result: the two live subroutine hits are gone; remaining hits are only issue artifacts under `issues/`, which are historical records and are reported, not edited. `SKILL.md`'s "Omit or pass `[]`" line describes the `subroutines` input, not a request template, and is not a hit. Any unexpected live-surface hit outside this issue's scope is reported to the operator, not silently fixed.

## Review Addendum

None yet — populated by check-issue when checking runs.

## Regression Checklist

- [x] Existing runner tests (happy-path, preflight halts, rate-limit, partial-reject, retry, stdout contract) pass unchanged.
- [x] Runner contract shape (fields, one-line stdout JSON) unchanged apart from the new halt code value.
- [x] `main()` exit behavior untouched (halted → exit 1).
- [x] Host Guard stays in the subroutine; runner performs no sitemap fetch or host validation.
- [x] `monkey-indexer-rest.ts` unchanged beyond the single union member; no REST request/parsing behavior change.
- [x] Never write or log the resolved `MONKEY_INDEXER_API_KEY`; logs carry only `secret_refs: ["MONKEY_INDEXER_API_KEY"]`.

## Rollout Notes

Framework-surface fix only; deployed project copies pick it up through the normal framework-update path (explicitly out of scope here, recorded in planning's Doc/Code Tensions). No migration residue: no renames, no removed fields, no config changes.

## Done Means

The runner halts loudly on any empty-`urls` request in every mode before touching the network, both subroutine templates carry real URL lists, tests and typecheck are green, and no live surface embeds a copyable `"urls": []` request template.

## Grounding Anchors

- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
- `.claude/skills/dev-index-urls/scripts/test/_helpers/mi-rest-mock.ts`
- `package.json`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`

## Doc/Code Tensions

None observed during the implementation grounding pass. Both consultants re-verified every planning-asserted contract against the live surfaces (union shape, `haltFrom` signature, `runIndexUrls` opening, both `"urls": []` templates, mock recording behavior) and found them matching; the synthesis pass re-confirmed the union members, `haltFrom` at `run-index-urls.ts:89`, and the `runIndexUrls` opening at `run-index-urls.ts:147-153`.

## Addendum Log

- 2026-07-02: Scaffold created during seed import.
- 2026-07-02: Implementation synthesis — brief rewritten as the execution plan migrated from the approved planning decision; both consultant positions and rebuttals merged; grep scope resolved to repo-wide, template placeholders resolved to obvious non-copyable strings, union-member position left non-binding; awaiting operator approval to advance to I-ready.
