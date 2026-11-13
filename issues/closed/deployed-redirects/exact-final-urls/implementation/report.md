# Implementation report: exact-final-urls

Base `b0af639281` (origin/main, fetch clean, branch up to date — no rebase movement). Committed head `549e6bec40`. Worker commits landed by cherry-pick; all worker worktrees removed.

## Changes (branch order)

- `a89d2783fe` (plan pass) — red criterion tests T1–T5 + fixture adaptations; `Test-Change` trailer carried.
- `34ee20e57a` — U1 `emit-map.ts`: `sourceVariants(source, entry, routes)` drops the row's same-site target form (never for `external`) and the twin form that is a static route; `renderRedirects(map, routes = new Set())`; `emitRedirects(approved, out, pagesRoot)` via `collectAstroRoutes`; CLI requires `--pages-root` (D2 emit copy, D5).
- `4b339f2605` — U2 `propose-map.ts` + `review-and-freeze.ts`: `live-route` only on `routes.has(source)`; unresolved sources whose slash twin is a static route collected into `slash_twins`; `buildProposedMap` validates the schema-pure proposal then returns it with `slash_twins`; both CLIs strip the field before `writeJsonAtomic`/`freezeRedirectMap` and print it in the result line (D4).
- `55c13ec166` — U3 `verify-redirect-continuity.ts`: `builtTargets` → `{ exactUrls, terminalFiles }`; `expectedForms(source, entry, exactUrls)` (verify's own copy, no emitter import); `buildApprovedContext` and `validateRedirectEntry` consume it; live-route and internal target checks require `exactUrls ∪ terminalFiles` with `; use <exact>` suggestions; shadowing loop refuses `rule.source ∈ exactUrls` (D1, D2 verify copy, D3, D7).
- `37768b7167` — U4 docs: `extension.yaml` emission inputs gain `pages_root`; `emit-map.md` declares it required; `propose-map.md`, `extension.md`, `SKILL.md`, `redirect-continuity.md` updated to the exact-final-URL behavior (D6 + doc truth).
- `549e6bec4` — U4 hook-test lists: `pretool-skill.test.ts` emitHandoff + `validate-handoff-schema.test.ts` emit step/`KNOWN_REQUIRED_OPTIONAL_CONFLICTS` carry `pages_root`; `Test-Change` trailers carried.

## Worker wave evidence

- U1 `1c6b8ef394` → cherry-picked `34ee20e57a`: `check u1-tsc: 0`, `check u1-fixtures: 1` with only cross-unit reds (verify/propose pending) — cited by the worker.
- U2 `82a921ec55` → cherry-picked `4b339f2605`: `check u2-tsc: 0`, `check u2-fixtures: 1` (T5 pass, chain test pass).
- U3 `f7ee9744d3` → cherry-picked `55c13ec166`: `check u3-tsc: 0`, `check u3-fixtures: 1` (T1/T2 pass, T3/T4 emit-side asserts red pending U1, T5 pending U2).
- Lane after each pick: `check wave1-after-u1: 1` (emit asserts green, verify+propose reds), `check wave1-after-u2: 1` (T5 green), `check wave1-complete: 0` — 52/52.

## Criterion proof (done-criteria)

Command `bun run test:redirect-continuity` (tsc + fixtures), final run `check criteria-final: 0`, log `implementation/check-criteria-final-1794524718822-3069086.log`, head `549e6bec40`, 52 passed 0 failed. Criteria: C1 T1 "live-route sources must be exact final URLs derived from dist"; C2 T2 "redirect and merged targets must be exact final URLs or terminal files"; C3 T3 "emitted rule sources never shadow built pages; twin forms that are routes are skipped"; C4 T4 "emit and verify agree on hand-written _redirects lines"; C5 T5 "proposal marks live-route only on exact routes and lists slash twins". All planned-red at `check plan-red: 1` (plan.md), all green on head.

## Checks

- `akrogon verify` on `549e6bec40`: `verify leaf …: green`; configured `checks` (`cheap: bun run framework:verify:cheap`) green on fresh checkout; receipt `/home/ivan/.akrogon/verify-passes/6b813997-02ba-46d0-a283-11059a83d276` (wall time ~11 min; also ran setup + `check-setup`/`check-cheap` logs in `implementation/`).
- U4 targeted: `bun test` on `pretool-skill.test.ts` + `validate-handoff-schema.test.ts` — `check u4-hook-tests3: 0`, 341 pass (after adding `pages_root` to the emit step's inputs; the two pre-fix reds were `Missing required input: pages_root`, caused by the leaf's own `emit-map.md` change and repaired by supplying the input, not an existing-expectation change).
- One earlier run `check u4-hook-tests: 1` was a CLI-usage miss (`bun test <path>` needs `./` prefix), rerun as `u4-hook-tests2`/`3`.

## Grants, env, counts

`env_names: []`, no `Missing:` lines, `grants: []` — no paid, live or credential launches; no count lines; no `.env` touched.

## Known limitations / unverified criteria

- Emit's twin skip reads `src/pages`; a `prerender = false` route produces no dist page, so verify demands the skipped form and blocks with `Missing emitted rule` — deliberate per plan D10; the agent rewrites the source.
- Shadowing refusal covers built pages only (design); a rule source equal to a terminal file (e.g. a PDF path also in dist) is not refused — recorded in plan D3.
- U3's T3/T4 verify-side asserts were unreachable in the worker's own worktree (emit asserts failed first); they pass on the lane head (52/52).
- No unverified done-criteria.

## Tests run

`bun run test:redirect-continuity` ×3 wave picks + final `criteria-final` — all on the report's heads, final 52/52; hook test files direct (341 pass); `akrogon verify` green.
