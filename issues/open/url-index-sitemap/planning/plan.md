# Planning Brief

Seed: `issues/open/url-index-sitemap.md`
Issue root: `issues/open/url-index-sitemap/`

## User Intent Snapshot

- Requested change: Make the `phases/index-from-sitemap` terminal-indexing subroutine actually submit the extracted, host-validated sitemap URLs to Monkey Indexer, and make a zero-URL submission over a non-empty sitemap fail the phase instead of returning `DONE`.
- Outcome sought: "Phase complete" for the `url-indexing` blueprint phase means URLs were really dispatched to the indexer, verifiably, for every blueprint that uses the shared subroutine.
- Why this matters now: A live launched site (`longisland-officecleaning.com`, 164 URLs) silently went unindexed; the defect is a guaranteed no-op on every run of every blueprint that reaches this phase.
- Constraints and exclusions: Fix lives in shared framework surfaces (`.claude/skills/dev-index-urls/`), not in any one project. Operator locked Fix A during the planning grill: the subroutine populates `urls` with the validated list and the runner stays a dumb submitter; the runner additionally gains a deterministic empty-`urls` halt applying to every request mode.
- Decision trigger: All operator forks were settled in the planning grill (2026-07-02); all consultant-level questions were settled through both consultants' positions and rebuttal rounds. Planning is decision-complete and awaits operator approval to advance.

## Observed Symptom

`dev-index-urls` ran `phases/index-from-sitemap` against `https://longisland-officecleaning.com/sitemap.xml`: fetched HTTP 200, extracted 164 `<loc>` entries, all passed the host guard — then step 6 wrote `{ "mode": "sitemap", "urls": [] }` exactly as the template dictates. The runner returned `status: "accepted"`, `input.url_count: 0`, `submitted: []`, `tracking_ids: []`, exit 0. The phase returned `DONE` while zero URLs reached Monkey Indexer. Re-running with the 164 URLs in `urls` submitted all 164 (credits 8408 → 8244).

## Expected Behavior

A run over a healthy N-URL sitemap submits N URLs (subject to credit/rate-limit halts, which already halt loudly). A zero-URL submission over a non-empty sitemap is a failure, never `DONE`.

## Violated Intent / Broken Contract

The subroutine's stated Purpose is "submit the validated list to Monkey Indexer", but:

