# Design: child-listing-round-trip

## Binding decisions, verbatim

### Signposts (issues/chart/update-dropped-paths/forks/signposts.md `## Taken`, copy in issues/chart/emdash-listing-links/forks/signposts.md)


A's picks under Full autopilot, 2026-12-14, not operator words: 1a 2a 3a 4a.

1a by speed (standing value: the smaller map first; the charts are independent). 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?" and "fix root causes"; where the cause cannot be removed in a small change, the fork may take the loud stop and must say why. 3a by evidence: `RELEASE_DROPS` is the framework's own definition of dev-only, so removing those paths cannot touch a consumer-written file outside them, and `--check` shows it first; 3c alone leaves existing consumers broken. 4a by the operator's standing "what's the problem? Why is my CPU burning?" and "Make the tests small but meaningful". Rejected: 1b (the bigger map first for no ordering gain), 2b as a default (the hand step stays), 2c (silent loss), 3b (a hand step per consumer), 3c alone (existing consumers), 4b (slow live runs).

The session fixes both losses at their cause with the fewest new parts, lets the updater remove only release-defined dev paths after showing them, and proves with kept tests and in-memory pipelines. It gives up a real-browser render proof for #1064 and some speed on #1064. Traps avoided: 1a the small fix idling behind the large one; 2a a guard stacked on a silent loss; 3a consumer files deleted by a name guess, and every consumer repeating a hand step; 4a slow, CPU-heavy proofs.

Nothing dropped.

### role-scope (issues/chart/emdash-listing-links/forks/role-scope.md `## Taken`)


A's pick under Full autopilot, 2026-12-14, not operator words: (b).

Decided by evidence and signpost 2a: the outcome's cause for child-listing is removed with one entry each in `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS`, and nothing else is changed. The related-links and service-area-grid array loss is observed, needs its own change and is not needed by this outcome, so A files it with /seed-issue. The report splits proven array omission from unverified visible loss. Rejected: (a) adds a county-links encoding and an IA-ownership decision outside the outcome. (c) changes a separate contract outside the outcome.

### groups-encoding (issues/chart/emdash-listing-links/forks/groups-encoding.md `## Taken`)


A's picks under Full autopilot, 2026-12-14, not operator words: Q1 (b), Q2 (c).

Q1 (b), decided by evidence and signpost 2a. The child-listing row gets optional `items` and optional `groups` repeaters (both with sub-fields title, content, href, all optional). `groups` adds `heading` placed after the leaves, so the admin collapses rows to their title. The generator's existing `collectionItems` already emits those leaves. The child-listing entries leave `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS`, and inherited required flags are dropped for this role's leaves. Conversion packs `groups[].items[]` into `groups` rows with the heading on each group's first row only, before the ordinary repeater projection, so the existing checks run per leaf (metadata on every string, Markdown round trip only on Markdown leaves). The en/hr `groups` label says a heading starts a group and blank continues one. Rejected: (a) a rename splits a group and equal neighbours merge. (c) undoes #936 item 2 on EmDash. (d) a guard on a fixable loss.

Q2 (c), decided by evidence (N10). The adapter keeps `foldFields` generic and unpacks `groups` rows only for block type `child_listing`, or exactly `<collectionSlug>_child_listing` where the offer routes pass their collection slug through Sections. Decoding goes by order. A leading row with no heading throws a specific invalid-listing error (the Sections fail-loudly rule). Rejected: (a) rewrites a project repeater of the same shape. (b) a generated file and registry sync for one role.

Older hubs keep their copied runtime. That is an exclusion, and `previewCompare` stops a broken offer preview.

### split (issues/chart/emdash-listing-links/forks/split.md `## Taken`)


A's pick under Full autopilot, 2026-12-14, not operator words: (b), decided by the Drain split rule and the standing value speed. Rejected: (a) orders independent work by presentation.

