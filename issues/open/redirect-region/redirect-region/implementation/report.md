# Implementation report: redirect-region (#675)

Mode: `subagents`, wave 1 with 2 units (U1 emit, U2 verifier). Base `5dd899868d` (rebased onto `origin/main` at pass start; main moved `9ed11cb185` → `5dd899868d`, rebase clean, one replayed test commit). Committed head `522589192`. No credentials on `Missing:` lines; no grants in `readiness.yaml`, no paid or live operation, no grant count lines owed. Worker model launches are harness-internal (no grant bound applies); no live operations ran.

## Refresh record

- Start of pass: fetched `origin/main` (`5dd899868d`), rebased `redirect-region` cleanly; prior base `9ed11cb185`, new base `5dd899868d`, prior head `1282842b5`, new head `29982b2724`.
- End of pass: fetched again, main unchanged, no rebase needed.

## Commits on the leaf branch (oldest first)

- `29982b2724` test: region-scoped criterion cases (A's plan-phase commit, replayed by rebase).
- `cfe6d34e18` test: rescope existing fixtures to the marked region (A, before delegation; `Test-Change` trailer).
- `60d7ec0b82` feat: emit-map region emission (cherry-pick of worker U1 `8bfce3e2f1`).
- `557ac5506a` test-verify: region-scoped verifier (cherry-pick of worker U2 `7ad4f699b9`).
- `53fe81206d` test: `scratchContinuity` auto-wrap guard fix (A; `Test-Change` trailer) — a stray-end fixture was double-wrapped; guard now checks any marker, not only a leading begin.
- `522589192` fix: `findRegionSpan` `forEach` → `for…of` for a tsc narrowing error caught by `skills:typecheck` inside `akrogon verify` (A, one-file repair).

## Worker returns (folded)

- U1 `8bfce3e2f1`: emit-map.ts (marker exports `REGION_BEGIN/END`, `findRegionSpan`, `assertNoForeignConflicts`, `mergeRegion`, atomic tmp+rename write) + emit-map.md. Reported 66 pass / 6 fail in its tree, all fails verifier-side pending U2. No limitations, no unverified criteria on its half. Cherry-picked clean.
- U2 `7ad4f699b9`: verify-redirect-continuity.ts (`parseRedirects` marker scan + region scoping, lenient foreign rules, `detectChains` first-match walk with `HOP_STATUSES`, `dynamicMatches`, static/dynamic budgets, `REGION_BEGIN/END` kept copy, `emitted_rule_count` = region count) + redirect-continuity.md. Reported 61 pass / 11 fail, all fails emit-side pending U1. Known limitation recorded there: dynamic-rule target substitution not performed. Cherry-picked clean.
- Both worktrees removed (`redirect-region-u1`, `redirect-region-u2`).

## Commands and results

- `akrogon run-check --name u1-landed-fixtures -- bun run test:redirect-continuity:fixtures` → `check u1-landed-fixtures: 1` (`implementation/check-u1-landed-fixtures-*.log`), 66/6 with only U2-side asserts red, as planned.
- `akrogon run-check --name landed-fixtures -- …` → `check landed-fixtures: 1`, 71/1 — one real defect: `scratchContinuity` auto-wrap double-wrapped the stray-end fixture.
- `akrogon run-check --name landed-fixtures-2 -- …` → `check landed-fixtures-2: 0`, **72 passed, 0 failed** on `53fe81206d`.
- `akrogon run-check --name emit-typecheck -- bun run skills:typecheck` → `check emit-typecheck: 0` after the `findRegionSpan` repair.
- `akrogon run-check --name fixtures-after-typecheck-fix -- …` → `check fixtures-after-typecheck-fix: 0`, 72/0 on `522589192`.
- `akrogon verify` on `53fe81206d` → **red**: `skills:typecheck` failed with TS2339 in `emit-map.ts` (closure narrowing on `span.end`/`span.begin`). Repair: `522589192`.
- `akrogon verify` on `522589192` → **green**: `verify leaf 522589192f01968da07e338c0e1812f071b4d81b: green`.

Wall times: each fixtures run ≈ 1–3 min; each `akrogon verify` ≈ 10 min; worker waves ≈ 9 min (U1), ≈ 10 min (U2).

## Done-criterion proofs (all on head `522589192` unless noted)

| # | Criterion | Proof | Result |
|---|-----------|-------|--------|
| 1 | Foreign lines byte-identical, region above first rule | `region emission keeps foreign lines byte-exact above the first rule` via `bun run test:redirect-continuity:fixtures` (`check fixtures-after-typecheck-fix: 0`) | PASS |
| 2 | Re-emission byte-identical | `a second emission of the same map changes no byte` | PASS |
| 3 | Missing/empty file → region only | `a missing or empty _redirects ends up holding the region only` | PASS |
| 4 | Identical foreign 301 passes, no duplicate | `a foreign line identical to a region rule stands and is no duplicate` | PASS |
| 5 | Same-source differing refuses pre-write, names both lines + `redirect-map-review`, file unchanged | `a same-source foreign rule with different content refuses emission before writing` | PASS |
| 6 | Foreign 302/200/malformed/non-canonical/foreign-only chain+dup unjudged | `foreign lines join no checks` | PASS |
| 7 | Chains/loops through a region line both directions, splat+placeholder hops, 200-rewrite non-hop | `chains and loops through a region line are reported` | PASS |
| 8 | Whole-file static>2000 / dynamic>100 fails | `the budget counts the whole file` | PASS |
| 9 | Unclosed/repeated markers refuse emitter+verifier naming `line <N>` | `unclosed and repeated region markers refuse emission and fail verification naming the line` | PASS |
| — | Marker agreement (design standing line) | `emitter and verifier region markers stay identical` | PASS |

Runner: `bun run test:redirect-continuity:fixtures` (direct `bun` invocation, exists at `AKROGON_BASE`); all 72 tests green on head including all previously-existing cases. Red-before evidence recorded in `plan.md` (check lines `redirect-region-criteria-2`, TE-1, TE-2).

## Docs

- `emit-map.md` and `redirect-continuity.md` updated by workers. No other docs needed changes (checked `dev-build-redirects/SKILL.md`, `kit/quickref.md`, `test-verify/SKILL.md`, `extension.yaml`, `post-build-gate.md`).

## Known limitations and unverified criteria

- Dynamic `_redirects` targets with `*`/`:` substitution are opaque terminals in chain walking (splat chain deeper than one hop through another dynamic rule not traced) — plan's stated limit.
- A region hand-moved below foreign rules is not relocated; the verifier checks no region position.
- Foreign non-3-field lines count as one static-budget line each (design E).
- `emitted_rule_count` now counts region rules; schema unchanged.
- One interpretation to flag for review: the static budget counts dynamic rules too (they are 3-field rules in `rules`), matching plan D5 literally; if Cloudflare treats static/dynamic counts as separate tallies, a file with >100 dynamics inflates the static count. Criterion 8's letter holds; review may split the count.
- Unverified criteria: none.

## Plan corrections

None — no proof-command corrections needed; the criterion proof commands ran as planned.
