# Report: child-listing-round-trip (slot A, phase=implement)

## Refreshes

- Start: branch already current with origin/main. Base `12d12a29713a1505b88196347ff1aa65f2d47f30`, head `362f90a80d` (planner test commit).
- End refresh: remote had moved. Prior base `12d12a29713a1505b88196347ff1aa65f2d47f30` -> new base `286f6ac0220c2bab9ccd1658376564cdde98e396`; prior head `dcbe88b3af` -> rebased head `0357522703efca9baa609ca7e36649808593e841`. All criterion proofs reran green on the rebased head (below). Final head after the census-reason commit: `4b52ec722031375af2ad37439643599850e8c64a`.

## Changed files and reasons

Commit `0357522703` (fix):

- `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts`: removed `child-listing` from `TEXT_ONLY_ROLES` and `ROLE_LEAF_DROPS`; for this role the `items`/`groups` repeaters and sub-fields are optional (no inherited `required_fields: ['items']`) and `groups` puts `heading` after title/content/href. Header carve-out paragraph updated with the child-listing rule.
- `.claude/skills/dev-build-astro/kit/emdash/block-map.json`: regenerated. Diff against base touches only the child-listing row; `related-links` and `service-area-grid` rows unchanged.
- `.claude/skills/dev-build-astro/kit/emdash/labels/en.json`, `hr.json`: new `groups` label. En: "Groups (a heading starts a group, a blank heading continues it)". Hr: "Grupe (naslov započinje grupu, prazan naslov nastavlja grupu)".
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`: `packChildListingGroups` in `mapRowFields`, keyed on row role `child-listing`, packs `groups[].items[]` into flat rows with the heading on each group's first row only, before `mapRepeaterItems` so per-leaf metadata/Markdown checks run unchanged.
- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`: `blockToSectionProps(block, offerCollectionSlug?)` unpacks `groups` rows by order only for `child_listing` or exactly `<offerCollectionSlug>_child_listing`; a leading row with no or blank heading throws an error naming the block type as invalid. `foldFields` unchanged and generic.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sections.astro`: optional `collectionSlug` prop passed with each block to the unpack.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro` and `pattern-emdash-offer-variant-route.astro`: pass `collectionSlug={collectionSlug}` to Sections.

Commit `4b52ec7220` (docs): `.claude/test-growth/child-listing-round-trip.md`, the census reason for the planner test commit's rise in `dev-build-astro` (+117) and `dev-build-emdash` (+82). Cause: first `akrogon verify` on `0357522703` was red only at `check:test-census` ("rose ... with no reason file under .claude/test-growth/ in this diff", 2 violations, leaf diff cause). After the reason file, verify is green.

Copy sites (D5, confirmed by grep, no edit needed): `write-profile.ts` copies the Sections pattern and `adapters.ts` verbatim from the kit; `offer-routes.ts` reads both offer patterns verbatim.

## Proof results

All commands ran in the leaf worktree through `akrogon run-check` unless noted. Durations were seconds for every proof command listed; no slow (minutes/hours/unknown-size) run was needed, and no paid session ran.

- Criterion 1, block-map golden + generator check. `bun test block-map.test.ts` inside `after-rebase-tests` (below): pass. `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts --check` on rebased head `0357522703`: `block-map: ok`, log `check-after-rebase-blockmap-1797276281556-78977.log`.
- Criteria 2-3, pack/unpack steps and recorded chain. `after-rebase-tests` on `0357522703`: 50 pass, 0 fail across block-map, adapters, offer-content, offer-routes, block-mapping and labels tests; log `check-after-rebase-tests-1797276280792-78497.log`. Chain (real block map -> `buildPageEntry` -> `blockToSectionProps`, bare and `spring_sale_child_listing`, flat items plus two adjacent same-heading groups beside the flat list): PASS on `0357522703`; log `check-after-rebase-chain-1797276281159-78646.log`. Stored block before unpack carried packed rows (heading on first row of each group only, continuations with no heading key); props equalled the static section.
- Criterion 4, scoping. Step in `adapters.test.ts` green in `after-rebase-tests`. Deliberate break (never-red step, per plan): temporarily forced unpack for every block type regardless of slug in `adapters.ts`, ran `bun test adapters.test.ts` through run-check on the uncommitted fix tree: 15 pass, 2 fail, decisive line `(fail) a non-child-listing block keeps its groups repeater rows unchanged`. Log `check-criterion4-break-1797276240260-4102415.log`. Break reverted before committing; the scoping condition is the committed code.
- Criterion 5, leading orphan. Step in `adapters.test.ts` (missing heading and blank heading both throw naming the block as invalid) green in `after-rebase-tests`.
- Criterion 6, recorded routes run. On `0357522703`: schema slug `spring_sale`, block `spring_sale_child_listing`; generated flat/index/variant Sections lines all carry `collectionSlug={collectionSlug}`; Sections pattern passes `collectionSlug` with each block. PASS; log `check-after-rebase-routes-1797276281286-78766.log`.
- Criterion 7, recorded validator run plus label coverage. On `0357522703`: installed EmDash `validateBlockFields` accepts bare and offer-prefixed fields `heading:text, intro:text, items:repeater, outro:text, groups:repeater` with the required sub-fields; log `check-after-rebase-validate-1797276281461-78854.log`. Label half: `block-map.test.ts` label coverage passes in `after-rebase-tests` (it fails when a map slug lacks an en or hr label); en/hr `groups` wording read in the diff, per D6.

Pre-rebase runs of the same proofs were also green on the pre-rebase fix tree (targeted1 24 pass; criteria-chain/routes/validate/block-map-check all exit 0); the after-rebase runs above are the carried evidence for the committed head. The census commit `4b52ec7220` adds only the reason markdown, which no proof input reads, so the proof results stand for the final head; `akrogon verify` reran on it.

## Verify

- `akrogon verify` on `0357522703`: red at `cheap`/`check:test-census` only (log `check-cheap-1797276296642-79304.log`). Repaired by commit `4b52ec7220` above.
- `akrogon verify` on final head `4b52ec722031375af2ad37439643599850e8c64a`: green. `verify cheap: 0`, log `check-cheap-1797276336620-81204.log`; `verify leaf 4b52ec7220...: green`.

## Known limitations and exclusions (per design)

- Older hubs keep their previously copied adapter/Sections runtime and are not updated by this leaf; `previewCompare` stops a broken offer preview there.
- `content-update` edits of packed `groups` rows use stored dot paths; no static-path translation added.
- Already-converted sites' stored block types are not migrated.
- No browser, live seed or build proof (signpost 4a); criterion 6 is proven by generated route files, not a render.

## Unverified criteria

None. All seven done-criteria have passing proof above.