### Standing design

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criterion 1 is the generator's own `--check` plus the kept `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts`. Its golden today asserts the child-listing carve-out (commit f226dcbc1e), so it is a false expectation to change, with a `Test-Change:` line. Its related-links and service-area-grid expectations stay. Criteria 2-5 take the proof-order form "a step added to a kept small test": steps in the kept `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts` (pack, through `buildPageEntry`) and `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` (unpack, scoping, leading-orphan error). Each step names the wrong outcome it catches and carries a keep reason. One recorded run, a throwaway script through `akrogon run-check`, chains the real block map, `buildPageEntry` and `blockToSectionProps` with unpack for criteria 2-3. Its red-before on the base revision shows only `{heading}`. Criterion 6 is a recorded run that generates an offer's and a variant's route files with the leaf's `lib/offer-routes.ts` and quotes the Sections call in each and the Sections-to-adapter call, beside the schema slug from `mapSectionsToSchema`. The kept `offer-routes.test.ts` compares generated files to the same patterns, so it cannot catch an omitted prop (leaf review 1, F3). Criterion 7 is a recorded run calling the installed `validateBlockFields` on `mapSectionsToSchema` output, the same call as the chart proof, plus the kept label coverage in block-map.test.ts. No browser, no live seed and no build (signpost 4a). Run no full test suite while building (operator, 2026-12-10). Run tests in the background with no visible window. Do not restore the conversion suites deleted in 84284c642a.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts`: remove the `child-listing` entries from `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS`. For this role, build the `items` and `groups` repeaters with no inherited required flag (the role's `required_fields: ['items']` must not make `items` or its leaves required, because groups-only pages are valid, `dev-build-astro/scripts/lib/page-data/derive.ts`). In `groups`, place `heading` after the item leaves. Update the header's carve-out paragraph. Regenerate `kit/emdash/block-map.json`.
- `.claude/skills/dev-build-astro/kit/emdash/labels/en.json` and `hr.json`: labels for any new field slug (`groups`, and `title`/`content`/`href` sub-fields where missing). The `groups` label says a heading starts a group and a blank heading continues it.
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`: pack `groups[].items[]` into flat rows (heading on each group's first row only) before `mapRepeaterItems`, so every packed string leaf passes `checkMetadataBoundary` and only Markdown-marked leaves pass `assertMarkdownRoundTrip`. Open for the plan: whether the pack keys on the row's role (`child-listing`) or on the contract's nested spec. Project rows cannot redefine kit roles (`lib/block-mapping.ts` `loadMergedBlockMap`), so neither form touches a project row.
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`: `foldFields` stays generic. A child-listing unpack runs after folding, decided by the block's original `_type` (read before `foldFields` drops it) compared exactly with `child_listing` or `<offerCollection>_child_listing`. Decoding goes by order. A non-empty heading starts a group, and a blank or missing heading continues the current group. A leading row with no heading throws a specific error. The start marker is stripped from child rows.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sections.astro`: accept the offer collection slug as a prop and hand it to the unpack. Registry lookup stays unchanged.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro` and `pattern-emdash-offer-variant-route.astro`: pass their existing `collectionSlug` to Sections.

Interfaces and states the change alters:
- Stored block shape for `child_listing`: top-level `title` and `content` disappear, and `items` and `groups` repeaters appear. Consumers: `build-seed.ts` and `add-offer.ts` schema writes via `mapSectionsToSchema` (reusable, proven by the chart proof in readiness.yaml), `lib/label-expectations.ts` (label coverage), and `fill-local.ts` positional keys (one block per section stays, so reusable).
- Block count per section stays one. `fill-local.ts` and `content-update.ts` keys stay valid.
- Copied runtime files reach consumer projects through `dev-build-emdash/scripts/write-profile.ts` (adapters.ts and the Sections pattern) and `lib/offer-routes.ts` (offer route patterns). Open for the plan: confirm every copy site picks up the changed patterns without its own edit.

Exclusions:
- `related-links` and `service-area-grid` stay in the carve-out (role-scope, filed as Tamdoma/tamdoma-framework#1068).
- Older hubs whose copied adapter and Sections predate this change are not updated. add-offer's existing `previewCompare` stops a broken offer preview before publish (`add-offer.ts` publish step).
- content-update edits of packed `groups` rows use stored dot paths (`content-update.ts`). No static-path translation is added.
- Migration of already-converted sites' stored block types is excluded.
- Template-page section selection in `build-seed.ts` is owned by template-section-source.
