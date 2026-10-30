# Review A — menu-photo-release

Base: `ff57722f3b` (merge-base with origin/main). Reviewed head: `fcea18c252` (tree `6b69f6cf02…`, identical to `165173203` whose `akrogon verify` is green — reworded commits only, `git diff` between them empty).

## Evidence

- `akrogon verify` green receipt at `165173203`; identical tree on `fcea18c252` (verified via `git cat-file`), so the receipt applies to the reviewed head.
- Implementation report cites run-check logs for all four planned proof commands: `check-criterion-1-3-browser-…59564` (9/9), `check-criterion-4-release-check-…79623` (22/22), `check-renderer-expectations-…75856` (all versions reproduce incl. source→1.13.1), all under the leaf's `implementation/`.
- Diff inspection of every non-frozen change against plan D1–D7 (below).
- No `AREA.md` exists under the two touched skill dirs (live listing above); nothing to check.

## Decision-by-decision

- D1: `packageMenuHtml(nav, menuLabel)` at `site-package-render.ts:153` emits `esc(menuLabel)` inside `.menu-label`; `esc` covers `&<>"`. All three call sites updated — `:576`, `:808`, and `package-menu.test.ts` passing `"Menu"`. `checkPackagePagesRender` loads `loadSiteInputs`, so its `loaded.chrome` is the site's own chrome.json — correct source for the label. `grep` finds no other caller. Frozen 1.13.1 `render.js` carries the new signature and `esc(menuLabel)`; older versions untouched (byte-identity enforced by the pair-release test).
- D2: the three `.menu-icon` rules deleted from `packageStylesheetLines`; the empty span stays in emitted markup. `grep -r menu-icon` confirms no other source emits `.menu-icon` styling. Doc note in `site-design.md` documents the empty span as a package hook — consistent.
- D3: `:where(section[data-section][style])` rule placed before the verbatim package stylesheet splice in `packageStylesheetLines` — `:where()` gives 0,0,0 specificity and the package stylesheet lands after it, so any package rule wins by both specificity and source order. `background-size: cover`, `background-position: center`, `padding: clamp(1.5rem, 4vw, 3rem)` — exactly the planned geometry, no `!important`, no height. Selector scopes to `bodyWithPhotos`-emitted sections (`render-page.ts:266` is the only `data-section`+inline-`style` emitter).
- D4: `RENDERER_VERSION = "1.13.1"`; `renderers/1.13.1/` produced by the freeze (not hand-edited — `closure.json` hashes present, expectations fixture `1.13.1.json` recorded by `record-expectations`). `runtimes.json` `["1.4.4","1.4.3"]` matches every sibling version's shape; the report documents the 1.4.3 append through the pinned-binary re-record, the same mechanism that produced the siblings.
- D5: both un-pinned spawns in `renderer-pair-release.test.ts` (`hash-object` :442, `runBundle` :266) now carry `cwd: SKILL_DIR`; `ls-files` already pinned. A live `grep` of `spawnSync` confirms all four spawns in the file are pinned. The new test file's own `render.js` spawn pins `cwd` and `afterAll` chdirs to `REPO` before deleting run roots — no #494 reintroduction either direction.
- D6: no resolver code change — confirmed by diff; the resolver matrix is covered by the new `package-freeze` test (record pin, upgrade unnamed, upgrade named).
- D7: `SKILL.md` "New sites use 1.13.1."; `site-design.md` hooks note names all required hooks and describes the zero-specificity default accurately. No other doc page makes claims about the removed glyph: `grep` over `*.md` finds menu/photo mentions only in `photo-gate.md` (photo entry semantics, unchanged) and `rendered-satellite-review.md` (opaque-card contrast rule, still true — the card stays opaque, proven by the criterion-2 assertion `cardBackground: /^rgb\(/`). One line: no documented behavior changed on pages not already updated.

## Criteria coverage

- C1: emitted-HTML `Browse &amp; book` assertion plus browser text/`::before`-content checks closed and open; Escape-refocus and focus-out re-run inside the frozen page (script byte-identical, markup order unchanged so `previousElementSibling` still resolves). Chromeless leg covers the `?? "Menu"` fallback and doubles as the recordless-resolves-1.13.1 proof.
- C2: four measured edges > 12px at 390px and 1440px with `cover` and `/assets/` background; opaque card asserted; `section { padding: 0 }` package rule computes `0px`. The zero-specificity claim is proven by measurement, not assumed.
- C3: resolver matrix + `render.js` exit 0 reporting `1.13.1`; earlier-version byte-identity inside criterion-4's invocation.
- C4: fixed-order 4-file invocation green on head (22/22); red on base (707 files) recorded at planning.
- Fail-before evidence: `menu-photo-tests-missing-bundle`, `menu-photo-tests-1130-behavioral`, `criterion4-repro-base` — every new assertion has a shown red on the pre-change surface or base.
- Exclusions honored: no dedupe/alt/retention changes in the diff.

## Operator actions

None.

## Verdict

ready — no Fixes, no Nits.
