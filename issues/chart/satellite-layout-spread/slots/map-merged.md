# Merged opening map: satellite-layout-spread

Slots: A (claude), B (codex), C (pi). Sources: map-A.md, map-B.md, map-C.md in this folder. Live source read on framework main 905eb1491, 2026-10-21. S = `.claude/skills/dev-render-satellite`.

## Facts

- M1 Nothing on main fixes #321, #326 or #340; the spread (b5d232e1c, 3bece9086) predates the reports (A,B,C).
- M2 #321 is live: `prepareSite` (`S/scripts/photo-gate.ts`) runs the bundle prepare, `runPipeline` (`S/scripts/site-dist.ts`) calls `resolveVariantAssignment`, which persists `seededAssignment` when no file exists; `ensureNetworkAssignments` writes only missing files (A,B,C).
- M3 Bundled versus source split: site-dist, variant-assignment, render-page and styles are frozen into each bundle; photo-gate.ts, render-sites.ts and run-sites.ts run from source and import the source variant-assignment.ts. A source-side fix reaches every pinned version; a bundle-side fix reaches only a future version (C; A,B agree after reading).
- M4 `source` enum is `seed|fixture|review`, parsed inside every shipped bundle, and the spread also writes `seed`, so no new provenance value can be written for old-version sites; a lone seed is recognisable by recomputing `seededAssignment` (C).
- M5 Package sizes are 5, 10, 15 (`satellite-network-config.schema.json` `package.size`, `sites` must match). Both pair pools are 3x2 = 6 (`S/modules.json`, `S/renderers/1.8.4/modules.json`). A probe of `assignNetworkPairs` halts `VARIANT_SPREAD_EXHAUSTED` at 10 and 15 (B). `test/package-pool-size.test.ts` ties package size to other pools but not to variant pairs (C).
- M6 hero-plain and hero-lede differ in source (`heroModule`: plain is centred title only with larger padding, lede adds the meta description); a browser test asserts separation. The thin edge is an empty or short meta description, or a hero photo (A,B,C).
- M7 #326 mechanism: `runPhotoGate` calls `resolveRendererVersion` without an upgrade, so a site with no `07-build/build-record.json` resolves the current `RENDERER_VERSION`. The halt text (file 1.7.0, renderer 1.8.4) fits a gated but unbuilt site after a framework update; the photo gate runs before the first build in satellite-network-v2 (A). B and C read the same code and note the gate never reads an upgrade; C adds that network-build migrates per site but halts `PHOTO_PLACEMENT_STALE` inside the bundle and stops at the first failed site, so a failing build is no recovery route.
- M8 #340 is live: producer prose asks to vary placements across sites; the reviewer fails on equal type sets; four types give 15 non-empty sets and one-photo sites only 4; any photo finding halts `PHOTO_REPAIR_REQUIRED` with no repair entry (`verify-rendered-review.ts` `mergeReviewFindings`) (A,B,C).
- M9 `satellite-viewport-fit` (open, plan.synthesis) edits `heroModule` hero-plain markup and `templates/styles.ts`, and freezes a version above its base and 1.8.6 (A,B,C).
- M10 `ensureNetworkAssignments` capacity-checks every uncovered config site even for a subset build, and recorded duplicate pairs collapse in a Set, so capacity passes while review later fails (C).
- M11 Rerunning the gate with a placements file that omits a site defaults that site's entries to empty, erasing its placements (C, not in any report).

## Forks and positions

D1 · Who writes a site's first assignment (#321)
- Shared network pre-pass called by the photo gate before `prepareSite` and by network-build, so prepare finds a file and writes nothing; preview and build agree; source-only, reaches pinned versions (A,B,C).
- Prepare stops persisting (bundle change): only future versions, preview differs from build (rejected A,B,C).
- Build re-spreads later: layout changes after the preview (rejected A,B,C).

