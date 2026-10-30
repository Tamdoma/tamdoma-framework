# Package seams, merged notes (A, B, C)

Sources: package-seams-A.md, -B.md, -C.md in this folder, HEAD 4561e7959c, 2026-10-29. Tags name the slots that wrote the point.

## Q1 menu toggle (#471)

- Pick (A,B,C): `packageMenuHtml` renders the escaped `chrome.json` `menu_label`; the three `.menu-icon` rules (width, glyph, open glyph) leave `packageStylesheetLines`; the empty `.menu-icon` span stays as the package's hook; the site-design unit instructions name `.site-menu`, `summary`, `.menu-icon`, `.menu-label`. Same helper at build and save check (A,B,C).
- Rejected (A,B,C): keep default glyph (keeps the fingerprint); package owns whole toggle (the Escape/focus script and `<details>` are renderer-owned, "No `<script>`" rule, C); change only the word (B).
- Differ: no-chrome path. `SiteInputs.chrome` is optional (`site-dist.ts` `loadSiteInputs`). C keeps a "Menu" fallback for that path; B refuses to add a silent fallback and wants the boundary decided. A: package-era sites pass the chrome-copy gate, which refuses a missing `nav_routes` at >=1.12.0, so package rendering requires `chrome.json`; absent is a halt naming the path, no fallback.
- Pitfall (C): writers can all choose "Menu" because `dedupe-chrome.ts` exempts short labels; that is #475's policy, owned by satellite-content-output; recorded there, not here (A).

## Q2 section photo (#472)

- Pick (A,B,C): renderer-owned, low-specificity default before the package stylesheet: the photo section gets `background-size: cover`, position and padding; the card keeps its opaque surface; package rules win by source order; no `!important`, no fixed heights (B); the unit instructions name the wrapper.
- Rejected (A,B,C): contract plus sample-photo save render (HTML cannot prove paint); drop placements (breaks existing `photos.json`); transparent card (B, breaks contrast surface).
- Differ: proof. B: a rendered regression showing exposed background around the card at phone and desktop, plus a package-override case. C: one assertion that the emitted stylesheet carries the rule in `site-dist-photos.test.ts`. A: a CSS-text assertion proves form, not visibility; the done-criterion is the painted result.
- C's question: `section-background` has no alt path; meaning-bearing photos there. A: placement instructions already allow `decorative`; not reported; recorded only.

## Q3 photo-gate (#480)

- Common (A,B,C): keep the phase before design (design reads `photos_path`); folders, request, target validation (`listPhotoTargets`, markdown hashes) and `photos.json` proceed without a render for a package-era site with no package; pooled sites (< `PACKAGE_MIN_RENDERER`) keep frozen `prepareSite`; the placement instructions read markdown and the target catalog; `PACKAGE_MIN_RENDERER` imported from `render-sites.ts`, not copied (C).
- B finding: `favicon-assign.ts` `planFavicons` picks catalog targets by package absence, so a fresh package-era site still hits catalog planning (and possible exhaustion) before the loop; exclude it there too, as `ensureNetworkAssignments` already does by version.
- Differ: package sites that have a package. B,C keep their preview (`prepareSiteDist`) and `commitPackageFavicon` (useful in the design repair detour). A drops all package-era prepare from photo-gate: the build already runs `commitPackageFavicon` (`render-sites.ts`) and regenerates design inputs, so photo-gate keeps two cases (pooled prepare, package-era none) instead of three.
- C's question: prepare runs before the reply is read for every site; `skip` needs no preview. Not reported; recorded.

## Q4 reachability (#473)

- Pick (A,B,C): one pure rendered-HTML rule over `htmlByRoute` for every indexable sitemap page (not `noindex`, not home, not the generated 404), beside `evaluateClientLinkPlan` in `link-payload-core.ts`, called by `checkPackagePagesRender` and `audit-core.ts`; delete the markdown section-root check in `verify-network.ts` and its `chrome-copy-instruction.md` line.
- Differ: rule shape. A,C: any inbound anchor from another route (self-links excluded). B: reachable by traversal from home; any-inbound passes an isolated pair. B also: resolve relative anchors and use the existing route normalization.
- B's question: is direct home-to-root linking a product rule? The deleted rule's stated purpose is "else the site ships a page no visitor can find" (`verify-network.ts` comment), which is reachability.
- C's question: sitemap-only pages by design? None found (C).
- Cost (A,B,C): built networks with orphans start failing audit on rebuild; old pins get only the audit leg (C).

## Q5 release (#471, #472, #494)

- Pick (B,C): one leaf, both renderer changes, one freeze as patch `1.13.1`; #494's fix in that leaf; pins move only through design-prep's emitted-unit upgrade. A picked minor `1.14.0`; B,C: no input contract changes, so patch.
- Rejected (A,B,C): fix leaves plus freeze leaf (two freezes or a chain); moving pins automatically.
- Correction (B; A confirms): `freeze-renderer.ts` runs only `test/record-expectations.ts --record`, not the suite, and the `cheap` check runs no `test:render-satellite`; the leaf's own tests prove its criteria.
- Pitfall (B,C): source passes while frozen output lacks the fix; the criteria name the frozen `1.13.1` output.
- C widening of #494: `runBundle`'s `bun render.js` spawn in the same test file also has no `cwd`; set it too.
- C's question: no retention rule for frozen versions no site pins. Not reported; recorded.

## Settled items

- #489 (A,B,C): gate the pre-pass loop body once at its top on resolved renderer below `PACKAGE_MIN_RENDERER`, so `DESIGN_VERSION_UNSUPPORTED` stays for pooled sites (C); no folder deletion; one package-site-with-stale-legacy case passes and one pooled legacy case still fails (B,C).
- #494 (A,B,C): `cwd: SKILL_DIR` on `hash-object`; plus `runBundle` (C).
