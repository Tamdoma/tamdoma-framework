# Implementation report: menu-photo-release

Serial-solo run (plan wave 1, one unit): A implemented the leaf alone, no workers.

## Commits

- `873d42e88a` (rebased `59ce27591c`) `test(menu-photo-release): criterion proofs red-first` — new `test/menu-photo-release.test.ts`; `renderer-pair-release.test.ts` `cwd: SKILL_DIR` on `hash-object` and `runBundle` spawns; `package-menu.test.ts` `"Menu"` arg; `package-freeze.test.ts` pin/upgrade resolver case + spawn cwd. `Test-Change:` trailers on all three changed files.
- `7cddfa8b55` `feat(menu-photo-release): freeze renderer 1.13.1 …` (landed as `7b4271df98`, reworded only to add the `Test-Change:` trailer on the expectations fixture) — `packageMenuHtml(nav, menuLabel)` renders `esc(menuLabel)`; both callers pass `loaded.chrome?.menu_label ?? "Menu"`; three `.menu-icon` rules deleted; `:where(section[data-section][style])` cover/center/`clamp(1.5rem, 4vw, 3rem)` padding default added before the package stylesheet; `RENDERER_VERSION = "1.13.1"`; `freeze-renderer.ts` produced `renderers/1.13.1/` + `renderer-expectations/1.13.1.json`; `SKILL.md` version line; `site-design.md` hooks note.
- `fcea18c252` `chore(menu-photo-release): re-capture chain audit evidence at renderer 1.13.1` (landed as `165173203`, reworded only to add the `Test-Change:` trailer on the audit-evidence manifest) — `bun run chain-evidence:capture` rewrote the manifest (version + evidence keys); recorded evidence bytes unchanged. Same mechanism sibling leaf `5b774ce820` used at 1.13.0.

## Refresh

- Rebased `873d42e88a` onto `origin/main` `ff57722f3b` (was 10 behind). Prior base `06df22700d`, new head `59ce27591c` pre-product.

## Proof results (on committed head `7b4271df98` unless noted)

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1, 2, 3 browser legs | `bun test …/menu-photo-release.test.ts …/package-menu.test.ts …/package-freeze.test.ts` | worktree = `7b4271df98` content | 9 pass / 0 fail. `check criterion-1-3-browser: 0 …/check-criterion-1-3-browser-1793268017064-59564.log` (wall ~2 s) |
| 4 | `cd .claude/skills/dev-render-satellite/test && bun test site-package-render.test.ts package-freeze.test.ts renderer-pair-release.test.ts render-pinned-runtime.test.ts` | `7b4271df98` | 22 pass / 0 fail (incl. pinned-runtime after the 1.4.3 append below). `check criterion-4-release-check: 0 …/check-criterion-4-release-check-1793268077883-79623.log` |
| 3 expectations | `./node_modules/.bin/bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | `7b4271df98` | all PASS: every `renderers/<v>` reproduces under pinned Bun 1.4.3, `current source reproduces frozen 1.13.1`, both scenarios. `check renderer-expectations: 0 …/check-renderer-expectations-1793268067907-75856.log` (wall ~7.5 min) |
| checks | `akrogon verify` | `165173203` (same tree as final `fcea18c252`) | `verify leaf 165173203…: green` (first run red only on `CHAIN_EVIDENCE_STALE` renderer 1.13.0≠1.13.1, fixed by the re-capture commit). |

Mid-pass fix: `render-pinned-runtime.test.ts` red on the first criterion-4 run because the freeze's fresh `runtimes.json` carried only `1.4.4`; the pinned-binary `record-expectations` run reproduced the bundle and appended `1.4.3` (the mechanism that produced earlier versions' `["1.4.4","1.4.3"]`), reran green.

## Notes for review

- `site-1` `menu_label` in the fixture is `"Menu"`; the criterion-1 leg relabels the temp copy to `"Browse & book"` — the committed fixture is untouched.
- The `:where()` selector's zero specificity is what lets `section { padding: 0 }` (specificity 0,0,1) override the default; planning demo measured `0px` vs `24px` under the plain `section[data-section][style]` variant (`check-override-where-demo` log).
- `menu-photo-release.test.ts` `buildSite` spawns `render.js` with `cwd: SKILL_DIR` and `afterAll` chdirs to `REPO` before deleting roots — cannot reintroduce #494 in either direction.
- Known limitation carried from design: menu-label variety (#475), alt text, frozen-version retention — excluded, not proven here.
- No `.env`, grants, produces, or paid runs involved. `Missing:` env lines: none.
