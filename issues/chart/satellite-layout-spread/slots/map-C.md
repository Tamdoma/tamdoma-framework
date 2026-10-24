# Territory map C: satellite-layout-spread

Slot C, blind. All live-source reads 2026-10-21. Tiers: operator = INTAKE.md reports; practitioner = learnings/LESSONS.md; live = source inspected in this repo (better-than-training); model = my reasoning.

## 1. Grouping and already-fixed check

Keep one chart, split into separate leaves. #321 and #326 share one root: the photo gate's bundle `prepare` runs `resolveVariantAssignment`, which both writes a lone per-site seed and halts on a version mismatch. #340 is a different mechanism (a reviewer rule the producer rule cannot satisfy) with no code dependency on the other two. It belongs in this chart only as its own leaf. Merging #340 into a variant-assignment leaf would mix two checkable outcomes and three skills.

Nothing is fixed on framework main. Evidence:

- F1. `resolveVariantAssignment` still persists `seededAssignment` when the file is missing, and halts `VARIANT_ASSIGNMENT_INVALID` when the file version differs from the running bundle. `prepare` reaches it through `runPipeline` before writing the preview. [live: .claude/skills/dev-render-satellite/scripts/variant-assignment.ts `resolveVariantAssignment`; scripts/site-dist.ts `runPipeline`, `prepareSiteDist`]
- F2. `ensureNetworkAssignments` still writes only missing files and never touches recorded ones, so a gate-written seed blocks the spread forever. [live: scripts/variant-assignment.ts `ensureNetworkAssignments`]
- F3. `photo-gate.ts` has no `--upgrade` argument, never reads a pending upgrade, never calls the spread or the migration, and always runs `prepareSite` per site before consuming placements. `runPhotoGate` resolves each version via `resolveRendererVersion` without an upgrade. [live: scripts/photo-gate.ts `prepareSite`, `runPhotoGate`, `parseArgs`]
- F4. Pool is still 3 hero x 2 columns = 6 and 3 header_nav x 2 footer = 6 in renderer 1.8.4, which is also the source `RENDERER_VERSION` and the highest frozen folder. [live: .claude/skills/dev-render-satellite/modules.json; renderers/1.8.4/modules.json; scripts/render-sites.ts `RENDERER_VERSION`]
- F5. The reviewer still defines placement mix as the set of `entries[].placement` values, and `mergeReviewFindings` still halts `PHOTO_REPAIR_REQUIRED` with no repair entry for photo findings. [live: .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md Step 3 Photos and Step 4 findings map; .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts `mergeReviewFindings`]
- F6. Git history since 2026-10-18 on all these paths shows only unrelated fixes and freezes up to 1.8.4. The spread itself dates to 2026-09-29 (b5d232e1c), before all three reports. [live: `git log --since=2026-10-18` on the named paths]

One correction to #326's suspected cause: in network-build, `migrateVariantAssignment` does run per site before the bundle, so migration is not blocked by the stale check. The build still halts `PHOTO_PLACEMENT_STALE` inside the bundle (`loadPhotos` runs before assignment resolution), the loop breaks on the first failed site, and later sites never migrate. So the accidental path "fail a build, then re-run the gate" migrates at most one site per failed build and writes failed ledger receipts. It is not a usable path. [live: scripts/render-sites.ts `renderSites`; scripts/site-dist.ts `loadPhotos`, `runPipeline`]

## 2. Facts that bound every fork

