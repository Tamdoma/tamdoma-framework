# Brief: capture-inputs-stamped

## What

The committed client-voice website capture inputs meet write-content prep's current contract, so every `capture-website.ts` case that runs prep gets past its scripted steps (Step 4 `map-unit-types.ts`, Step 5c `carry-wireframe-briefs.ts`) without a paid session.

- The shared set under `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/`: `ia/ia.md` holds a `## Page Hierarchy` tree in place of the flat `## Page Inventory`, and `page-plan.yaml` is stamped from it by the real `stampPlan`.
- The rewrite case owns a complete set under `website/inputs/rewrite/`: its `ia/ia.md` becomes a tree, a new stamped `page-plan.yaml` lists its six routes, `meta-mapping.md` moves to the Quick Reference layout with an H1 column, and a new `wireframes/` set covers its six routes with one page brief per service route.
- `capture-website.ts` `prepHandoff` roots `page_plan_path` and `wireframes_path` at the case's input root, as it already does for `ia_path` and `meta_mapping_path`.
- One test beside the composition capture-input test in `recording-driver-inputs.test.ts` runs the scripted prep steps over the inputs each capture-website prep case sends, reading the case list from `capture-website.ts`.

## Why

`5a5b8299f` made prep read page identity from a stamped page plan. The committed website inputs were never brought to it, so repeats-move-to-verify's two paid rewrite captures halted in prep with `PAGE_PLAN_UNSTAMPED` (Tamdoma/tamdoma-framework#761). After that stamp, the rewrite case would still halt on its meta-mapping (`H1_MISSING`) and on wireframes that list no stem for its two extra service pages (`ROUTE_STEM_MISSING`). The replay tests read only recorded output, so nothing catches stale inputs before a paid run.

repeats-move-to-verify lists this leaf in `blocked-by`: it consumes the rewrite input set and the shared page plan this leaf commits, and its new rewrite capture grant starts once this leaf merges.

## Done-criteria

1. For every case `capture-website.ts` sends through `prepHandoff` (happy, stop, neutral, no-voc, no-voc-approved, rewrite), `map-unit-types.ts` exits 0 on the case's `page_plan_path`, and `carry-wireframe-briefs.ts` exits 0 over specs built from that map output, with the case's `wireframes_path` and `meta_mapping_path`, in create mode and in rewrite mode for the rewrite case's selected units (`REWRITE_ROUTES`). With the export and the test in place and the input files still as on the base commit, the same run exits 1 with `PAGE_PLAN_UNSTAMPED`. Proof: the leaf's own test, red before the input change and green at head. (A,B,C)
2. The rewrite page plan's mapped `output_relpath` values, prefixed with the content root as `extractRewriteIds` joins them (`abs(CONTENT_REL) + '/'`), are the `spec_path` values of `website/inputs/rewrite/site/manifest.yaml`, the set `extractRewriteIds` joins after the paid write sessions. (A,C) Proof: the same test.
3. Each committed page plan equals what `stampPlan` writes from its committed IA tree, so re-stamping changes nothing. Proof: the same test.
4. The shared inputs still reproduce the recorded happy specs (`website/happy/artifacts/.../unit-specs`): Step 4's `unit_id`, `unit_type` and `output_relpath` equal each recorded spec's values, and its `page_title` and `has_child_pages` equal the recorded `inputs.page_title` and `inputs.has_child_pages` on the specs that hold those keys (the custom-page units services and new-patients), (A,B,C) and Step 5c over a copy of the recorded specs changes no byte. So happy, neutral, no-voc-approved, refine and repair are not re-recorded. Proof: the same test.
5. Each rewrite service page's carried `service-intro` brief cites that page's own service record (`services/<unit_id>.md`), never another page's. Proof: the same test.
