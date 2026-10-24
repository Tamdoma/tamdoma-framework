# Merged fork notes: scrim-rule, open-menu-surface, frontmatter-read, renderer-release-shape (A, B, C)

Sources: forks-B.md, forks-C.md and A's own inspection, 2026-10-24. Tags name the seats holding the line.

## scrim-rule (#381)

Q1
- (b) keep the opaque stamped pair as one pass and add the renderer's `.hero-scrim` (black .65 backing, white foreground) as the second pass, only when the PNG shows all text clearly readable; every other translucent or non-pair surface still fails. (A,B,C) Reason: the scrim is one pinned value (`check-colour-allowlist.ts` `isHeroScrimRgba` accepts only 0,0,0,.65), worst case white text over a white photo is about 6.98:1 (B derived, C model-knowledge), so the pass rests on a bound and not reviewer taste. Cost: the rubric names one renderer class and a future hero redesign edits it again; a renamed scrim fails review, the safe direction. (B,C)
- (a) rejected: removes the photo-specific rule for any future faint scrim and returns the reviewer-dependence #381 reports. (A,B,C) A first leaned (a) for removing coupling; the bound and the allowlist pin outweigh it.
- (c) numeric composited-contrast rule rejected: needs a measured field the capture does not supply. (B) C's unasked question (add the scrim pair to `contrast_pairs` so a machine judges it) is the same measurement; it needs a capture-contract bump and a second re-record, so it stays out. (A)
- Pitfalls: class-name drift between rubric and renderer, removed by a done-criterion that the class the rubric names is the class `hero-photo.test.ts` and `isHeroScrimRgba` pin (C). Any rubric edit forces a paid re-record of both rendered-review recordings (`check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric"), removed by an operator-approved grant before handoff (A,B,C).
- B asks whether other recordings carry the rubric. A grep, 2026-10-24: only `unit-outcome/rendered-review/{stub,distinct-15}`; `image-slot-assignment/recordings/audit/transcript-child.jsonl` mentions the file name in a transcript with no byte pin. homepage-chain-recording's review unit is network-variety-review, not this rubric (C searched, A confirmed in its design D15). The leaf criterion reads the case set from disk rather than a hand list. (A)

Q2
- section-background stays strict: section text already sits in `<div class="bg-surface-card">` (`render-page.ts` section emission). Write the hero and section halves as separate clauses so the scrim pass cannot read as applying to sections. (A,B,C)

## open-menu-surface (#382)

Q1
- (a) the open `.site-menu[open]` paints one opaque viewport surface with the stamped surface pair, including the toggle row; delete the brand-right and brand-center `align-items` overrides; toggle stays in the top row at one edge. (A,B,C) Cost: the brand is hidden while open, the drawer's see-through side becomes opaque so the three kinds look closer when open. (B,C)
- (b) measured header offset rejected: offset goes stale with brand wrap, logo height, pinned-bar. (A,B,C) (c) opaque toggle box only rejected: a long wrapped brand still shows cut text beside it (site-7 capture). (B,C)
- C's option to keep the drawer's side area showing page content below the toggle row: rejected by A, it brings back a per-kind geometry case for no reader gain.
- Pitfalls: toggle glyph and label keep a stamped foreground on the new surface in both schemes, checked by computed colour (B,C); no new colour literal, surface uses an existing stamped class (C); existing tap-close, Escape, focusout and JS-off tests stay green unedited (B,C); pinned-bar stacking context checked (B,C).

Q2
- Extend `dev-render-satellite/test/phone-chrome.test.ts` inside its existing per-kind browser fixtures; no new rendered-review measured field. (A,B,C)
- Assertion: open the menu, hit-test at the brand and logo centre returns the open menu surface with computed background alpha 1, and the summary stays readable and tappable. Plain rect non-intersection is wrong for (a) because the brand sits behind the surface. (B,C)
- Matrix: menu kinds drawer, overlay, sheet x header variants brand-left, brand-center, brand-right, nav-minimal x behaviours static, pinned, pinned-bar x `LONG_NAME` brand and the logo fixture. Widths: 360 and 390 (C), 320, 360, 390 (B). A: 360 and 390, the widths the rubric captures.
- Red first: the new check fails on the current CSS for brand-center longest brand and passes after. (C)

## frontmatter-read (#383)

Q1
- (a) `js-yaml` `load` in `site-dist.ts` `parseFrontmatter` (add `load` to the existing import); the five required keys must be non-empty strings; a number, date, null, list or blank in a required key, a non-mapping block and malformed YAML each halt `CONTENT_FRONTMATTER` naming file and key or the parser message; extra keys are ignored as today. (A,B,C)
- (b) hand unescaping rejected: reimplements YAML scalar rules. (A,B,C) Importing the writer's `parseMarkdownDocument` rejected: pulls writer contract into the frozen bundle. (A,B,C)
- Pitfalls: keep `FM_RE` body bytes untouched so `loadPhotos` hashes do not move (B); catch only the parser's error type at the boundary (B,C); decode once, assert decoded DOM text not entity spelling, and a genuine `''` in the copy still renders as two (B).
- Proof: round trip through the real `serializeMarkdownDocument` with an apostrophe-plus-colon meta description renders one apostrophe in meta and lede; double-quoted escapes and quoted number or date strings render as text; each halt case above halts. (A,B,C)

Q2
- Out of scope: `photo-targets.ts` `listPhotoTargets`, `photo-gate.ts` `pageBodiesBySlug`, `homepage-design-render.ts` `homePageBody` read slug and body only with `SLUG_RE`; the writer emits plain slugs. Writer-side readers already use `yaml.load`. Record the single-quoted-slug residual in the leaf design. (A,B,C)

## renderer-release-shape

Q1
- (a) one renderer leaf owns #382 and #383 and freezes 1.11.2; a separate rubric leaf owns #381 with no renderer change; no blocked-by anywhere. (A,B,C) Reason: `freeze-renderer.ts` refuses an existing version, so two leaves cannot share one freeze without a dependency; one diff holds source, `RENDERER_VERSION`, `modules.json`, bundle, closure and expectations (C). 1.11.2: the tooling has no semver rule, both are defect repairs (B,C).
- Pitfalls: freeze only after both fixes pass; review the expectations diff per fixture against the two intended changes (C); every earlier frozen directory byte-identical (B,C).
- New point (A): the rubric leaf needs an operator-approved paid grant and a paid charting proof call before handoff, and under autopilot that approval is operator-only, so the chart waits. Keeping #381 in this chart holds the renderer leaf behind that wait for no dependency. A proposes moving #381 into its own chart (`satellite-scrim-rule`, source section moved verbatim, fork scrim-rule moved with its Findings), so this chart hands off the renderer leaf now and the scrim chart waits on the grant. This reverses the opening-map grouping (A,B over C) on evidence the map lacked.

Q2
- Existing path only: `run-sites.ts --upgrade <file.json>` with `{ "to_version": "1.11.2", "site_ids": [...] }`, then fresh rendered review; scrim-only networks heal by re-review after the rubric leaf lands. No sweep, no `page_content` repair route. (A,B,C)
- Note for the handoff: a network re-rendered on 1.11.2 but reviewed before the rubric leaf lands can still fail a literal reviewer on the scrim. (C)

## Points where seats differ

- Phone-chrome widths: 320 added by B.
- C's drawer side area option, rejected by A.
- A's new chart split for #381 (not seen by B or C).
