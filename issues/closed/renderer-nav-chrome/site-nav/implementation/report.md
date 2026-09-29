# Implementation report: site-nav (slot B)

Base: `e159f17eb62d5208b2faabed85d9dc70744f4c13`
Head: `d016d335b5aeb4e3dec23b044394f8c4503ffedd`
Branch: `site-nav`, 12 commits (7 worker, 5 B), worktree clean, all worker
worktrees removed. 65 files changed, +24604/-122 (mostly the frozen 1.4.0
bundle + e2e runner).

## Waves

- Wave 1 (parallel): U1 planner, U2 renderer, U3 build-record. All green,
  cherry-picked serially with changed tests after each pick.
- Wave 2 (parallel): U4 capture, U5 gate, U6 freeze. U4/U6 green and landed.
  U5 returned a mismatch (gate halt unprovable without fixture-builder edits);
  brief-5r1 added the two scoped fixture files and U5r1 landed green.
- Wave 3: U7 e2e. Two mismatches, both genuine lane bugs fixed by B (below);
  third run green twice consecutively, landed.

## Mismatches and B fixes

1. U5: `REVIEW_MENU_EVIDENCE_MISSING` broke ~11 gate cases because fixture p1
   builders emit no `state`. Fix: brief-5r1 scoped `run-fixtures.ts` and
   `rendered-pairs-test.ts` to map `capture.state` into p1.
2. U7a: frozen 1.4.0 emitted a bare `<summary>` with no contrast role; the
   audit failed every page (`run-render-sites` 8/12 red on the lane). Fix (B):
   `summary class="text-role-link"`, golden + 2 assertions regenerated,
   1.4.0 refrozen, 3 stale `run-render-sites` literals updated (version pin →
   `CURRENT_RENDERER`, sanctioned inline script, nav on all variants).
3. U7b: flat 6rem offset cannot clear pinned brand-center (126px structural)
   or wrapped brand-left (192px); `header_fit.overflow_px` via `scrollWidth`
   is always 0 on `overflow:visible`. Fix (B): per-variant offsets
   (3.5/5.5/9/4/0rem) via new `data-header-variant`, nowrap+no-shrink on
   brand/strapline/nav items (over-wide fails loud via P1 `overflow_x`),
   rect-based overflow metric, 1.4.0 refrozen. Recorded in plan.md
   Implementation notes (refines D4/D5/D8, no locked decision changed).
4. Metric follow-up (B): links-vs-UL still blind because the row grows freely;
   bound is now the header container rect, with an over-wide fail-first case
   (fails on the old metric, passes on the new; `page-measure` is outside the
   frozen bundle so no refreeze).
5. Post-landing repairs (B): chrome-copy runner version pin 1.3.0 →
   `CURRENT_RENDERER` (bump broke it), operator-photos opaque-wrapper assert
   made split-proof (seeded hero draw changed with the version bump, by
   design), SKILL `produces` zero-JS exception, `rendered-review-prep.md`
   states/widths, regenerated `skill-dependencies.yaml`.

## Changed files and reasons

- `arch-plan-satellite-network/{schemas/chrome-plan.schema.json,scripts/chrome-plan.ts,test/chrome-plan.test.ts}`
  (new): D1 contract, D2 allocation, quotas/peer-reservation/halt/rerun tests.
- `arch-plan-satellite-network/scripts/network-plan.ts` + `SKILL.md`: plan
  integration (fail-fast allocation, `.plan-tmp` writes, output-hash cover).
- `dev-render-satellite/{templates/context.ts,scripts/site-dist.ts,scripts/render-page.ts,templates/styles.ts}`:
  chrome-plan input + halts, nav on all variants, details menu, pinned-bar
  topbar, heading ids, Escape script, D5 styles + B offset/nowrap refinements.
- `dev-render-satellite/{modules.json,scripts/render-sites.ts,renderers/1.4.0/,test/fixtures/renderer-expectations/1.4.0.json}`:
  version bump + frozen bundle (refrozen twice during the pass; one new
  version in the final diff, old versions byte-identical).
- `dev-render-satellite/test/`: `PageContext` updates, golden regen,
  `run-render-sites`/`chrome-copy-runner`/`operator-photos` updates above,
  new `site-nav-e2e.test.ts` + `site-nav-e2e-run.ts` + `fixtures/site-nav/`.
- `_shared/libraries/{build-record.*,page-measure.mjs,satellite-site-capture.ts,satellite-review-records.ts,site-review.schema.json,page-measure.d.mts}`:
  `chrome_plan` freshness, 4 capture ops + rect metric, capture states + stub
  parity, P1 state + widths 390/1024.
- `test-audit-satellite-network/scripts/verify-rendered-review.ts` + tests +
  `run-fixtures.ts` + both `rendered-review-*.md`: menu-open evidence gate.
- `test-audit-design-impeccable/.../rendered-satellite-review.md`: P1 new-state
  checks + P2 menu-open comparison.
- `workspaces/.../rendered-pairs-test.ts`: p1 `state` mapping (scoped).
- `.claude/workflow/skill-dependencies.yaml`: regenerated (SKILL wording).

## Commands run with results and artifact paths

Blocking checks (config), all green on head:

- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
  → 17 pass / `contracts: ok` (only pre-existing backlink warnings).

Plan verification (with `./`, per the 2026-09-13 lesson):

- `bun test ./.claude/skills/arch-plan-satellite-network/test/chrome-plan.test.ts`
  → 14 pass.
- `bun test ./.claude/skills/_shared/libraries/build-record.test.ts` → 11 pass.
- `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`
  → 25 pass.
- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  → `HALT: RENDERER_VERSION_FROZEN` (1.4.0 already frozen; expected).
- `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`
  → 1 pass, 111 expects, exit 0, ~328s.
  - command: `bun .../site-nav-e2e-run.ts /tmp/site-nav-e2e-fX5o1I`
  - exit: 0; output dir: `/tmp/site-nav-e2e-fX5o1I` (result.json: 284/284
    checks, negatives `CHROME_MIX_IMPOSSIBLE` + `REVIEW_MENU_EVIDENCE_MISSING`).
  - Worker pre-landing runs (near-identical HEAD): `/tmp/site-nav-e2e-5DwDxD`,
    `/tmp/site-nav-e2e-zd7X9c`, both exit 0.

Affected suites (lane head, all green):

- network-plan 34, site-capture 2, verify-rendered-review 5, chrome-repeat 5,
  render-page 21, photo-emission 19, variant-geometry 11, variant-assignment
  18, site-dist-client-link 6, site-dist-photos 12, photo-gate 8,
  render-frozen-tight-list 1, run-render-sites 12, chrome-copy-e2e 1 (45
  expects, /tmp/chrome-copy-e2e-AG18zT), operator-photos-e2e 4,
  page-measure 4 (26 expects, incl. over-wide fail-first).
- `bun run test:renderer-expectations` → all PASS incl. `current source
  reproduces frozen 1.4.0`.
- `bun run skills:typecheck` → clean (after `bun install --frozen-lockfile`;
  lane worktree ships without node_modules).

## Known limitations

- Plan's open limitation stands: review cannot repair `header_behaviour` /
  `mobile_menu` (envelope stays `assignment|chrome`); replan + rebuild +
  re-review is manual.
- Fixture sizing rides on `layout_variance_seed_offset=14` as a reseed knob;
  changing fixture config/pools may need re-picking root counts (labels stay
  22-char; variant/behaviour matrix unaffected).
- `header_fit.rows` is weak under nowrap (1 or 0); `overflow_px`
  (container-bound) and audit P1 `overflow_x` carry the over-width signal.
- Content constraint now fails loud: a desktop nav wider than the container
  trips P1 `overflow_x` at build instead of wrapping tall and covering
  anchors. Per-site computed breakpoints remain a future path, not this leaf.
- Pre-existing failures reproduced identical at base, untouched: `bun run
  test:satellite-fixture-network` (missing `chrome.json` in staged fixtures,
  chrome-copy-era gap), `test:audit-satellite-network` (`LLM_TIC_DETECTED`
  crash before gate cases), 4 arch-plan e2e cases (`POOLS_SCHEMA_INVALID`
  fixtures), whole-dir dev-render harness ENOENT.

## Unverified criteria

- None for the brief: criteria 1-9 hold per the battery above (criterion 9 =
  the blocking `checks`, green).
- Suite-level run of `rendered-pairs-test.ts` is blocked by the pre-existing
  chrome.json gap (base-identical); its 3-line p1 mapping is verified by
  construction (shared `CaptureState` type), records unit tests, and the U5
  standalone gate driver (pass / halt / peer-exempt, all PASS).
- Full `framework:verify:core` not run (dozens of suites beyond this leaf's
  surfaces); every suite touching the diff is listed above as green.

## Repair r1 (check.fix, review-B F1 + N5)

- Before: `d016d335b5aeb4e3dec23b044394f8c4503ffedd` (reviewed head).
- After: `c73dcc2fc1b0d2e2feb5e31b6c1d4dff629826f7` (cherry-picked worker
  commit `e15d4f69682681a0cb228a78d2b4373c399a1589`).
- Change: `rendered-satellite-review.md` scrolled rule now qualifies
  `pinned_visible` false as failing only on pinned/pinned-bar sites (static
  sites expect false); `site-nav-e2e-run.ts` overflow comment refreshed to
  the container-bound metric. Prose-only, 2 files, 3 insertions(+)/
  3 deletions(-); no behavior, test, or fixture change.
- Verification: `hooks:parity` 17 pass + `contracts:verify` ok in the worker
  worktree and again on the lane after the pick. No suite rerun needed (no
  executable change); r1 worktree removed.

## Repair r2 (check.fix round 2, review-A F1 + F2 + N1-N3)

- Before: `c73dcc2fc1b0d2e2feb5e31b6c1d4dff629826f7`.
- After: `ad59b9c1941d2d982acb971497e6f3f816064d9d0` (cherry-picked worker
  commit `93b84ffd2235801d3d9913f95eff3696a6a811f9`).
- Change: F1 — `serverFailed` is now a per-job delta (slice
  `server.requests` from the pre-job length; `path !== urlPath` filter
  kept), so each entry carries exactly its own job's failures; F2 — menu
  queries are exclusive (`width < 70rem` / `width >= 70rem`); N1 — dead
  `const p` dropped (hit-test semantics unchanged); N2 — planner
  `parseChromePlan` halts on `site_id` mismatch with a unit assert; N3 —
  prep doc qualifies the anchor capture. 1.4.0 refrozen from fixed source
  (`RENDERER_VERSION` unchanged, old versions byte-identical). 11 files.
- Verification: new browser regression test proves F1 (fails pre-fix with
  `[]`, passes post-fix; 142s on lane); 1120px probe shows desktop row and
  no fixed panel on all behaviours with nav restored on pinned-bar;
  `test:renderer-expectations` all PASS; `skills:typecheck` clean;
  lane battery green (capture 3, chrome-plan 15, geometry 12, render-page
  21); `hooks:parity` 17 pass + `contracts:verify` ok after the pick. N4
  left as is (strict, not weakened). r2 worktree removed.
