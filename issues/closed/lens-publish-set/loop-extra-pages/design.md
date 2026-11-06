# Design: loop-extra-pages

## Binding decisions, verbatim

From issues/chart/lens-publish-set/forks/one-publish-set.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. New optional handoff input `extra_pages`, a list of `{ root, served_prefix, pages }`: `root` in the same path form as `variants_dir`; `served_prefix` a non-empty relative directory with no `..`, no leading `/` or `_`; `pages` relative `.html` paths under `root`. Declared in `lens-connector-handoff.schema.json` and publish.md frontmatter, valid only for loop rounds. publish.md serializes it to `<deliverable_dir>/_lens-review/extra-pages.json` (loose working input like `gallery-presentation.json`) and passes `--extra-pages <path>` to `generate-gallery.ts` and `stage-publish-set.ts` only when the input is present. Both read it through one resolver in stage-publish-set.ts that returns the loop-round pages: `final.html` first, then each entry's pages in order at `<served_prefix>/<page>`. `galleryVariantFiles` is deleted and the gallery calls `intendedHtmlFiles`. Gallery `--files` stays for restyle only. Reason: signpost 1a, one record and one resolver instead of three derivations. Rejected 1b (two lists drift again, which is the defect) and 1c (restyle replays presentation; session state needs migration).
- 2a. Per round. The input names the complete extra set for that round, and omission publishes none; publish.md says so in Step 2. No carry-forward and no dropped-page report. Reason: one authority, fewest parts (B,C,D converged). Accepted cost: an omitted input unpublishes last round's extra pages; the Korvat pages from #560 need one `extra_pages` entry on their next round. Standing note (B,C): they wanted removal on omission shown before the mirror runs; A keeps it to the Step 2 rule.
- 3a. The stager copies each extra page and its `mockupDependencyFiles(entry, root)` closure to `<served_prefix>/<path relative to root>`. A reference that escapes `root`, a missing file, or a served path that collides with `index.html`, `final.html`, `_font-delivery.json`, a `variants_dir` file or another entry halts before any copy. Never-staged extensions and dirs apply per root. Rejected 3b (stale second copy, changes served URLs) and 3c (old staged bytes as a second source, B,C).
- 4a. Evidence: in loop rounds `check-review-evidence.ts` requires the staged HTML set (other than `index.html`) to equal the HTML pages the staged `index.html` links, and `final.html` among them; `review: none (refine round)` stays. Its `files[]` lists HTML pages in gallery link order, then the remaining files sorted, so restyle keeps card order. Reason: signpost 3a, the served gallery decides; it reads only the publish dir, so a skipped flag fails loudly instead of being pruned. Fonts: `check-font-delivery.ts` gains `--publish-dir <dir>`, which checks every `.html` under the dir recursively; publish.md Step 2.9 and restyle.md Step 2.9 use it, and `--dir` keeps today's top-level scan for `variant-assembler`. In both forms `note.assets_root` resolves against the page's own directory (identical for top-level pages). Reason: the staged dir is exactly the serving set, so it needs no page list; the mockups-dir caller is unchanged. Rejected 4b (extra pages reach the client unchecked).
- Out of scope: multi-page refine (`whole-skill-mockup-refine` stays single-target, D); live upload and review-link calls (unchanged, grant-only).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 1a, 3a and 4a with no new mechanism:
- 1a resolver (C): both scripts parse `--extra-pages` through one resolver in stage-publish-set.ts that validates the record and returns entries `{ sourceRoot, sourcePage, servedPath }`: `final.html` first with root `variants_dir`, then extra pages in input order. The gallery links `servedPath`; the stager copies from `sourceRoot/sourcePage`. The resolver halts when the flag is given for round 1. When the input is absent, publish.md deletes `extra-pages.json` and passes no flag.
- 1a declaration (D): `extra_pages` is declared in `lens-connector-handoff.schema.json`, `publish.md` frontmatter and `SKILL.md` (`connectors/publish` optional inputs, read by `validate-handoff-schema.ts`).
- 3a staging (C, B): the stager first builds a map from served path to source file covering `index.html`, `_font-delivery.json` when present, and the `mockupDependencyFiles(entry, root)` closure of `final.html` and each extra page, then copies from that map. A served path already mapped to a different source file, a missing or root-escaping reference, or an `.html` file that enters only through a closure instead of the recorded pages halts before any copy, naming the path. Relative references are never rewritten.
- 3a root-absolute references (B): not adopted as a new stager check. They behave as they do for `final.html` today, and the upload's prefix-safety contract already rejects them.
- 4a links (B, C): linked pages are the `href` values of `<a data-variant-card>` anchors in document order, `./` stripped and HTML entities decoded. Iframe preview `src` values and presentation links are not cards. `files[]` uses that order for HTML pages.
- 4a fonts (C, D): an embedded page note's `assets_root` resolves against the directory holding its page; the root `_font-delivery.json` note's `assets_root` still resolves against the checked dir. Findings name each page by its path relative to the checked dir, and only the relative path `index.html` gets the gallery-index treatment.
- Ownership (B, C): publish.md Steps 2.6 (loop-round evidence text) and 6 (state writes from evidence `files[]`) change with the rest.

Signposts carried (issues/chart/lens-publish-set/forks/signposts.md, Taken): 1a one record, delete second derivations, no parallel check; 3a records and the rendered page decide, never widen what passes; 4a framework code, instructions, schemas and fixtures only, no client `.spec`, no live Lens upload or review-link call without an operator grant; 7a an existing session works on its next round with no migration.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the defect is shown failing on the base first with a local fixture (a loop round with an outside-root page); proofs run the real gallery, stager, evidence and font scripts over local fixtures; no external operation and no live Lens call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` (`intendedHtmlFiles`, the extra-page resolver and staging);
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` (`galleryVariantFiles` removed, `--extra-pages`);
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` (loop-round gallery-link equality, `files[]` order);
- `.claude/skills/_shared/scripts/check-font-delivery.ts` (`--publish-dir`, per-page `assets_root`);
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` (`extra_pages`);
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (frontmatter input, Steps 2, 2.5, 2.6, 2.9 and 6) and `subroutines/connectors/restyle.md` (Step 2.9 font call);
- `.claude/skills/dev-lens-connector/SKILL.md` (`connectors/publish` optional input `extra_pages`);
- the existing dev-lens-connector tests, `scripts/verify-connector-fixtures.ts`, connector fixtures, and font self-test cases under `.claude/skills/_shared/scripts/fixtures/font-delivery/` where proof cases land.

Consumers of the changed state: `validate-handoff-schema.ts` reading SKILL.md inputs; Lens upload of the staged dir (Step 3, mirror with prune); `publish.json` and the session round row (Step 6); `restyle-prepare.ts` and `restyle-round.ts` reading `publish.json` `files[]`; `variant-assembler.md` and `whole-skill-mockup-refine.md` font calls on mockups dirs (unchanged behavior).

Exclusions: `integrations/lens` commands; `review-state.ts` session schema; mockup refine; client `.spec`; frozen fixtures and recordings.
