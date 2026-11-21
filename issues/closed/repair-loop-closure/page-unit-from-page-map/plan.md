# Plan: page-unit-from-page-map

Slot A plan.synthesis, 2026-11-20. Leaf folder: `issues/open/repair-loop-closure/page-unit-from-page-map/`. Worktree: `/home/ivan/.akrogon/worktrees/framework/page-unit-from-page-map` (clean at `4e5832fe2c`).

## Scope

Agent-applied prose edits to six test-verify subroutine files. The derivation becomes a `.page-map.json` join: finding route -> page-map entry (compared without trailing slash or `.html`) -> the entry's one `src/pages/` source -> the assembly manifest unit whose `path` equals it. No script, no new test (lock Not in scope); `hooks:verify` is the existing gate.

## Grounding

- `grounding.index`: not configured in `akrogon.yaml`; gap recorded, no index file exists to read. Grounding taken from `design.md`, the live files below and `learnings/LESSONS.md`.
- No `Open for the plan:` lines in the design.
- No grants, no credentials (`env_names: []`); `akrogon status` needs no check.
- Lesson note (no new lesson): this leaf's diff is prose-only; derivation behavior proof stays with the browser-gate-cost re-record leaf.

## Read-first paths

- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — "Page-unit derivation" paragraph (the rewrite target).
- `.claude/skills/test-verify/subroutines/verify/{image-coverage,nav-render-coverage,meta-content-coverage,text-contrast-measurement}.md` — the one pointer sentence each (lines 72, 64, 126, 67).
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — `dev-assemble-batch` bullet (line 144); only that line changes.
- `.claude/skills/dev-build-astro/kit/page-map.schema.json` — entry shape `{route, unit_id, data_file, template, sources[]}`.
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` — `pageSources`, `routeKey`, `sameOwner`; `sources` rows carry `src/pages/` and `src/data/` paths.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `checkFinding` (line ~116): requires only nonempty `unit_id`/`kind`/`path`; `UnmappableFinding` at line ~168. Confirms only the agent's derivation picks the unit.
- `.claude/hooks/tests/page-map-bindings.test.ts` — live shape examples, incl. finalize-bound status page rows.
- `issues/chart/repair-loop-closure/forks/leaf-split.md` — readiness proof: 126 tests pass on main over the close/repair-lane/emit/finished-site-review files.

## Decisions

- D1 — Rewrite the "Page-unit derivation" paragraph in `render-coverage.md` as: keep the manifest/`batch_assignments` resolution sentences; replace slug matching with the page-map lookup, compared without a trailing slash or `.html`; the entry's one `src/pages/` source equals the manifest unit's `path` and that unit owns the page; the map's `unit_id` names the template member and is not matched; several flagged routes of one unit merge into one repair entry whose `items` name each route; keep the `spec_path` fallback sentence verbatim (recorded-only surface per design); state that a route with no `src/pages/` source matching a manifest unit `path` has no repair unit, naming finalize status pages `/404`, `/thank-you`, `/form-error`.
- D2 — `finished-site-review.md` line 144 becomes one line pointing at the derivation plus `producer_output_dir`; no other hunk in that file.
- D3 — The four other pointers drop their `(slug from ...)` parenthetical; the sentence otherwise stands.
- D4 — Serial-solo: the only wave holds one unit, so A implements the plan itself with no workers.
- D5 — No new test file. Proofs are the two mechanical checks below plus `bun run hooks:verify`; the lock's "reviewing seat reads the diff" stays the criterion proof.

## Needed interfaces

- `.page-map.json` row: `{route, unit_id|null, data_file|null, template|null, sources[]}`; `sources` filtered to `src/pages/` is the join key (writer `pageSources`).
- Assembly manifest unit: `unit_id`, `path` (`src/pages/*.astro` or `src/pages/[...x].astro`), optional `spec_path`, `output_dir` at manifest level.
- `checkFinding` contract: nonempty `unit_id`, `kind`, `path`; `items` nonempty on fail/disposition; unmappable throws `UNMAPPABLE_FINDING` and emit writes no file.

## Checklist (wave 1, unit U1 — serial-solo)

- [ ] `render-coverage.md` — derivation paragraph rewritten per D1.
- [ ] `image-coverage.md` — drop `(slug from the cited page or built file)`.
- [ ] `nav-render-coverage.md` — drop `(slug from the cited built file)`.
- [ ] `meta-content-coverage.md` — drop `(slug from the finding's route)` (line 126).
- [ ] `text-contrast-measurement.md` — drop `(slug from the finding's route)` (line 67).
- [ ] `finished-site-review.md` — `dev-assemble-batch` bullet repointed per D2; `design-compose-batch`/`write-batch` bullets and the finalize-ownership paragraph unchanged.

Affected agent docs: the six files above (each is its own checklist line). Affected human docs: none — the changed lines are agent-facing subroutine text; no human-readable doc restates the slug rule (`grep -rln "match the slug" .claude/skills/test-verify/` returns exactly these six files).

## Verification

| criterion | observation (boundary / before→after / failure caught / command) | size | rerun trigger |
|---|---|---|---|
| 1 derivation text | File content of the derivation paragraph. Before: slug-match rule. After: page-map join naming `.page-map.json`, `src/pages/` source equals unit `path`, `unit_id` not matched, one repair entry per unit, status-page clause; no `match the slug`. Catches a surviving slug rule or a missing lock clause. Locked proof: reviewing seat reads the diff; mechanical stand-in `c1-derivation` below | seconds | any edit to the paragraph |
| 2 pointer lines | File content of the five files. Before: `(slug from ...)` present; FSR restates the rule. After: no `slug from`, each file still names the derivation, FSR changed on exactly one line (±1), no `capture_id`/`reused`/`prior_review`. Catches a leftover slug phrase, a dropped pointer or a #793 bleed-in. Locked proof: reviewing seat reads the diff; mechanical stand-in `c2-pointers` + the diff-shape check below | seconds | any edit to the five files |
| 3 hooks tests | Whole hook suite on the unchanged recording. Before=after: green. Catches a prose edit breaking `context-delivery` byte measurements or a recording replay. `bun run hooks:verify` | ~10 min | before implement end |
| #777 Done when | Live gate-agent outcome (exact unit id + `path`, both routes in one entry A,B). Unproven here by brief; owned by browser-gate-cost re-record leaf (`fixtures/finished-site-review/recordings/`). Rerun trigger for that leaf: new `capture.ts` two-route fixture + recording | paid run (other leaf) | re-record leaf |

## Condition trace (design decisions vs criteria)

- C1 clause "entry's one `src/pages/` source" — D1 can violate it by keeping stem/filename matching; mechanical check requires the `src/pages/` phrase and bans `match the slug` in the paragraph. A count over map rows would prove nothing; the paragraph is agent-read prose, no runtime path exists to case-break it (join stays agent-applied per lock; design records the no-`src/pages/` miss stays `UNMAPPABLE_FINDING`).
- C1 clause "several routes one entry" — the merge lives in the agent's emitted findings, not in `checkFinding` (nonempty `unit_id` only). No mechanical case exists in this leaf; re-record leaf observes it.
- C2 condition "`finished-site-review.md` changes only in its `dev-assemble-batch` mapping line" — D2 can violate it by drifting into `design-compose-batch`/`write-batch` bullets; mechanical check: `git diff` on the file shows exactly one added and one removed line.
- C2 condition "none of #793's hunks" — `finished-site-review.md` must not gain `capture_id`, `reused`, `prior_review`; grep check covers all three tokens.
- Status-page clause — D1's "no `src/pages/` source matching a manifest unit `path`" is what leaves `/404`, `/thank-you`, `/form-error` unitless; check requires the clause text. (Design noted: a finalize duplicate row can share the route; the clause still holds because no manifest unit owns `src/pages/404.astro`-style finalize sources.)

## Planned criterion checks (run at plan, shown red on the old text)

- `c1-derivation` — extract the paragraph with awk, require `.page-map`/`src/pages/`/`trailing slash`/`unit_id`-negation/`one repair entry`/`form-error`, forbid `match the slug`. Baseline: **exit 1** (old slug rule present). Log `check-c1-derivation-1795204477516-2099879.log`.
- `c2-pointers` — forbid `slug from` in the five files, require `page-unit derivation` in each, forbid `capture_id|reused|prior_review` in `finished-site-review.md`. Baseline: **exit 1** (five files still carry `slug from`). Log `check-c2-pointers-1795204480088-2100394.log`.
- Diff-shape check (at implement end): `git diff --numstat -- finished-site-review.md` shows `1 1`, and `git diff --name-only` lists exactly the six files.
- `c3-hooks-verify-base` — `bun run hooks:verify`. Baseline: **exit 0** after `bun install --frozen-lockfile --backend=copyfile` (worktree node_modules was empty; first attempt died on `MODULE_NOT_FOUND` inside `test:image-prop-wiring`). Log `check-c3-hooks-verify-base-1795204630325-2106906.log`. A rerun of this check is the implement-end proof; a red at implement end goes through the leaf's red-check rule.

## Notes for review

- Brief criterion 1 keeps "finalize status pages keep having no batch unit"; the mechanism is that no manifest unit owns their `src/pages/` source (finalize writes them after batches), not that the page map lacks rows.
- Criterion 3's behavioral half is deliberately unproven here per brief; the plan names the owning leaf and its fixture change rather than adding proof machinery (none needed: proofs run existing commands).

## Implementation notes

- 2026-11-20, slot B repair F1: brief criterion 1 and design D1 require a finding's URL route for the page-map lookup. Project an HTML citation relative to the dist root to that route before matching, including the homepage's `index.html` → `/`.
