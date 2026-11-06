# Merged map: lens-publish-set (#560)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stocks: source mockups (`variants_dir`, plus outside page-mockup roots, D), staged set `_lens-publish/round-NNN/`, remote mirrored upload, `publish.json` and the session round row.
- Flows: page choice (`intendedHtmlFiles`, gallery `--files`), gallery write, staging (`mockupDependencyFiles` closure for pages, `localAssetRefs` for index only, C,D), evidence and font gates, upload with remote prune, `ensure-review-link`, Step 6 state writes.
- Loop: the page set is chosen twice. The gallery can take `--files`, the stager cannot. Pages linked but not staged are pruned remotely, so the operator hand-stages and hand-writes state outside the gates. Reinforcing bypass.
- (A,D) a third copy: `galleryVariantFiles` (generate-gallery.ts) is the round-1 branch of `intendedHtmlFiles` verbatim (both `readActiveSet(...).artifacts.map(path)`).

## Q1 where the page set is recorded (agree on one record, differ on shape and lifetime)

- (B,C,D) one recorded set read by gallery, stager and evidence; reject a second `--files` on the stager (two lists drift again). Gallery `--files` stays for restyle only (C,D).
- (C,D) new optional handoff input declared in `lens-connector-handoff.schema.json` (`additionalProperties: false`) and publish.md frontmatter, written once beside `gallery-presentation.json` under `_lens-review/`, read through the `intendedHtmlFiles` reading layer.
- (C) rejected: inside `gallery_presentation` (restyle replays presentation, so it could change what is served); in session.json or the active set (schema change, or bends selection semantics).
- (D) delete `galleryVariantFiles`; all three scripts call the one resolver.
- Lifetime differs: (C) the input decides each round, omission unpublishes, as the staged dir is already the complete serving set. (D) carry forward from the prior round's `publish.json` when omitted, so an existing session keeps its pages (7a). (C) carry-forward makes stale pages permanent and adds a second authority.

## Q2 pages outside variants_dir (agree)

- (B,C,D) an explicit source root plus served prefix, pages relative to the root, tree shape preserved so relative assets keep working. Closure through `mockupDependencyFiles(entry, root)`, which already refuses missing, outside-root and symlink-escaping refs (C,D).
- (B,C,D) refuse served-path collisions (with `index.html`, `final.html`, another root, or the same asset path with different bytes), never last-copy-wins. Never-staged rules apply per root (C).
- (D) for a carried-forward page with no recorded root, fall back to the prior round's staged closure.
- Rejected by all: copying pages into `variants_dir` (stale second copy, D: changes served URLs); free `../` paths.

## Q3 rounds (C)

- Loop rounds only; the record appends to `final.html` (final first, then record order). Round 1 stays bound to the accepted variant review, so injecting round-1 pages would widen what passes. `display_names` keys are served paths (`parsePresentation` validates them against links).

## Q4 gates (agree on evidence, differ on fonts)

- (B,C,D) loop-round evidence requires the staged HTML set to equal index plus `final.html` plus the recorded pages; missing or extra staged HTML fails. `review: none (refine round)` stays; extra pages carry no accepted-review claim (B,C).
- (D) evidence `files[]` is sorted (check-review-evidence.ts `stagedFiles` `out.sort()`), while restyle-prepare reads card order from `publish.json` `files[]`; a nested path sorting before `final.html` flips gallery cards on restyle.
- Fonts: `check-font-delivery.ts` `checkDir` scans only top-level `index.html`, `final.html`, `variant-*.html`, so a nested extra page escapes the gate (B,C,D). (C,D) scan every `.html` under the checked dir recursively; (B) scan the declared pages, since a recursive scan also hits the shared mockups-dir caller (`variant-assembler`), which C also flags. (D) `note.assets_root` resolves against the checked dir root; a nested page needs `dirname(page)`.

## External operations (B,C,D)

- None added. Upload, `ensure-review-link` and the served fetch are unchanged; any live call needs an operator grant (4a). Proof is a local fixture run of gallery, stage, evidence and font check with `final.html` plus an outside-root page.

## Where slots differ

- Record lifetime: per round (C) versus carry forward (D).
- Font scan: recursive over the checked dir (C,D) versus declared pages (B).
- D's prior-round staged fallback for roots.