- F7. Network size is bounded by the config schema: `package.size` is one of 5, 10, 15 and `sites.length` must equal it. Target scale for any distinctness rule is 15 sites. [live: .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json `package`, `sites`]
- F8. A guard test already ties the largest package size to the contact-pair pool and the identity pool, but not to the variant pair pools. That missing guard is why a pool of 6 shipped against a package of 15. [live: .claude/skills/dev-render-satellite/test/package-pool-size.test.ts]
- F9. Bundled vs source split decides what a fix reaches. The frozen bundle contains site-dist, variant-assignment, render-page and styles. photo-gate.ts, render-sites.ts and run-sites.ts run from source in a consumer install. A change to `resolveVariantAssignment` reaches only sites on a future frozen version. A change in photo-gate.ts or the render-sites pre-pass reaches every pinned version immediately, because those callers import the source copy of variant-assignment.ts. [live: scripts/render-bundle-entry.ts; scripts/freeze-renderer.ts `main`]
- F10. The assignment `source` enum is `seed|fixture|review`, enforced by `parseVariantAssignment` inside every shipped bundle. The network spread also writes `source: 'seed'`. So no new source value (for example `network`) can be written for a site on an old renderer, and a lone seed cannot be told apart from a spread seed by the file alone. It can be told apart by recomputing `seededAssignment` and comparing slots. [live: scripts/variant-assignment.ts `VariantAssignment`, `parseVariantAssignment`, `ensureNetworkAssignments`]
- F11. hero-plain and hero-lede do not render alike in the fixture: plain drops the lede paragraph, centers the container with flex, and uses larger padding. A browser test asserts at least 24px separation on h1 x, hero height, or lede presence for every header pairing. The untested edge is a page with an empty or very short meta description plus a long title, where the difference shrinks to centering and about 24px of padding, and pages carrying a hero-background or hero-image photo. [live: scripts/render-page.ts `heroModule`; templates/styles.ts `tokensToStylesheet`; test/variant-geometry.test.ts hero geometry describe]
- F12. The renderer refuses unknown modules loudly (`VARIANT_MODULE_UNRENDERED`), and `RENDERED_MODULES` in render-page.ts is a second hardcoded module list that modules.json must stay a subset of. The geometry test has its own hardcoded `HEADERS` and `HEROS` lists, so a new module is silently untested unless those lists change or the test reads modules.json. [live: scripts/render-page.ts `RENDERED_MODULES`, `heroModule`; test/variant-geometry.test.ts]
- F13. `ensureNetworkAssignments` counts every config site with a missing, unparseable, or other-version file as uncovered, including non-target sites, and capacity-checks that full count. A partial build in a fresh 15-site network halts `VARIANT_SPREAD_EXHAUSTED` today even for 2 target sites. Recorded duplicate pairs collapse in a `Set`, so two recorded sites sharing a pair pass capacity and only fail later in rendered review. [live: scripts/variant-assignment.ts `ensureNetworkAssignments`, `recordedPairSlots`]

## 3. Material forks

### D1. Who writes a site's first assignment (#321)

- O1. Gate pre-pass: `runPhotoGate` calls the network spread for all plans, grouped by resolved version, before the `prepareSite` loop. Prepare then finds a file and writes nothing. Source-only, works for every pinned version (F9), preview and final layout agree. Cost: the gate now owns assignment writes, and must not duplicate the render-sites pre-pass logic. Share one helper.
- O2. Prepare stops persisting: `resolveVariantAssignment` computes in memory during prepare. Removes the side effect at the root, but only in a future frozen bundle (F9). Old bundles keep seeding, so O2 alone does not fix pinned sites. It also makes the preview use a lone seed that the build later overrides, so photos get judged against a layout that will change.
- O3. Build re-spreads: leave the gate alone and let `ensureNetworkAssignments` rewrite seed files. Needs D2's detection rule and changes layout after the operator saw the preview.

Recommendation: O1, with the render-sites pre-pass kept as the same shared call for gate-less builds. O2 is a good second step inside any future freeze, not a substitute.

### D2. Existing lone-seed files in consumer networks

- O1. Never rewrite recorded files (current contract). Stuck networks need an operator step: delete seed files on unbuilt sites, then re-run the gate. Framework cannot do this for them.
- O2. Re-spread a file only when its slots exactly equal the recomputed `seededAssignment` for that site, seed and version, and the site has no build record. Nothing reviewed or deployed depends on an unbuilt site's assignment, and every hero module accepts the same photo placements, so judged placements stay valid. A spread result that coincidentally equals the lone seed gets recomputed to the same deterministic spread, so the rewrite is harmless.
- O3. Re-spread all `seed` files including built sites. Changes live layouts and invalidates prior review. Reject.

Recommendation: O2, plus a halt (not a rewrite) when two recorded files already share a pair (F13), naming both sites. That converts an expensive review loop into a plan-time error.

### D3. Pool size vs a smaller distinctness rule (#321)

