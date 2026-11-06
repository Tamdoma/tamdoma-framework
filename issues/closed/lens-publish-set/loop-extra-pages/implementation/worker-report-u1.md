# Worker report — U1: pages pipeline (extra_pages resolver + staging)

Commit: 179febc4bfcb3dcc6b3150effbf1defb2609bd05

## Changed files and reasons

- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — D1 resolver + D2 served→source map. Added `PublishPage`, `publishPages()`, `PublishUsageError`, `extra-pages.json` record validation, `pageClosure()` (dependency walk over `readMockupDependencies` with root-edge re-anchoring), `buildPublishMap()` (map built and checked before any copy, all halts name the offending path), `--extra-pages` flag, and rewired `intendedHtmlFiles` to delegate.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — deleted `galleryVariantFiles` (round 1 now goes through `intendedHtmlFiles`), added `--extra-pages` passed verbatim to `intendedHtmlFiles`, updated both USAGE strings.

## Tests run

- `check u1-extra-pages-tests: 1` → /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-publish-set/loop-extra-pages/implementation/check-u1-extra-pages-tests-1793879846208-2492554.log — 11 pass / 7 fail. Passing: both gallery-order + restyle cases, all nine criterion-4 halts. Failing: 1 case blocked by the mismatch below (`staged publish set holds exactly...`), 1 U2 case, 2 U2 criterion-5 cases, 2 U3 criterion-6 cases, 1 U4 schema case.
- `check u1-selection-publish: 0` → check-u1-selection-publish-1793879855624-2493033.log — 7/7 pass.
- `check u1-connector-fixtures: 0` → check-u1-connector-fixtures-1793879856075-2493038.log — 65/65 pass.
- `check u1-gallery-fonts: 0` → check-u1-gallery-fonts-1793879855622-2493041.log — 3/3 pass.
- Also green (not locked checks): `mockup-attribute-refs.test.ts` + `restyle.test.ts` — 18/18 pass.

## Mismatch — test vs locked gallery behavior

`criterion 1+2 > staged publish set holds exactly the gallery, final, extra pages at served paths, and layout deps` stays red: it expects `_font-delivery.json` staged, but `makeLoopFixture` writes the note file directly to variants_dir while the presentation carries no `font_delivery`. `generate-gallery.ts` then deletes `_font-delivery.json` — behavior the locked `gallery-fonts.test.ts > a system-font loop publish clears the previous gallery delivery note` explicitly asserts (`existsSync(...).toBe(false)`). The two locked tests are mutually exclusive here: staging the note requires the gallery not to delete it, which breaks the gallery-fonts regression guard. Smallest brief correction: the fixture should put `font_delivery` in the presentation JSON (the gallery then writes the note itself), or drop `_font-delivery.json` from the expected staged set. This also blocks U2's `evidence files[]` case, which uses the same fixture and expects the note in `files[]`.

## Deviations worth noting

- `intendedHtmlFiles(v, round, extraPagesPath?, statePath?)` was declared with `extraPagesPath` in third position, but locked `selection-publish.test.ts` calls `intendedHtmlFiles(variants, 1, state)` with the state path in third position. Resolved by routing the third argument to `statePath` at round 1 (round-1 `extraPagesPath` is dead input anyway: `publishPages` throws a usage error on it, which is also the mechanism the `--extra-pages + round 1` halt rides on).
- Dep ref resolution: the fixture's `zeta.html` refs `../assets/a.css` which escapes the source root under verbatim `resolve(dirname, ref)`, yet the test expects it staged. Implemented per the design's "re-anchors at the root edge" reading: a ref that climbs out of `root` re-anchors under `root` (the page mounts at `served_prefix`); refs still outside after re-anchoring halt naming the original path.
- Page served→source registration happens before the page's closure walk, so a duplicate served path across entries halts on the collision (naming the served path) rather than the second entry's missing page.

## Known limitations

- A ref chain needing two successive re-anchors (e.g. `../../x.css` where only the second climb is real) still halts; acceptable since it names a path.
- `served_prefix` values like `./pages` are rejected (starts with `.`) even though they normalize safely — stricter than the letter of the rule, in the spirit of it.

## Unverified criteria

- `staged publish set holds exactly...` — blocked by the mismatch above.
- `evidence files[] lists HTML pages in gallery order` — U2's case; also needs the fixture's font note (same mismatch) plus U2's evidence ordering.
