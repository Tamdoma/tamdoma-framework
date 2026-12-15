# Design: template-section-source

## Binding decisions, verbatim

### Signposts (issues/chart/update-dropped-paths/forks/signposts.md `## Taken`, copy in issues/chart/emdash-listing-links/forks/signposts.md)


A's picks under Full autopilot, 2026-12-14, not operator words: 1a 2a 3a 4a.

1a by speed (standing value: the smaller map first; the charts are independent). 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?" and "fix root causes"; where the cause cannot be removed in a small change, the fork may take the loud stop and must say why. 3a by evidence: `RELEASE_DROPS` is the framework's own definition of dev-only, so removing those paths cannot touch a consumer-written file outside them, and `--check` shows it first; 3c alone leaves existing consumers broken. 4a by the operator's standing "what's the problem? Why is my CPU burning?" and "Make the tests small but meaningful". Rejected: 1b (the bigger map first for no ordering gain), 2b as a default (the hand step stays), 2c (silent loss), 3b (a hand step per consumer), 3c alone (existing consumers), 4b (slow live runs).

The session fixes both losses at their cause with the fewest new parts, lets the updater remove only release-defined dev paths after showing them, and proves with kept tests and in-memory pipelines. It gives up a real-browser render proof for #1064 and some speed on #1064. Traps avoided: 1a the small fix idling behind the large one; 2a a guard stacked on a silent loss; 3a consumer files deleted by a name guess, and every consumer repeating a hand step; 4a slow, CPU-heavy proofs.

Nothing dropped.

### split (issues/chart/emdash-listing-links/forks/split.md `## Taken`)


A's pick under Full autopilot, 2026-12-14, not operator words: (b), decided by the Drain split rule and the standing value speed. Rejected: (a) orders independent work by presentation.

### Excluded from this leaf

- role-scope and groups-encoding (issues/chart/emdash-listing-links/forks/): owned by child-listing-round-trip. This leaf changes no block map row, no conversion field mapping and no runtime adapter.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criteria 1 and 3 are a recorded run. The run is a throwaway script kept outside the worktree and run through `akrogon run-check`. It covers both call sites, because route mode comes from the site's route files and not its page JSON (`scanRouteFamilies`): it copies `.claude/skills/dev-build-emdash/test/fixture-root-routes` (rule-built, routed-template loop) and `.claude/skills/dev-build-emdash/test/fixture` (legacy data-dir loop, empty `locations` route list) to temporary directories. In the first it wraps one service page's hero and sections under `sections`, and in the second one location page's. It runs the leaf worktree's `build-seed.ts` by absolute path on each and checks each entry's hero and ordered blocks against its own input (leaf review 1, F2). Red-before is the same script on the base revision (no blocks for that entry). Criterion 2 is the same run on the unmodified root-form fixture, compared with the base revision's seed output. A kept small test step is added only under the keep rule. The old build-seed suites were deleted on purpose (commit 84284c642a), so they are not restored. Run no full test suite while building (operator, 2026-12-10). Run tests in the background with no visible window.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`: the routed-template loop (the `else` branch over `bucket.routes` calling `buildPageEntry(..., doc, doc, ...)`) and the legacy family loop over `familyPlans` (same call).

Interfaces and states the change alters:
- `buildPageEntry` (`scripts/lib/offer-content.ts`) takes `data` (the whole document, for title, kind and SEO) and `dataSections` (section sources). Only `dataSections` changes. `data` stays the whole document.
- `scripts/fill-local.ts` `collectSectionIds` pairs live block keys with section IDs by position from the same files. Today template entries seed no blocks while fill-local already lists sections-form IDs. After the change both read the same container. Open for the plan: whether build-seed and fill-local share one container helper (DRY) or build-seed restates the one-line rule. Either way both must read the same container for the same file.
- Compare and crawl-compare read rendered pages. More blocks on template pages change rendered output toward the static build.

Exclusions: template sections whose lookup key differs from the extracted consumer key (two instances sharing one `content_mapping`, or a shared whole source) stay skipped. Their lookup is not changed, and the shared custom/offer lookup in `buildPageEntry` is not widened (leaf review 1, F1, filed as Tamdoma/tamdoma-framework#1069). Also excluded: custom page entries, offer entries (`lib/offer-content.ts` `buildOfferEntry`), the block map, field mapping and the runtime adapter. Merging root and `sections` containers is excluded: one container per document.