- Not list-carrying: step 6 hardcodes `urls: []`, discarding the validated `<loc>` list from steps 3–5 (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` step 6).
- Not mode-honoring: the runner batches `request.urls` verbatim (`batchesFor(request.urls)` in `.claude/skills/dev-index-urls/scripts/run-index-urls.ts:148`); `mode` is echoed into the contract but never drives behavior.
- Not success-verified: step 10 halts only on `status: "halted"`, and the runner accepts an empty `urls` list without complaint (zero batches → `accepted`), so the no-op is invisible to the phase.

## Scope

- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` — step 6 request template, step 10 exit contract, Validation Checklist.
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` — first-statement empty-`urls` halt in `runIndexUrls`; a small halt constructor following the existing `*Halt` helper pattern.
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` — exactly one addition: the `"EMPTY_URL_LIST"` member in the `MonkeyIndexerHaltCode` union; no other client change.
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` — two new empty-list halt tests (one per mode).
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md` — step-3 template and checklist stop modeling an empty submission.
- `.claude/skills/dev-index-urls/SKILL.md` — runner contract documents provenance-only `mode` and the `EMPTY_URL_LIST` halt.

## Non-Goals

- No Fix B: the runner does not fetch, expand, or host-validate sitemaps; the Host Guard stays in the subroutine as documented.
- No change to Monkey Indexer REST client behavior (`libraries/monkey-indexer-rest.ts`) beyond the single `EMPTY_URL_LIST` union member.
- No removal or behavioral branching of the `mode` field: it remains provenance metadata echoed into the contract.
- No reconciliation of deployed project copies of the framework (the longisland-officecleaning workspace copy carries a half-applied edit; it picks up the fix through the normal framework-update path). No per-project repair of already-run workspaces.
- No live Monkey Indexer submission as part of acceptance; the live path was already proven by the manual 164-URL re-run.
- No new blueprint phases or new skills.

## Deliverables

- Fix A in `index-from-sitemap.md`: step 6 template carries every validated `<loc>` entry in `urls`, written imperatively so a literal executor cannot copy an empty stub; step 10 gains the exact-equality assertion (`submitted count == extracted <loc> count`) before `DONE`.
- Runner empty-`urls` halt in `run-index-urls.ts`: the first statement of `runIndexUrls` returns `status: "halted"` with `halt.code: "EMPTY_URL_LIST"` when `request.urls.length === 0`, in every mode, before `createMonkeyIndexerRestClient()` and before any preflight.
- `"EMPTY_URL_LIST"` added to `MonkeyIndexerHaltCode` in `monkey-indexer-rest.ts`.
- `whole-skill-default.md` step-3 template no longer models an empty list; its checklist reflects a populated request.
- `SKILL.md` runner-contract prose documents `mode` as provenance-only and the `EMPTY_URL_LIST` halt.
- Updated Validation Checklist entries in both subroutine files reflecting the gate.
- New runner test cases in `scripts/test/index-urls-runner.test.ts` covering the empty-`urls` halt (both modes) with zero Monkey Indexer fetches of any kind; existing suite unchanged and green.

## Inputs Reviewed

- Seed report `issues/open/url-index-sitemap.md`.
- Live surfaces: `index-from-sitemap.md`, `whole-skill-default.md`, `SKILL.md`, `run-index-urls.ts`, `monkey-indexer-rest.ts`, `index-urls-runner.test.ts`, `package.json` scripts.
- Grounding: `.claude/docs/reference-index.md` (partial: Skills section), `issues/config.yaml`.
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`) including independent positions, one rebuttal round each, and an operator-requested second rebuttal round from Claude.

## Findings

- The live repo does NOT carry the seed's claimed Fix-A edit: step 6 on disk is the original `"urls": []` template and `git diff` is clean for `.claude/skills/dev-index-urls/`. The seed's "Notes For The Fixer" reconciliation instruction is stale against this checkout; the full fix is pending here, and the described edit most plausibly happened in a deployed project copy of the framework.
- The runner already halts loudly on credit shortfall, rate limits, partial rejects, and count mismatches — the empty-list guard extends an established integrity posture.
- `MonkeyIndexerHaltCode` is already the shared runner/result halt taxonomy, not a pure REST-client error contract: `HEALTH_PREFLIGHT_FAILED` and `PARTIAL_REJECT` sit in the union but are assigned only by runner halt helpers; every client-side `throw new MonkeyIndexerHalt(...)` uses `SERVER_ERROR` or the `haltCodeFor` HTTP mappings. This fact settled the halt-code placement question.
- `whole-skill-default.md` (Direct Mode) displays the same `"urls": []` template shape, though its step 2 validates non-emptiness first.
- The Host Guard note in `index-from-sitemap.md` states the runner "accepts already-authorized URL lists and does no sitemap host validation" — Fix B would invert this documented boundary.
- `package.json` provides `test:index-urls-runner` as the dedicated script for the runner test file.

## Decision

Judge synthesis: the two consultants converged on every operator-locked decision and on the implementation shape; the single genuine fork — where the new halt code lives — was resolved on live-code evidence during the rebuttal rounds. Codex showed the shared union already carries runner-only members, defeating Claude's contract-purity objection; Claude verified the claim against the live surfaces and conceded, adopting Codex's placement and name. Every other consultant-level sharpening was mutually endorsed. No open fork remains; nothing requires a user choice.

Settled decision set (operator-locked items first, consultant-settled items after):

- Fix ownership: Fix A — the subroutine populates `urls`; the runner stays a dumb submitter and the Host Guard boundary is unchanged.
- Gate surface: both — deterministic runner halt on empty `urls` plus a prose assertion in the subroutine's exit step.
- Gate strictness: exact equality — `DONE` only when submitted count equals extracted `<loc>` count; any shortfall on an `accepted` result halts. Safe against false halts: every legitimate shortfall path (credits, rate limit, partial reject, integrity mismatch) already returns `halted` and is caught first.
- Halt breadth: the empty-`urls` runner halt applies to every request regardless of `mode`.
- Direct-mode template: in scope; `whole-skill-default.md` is fixed in the same pass.
- `mode` semantics: retained as pure provenance metadata, documented as such in `SKILL.md`.
- Deployed project copy: out of scope; divergence recorded under Doc/Code Tensions.
- Verification bar: mock-backed runner tests plus `bun run hooks:typecheck`; no live indexer call.
- Halt-code placement and name: `"EMPTY_URL_LIST"` added to the shared `MonkeyIndexerHaltCode` union in `monkey-indexer-rest.ts`, matching the union's existing role as the shared halt taxonomy and reusing `RunnerHalt`/`haltFrom` unchanged. Not `INVALID_INPUT` (the documented HTTP 422 mapping — overloading it would make log triage ambiguous between "server rejected the payload" and "caller sent nothing") and not a runner-local widening (more type churn for a purity the union never had).
- Check position: the empty check is the first statement of `runIndexUrls`, before `createMonkeyIndexerRestClient()` and all preflights — deterministic, network-free, independent of secrets and API health.
- Template wording: step 6 (and `whole-skill-default.md` step 3) instructs writing the actual validated entries; the JSON block shows a populated shape, never a copyable empty stub. The root cause was template literalism; the fix makes the literal reading the correct one.

## Detailed Checklist

- [ ] Halt code (`monkey-indexer-rest.ts`)
  - [ ] Add `"EMPTY_URL_LIST"` to the `MonkeyIndexerHaltCode` union; no other change to the client.
- [ ] Runner gate (`run-index-urls.ts`)
  - [ ] Add an empty-list halt constructor following the existing `*Halt` helper pattern (`insufficientCreditsHalt`, `rateLimitHalt`, etc.).
  - [ ] First statement of `runIndexUrls`: `request.urls.length === 0` → return `halted(emptyContract(request, 0), <emptyListHalt>)` with code `EMPTY_URL_LIST`, before `createMonkeyIndexerRestClient()`.
  - [ ] Preserve the one-line stdout JSON contract and `main()` exit behavior (halted → exit 1).
- [ ] Subroutine fix (`index-from-sitemap.md`)
  - [ ] Step 6: template imperatively writes every validated `<loc>` entry from step 4 into `urls` (keep `mode: "sitemap"`); JSON block shows a populated shape, not an empty stub.
  - [ ] Step 10: HALT when `status` is `halted`; HALT when submitted count != extracted `<loc>` count; otherwise `DONE`.
  - [ ] Validation Checklist: add "Request `urls` carried every validated `<loc>` entry" and "Submitted count equaled extracted count" items.
- [ ] Direct-mode subroutine (`whole-skill-default.md`)
  - [ ] Step 3 template models a populated `urls` list, not `[]`.
  - [ ] Checklist wording proves the request carried the supplied list.
- [ ] Skill doc (`SKILL.md`)
  - [ ] Runner Contract section: `mode` documented as provenance-only (the runner never fetches or expands sitemaps); `EMPTY_URL_LIST` halt documented alongside the existing halt behaviors.
- [ ] Tests (`scripts/test/index-urls-runner.test.ts`)
  - [ ] Empty `urls` in `direct` mode → `status: "halted"`, `halt.code: "EMPTY_URL_LIST"`, zero Monkey Indexer fetches of any kind recorded by the mock.
  - [ ] Empty `urls` in `sitemap` mode → same assertions.
  - [ ] Existing happy-path, preflight halt, rate-limit, partial-reject, retry, and stdout-contract tests still pass unchanged.
- [ ] Verification
  - [ ] `bun run test:index-urls-runner` green.
  - [ ] `bun run hooks:typecheck` clean.
  - [ ] Repo-wide grep confirms no other file embeds the `"urls": []` request template before closing.
- [ ] Preservation constraints
  - [ ] Host Guard stays in the subroutine; runner performs no sitemap fetch or host validation.
  - [ ] Runner contract shape (fields, one-line stdout JSON) unchanged apart from the new halt code value.
  - [ ] `monkey-indexer-rest.ts` unchanged beyond the single union member; no REST request/parsing behavior change.
  - [ ] Never write or log the resolved `MONKEY_INDEXER_API_KEY`; logs carry only secret refs.

## Acceptance Criteria

- A run of `phases/index-from-sitemap` over a non-empty sitemap produces a request whose `urls` carries every validated `<loc>` entry, and the phase returns `DONE` only when the runner reports submitted count equal to the extracted count.
- Any runner invocation with empty `urls` returns `status: "halted"` with `halt.code: "EMPTY_URL_LIST"` (exit 1) in both modes, before any network request; a zero-URL submission can no longer surface as `accepted`/`DONE`.
- `whole-skill-default.md` and `index-from-sitemap.md` templates both model populated `urls`.
- `SKILL.md` states that `mode` is provenance-only and documents the `EMPTY_URL_LIST` halt.
- New and existing runner tests pass via `bun run test:index-urls-runner`; `bun run hooks:typecheck` is clean.
- A repo-wide grep finds no remaining `"urls": []` request template.

## Done Means

Running the `url-indexing` phase against a healthy sitemap dispatches every validated URL to Monkey Indexer, and an empty dispatch is a visible failure.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`
- `package.json`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- Seed "Notes For The Fixer" claims the Fix-A step-6 edit is currently on disk; the live `index-from-sitemap.md` step 6 carries the original `"urls": []` template and git is clean — the claimed edit is absent from this checkout (diverged). The seed's reconciliation framing ("keep Fix A and re-add the checklist assertion") does not match this repo's state; the fix is fully pending here.
- Seed says the Validation Checklist revert "did go through" — confirmed: the checklist on disk has no urls-non-empty assertion (confirmed).
- Subroutine Purpose ("submit the validated list") vs step 6 template (`urls: []`) — the core contract violation this issue exists to fix (confirmed).
- Claude's independent position asserted `MonkeyIndexerHaltCode` describes only what the REST client can produce; the live union already carries runner-only members (`HEALTH_PREFLIGHT_FAILED`, `PARTIAL_REJECT`), so the union is the shared halt taxonomy (resolved during the rebuttal rounds; drove the halt-code placement decision).

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/url-index-sitemap.md`; planning grill pass requested by operator in the same invocation.
- 2026-07-02: Planning grill round 1 complete — operator locked Fix A, runner+prose gate, exact-equality assertion, mode-agnostic empty-urls halt, direct-mode template in scope, provenance-only `mode`, deployed copy out of scope, tests+typecheck verification.
- 2026-07-02: Both independent consultant positions and rebuttal addendums complete; operator-requested second rebuttal round resolved the halt-code placement fork to the shared union (`EMPTY_URL_LIST`).
- 2026-07-02: Planning synthesis — brief rewritten as the settled decision plan; no open forks; awaiting operator approval to advance to implementation planning.