The writer and the reviewer already agree on the pair rule: no two sites share (hero, columns), and none share (header_nav, footer). [live: rendered-satellite-review.md Step 3 main and chrome paragraphs]. At 15 sites (F7) each pool needs at least 15 pairs, plus headroom for recorded review-pinned pairs.

- O1. Grow the pool, keep the pair rule. Cheapest arithmetic reaching 15 with headroom is 4 x 4 = 16 or 5 x 4 = 20 per dimension. Either way about 6 new modules across hero, columns, header_nav and footer. Each needs a render case, styles, a place in `RENDERED_MODULES`, geometry separation proof, and reviewer text naming it. Requires a new frozen version (D6). Old pinned networks stay capped at 6 until they run a renderer_upgrade. Exactly 15 is not enough: one recorded duplicate pair makes the network unsatisfiable while capacity still passes (F13).
- O2. Smaller rule, no new modules: distinct full 5-slot tuple (72 combos) or distinct combined (main pair, chrome pair) (36). Tuple-distinct sites can still look identical on the home page, because hierarchy only shows as breadcrumbs below depth 0. The reviewer's per-region P2 entries would have to be redefined to judge regions jointly, which weakens the visible-distinctness guarantee the operator reports as the point of the network. [operator: #321 urgency; model]
- O3. Cap package size at 6. Contradicts the sold packages (F7). Reject.

Recommendation: O1 if the pair rule is the operator's real footprint standard, which #321's expected behavior states plainly. But this is the one fork with real design cost and no human approval inside an autopilot leaf, so the chart should confirm the standard before handoff (Q3). Whichever way it goes, extend the F8 guard test to the variant pair pools so pool and package cannot drift apart again.

### D4. Getting past a pending renderer_upgrade (#326)

