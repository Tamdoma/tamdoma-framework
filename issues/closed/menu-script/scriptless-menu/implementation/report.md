# Implementation report: scriptless-menu

Slot A, phase implement. Base `25067ae595254ea1b3bd5c7bddaf7d204270800c` (origin/main at refresh, fetch 2026-11-14; rebase no-op — branch was 0 behind). Committed head `5448f2f3a` — includes two trailer-only empty commits (`0489d7d5e`, `5448f2f3a`) carrying `Test-Change:` citations the phase guard required for the generated manifest and the new expectations file. Delegated run (waves 1 held U1+U2, wave 2 U3+U4, wave 3 U5). Attempts: 2 — first pass died after the wave commits landed; this pass finished U5, proofs and handoff.

## Changed files and reasons

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageMenuHtml`/`packageNavLinksHtml` emit markup only; `packageNavLinksItemsHtml` emits `name="site-nav"` on every `details.site-nav-group` (D1, D3).
- `.claude/skills/dev-render-satellite/templates/styles.ts` — `PANEL_FOCUS_GUARD_RULE` + line in `packageStylesheetLines` (D2).
- `.claude/skills/_shared/libraries/site-design.ts` — exported `NAV_GROUP_NAME = "site-nav"`; `SITE_PACKAGE_HEADER` names it reserved (LR-2, LR-6).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION = "1.17.3"` (D4).
- `renderers/1.17.3/` + `test/fixtures/renderer-expectations/1.17.3.json` — `freeze-renderer.ts` output (D4).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` — re-captured by `capture-chain-evidence.ts` for renderer 1.17.3 (D5, worker U5 commit `a3dd6b2861`, cherry-picked `15edc225b8`).
- `dev-render-satellite/SKILL.md`, `kit/quickref.md`, `design-satellite-homepage/subroutines/units/site-design.md` — doc checklist D8.
- `.claude/workflow/skill-dependencies.yaml` — regenerated after `contracts:verify` flagged the `site_dist_path` produces description as stale (leaf-caused drift, commit `65bad5dc3`).
- Tests (changed with the fix per design decision 7, reason "scripts removed by #623, menu-behavior Taken"): `package-menu.test.ts`, `package-nav-groups.test.ts`, `package-freeze.test.ts`, `site-package-render.test.ts`, `run-render-sites.test.ts` (`Test-Change:` trailers on the commits), `package-scriptless-menu.test.ts` (new file, D7), `package-desktop-nav.test.ts` (criterion-9 case), `page-measure.test.ts` (`PKG_MENU` now calls `packageMenuHtml`, LR-5), `site-package-rules-context.test.ts` (criterion-8 case).
- In-branch fix: `36cec06fc3` corrected the pooled fixture script-count expectation (1.11.3 legitimately carries its menu script) and `PREVIOUS_RENDERER` resolution (indexed `length-2` → resolved to `RENDERER_VERSION` once 1.17.3 froze), with `Test-Change:` trailer citing real output.

## Grant count lines

`readiness.yaml` holds no grants, `env_names` empty, `akrogon status` shows no `Missing:`. U5's worker launch counts against the leaf's delegation by unit: 1 worker launch for unit U5 (`sa-1`), no paid or live stage reached by any leaf command (lighthouse/blepsis/exiftool are local tools).

## Refresh record

Fetch + rebase onto `origin/main` at pass start: no move (prior base = new base = `25067ae595`, prior head = new head `36cec06fc3` at refresh time; cherry-pick and fix commit landed after).

## Proof results (done-criteria)

| Criterion | Command (via run-check) | Commit | Result |
|---|---|---|---|
| 1, 2 (static) | `bun test ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` | 36cec06fc3 | `check green-package-nav-groups: 0` (check-green-package-nav-groups-1794615471648-2296599.log) |
| 2–5 (browser) | `bun test ./.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts` | 36cec06fc3 | `check green-scriptless-menu: 0`, 4 pass (check-green-scriptless-menu-1794615643921-2368826.log) |
| 1 (menu/freeze/render) | `package-menu.test.ts`, `package-freeze.test.ts`, `site-package-render.test.ts` | 36cec06fc3 | `check green-package-menu: 0`, `check green-package-freeze: 0`, `check green-site-package-render: 0` (logs -2371598, -2354591, -2373141) |
| 6 | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 15edc225b8 | `check green-run-render-sites: 0`, 21 pass, 37.2s (check-green-run-render-sites-1794616205056-2656927.log); worker c6-verify green (check-c6-verify-1794616155719-2652839.log) |
| 7 | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | 36cec06fc3 | `check green-record-expectations: 0` — all frozen versions reproduce, `current source reproduces frozen 1.17.3` (check-green-record-expectations-1794615889170-2542602.log); `git status` on renderers/expectations clean and base-diff additions-only |
| 8 | `bun test ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` | 36cec06fc3 | `check green-rules-context: 0`, 6 pass (check-green-rules-context-1794615652688-2380341.log) |
| 9 | `bun test ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` | 36cec06fc3 | `check green-package-desktop-nav: 0`, 10 pass, 27.3s (check-green-package-desktop-nav-1794615681776-2382542.log) |
| page-measure regression (LR-5 edit surface) | `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` | 36cec06fc3 | `check green-page-measure: 0`, 47 pass, 165s (check-green-page-measure-1794615851152-2408277.log) |

Criterion-condition legs were proven red at plan.synthesis (plan.md run logs: c3/c4/c5 violation selectors, c1/c2 missing-name, c6 pinned script, c8 missing reserved value, c9 missing bundle); one test's red run `capture-page-measure-menu` was interrupted and cleared (`cleared-0cde4c85...md`) then re-run green.

## Checks

- `akrogon verify` on `15edc225b8`: RED — `contracts:verify` stale `skill-dependencies.yaml` (first differing line 308). Cause in the leaf's diff: the site-design.md produces-description edit. Repair: `bun run generate:deps`, commit `65bad5dc3`. Rerun on `65bad5dc3`: GREEN — `verify leaf 65bad5dc3a8cd84ee6b2e6645f6f24ada961147d: green`, log `check-cheap-1794616231380-2678984.log` (first, red run) plus verify's own green receipt.
- `advisory`: none configured. `merge_checks`: merge turn only.

## Commands run (wall time for minutes+)

- `chain-evidence-capture` (U5 worker): 482.7s, exit 0, `check-chain-evidence-capture-1794616128796-2371717.log`
- `page-measure`: 165s · `run-render-sites`: 37.2s · `record-expectations`: 37s · `package-desktop-nav`: 27.3s · `akrogon verify` (green): ~2 min
- All other run-checks under 30s.

## Abandoned runs cleared

- `0cde4c85` (plan.synthesis `page-measure-menu`): cleared in `cleared-0cde4c85-fc29-431e-8252-2a60c0956fe7.md`, identical command re-run green.
- `78a1c5cb` (this pass's first `green-package-freeze`): `check_start` with no `check_end` — pass died mid-run. Discovery/cleanup/absence read in `cleared-78a1c5cb-c5cb-4465-bdfb-0665c6313ae7.md`; identical command re-run green on the committed head.

## Worker return (U5, sa-1)

Manifest re-capture commit `a3dd6b2861`: `versions.renderer` 1.17.2→1.17.3, fresh evidence keys/inputs/stamps; lighthouse stayed 12.8.2, chromium 1243, blepsis 0.1.0, chrome 153.0.8010.12 (was 156.0.8078.79 — resolved at capture time, machine-bound file left as written). v1/v2 pass dirs re-captured byte-identical. Worker's first c6-verify exited 1 because the brief's path lacked `./`; rerun with `./` green — brief-path nit, not product. Cherry-picked as `15edc225b8`; worker worktree `scriptless-menu-u5` removed.

## Kept-loss notes (design decision 5, unchanged)

Escape and outside-click close are gone on menu and groups; `[open]` stays true while the panel is hidden; after Tab-out a blank-content click re-shows the panel; root-overlay packages keep focus covered; an open inline desktop menu hides its list once keyboard focus moves to content (LR-3). Safari/Firefox/AT unmeasured by decision 6.

## check.fix pass 1 — repair after rejected merge (attempt fddc34a9-3343-4151-bbe4-4b800e7674cd)

Reviewed base/head handed to this pass: `25067ae595254ea1b3bd5c7bddaf7d204270800c` / `4e357060a17d471babf5e622faabff9e65a31281` (B's repair head). Rejected run's base/head: `7dcdb4aa23420236e79abd69f1cb8551fbcfddad` / `3cd619088ffb879d0b20f07cc5c81c9da7e78d58` (command-applied rebase). Handed-off base/head: `7dcdb4aa23420236e79abd69f1cb8551fbcfddad` / `db9e7f8022eaaf5692dd1dbdb4c13e56e198b01e`. Refresh: fetch+rebase at pass start moved nothing (merge had already rebased); fetch after the repair commit: 0 behind.

Recorded command and failing output: `bun run framework:verify`, exit 1, kept output `implementation/check-verify-1794619718624-3893596.log` — two red titles.

- **F2 `site-address-binding.test.ts:355` (leaf-caused, repaired).** Reproducing command: `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t 'two clones, one input set: dist trees are file-for-file identical'`. Red on the rejected head: `check repro-f2-parity: 1` (check-repro-f2-parity-1794619910904-17323.log) — stylesheet filename diff `site.da07ec4f19d12cb3.css` vs `site.747ff8f93e58bc9f.css`. Repair `db9e7f802`: the criterion-4 "new release" arm is pinned to `1.17.2`, the last version inside 1.16.0's byte contract (1.17.3 legitimately changes bytes — #623 script removal + focus-guard rule). `Test-Change:` trailer cites the merge-red output. Green rerun of the reproducing command on the repaired head: `check repro-f2-parity-fixed: 0` (check-repro-f2-parity-fixed-1794619970208-83736.log); whole-file rerun `check rerun-parity-file: 0`, 11 pass (check-rerun-parity-file-1794619979540-90460.log).
- **`design-prep home rebind` timeout (no cause in the leaf's diff — inconsistent).** Retry of the narrowest command on the rejected head: `check retry-design-prep-rebind: 0` (check-retry-design-prep-rebind-1794619918524-22645.log, 3.3s inside its 5s timeout). Marked `inconsistent` — recorded run was a 5027ms timeout, not a real assertion; the test and its product are untouched by the leaf. Re-ran again on the repaired head `db9e7f802` since a red check is rerun on each new head: `check retry2-design-prep-rebind: 0` (check-retry2-design-prep-rebind-1794619984399-95727.log). Not filed as a base red — green retries are not filed.

Proofs after repair: only `site-address-binding.test.ts` changed; it is no done-criterion proof input, so all criterion greens stand from the implement-end table. `akrogon verify` on `db9e7f802`: `verify leaf db9e7f8022eaaf5692dd1dbdb4c13e56e198b01e: green`. Wall times: verify ~2 min; all run-checks under 30s.

## Known limitations / unverified criteria

None. Every numbered done-criterion has a green proof on the committed head; `akrogon verify` is green. Filed nothing to seed-issue — no base red encountered.
