# Planning Brief

Seed: `issues/open/url-index-sitemap.md`
Issue root: `issues/open/url-index-sitemap/`

## User Intent Snapshot

- Requested change: Make the `phases/index-from-sitemap` terminal-indexing subroutine actually submit the extracted, host-validated sitemap URLs to Monkey Indexer, and make a zero-URL submission over a non-empty sitemap fail the phase instead of returning `DONE`.
- Outcome sought: "Phase complete" for the `url-indexing` blueprint phase means URLs were really dispatched to the indexer, verifiably, for every blueprint that uses the shared subroutine.
- Why this matters now: A live launched site (`longisland-officecleaning.com`, 164 URLs) silently went unindexed; the defect is a guaranteed no-op on every run of every blueprint that reaches this phase.
- Constraints and exclusions: Fix lives in shared framework surfaces (`.claude/skills/dev-index-urls/`), not in any one project. Operator locked Fix A during the planning grill: the subroutine populates `urls` with the validated list and the runner stays a dumb submitter; the runner additionally gains a deterministic empty-`urls` halt applying to every request mode.
- Decision trigger: The Fix A/B fork, gate placement, gate strictness, direct-mode template scope, `mode` semantics, deployed-copy scope, and verification bar were all settled by operator answers in the planning grill (2026-07-02); consultants plan within those locked decisions.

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
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` — `runIndexUrls`, `batchesFor`, `IndexMode`, and the runner contract, to the extent the chosen fix touches the runner.
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` — regression coverage for any runner-behavior change.
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md` — in scope (operator-locked): its step-3 template displays the same `"urls": []` trap shape; fix the template and checklist so no subroutine in this skill models an empty submission.
- `.claude/skills/dev-index-urls/SKILL.md` — document that `mode` is pure provenance metadata (the runner never resolves sitemaps) and reflect the new empty-`urls` halt in the runner contract description.

## Non-Goals

- No Fix B: the runner does not fetch, expand, or host-validate sitemaps; the Host Guard stays in the subroutine as documented.
- No change to Monkey Indexer REST client behavior (`libraries/monkey-indexer-rest.ts`) beyond what the empty-`urls` halt strictly requires (e.g. a halt-code addition if the code lives in the shared type).
- No removal or behavioral branching of the `mode` field: it remains provenance metadata echoed into the contract.
- No reconciliation of deployed project copies of the framework (the longisland-officecleaning workspace copy carries a half-applied edit; it picks up the fix through the normal framework-update path). No per-project repair of already-run workspaces.
- No live Monkey Indexer submission as part of acceptance; the live path was already proven by the manual 164-URL re-run.
- No new blueprint phases or new skills.

## Deliverables

- Fix A in `index-from-sitemap.md`: step 6 template carries every validated `<loc>` entry in `urls`; step 10 gains the exact-equality assertion (`submitted count == extracted <loc> count`) before `DONE`.
- Runner empty-`urls` halt in `run-index-urls.ts`: any request with `urls.length === 0` returns `status: "halted"` with a dedicated halt code, in every mode.
- `whole-skill-default.md` step-3 template no longer models an empty list; its checklist reflects a populated request.
- `SKILL.md` runner-contract prose documents `mode` as provenance-only and the empty-`urls` halt.
- Updated Validation Checklist entries in both subroutine files reflecting the gate.
- New runner test cases in `scripts/test/index-urls-runner.test.ts` covering the empty-`urls` halt (both modes) and the unchanged happy path.

## Inputs Reviewed

- Seed report `issues/open/url-index-sitemap.md`.
- Live surfaces: `index-from-sitemap.md`, `whole-skill-default.md`, `SKILL.md`, `run-index-urls.ts`.
- Grounding: `.claude/docs/reference-index.md` (partial: Skills section), `issues/config.yaml`.

## Findings

- The live repo does NOT carry the seed's claimed Fix-A edit: step 6 on disk is the original `"urls": []` template and `git diff` is clean for `.claude/skills/dev-index-urls/`. The seed's "Notes For The Fixer" reconciliation instruction is stale against this checkout; the full fix is pending here, and the described edit most plausibly happened in a deployed project copy of the framework.
- The runner already halts loudly on credit shortfall, rate limits, partial rejects, and count mismatches — it has a strong integrity posture that an empty-list guard would fit naturally.
- `whole-skill-default.md` (Direct Mode) displays the same `"urls": []` template shape, though its step 2 validates non-emptiness first.
- The Host Guard note in `index-from-sitemap.md` states the runner "accepts already-authorized URL lists and does no sitemap host validation" — Fix B would invert this documented boundary.

## Decision Framing

All planning forks were resolved by operator answers during the planning grill (2026-07-02):

- Fix ownership: Fix A — the subroutine populates `urls`; the runner stays a dumb submitter and the Host Guard boundary is unchanged.
- Gate surface: both — deterministic runner halt on empty `urls` plus a prose assertion in the subroutine's exit step.
- Gate strictness: exact equality — `DONE` only when submitted count equals extracted `<loc>` count; any shortfall on an `accepted` result halts.
- Halt breadth: the empty-`urls` runner halt applies to every request regardless of `mode`.
- Direct-mode template: in scope; `whole-skill-default.md` is fixed in the same pass.
- `mode` semantics: retained as pure provenance metadata, documented as such in `SKILL.md`.
- Deployed project copy: out of scope; divergence recorded under Doc/Code Tensions.
- Verification bar: mock-backed runner tests plus `bun run hooks:typecheck`; no live indexer call.

Remaining consultant-level questions (not user forks): where the new halt code constant lives (`MonkeyIndexerHaltCode` union in `monkey-indexer-rest.ts` vs a runner-local shape), the halt code's name, and where in `runIndexUrls` the empty check short-circuits (before client creation vs after preflights).

## Detailed Checklist

- [ ] Subroutine fix (`index-from-sitemap.md`)
  - [ ] Step 6: template writes every validated `<loc>` entry from step 4 into `urls` (keep `mode: "sitemap"`).
  - [ ] Step 10: HALT when `status` is `halted`; HALT when submitted count != extracted `<loc>` count; otherwise `DONE`.
  - [ ] Validation Checklist: add "Request `urls` carried every validated `<loc>` entry" and "Submitted count equaled extracted count" items.
- [ ] Runner gate (`run-index-urls.ts`)
  - [ ] `runIndexUrls` returns `status: "halted"` with a dedicated halt code when `request.urls.length === 0`, before any network submission, in both modes.
  - [ ] Decide halt-code placement (shared union vs runner-local) consistent with the existing halt taxonomy.
- [ ] Direct-mode subroutine (`whole-skill-default.md`)
  - [ ] Step 3 template models a populated `urls` list, not `[]`.
  - [ ] Checklist reflects the populated request.
- [ ] Skill doc (`SKILL.md`)
  - [ ] Runner Contract section: `mode` documented as provenance-only; empty-`urls` halt documented.
- [ ] Tests (`scripts/test/index-urls-runner.test.ts`)
  - [ ] Empty `urls` halts in `direct` mode.
  - [ ] Empty `urls` halts in `sitemap` mode.
  - [ ] Existing happy-path and halt-path tests still pass unchanged.
- [ ] Verification
  - [ ] `bun run hooks:typecheck` clean.
  - [ ] Runner test suite green.
- [ ] Preservation constraints
  - [ ] Host Guard stays in the subroutine; runner performs no sitemap fetch or host validation.
  - [ ] Runner contract shape (fields, one-line stdout JSON) unchanged apart from the new halt code value.
  - [ ] No changes to `monkey-indexer-rest.ts` beyond a halt-code addition if that placement is chosen.

## Acceptance Criteria

- A run of `phases/index-from-sitemap` over a non-empty sitemap produces a request whose `urls` carries every validated `<loc>` entry, and the phase returns `DONE` only when the runner reports submitted count equal to the extracted count.
- Any runner invocation with empty `urls` returns `status: "halted"` (exit 1) in both modes; a zero-URL submission can no longer surface as `accepted`/`DONE`.
- `whole-skill-default.md` and `index-from-sitemap.md` templates both model populated `urls`.
- `SKILL.md` states that `mode` is provenance-only.
- New and existing runner tests pass; `bun run hooks:typecheck` is clean.

## Done Means

Running the `url-indexing` phase against a healthy sitemap dispatches every validated URL to Monkey Indexer, and an empty dispatch is a visible failure.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `.claude/skills/dev-index-urls/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-index-urls/scripts/run-index-urls.ts`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- Seed "Notes For The Fixer" claims the Fix-A step-6 edit is currently on disk; the live `index-from-sitemap.md` step 6 carries the original `"urls": []` template and git is clean — the claimed edit is absent from this checkout (diverged). The seed's reconciliation framing ("keep Fix A and re-add the checklist assertion") does not match this repo's state; the fix is fully pending here.
- Seed says the Validation Checklist revert "did go through" — confirmed: the checklist on disk has no urls-non-empty assertion (confirmed).
- Subroutine Purpose ("submit the validated list") vs step 6 template (`urls: []`) — the core contract violation this issue exists to fix (confirmed).

## Addendum Log

- 2026-07-02: Issue imported from seed `issues/open/url-index-sitemap.md`; planning grill pass requested by operator in the same invocation.
- 2026-07-02: Planning grill round 1 complete — operator locked Fix A, runner+prose gate, exact-equality assertion, mode-agnostic empty-urls halt, direct-mode template in scope, provenance-only `mode`, deployed copy out of scope, tests+typecheck verification.
