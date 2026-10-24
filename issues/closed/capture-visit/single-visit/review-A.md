# Review A: single-visit

- Base: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`
- Reviewed head: `fd4729fea94b739da09624e208f905cbec489698`
- Commits: `d055d5660` (red test), `d9bf66aaf` (implementation), `a10d2cdda` (test expectation fix), `fd4729fea` (fixture index)

## Scope and diff judgment

The diff is minimal and confined to the owned surface. `EXPR_ACTION_INVENTORY` and `EXPR_SECTION_SURFACES` are evaluated through `evalOnPage` at the top of `routeScrollEvidence`, before the consent click and the Tab-walk, exactly as placement C requires; a throw still halts the capture (unchanged `evalOnPage` semantics, no `tryEval`). `measureRouteExtras` is deleted and its `openPage`/`setViewport`/`closePage` imports dropped. The merged route JSON keys are unchanged; `action_inventory`/`section_surfaces` now arrive inside `evidence` instead of the `merged` spread. No waits, no normalization beyond `timings`/origin, satellites and `page-measure.mjs` untouched — every foreclosed item respected.

## Done-criteria evidence

- Criterion 1: new real-capture test counts `open_tab` ops via a PATH shim (14 = 7 routes x 2 widths) and 2 navigations per route. Red run recorded (`check-single-visit-c1-red-*`: 14 expected, 28 got, then corrected), green at `check-single-visit-c1-green2-*`. The `Test-Change` on `a10d2cdda` cites the real source (one navigate per width; script-off uses `reload`).
- Criterion 2: fixture base-vs-head compares for both card modes (`check-c2-compare12-*`): 29/29 JSON equal after canonical-key normalization, PNGs byte-identical.
- Criterion 3 (as amended by operator change W1, 21:00): four real-site captures exist on disk (`/tmp/single-visit-hc7HPE/stopsol-{base,base2,head,head2}`, 137 files each). I recomputed the systematic check: the only fields where both bases equal X, both heads equal Y, X != Y are `first_screen.actions` (bounds <= 3 px, inside W1's 4 px), `images.items` (rendered sizes) and `motion_observed` (same set, order shift) on the 11 paths named in the report. Every residual W1 violation class (`cards.page_state.scroll_y`, `contrast_pairs` alpha, motion set membership, card hit/points) also appears inside identical-code pairs (`check-c3-w1-within-*`, 63 violations), so they are ambient, not leaf-caused. No systematic path violates W1; PNG exemption is per W1.

## Docs surface

No AREA.md or SKILL.md documents the second visit; the only comment references updated. The `fd4729fea` fixture `index.html` is justified in commit body: a real ambient Chrome warm-up fetch observed on unmodified base code; it serves 200 outside `routes[]` so no output file changes.

## Checks

- `akrogon verify` on `fd4729fea`: `verify leaf fd4729fea...: green` (includes stub tests, typecheck, full `storefront-evidence.test.ts` 9/9).
- Independent reproduction: I recomputed flat-path comparisons over the four Stopsol captures (`/tmp/single-visit-hc7HPE/sys-check.js`, `sys-bounds.js`); results as above.

## Findings

None at Fix level. One residual note (not a finding): criterion 3's pass relies on the systematic-vs-ambient argument from two runs per side rather than literal field equality; that matches W1's wording ("exempt where it would otherwise differ") plus the identical-code control, and the ambient classes were already documented as jittery on identical code. No defect today.

## Verdict

ready
