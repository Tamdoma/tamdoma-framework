# Design: network-assignment-prepass

## Binding decisions, verbatim

From issues/chart/satellite-layout-spread/forks/assignment-prepass.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1 1a: one shared network pre-pass in source, called by `runPhotoGate` before any `prepareSite` and by `renderSites` (replacing its current pre-pass call), so prepare finds a file and writes nothing; preview and build use the same assignment for every pinned version. Rejected 1b (bundle-only, preview differs from build) and build-time re-spread (layout changes after the preview). Reason: one writer, reaches every version.
- Q2 2a: on a site with no `07-build/build-record.json`, a `source: seed` file whose (hero, columns) or (header_nav, footer) pair equals another recorded site's pair is released and re-spread; built sites and `review`/`fixture` files keep their pairs and win; among unprotected holders of one pair the lowest site id keeps it; two protected sites sharing a pair halt naming both sites. Unique picks stay, so a second run writes nothing. Rejected recompute-equality detection (C's first view; B: not provenance) and re-spreading every unbuilt seed each run (reshuffles previewed layouts after a partial build). Reason: acts on the harm, needs no provenance.
- Q3 3a: the pre-pass first moves every affected site's file to its resolved version (unbuilt sites always; upgrade-listed sites when an upgrade is given), then scans occupancy. A module missing from the target table re-spreads a `seed` file on an unbuilt site and halts `VARIANT_ASSIGNMENT_INVALID` for `review`/`fixture` or built sites. The gate accepts the same `--upgrade` file as network-build and resolves versions through it. A `--reply done` run whose placements omit an affected site that already holds non-empty `photos.json` entries halts naming the site instead of writing empty entries. Rejected a hash-refresh mode (C's first view, withdrawn: adds a mode, build still halts) and skipping the version check (bundle-only, silent migration). Reason: removes the second pin at its source.
- Binding avoidance: migrate before any occupancy scan in both callers (LESSONS.md 2026-09-29, learnings/history/2026-09-29-occupancy-scan-before-version-migration.md); keep `source: seed` and the five slots; proof through the real `runPhotoGate` and `renderSites` entry points.

Excluded here: pool size and new modules (leaf variant-pool, issues/chart/satellite-layout-spread/forks/variant-pool.md); placement-mix rules (issue placement-mix).

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every criterion is proven at the real entry points, `runPhotoGate` and `renderSites` (or their CLIs), on temporary network and site roots built with the existing test helpers in `.claude/skills/dev-render-satellite/test/` (`photo-gate.test.ts`, `run-render-sites.test.ts`, `variant-assignment.test.ts` patterns), running the real frozen bundle; no new runner or fixture factory is built. Bug fixes show the test red before the change (criteria 1, 3, 6 reproduce #321, #326 and the erase-by-omission defect on the base). Criterion 5 is the occupancy lesson's case. No model or outside call is involved. Tests read the module table from the shipped `modules.json`, never a hand-copied list.

## Leaf architecture

Owned surfaces, under `.claude/skills/dev-render-satellite/`:

- `scripts/variant-assignment.ts`: the shared pre-pass (extend `ensureNetworkAssignments` or a new exported function that replaces it in both callers). Order, all computed in memory before any assignment file is created, rewritten or deleted (A,B,C): (1) resolve each affected site's version and parse its file; halt naming both sites when two protected sites hold one pair under their resolved versions; (2) plan moving a file to its resolved version only on a site with no build record or a site listed in a given upgrade, validating every slot against that version's table (the logic of `render-sites.ts` `migrateVariantAssignment`, moved or reused, one copy); a built site without an upgrade keeps its file version, so the bundle's mismatch halt stays; (3) release duplicate unbuilt seeds per Q2; (4) capacity check and `assignNetworkPairs` over uncovered sites, with occupancy read from the planned post-migration assignments; then write. Halts keep the existing `VariantAssignmentHalt` codes.
- `scripts/photo-gate.ts` `runPhotoGate` and `parseArgs`: `--upgrade <file>` parsed as in `run-sites.ts`; versions resolved through `resolveRendererVersion` with the upgrade; pre-pass call before the `prepareSite` loop; the omission halt before any `photos.json` write (new `PhotoGateHalt` code or `PHOTO_PLACEMENT_INVALID`, plan picks).
- `scripts/render-sites.ts` `renderSites`: the pre-pass replaces the current `ensureNetworkAssignments` call; the per-site `migrateVariantAssignment` call in the loop goes away once migration is in the pre-pass.
- `subroutines/phases/photo-gate.md` and the gate CLI usage text: document `--upgrade` and the omission halt.

States changed and their consumers:

- Assignment files now exist before prepare. Consumer: the bundle's `resolveVariantAssignment` (frozen in every shipped `renderers/<v>/render.js`) reads an existing file and checks `site_id` and `renderer_version`; it is not changed.
- Migrated file version. Consumers: `resolveVariantAssignment` (must equal the bundle version), `recordedPairSlots` (reads version-matching files).
- "Built" means `07-build/build-record.json` exists (`resolveRendererVersion`). Open for the plan: whether any other marker (ledger receipt) should count.
- Open for the plan: `ensureNetworkAssignments` today capacity-checks every uncovered config site even for a subset build (map M10); keep that behavior unless a criterion needs otherwise.
- Open for the plan: whether `renderSites`'s catch of `RENDERER_VERSION_UNAVAILABLE` around the pre-pass still holds once migration moves into it.

Exclusions: the frozen bundles and `renderers/` (no new freeze; source-side only); `modules.json`; reviewer and gate skills; changing protected built-site layout pairs (explicit renderer-upgrade migration, recovery from a failed upgrade build and detection of protected duplicate pairs stay in scope; existing built networks with duplicate protected pairs need a later review repair) (A,B); any path under `issues/`.
