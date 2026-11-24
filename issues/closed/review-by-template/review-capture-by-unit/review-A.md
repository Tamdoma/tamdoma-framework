# review-A.md — review-capture-by-unit (check.review, slot A)

- Base: `9c9a9f63d7` (AKROGON_BASE after A's refresh rebase)
- Reviewed head: `1bd0dcf3f` (verify receipt: `verify leaf 5022f1c8d8: green`; `1bd0dcf3f` is a trailer-only empty commit — identical tree)
- Verdict: **nits**

## Scope reviewed

`9c9a9f63d7..1bd0dcf3f`: `site-capture.ts` rewrite (light pass → `selectRoutes` → `captureRoute` → `finishManifest`), `page-measure.mjs` (`measurePageLight`, `EXPR_FIRST_SCREEN`, `EXPR_HOLD_ANIMS`, `measureOnce` hold+tiles, origin-relative `EXPR_PAGE_DATA`), resolver loader move (`loadCustom/Template/Compositions`), `composition-checks.js` rewire, `route-verdicts` `dependsOnHash` export, `run-site-capture.ts` (composition_maps_path, `fresh/carried/light`), `finished-site-review.md` Step 1 + Step 2 sentence, new `site-capture-by-unit.test.ts`, updated `site-capture.test.ts` / `site-capture-reuse.test.ts` / `storefront-evidence.test.ts`, fixtures.

## Verification evidence

- All seven done-criteria map to green runs in `implementation/report.md` (impl-by-unit-2: 7 pass; existing 23; storefront 9; hooks 26; hooks:verify 0 fails; `akrogon verify` green).
- Criterion 5's planned deliberate-break red (`crit-5-loop-red: 1`) shown then green after revert (`crit-5-loop-green: 0`).
- `REVIEW_EVIDENCE_FIELDS` matches Step 2's judgment-table evidence fields exactly (section_surfaces, action_inventory, first_screen, consent, images, image_flags, cards) plus `structure_signature` — per design.md:47/61.
- `findPriorRun` candidates match plan N11/D11 and cover the live layout `<log_dir>/site-review/{capture/,site-review.json}` via the parent candidate; unbound or schema-1.0 priors are correctly rejected.
- Test-Change trailers verified: `962a9455ab` cites brief criteria/design for manifest + visit-count changes; `1bd0dcf3f` cites the two planned-test corrections (family-coverage count, `${slug}-${width}-` prefix) and N3 (`pageMapPath`) — each matches the diff.
- `EXPR_PAGE_DATA` hostname/origin-relative and `EXPR_HOLD_ANIMS` scoped to infinite document-timeline animations, applied on the site-capture path only (design:63 exclusion for satellite/variants honored — `holdAnimationsMs` is opt-in).
- `minimalCover` dominance filter is safe (proper supersets only, equal sets never dominate); empty-union still picks one; preferred-then-path ordering implements the locked tie-break (design:51).
- Carry requires render-key match AND a prior `routes[]` entry (N10); `prior_findings` carries `route`/`routes[]` naming (design:61).
- `CAPTURE_DEPENDS_ON` lists every file site-capture's render key depends on; `route-verdicts/index.cjs` retained for dependsOnHash only, no `openRouteVerdicts` call (criterion 7).

## Nits

- **N1 — dead constants**: `PAGE_MAP_FILE` (`site-capture.ts:89`) and `MAX_TILES` (`site-capture.ts:92`) are declared and never read — `readPageMap` resolves `.page-map.json` itself and the tile cap is the literal 50 in `measureOnce`. No consequence today; two-line removal at next touch.
- **N2 — hold scope unstated**: `EXPR_HOLD_ANIMS` pauses infinite document-timeline animations only; a rAF/JS-driven animation loop still renders unstable pixels and destabilizes the render key. Same as pre-leaf behavior (no regression), and document-timeline coverage is what the criterion proves — but the un-held class is named nowhere, so a rAF-animated site would re-judge every round with no pointer to why. Would promote to a Fix if the leaf's hold contract claims all looping animations (design says "looping animations are held", scoped by the leaf's stated mechanism — document-timeline is a defensible read).

## Candidate findings evaluated and rejected

- Cross-`log_dir` carry unreachable (prior discovery only finds the same site-review dir): locked by plan D11 ("candidates are dirname(outDir) plus each sibling dir") — sibling enumeration covers run-set layouts where run dirs sit beside each other; in-place reruns are covered via the parent candidate. Not a defect under the locked contract.
- Non-parameterized files also get `family-coverage` marks alongside `custom-page` (a `src/pages` file's single member is a trivial unit): selection arrays carry both rules in canonical order; criterion-1 oracle counts `family-coverage`-marked members, not all selected — harmless recorded redundancy, matching the locked N13 ordering.
- Stub measured JSON `request_hosts: ["127.0.0.1"]` vs real `hostname` list: consistent — the real list also records hostnames only (N11).
- Report labels differ from plan's example label table (`impl-*` vs `crit-*`): the planned commands ran and are logged; labels are descriptive, not a contract.
- `implementation/report.md` omits the post-verify trailer commit `1bd0dcf3f`: immaterial — the receipt's tree is identical.

## Test-Change trailers in range (informational for B)

`962a9455ab`: site-capture.test.ts (schema 1.1.0/tiles), site-capture-reuse.test.ts (carry rewrite + shared-asset deletion), storefront-evidence.test.ts (light pass visits), site-capture-by-unit.test.ts (new file).
`1bd0dcf3f`: two corrections in site-capture-by-unit.test.ts + one in site-capture-reuse.test.ts — all judged cited and correct.