- O1. Re-record hashes without prepare: a gate path that re-reads the existing `photos.json` entries, revalidates them exactly as `buildPhotosDoc` does (schema, `validatePhotoEntries`, `listPhotoTargets`), and rewrites only `_content_hashes` for current page bodies. No bundle spawn, no assignment touched, no renderer pin written. Source-only, reaches every version, and also covers post-gate edits with no upgrade pending. Note the current `--reply done` rerun is dangerous here: a site missing from the placements file gets entries defaulted to empty and its placements erased. [live: scripts/photo-gate.ts `buildPhotosDoc`, `runPhotoGate`]
- O2. Gate accepts `--upgrade` and migrates before prepare. Reuses `migrateVariantAssignment` from render-sites.ts. But the gate's stated contract is that it never writes a renderer pin, and migrating the assignment file is effectively a pin: a later build without `--upgrade` on a site with an old build record would then halt on the migrated file. [live: scripts/photo-gate.ts header; subroutines/phases/photo-gate.md]
- O3. Skip the version check in prepare (render the preview with the old file's slots when they exist in the new table). Only reaches sites through a new frozen bundle (F9), and silently previews a migration that has not been recorded.
- O4. Migrate all sites up front in network-build. Fixes ordering (and the occupancy lesson below) but the build still halts on stale hashes. Necessary hygiene, not a fix for #326 by itself.

Recommendation: O1 as the #326 leaf, O4 folded into the D1 leaf as ordering hygiene.

### D5. What a distinct placement mix means, and who owns it (#340)

- O1. Keep the set rule, make the producer obey it by dropping a type per site. Only 15 non-empty sets exist, exactly the package maximum, with zero headroom, and sites with 4 or more photos must omit a good placement. The #340 workaround did exactly this by hand. [operator: #340]
- O2. Count vector per placement type (how many of each type, ignoring pages). A 6-photo site has 84 possible vectors, so 15 sites fit easily when each site has 3 or more photos. Two-photo sites have only 10 vectors, so a network of 15 two-photo sites still cannot pass. Any fixed finite signature has a scale where it fails, so the rule needs a stated scope, for example it applies only between sites with the same photo count, or only when both sites have at least N photos.
- O3. Count vector per (page_kind, placement). Larger space and closer to what actually looks templated (same placement on the same kind of page on every site). Too hard for a placement agent to compute by reading prose, so it requires a script check that reports collisions.
- O4. Drop the mix fail to advisory. Removes the footprint guard entirely. Needs an operator call on detection value (Q5).

Ownership fork, independent of the definition: the producer must own it, because the reviewer's photo finding produces no repair entry and dead-ends the gate (F5). Put one exported signature function in TypeScript, have photo-gate.ts halt before writing `photos.json` when an affected site's signature collides with any config peer (including read-only peers from earlier cycles, which the placement lane already reads), and have verify-rendered-review.ts recompute the same signature so a reviewer photo finding that does not match the shared definition cannot halt the gate. Both markdown rules then quote the function's definition instead of restating it. This is the lessons file's rule: share one function between writer and checker, and prove the check is satisfiable at target scale. [practitioner: learnings/LESSONS.md 2026-09-29 integration-deferred line]

Recommendation: O2 or O3 with producer ownership. O3 if the operator's concern is templated look, O2 if it is simple fingerprint variety.

### D6. Freeze sequencing against satellite-viewport-fit

Collision is real but only if D3 chooses O1 (new modules). The viewport-fit leaf will freeze a version numbered above both the highest `renderers/` folder on its base and 1.8.6, because consumers already hold local 1.8.5 and 1.8.6 freezes (#340's network ran a 1.8.5 that does not exist here). It edits render-page.ts hero-plain markup and templates/styles.ts, the same files new modules would edit, plus `RENDERER_VERSION` and modules.json `renderer_version`. [live: issues/open/satellite-page-fit/satellite-viewport-fit/brief.md criterion 5 and design.md Q1 note]

- O1. Sequence: viewport-fit lands first, the pool leaf bases on it and takes the next number above its base's highest folder and 1.8.6. One freeze per leaf, old expectation files byte-identical.
- O2. This chart avoids a freeze entirely (D1 O1, D4 O1, D5 producer check are all source-side). Then there is no collision at all, and D3 must take O2 or wait.

Recommendation: O1 ordering if D3 grows the pool. Never let two leaves freeze the same number, and never re-record old versions' expectations to make a failure disappear. [practitioner: learnings/LESSONS.md 2026-09-29 frozen renderer suites line]

## 4. Questions a practitioner would ask

- Q1. Determinism under growth: `assignNetworkPairs` prefers each uncovered site's position in the sorted list plus one sha256 rotation of `networkId|version`. Adding a site mid-list shifts later uncovered sites, and every network uses site-1..site-N with the same pair order up to that single rotation. Is cross-network pair-sequence similarity a footprint concern, or only within-network? Recorded sites are stable either way. [live: scripts/variant-assignment.ts `assignNetworkPairs`; model]
- Q2. Is the preview allowed to differ from the final layout? Any option that lets prepare use a throwaway assignment (D1 O2) says yes. If not, D1 O1 is forced.
- Q3. Is the pair rule the operator's actual distinctness standard, worth about 6 new designed modules and a freeze, or is tuple distinctness enough? This decides D3 and the whole cost of the chart.
- Q4. What geometry bar makes a new module "look different" without a human in the leaf? The existing bar is 24px separation on named rects at 1440 plus no overflow at 360. New columns and footer modules need their own named measurements, since the current matrix only separates header and hero geometrically and treats columns and footer structurally. [live: test/variant-geometry.test.ts]
- Q5. For #340, what is the mix rule actually defending against: a crawler fingerprinting DOM structure, or a human seeing templated sites? The answer picks O2 vs O3 vs O4 in D5.
- Q6. Shipped-version expectations: every freeze in this repo re-records expectations for the new version only and verifies all shipped versions still reproduce. Does the pool leaf's 15-site proof belong in the renderer's own test fixtures at temp site roots (fast, no network replay) rather than the fixture network? The variant-assignment test already works this way. [live: test/variant-assignment.test.ts `siteRoot`]
- Q7. Should a partial build (`--sites`) capacity-check only its targets plus recorded occupancy, instead of every uncovered config site (F13)? Changing it makes small builds work in a 15-site network before the pool grows, but lets a network drift into an unsatisfiable state that only fails when the last sites build.

## 5. Pitfalls and what removes each

- R1. A fix lands in a bundled file and silently never reaches pinned sites (F9). Remover: done-criterion per leaf naming which copy runs, and at least one test through the real gate or build entry point, not only the source function.
- R2. Occupancy scanned before migration assigns an upgrade site's preserved pair to a missing-file site. Already in render-sites (`ensureNetworkAssignments` runs before the per-site `migrateVariantAssignment` loop) and would be copied into the gate by D1 O1. [practitioner: learnings/LESSONS.md 2026-09-29 occupancy line; live: scripts/render-sites.ts `renderSites`] Remover: migrate all upgrade sites before any occupancy scan in both callers, with a mixed upgrade-plus-missing fixture test.
- R3. A new `source` value or slot breaks old frozen bundles at parse or render time (F10, F12). Remover: keep `source: 'seed'`, keep the five slots, and add modules only in the new version's table.
- R4. Pool sized at exactly 15 passes its own capacity check while recorded duplicates make the network unsatisfiable (F13). Remover: headroom above 15, a duplicate-recorded-pair halt (D2), and the F8 guard extended to variant pools.
- R5. Hash refresh blesses a moved inline target: an edit can shift block indices while the entry stays schema-valid. Remover: refresh revalidates targets against current bodies (D4 O1) and prints which pages changed; done-criterion includes a target-removed fixture that halts instead of refreshing.
- R6. Gate writes assignments, then halts on invalid placements, leaving half-written network state. Remover: none needed beyond idempotence. The files are valid spread output and a rerun writes nothing new. Make that a stated done-criterion so nobody "fixes" it with rollback logic.
- R7. Two leaves freeze the same renderer number, or a leaf re-records a shipped version's expectations to go green. Remover: D6 O1 sequencing plus a byte-identical check on pre-existing `renderers/<v>/` folders and expectation files, as the viewport-fit brief already requires.
- R8. #340's signature gets defined twice in prose again and drifts. Remover: one TypeScript function used by both the gate and the verify script (D5), plus a satisfiability proof at 15 sites with realistic photo counts before handoff.
- R9. The gate mix check reads only affected sites, so a peer placed in an earlier cycle re-creates the review dead-end. Remover: signature scan covers every config site's existing `photos.json`, mirroring the occupancy scan pattern.
- R10. Consumer networks already built on repeated pairs do not heal when framework merges. Their assignments are recorded files and pinned versions. Remover: operator step in the close text, namely a renderer_upgrade to the pooled version plus a review repair round, or the D2 O2 re-spread for unbuilt sites. No leaf can do this from framework.

## 6. Recommended leaves

- L1. Gate-first spread (#321 write order, D1 O1, D2 O2, D4 O4 ordering). Photo gate runs the shared spread before prepare; render-sites migrates before scanning occupancy; lone-seed unbuilt files are re-spread; duplicate recorded pairs halt by name. Checkable: fresh multi-site gate fixture ends with distinct pairs and prepare writes no assignment; rerun writes nothing; upgrade-plus-missing fixture assigns no preserved pair twice. Source-only, no freeze, no dependency.
- L2. Hash refresh without prepare (#326, D4 O1). Checkable: a placed site with an edited page and a mismatched assignment version refreshes hashes, a removed target halts, and a later upgrade build passes the stale check. Touches photo-gate.ts only. No dependency on L1, but both edit photo-gate.ts, so land them in either order, not in parallel on the same base.
- L3. Pool fits package (#321 capacity, D3). Either new modules plus freeze (O1) or the smaller rule across writer and reviewer (O2), plus the F8 guard extension and a 15-site spread proof either way. Checkable at temp site roots without a network replay (Q6). Real dependency: if O1, it must base after satellite-viewport-fit merges (D6). No dependency on L1 or L2, since the spread reads whatever table the site's version carries.
- L4. Placement-mix agreement (#340, D5). One shared signature function, gate-side halt naming the colliding peer, verify-side recompute, both markdown rules updated to the same definition, satisfiability proof at 15 sites. Checkable: placements that collide halt at the gate before any build; the #340 five-site counts pass. No freeze, no dependency on L1 to L3 beyond sharing photo-gate.ts with L2.

Order by value: L1 and L2 unblock stuck networks now and need no freeze. L4 removes a gate dead-end. L3 is the expensive one and the only one gated on another epic and on Q3.
