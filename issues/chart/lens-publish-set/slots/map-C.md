# Map C: lens-publish-set (seat C, read 2026-11-05)

Locks applied: 1a record the publish set once and delete the second derivation, 3a checks cover every published page, 4a framework only with no live upload, 7a existing sessions work next round with no migration.

## System in one pass
- Stocks: the variants folder (`final.html` canon), the staged set under `_lens-publish/round-NNN`, the remote mirrored upload, `publish.json`, and the `session.json` round row.
- Flows: `intendedHtmlFiles` decides pages, gallery links them, stager copies pages plus asset closure, evidence and font checks gate, upload mirrors with remote prune, `ensure-review-link` runs, Step 6 writes `publish.json` and the session row.
- Broken loop: the publish set is derived twice. Gallery can take `--files`, the stager cannot, so they disagree, the mirror prunes whatever was not staged, and the operator hand-stages and hand-writes state outside the skill. Each hand fix makes the skill less trusted next round.

## Forks
F1. Where is the publish set recorded once?
- Options: O1 a new optional handoff input serialized to a loose file in `_lens-review/` beside `gallery-presentation.json`, outside the publish dir, read by one resolver. O2 a second `--files` on the stager. O3 inside `gallery_presentation`. O4 in `session.json` or the active set (`_variant-assignments.yaml`).
- Pick O1. Reason: `gallery-presentation.json` is the working-input precedent in Step 2 of publish.md, the handoff schema is `additionalProperties: false` so the input must be declared there and in publish.md frontmatter, and one resolver (extending the `intendedHtmlFiles` reading layer) feeds gallery, stager and evidence so divergence cannot exist. O2 keeps two lists that can disagree and prune a client page. O3 mixes presentation with the serving set and restyle replays presentation, so a restyle could change what is served. O4 needs a session schema change (breaks 7a) or bends variant selection semantics, where one selection collapses the set to one artifact.
- Cost and later: new input plumbing in schema, publish.md and two scripts. Gallery `--files` stays for restyle only, repainting the recorded `publish.json` set; two list mechanisms with different authorities is a naming trap to state plainly in publish.md or the next operator uses the wrong one.

F2. What is one record entry for a page outside `variants_dir`?
- Options: O1 a source root directory mapped to a served prefix, pages listed relative to that root, files staged at prefix plus path relative to root. O2 per-file source path plus free served path. O3 require extra pages to live inside `variants_dir`.
- Pick O1. Reason: relative asset references keep working only when the tree shape is preserved, and the stager already stages non-index pages through `mockupDependencyFiles(entry, root)`, which refuses missing or outside-root and symlink-escaping files, so an extra root reuses that exact closure with its own root. `localAssetRefs` stays index-only, as today. O2 flattening or renaming breaks relative references silently and invites served-path collisions. O3 creates a second copy of the mockups that goes stale.
- Cost and later: `intendedHtmlFiles` returning `string[]` cannot carry an outside source, so the resolver must return source, root and served path per page while keeping the exported function working for current callers and tests. The stager copy plan becomes source-to-served pairs and must refuse collisions (extra vs `final.html`, `index.html`, or another root, and same served asset with different bytes) instead of overwriting by copy order. References escaping the extra root, including into `variants_dir` assets, refuse; sharing assets across roots stays impossible until someone records a wider root.

F3. Does the record add to the default set or replace it, and in which rounds?
- Options: O1 loop rounds only, record appends to `final.html`, final first then record order. O2 record replaces the intended set in any round.
- Pick O1. Reason: #560 asks for canon plus extra page types, and round 1 is bound to the accepted variant review, so a record that can inject round-1 pages widens what passes. Record order is gallery order, and `display_names` keys must be served paths because `parsePresentation` validates them against the linked file list.
- Later: a loop round with no `final.html` still publishes nothing even with extras recorded. If a future round 1 needs extra page types, that is a new review-evidence question, not a flag to add now.

F4. How do the gates cover extra pages?
- Evidence: `check-review-evidence.ts` in loop rounds only requires a staged `final.html` but hashes every staged file recursively, so staged extras already land in the Step 6 hash list. Options: O1 it also reads the record and requires the staged HTML set to equal index plus `final.html` plus recorded served pages. O2 leave it as is.
- Pick O1, keeping `review: none (refine round)`. Reason: O2 accepts any stray staged HTML and never notices a missing recorded page, so the gallery can link a page the mirror then prunes. Cost: one more reader of the same record, no new list. Later: extras reach the client with no review record, same as refined canon today; if that stops being acceptable, the fix is a review producer for page mockups, not a weaker gate here.
- Fonts: `check-font-delivery.ts` `checkDir` scans only top-level `index.html`, `final.html` and `variant-*.html`, so a nested extra page escapes the gate completely today. Options: O1 scan every `.html` under the given dir recursively, reporting paths relative to it. O2 pass the recorded page list to the font check.
- Pick O1 for the staged publish dir. Reason: the staged dir is already the complete intended serving set, so scanning it needs no second list, and 3a says records decide. Cost and later: this script is shared (publish, restyle, variant-assembler on a mockups dir), so recursive scanning can newly fail dirs holding snapshot or stray HTML; that blast radius must be checked against the mockups-dir caller before landing, or the recursion is scoped by an explicit flag the publish steps pass. Pages whose embedded font note is missing will start failing, which is intended, but the real Korvat pages may need notes before their next publish.