D2 · Existing lone seeds in consumer networks
- Re-spread a file only on a site with no build record and only when its slots equal the recomputed `seededAssignment`; halt naming both sites when two recorded files share a pair (C; A agrees after M4).
- Re-spread every seed on unbuilt sites each run (A's first view): later partial builds reshuffle previewed layouts (dropped by A).
- A deliberate one-time repair with provenance recorded (B): provenance cannot be written for old versions (M4).

D3 · Unbuilt site's stale renderer pin (#326)
- The shared pre-pass migrates an unbuilt site's assignment (and an upgrade-listed site's, in build) to the resolved version before any occupancy scan; a module missing from the target table re-spreads the unbuilt site; then the normal gate path re-records hashes (A; B close: one shared migrate-then-prepare path for gate and build).
- A hash-refresh path that skips prepare and revalidates targets (C): also covers post-gate edits with no version change, but adds a mode and leaves build halting on the stale file for a site with no upgrade.
- Skip the version check in prepare (rejected A,B,C: bundle-only, silent migration).

D4 · Pool size (#321)
- Grow both pair pools above 15 with visibly different modules and a new frozen version; keep the pair rule (A,B,C). Shape: 4x4 = 16 per axis for headroom over 15 (C); at least 15 (B); 5x3 named as one candidate (A,B).
- Weaker rule (full tuple or combined main+chrome): no new modules, weakens the visible standard (rejected A,B,C).
- Cap package size (rejected A,B,C).
- Extend the package-pool guard test to the variant pair pools (C).

D5 · Freeze sequencing
- New-module work bases after `satellite-viewport-fit` merges and freezes the next unused patch; old folders and expectation files byte-identical (A,B,C). A saw this as merge-time rebase only; B and C as an ordering dependency.

D6 · Placement mix (#340)
- One TypeScript signature function, gate halts before writing `photos.json` on a collision with any config peer, verify script recomputes it, both prose rules cite it; signature a count vector per type, or per (page kind, type), with a stated scope for small photo counts (C; A's first view).
- Reviewer stops failing on type-set equality; photo findings stay for concrete defects; producer keeps choosing by page fit; accept reuse when the photo budget forces it (B).

## Pitfalls and removers

- R1 Occupancy scanned before migration (LESSONS 2026-09-29): migrate all affected sites before any scan in both callers; mixed upgrade plus missing-file case as a done-criterion (A,B,C).
- R2 A fix that lands only in the bundle never reaches pinned sites: test through the real gate and build entry points (C,B).
- R3 New `source` value or slot breaks old bundles: keep `seed` and five slots; new modules only in the new version's table (C).
- R4 Pool exactly 15 with recorded duplicates is unsatisfiable while capacity passes: headroom plus duplicate-pair halt (C).
- R5 Gate writes assignments then halts on bad placements: files are valid spread output, rerun writes nothing; state it as a criterion (C).
- R6 Two leaves freeze the same number, or re-record shipped expectations: sequence and byte-identical check (A,B,C).
- R7 The handoff "TypeScript only, never .js" line in the brief was A's misstatement: leaves edit `.ts` sources and Markdown rules, and `freeze-renderer.ts` writes the generated frozen bundle; no hand edit of generated `.js` (B raised; A corrects).
- R8 Already-built consumer networks do not heal from a merge: renderer_upgrade plus a review repair round, stated in the close text (C).

## Proposed split

- Issue `variant-spread` (#321, #326): leaf `network-assignment-prepass` (D1, D2, D3); leaf `variant-pool` (D4) blocked by `satellite-viewport-fit` (D5). (A,B; C splits the hash path into its own leaf.)
- Issue `placement-mix` (#340): one leaf (D6).

## Where slots differ

- D3: migrate-in-pre-pass (A,B) versus hash refresh without prepare (C).
- D6: shared signature check (C) versus reviewer drops set equality (B).
- D5: ordering dependency (B,C) versus rebase at merge (A, first view).