F5. Does the record carry across rounds, and what writes state?
- Options: O1 the handoff input decides each round, omission means no extras and the mirror prunes them. O2 carry forward from the previous `publish.json` files list until changed.
- Pick O1 as the stated rule. Reason: Step 3 already defines the staged dir as the complete intended serving set and omission is how removal works everywhere else in this flow. Cost: an operator who forgets the input unpublishes client pages silently; the Step 6 report or evidence output should name pages dropped versus the previous round so the omission is visible before upload. O2 makes stale pages immortal and adds a second authority next to the record.
- State: no new writer. `publish.json` files come from the evidence hash list over the staged set, and `restyle-round.ts` `classifyRoundFiles` already treats every recorded `.html` except index as reviewed, so extras survive a later restyle with no change. There is no publish-state script for the normal flow (only `restyle-publish-state.ts`), so Step 6 assembly stays prose over the evidence output; that is acceptable only while the hash list is copied verbatim.

## Practitioner questions and pitfalls
- Q1: Is omitting the record next round understood as unpublishing those pages, or will operators expect them to persist? This decides F5.
- Q2: Do page-type mockups always arrive as one folder per set with assets inside it, or do pages reference shared assets above their folder? Above-root references refuse under F2.
- Q3: Who reviews extra page mockups before the client sees them, if anyone? Today loop rounds record `review: none`.
- Q4: Are default gallery names from filenames acceptable client-facing text, or must the operator supply `display_names` keyed by served path?
- Pitfalls: gallery (Step 2) runs before staging and does not check that linked files exist, so a missing extra leaves a written `index.html` in `variants_dir` before the stager halts; rerun must converge. Root-absolute references in extra pages resolve against their root in the dependency closure but can still fail the upload prefix-safety contract at Step 3. A shared asset name with different bytes across roots must refuse, not last-copy-wins. Never-staged extensions and dirs must apply per root, not only under `variants_dir`.

## External operations and proof
- The fix calls no new external operation. Existing ones stay: `bun run integration lens upload` (mirror with prune), `ensure-review-link`, and the Step 5 served-content fetch. A live proof of any of these needs an operator grant under 4a.
- Proof required before handoff: a local fixture run of the real chain (generate gallery, stage, evidence, font check) with `final.html` plus an outside-root page and its assets, showing the staged set, gallery links and hash list all name the extra page; plus failing cases for a missing recorded page, a font-stale extra page, and a served-path collision.

## Evidence
- Operator tier: INTAKE.md (#560, Korvat round 3 workaround, 2026-11-04) and signposts section Taken, read 2026-11-05.
- Better-than-training (inspected code, 2026-11-05): `stage-publish-set.ts` `intendedHtmlFiles`, `localAssetRefs`, main copy loop; `generate-gallery.ts` main `--files` validation, `galleryVariantFiles`, `parsePresentation`, `deriveVariantDisplay`; `check-review-evidence.ts` loop-round branch and `stagedFiles`; `check-font-delivery.ts` `checkDir`; `mockup-dependencies.ts` `readMockupDependencies`, `mockupDependencyFiles`; `active-set.ts` `readActiveSet`; `review-state.ts` session and round types; `restyle-round.ts` `classifyRoundFiles`; `restyle-prepare.ts` `--files` from `publish.json`; `lens-connector-handoff.schema.json` inputs; publish.md frontmatter inputs and Steps 1-6.
- Model-knowledge: mirror prune and relative-reference reasoning where not tied to a function above.

## Fog
- How an embedded font note `assets_root` should resolve for a page staged under a served prefix, since `checkDir` resolves it against the checked dir root; a nested extra page could false-pass or false-fail until this is stated.
- Whether Step 6 publish-state assembly being prose (no script) is itself part of the hand-writing complaint in #560, or only the hand staging was. If prose assembly is in scope, F5 changes.
- The real Korvat page folders and their asset layout are outside this repo under 4a, so F2 root shape is fitted to the intake description only.
