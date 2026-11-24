# Blind notes, slot B (page-data-by-script, derivation-inputs, 2026-11-24)

Read on framework main cd021adb3d and Buffalo's working tree, read only. I did not read slots/derivation-inputs-A.md, -C.md or any merged file for this fork.

Evidence tiers used below:
- operator: a lock or intake text the operator wrote.
- practitioner: read or run by me on 2026-11-24. "Census" means an Explore pass collected it. I re-read the cited lines for every census fact a pick rests on, unless the line says "not re-checked".

No evidence here is better-than-training or model-knowledge.

## Q1. Source of each bound prop's kind

### Pick

(a), placed on the prop list the vocabulary already has.

- Each role in `SECTION_SHAPE_VOCABULARY` already has `component_props` (prop names) and `extractor_projection` (a sentence that says how to project). `component_props` becomes the typed list: prop name to kind. `extractor_projection` is deleted, because the kinds say the same thing in a form a script can run.
- The derivation reads the kind by the section's `shape` and the prop name. Only ref-bound props need a kind. Literal props pass through as written.
- The role's `fields` take the names the walk's components use, so the block map and render coverage see the same names the derivation writes.

Reason:
- `component_props` and `extractor_projection` are read by no production code (E1). A new table would be a third list of prop names per role, next to `fields` and `component_props`.
- The vocabulary must learn the typed prop names under every option. `generate-emdash-block-map.ts` builds rows from `entry.fields`, and the EmDash seed copies only those fields (leaves-recheck-B F3). 39 of 53 (role, prop) pairs bound on Buffalo are missing from the vocabulary (E2). Option (a) pays that edit once.
- The kind follows the role, not the name or the type (E3). `items` is question and answer pairs under `faq`, links under `related-links` and list lines under `list-items`.

Cost:
- The vocabulary edit changes the block map `--check` output and the tests that pin the vocabulary (`section-field-roles.test.ts`, `scan-section-shape-alignment.test.ts`, the emdash-kit tests). `lib/composition/section-contract.js` throws at load when a registered path is missing from `fields`.
- It reverses the design's second correction, "`SECTION_SHAPE_BY_ROLE` stays as it is". That correction existed so free leaves would not touch importers. forks/before-n3.md `## Taken` leaves no free leaf.
- Three names change to the walk's: `content` for `body` under `body-prose` and `hero` (77 sections), `heading` for `headline` under `cta` (15), `items` for `links` under `related-links` (6). The old names are deleted, not aliased. This part waits for N3.

### Rejected

- (b) Props type. Main's `component-loader` returns "unreadable" for 21 of the 22 components Buffalo binds (E4), because they declare `interface Props extends SectionEntryProps` or a union `type Props`. A type also cannot give the kind: 62 of 85 bound props are `string`, and `heading`, `intro`, `outro` and `content` are all `string`. Props stay the home of a different fact (Q2).
- (c) New table. It is a second definition of the names the vocabulary already lists per role. A table keyed by name alone cannot tell `items` under `related-links` from `items` under `list-items`.
- (d) Composer writes the kind. It stores a role fact 437 times in paid composition output, and changes composition guidance and its recordings (N2). 435 of 437 refs equal the section id (E5), so the composer adds nothing the role does not already say. The per-binding override that is needed already exists as a ref fragment (`parseRef`, `@heading`).

### Evidence

| Code | Fact | Tier | Source |
|---|---|---|---|
| E1 | `component_props` and `extractor_projection` have no reader outside tests and `section-shape-contract.md` | practitioner | my grep over `.claude` on main |
| E2 | 39 of 53 (role, prop) pairs, 324 of 569 bindings, are in neither `fields` nor `component_props` | practitioner | census of 16 Buffalo composition files, spot-checked on `list-items` and `body-prose` |
| E3 | `items` has seven element types across roles | practitioner | census, spot-checked on `SectionFaq.astro`, `SectionTrustSignals.astro`, `SectionFeatureBlocks.astro` |
| E4 | 21 of 22 bound components unreadable | practitioner | I ran main's `componentPropsFor` over all 569 Buffalo bindings |
| E5 | 179 of 181 sections bind every ref prop to one identical ref | practitioner | my count over the 16 composition files |
| E6 | Typed props, closed kinds, one ref feeding several props by position | operator | forks/page-data-design.md `## Taken` Q1 |

### Pitfalls

- P1. A site's component uses a ref-bound prop its role does not declare, and the derivation halts late. Removed by a done-criterion: the Buffalo snapshot derives with zero unknown (role, prop) pairs, and the halt names the section and the prop.
- P2. Some Buffalo roles look wrong for their component. Testimonials sit under `list-items` while `callout` (quote, attribution) has zero sections. One `related-links` section binds `items` to the source `trust-signals`. A kind keyed by role inherits these. Removed by a probe before handoff: list every (role, component) pair in the snapshot and confirm the role's kinds give what the component reads.
- P3. The vocabulary rename lands before the walk's names are locked. Removed by the named operator step N3. The vocabulary edit sits in a leaf that follows it.
- P4. `fields` and the typed prop list drift apart again. Removed by a part of the option: no new key is added, and `section-field-roles.test.ts` stays the one test that ties the lists together.

### Questions the fork should ask

- Do the walk's prop names replace the vocabulary's, or do the components rename? E2 says the two disagree on 39 pairs.
- Which item field names does the derivation write? The walk's `ItemRecord` accepts six title names and five body names. The vocabulary's sub-fields per role (`items[].question`, `items[].answer`) could be the one answer.

## Q2. The field that decides a collection item needs a body

### Pick

No new declared field. Two existing things decide it.

- The item rule is the walk's `listItems` rule, and it is the only one. A plain bullet becomes a text item with no title. A title exists only when the writer put a bold lead on every line. So `{title: <sentence>}` cannot be produced.
- "Needs a body" is the component's fact. It is the set of required members of the bound prop's item type in the component's Props. Main already reads it (`component-loader`, `itemFields`) and already judges it (`propsMisfit` in `candidate-binding.js`). The derivation runs that judge on the values it derived and halts on a misfit.

How the two cases in the question come out:
- Service names: plain bullets or links become text or link items. A component whose item type has no required body takes them (`Office {name}`, `Item`).
- A card that needs a body declares it required, as `Question.answer` and `Review.content` do today. A text-only item then misfits at derivation, with the section named.

Reason:
- The role cannot decide. Under the single role `list-items`, Buffalo binds four different item types (E12).
- The defect in #837 is made by one line: `splitTitleDescription` ends with `return { title: clean, description: '' }`. The lock says to fix it at the step that makes the defect (E8).

Cost:
- Main's loader must read the walk's Props forms, or the components must declare flat Props with local item types. Today it reads 1 of 22.
- 7 of 16 bound array props use the permissive type `Item`. A component typed that way never misfits. That is correct only because the walk's components render a plain line as text.
- `splitTitleDescription` is deleted with its `:` and em dash guesses. `check-extracted-entries.js` imports it (leaves-recheck-C).

### Rejected

The fork lists no options. These are the ones I weighed.

- A required flag on `items[].description` per role. The role is too coarse (E12), and required fields already come from `binding.shown`, not from the vocabulary (`dev-build-astro/kit/contracts.md`).
- Item sub-fields inside `binding.shown`. That copies a component fact into every binding of paid composition output.
- `markdownFields` in `_component-map.json`. It says which props render markdown, not which are required.
- Keep the `:` and em dash split and add a body flag. It keeps the guess that makes the defect and adds a check on top.

### Evidence

| Code | Fact | Tier | Source |
|---|---|---|---|
| E7 | Expected behaviour: "A plain bullet list becomes a checklist or list block, never `{title: sentence}` cards", and a misfit "fails at extraction, not in the browser" | operator | INTAKE.md, section for #837 |
| E8 | The walk's fix becomes canonical, and the fix goes at the step that makes the defect | operator | forks/seed-837.md, seed-806.md |
| E9 | Walk rule: titled items only when every line has a bold lead, else text items | practitioner | Buffalo `website/src/utils/section-content.ts`, `listItems` |
| E10 | Main already collects required item members and rejects an array item that lacks one | practitioner | `component-loader` `collectItemFields`, `candidate-binding.js` `propsMisfit` |
| E11 | Buffalo bullets: 170 bold lead with body, 168 plain, 0 bold only, 435 with a `:` or dash and no bold lead (upper bound, it counts handoff notes) | practitioner | my scan of 1327 bullet lines in the writer pages |
| E12 | Item types: body required in `Question`, `Review`. Absent in `Office`, `Appearance`. Optional in `Item`, `FeatureItem`. `list-items` binds `Item`, `FeatureItem`, `Review`, `Office` | practitioner | census, spot-checked on three files |

### Pitfalls

- P5. The loader cannot read a component, so no item need is known and nothing misfits. Removed by a done-criterion: `componentPropsFor` returns props for every bound component in the snapshot.
- P6. A card component is typed with `Item` and silently shows a card with no body. Removed by a probe before handoff: list the Buffalo components that render a title and a body per item, and check each either declares the body required or renders a plain line as text.
- P7. H3 groups must stay groups (#837). Buffalo binds `groups` in 3 `child-listing` sections, a pair the vocabulary lacks. Removed by Q1's typed list, and by the taken rule that two collection forms in one section halt. Probe: do any of the 3 sections bind `items` and `groups` together.
- P8. Deleting `splitTitleDescription` breaks `check-extracted-entries.js`. Removed by a part of the option: the same leaf drops that import (signpost 5a).

### Questions the fork should ask

- Is any `:` or em dash split kept? E11 shows how many lines it would touch.

## Q3. Finding status pages and knowing which are planned

### Pick

- Find. A status page is a writer manifest unit, found through `units[]` by route like every other page. Main already maps a SECONDARY page-plan row to a `custom-page` unit in every scope (E14), and `init-manifest` makes one row per spec. No scan of `custom-pages/`.
- Planned. The page-plan row is the plan, and it reaches the derivation as the unit row. "A planned status route with no writer page" is then a manifest unit with a missing file, which the derivation must halt on for every unit. No status rule is added.
- Status identity. One route-to-kind function, exported from `generate-status-pages.mjs` (its `targets` already carry `kind`). The derivation imports it to apply the fixed status binding. Family membership imports it so the unit is not also assembled as a secondary prose page. This replaces the `generated:` mark, which `family-membership.ts` reads and nothing writes (E15).
- Shape. The derivation writes `meta`, `hero`, `block`, `home`, the shape `StatusPanel.astro` reads. `meta` comes from the meta lookup.
- A form with no planned status route. The generator is where form entries exist ("Step 8: Emit Status Pages"). For `/thank-you` and `/form-error` it halts when the derived data file is missing, in place of seeding `STATUS_COPY`.

Cost:
- Buffalo's status pages are in no manifest today, so the snapshot cannot find them this way (P9).
- The last halt is late, at finalize. The earlier home is the page plan (see the first question below).

### Rejected

- Scan `custom-pages/` for a status `route:`. It is a second census next to `units[]`. Buffalo's two files say in their own notes that they have no spec and no manifest entry.
- Read `route-facts.yaml`. It is a copy of the page plan made by `plan-units.ts`. On Buffalo it is older than the page plan and still lists two routes the plan dropped.
- Read `form-keys.yaml`. It is published at page-assembly prep (`prep/forms-provision`), after the first derivation. It says a form exists, not that a page was planned.
- Set `generated:` on the unit. Nothing writes it, so it would be a hand-set mark.
- Leave the unit as a secondary member with `meta` and `content`. Then two producers make one page (E16): page assembly writes a dedicated file, and the generator keeps any existing `.astro` and only reports `STATUS_PAGE_REPAIR`.

### Evidence

| Code | Fact | Tier | Source |
|---|---|---|---|
| E13 | Status pages come from writer pages through the script. A planned route with no writer page halts | operator | forks/page-data-design.md `## Taken` Q5 |
| E14 | `{ types: ['CUSTOM', 'SECONDARY'], unitType: 'custom-page', scope: 'All' }`, commit b866f7f5c0, 2026-11-19 | practitioner | `write-content/scripts/unit-type-rules.ts`, re-read |
| E15 | `generated` is read at the assignment check and written by no skill | practitioner | `family-membership.ts`, my grep over four skills |
| E16 | A secondary member gets a dedicated page file, and its data contract is `meta` and `content` | practitioner | `page-assembly.md` routing table, `check-extracted-entries.js` header, re-read |
| E17 | Buffalo: 0 status rows in the writer manifest and in `page-plan.yaml`. The IA file says the rows were parked for #718 and return when it lands | practitioner | manifest count is mine. Page plan and IA note are census, not re-checked |
| E18 | No rule in `arch-create-ia` or `arch-create-wireframe` adds the two routes | practitioner | census, not re-checked |
| E19 | Generator: `/thank-you` when a form entry lacks `thank_you_path`, `/form-error` when any entry exists, seed only when data is absent, skip when `meta` is missing | practitioner | `generate-status-pages.mjs`, read in the recheck and by the census |

### Pitfalls

- P9. Buffalo has no unit rows for its two status pages. Removed by a named operator step: restore the two page-plan rows on Buffalo and rerun writer prep, which main's mapping now allows. If the operator declines, the fixture adds the two rows by hand and says so.
- P10. Two producers for the status page file. Removed by a part of the option: the route-to-kind function takes status units out of the secondary set.
- P11. `_secondary-units.txt` has two stated sources and no script writes it. `composition-validator.md` "Gate 0: Family Assignment Check" says IA rows with `pageType: SECONDARY`. `compute-batch-assignments.md` and `coverage.md` say the planner's `secondary_pages.pages`. Removed by a probe before handoff: find which one a real run uses.
- P12. Buffalo's `StatusPanel.astro` reads `homeHref`, and `form-error.json` sets it to `/contact`. Main's documented shape has no such key. Removed by a probe before handoff: decide whether the fixed binding carries the link target.
- P13. Writer prep halts without a stem brief that lists the route and a meta-mapping H1. Buffalo has both (`secondary-form` brief, meta-mapping rows). Removed by a done-criterion on the snapshot.

### Questions the fork should ask

- Should the IA plan `/thank-you` and `/form-error` by script whenever the site has a form? Today the model has to remember, and the page plan is the earliest producer (signpost 1a). With such a rule, the late halt in the generator is never reached.
- Two lists name status routes today: the generator's kinds and `kit/nonindexable-archetypes.json`. Which one is the definition?

## Q4. Writers of `src/data` that remain

The design already says "nothing edits page data after it is written" (forks/page-data-design.md `## Taken` Q2). These picks apply that to each writer.

### Pick

| Code | Writer | Pick |
|---|---|---|
| W1 | `rewriteDataFiles` | No code change and no split. The derivation writes the map's urls, so the publisher finds nothing to rewrite in derived files. It keeps rewriting `shared/`. |
| W2 | `image-prop-wiring.md` "Step 5: Normalize And Write Back" | The write is removed. The derivation builds `images` and `image` from the composition, `assignment-manifest.json` and the map entry. The phase keeps only the check that needs published bytes. |
| W3 | Satellite adapter of image-prop-wiring | Left out of the derivation. It writes only under `public/images/`, and no blueprint can reach it. |
| W4 | `media-asset-integration.md` Steps 4, 4B, 5 and `team-data-integration.md` Step 5 | The page-data writes are removed. If the feature is wanted, its input goes into the derivation. |
| W5 | `team-data-integration.md` Step 6, `shared-data-prepass`, `analytics.public.json` | Stay. They do not write page data. |
| W6 | `phases/rebuild.md` | Stays as it is. It builds committed data, which is the design. |
| W7 | Deploy and client handover | Stay plain `astro build`. No check is added. |

Reasons:
- W1. `site-media-map.json` is written on `data-extraction-prep`, before any page data (E20). `publishMedia` refuses a committed map that differs from a recompute (E21). So a url is the same before and after publish, and the derivation can write the final url. The proof is the check mode the design already has: `derive --check` stays clean after publish.
- W2. Step 5 is an agent step and no script implements it. Moving it into the script removes an agent write, which the #834 and #835 locks ask for.
- W3. No blueprint binds `image_slots_path` (E23). The satellite blueprint dispatches `dev-render-satellite`, never `dev-build-astro`.
- W4. No blueprint binds `media_manifest_path` or `team_data_path` (E23), and both steps default to a no-op (E24). They target `src/data/services/<slug>.ts` and `locations/<slug>.ts`. Buffalo has 139 `.json` files, no `.ts`, neither folder, and 0 of the four keys.
- W6. Its one caller is the `redirect-rebuild` phase of the `redirect-continuity` extension (E25). That run changes redirects, not copy.
- W7. A handover export has no `.spec`, so it cannot derive. That is why the design keeps the site's `npm run build` plain (E27). Stale data is caught where the copy is edited, by the check mode in `check-review-edit.ts`.

Cost:
- W1 leaves a write path into page data in the code. It is held shut by the check mode, not removed. It can be deleted when `shared/site-chrome.json` and `navigation.json` stop being agent-written.
- W4 removes a documented feature. The operator must confirm no project binds those inputs by hand.

### Rejected

- Split `rewriteDataFiles` into a page part and a shared part (my own recheck F14). Not needed: with final urls in derived data, the page part has nothing to do.
- Delete `rewriteDataFiles` now. The two shared files are written by an agent step, and the rewrite is their only mechanical net. Shared files are outside this chart.
- Keep Step 5 and the media and team steps as post-edits. The next build entry would overwrite them, or check mode would fail.
- Make `rebuild.md` derive. Its caller has no writer inputs, and committed data is already current for a redirect change.
- Add `derive --check` to deploy. It adds a check, which the #826, #834 and #835 locks rule out, and a handover build could not run it.

### Evidence

| Code | Fact | Tier | Source |
|---|---|---|---|
| E20 | Map before data, on `data-extraction-prep` | practitioner | `site-media-map.md` "When to Use", re-read |
| E21 | Stale map refused at publish (`ERR_MAP_STALE`) | practitioner | `site-media-publisher.ts` `publishMedia`, re-read |
| E22 | Buffalo data: 558 image objects, all `source: "composition"`, all `/media/` urls, 0 `/images/` or `.spec` strings | practitioner | census, not re-checked |
| E23 | No blueprint or extension binds `media_manifest_path`, `team_data_path` or `image_slots_path` | practitioner | my grep over `workspaces` and `extensions` returned nothing |
| E24 | Both steps are a no-op when the input is absent | practitioner | `media-asset-integration.md` and `team-data-integration.md` input tables, re-read |
| E25 | `rebuild` has one caller | practitioner | census, not re-checked |
| E26 | "finalize rewrites page JSON and voids those extraction records" | practitioner | `parallel.md` "Selected-page rewrite", re-read |
| E27 | Committed data, plain site build, one build entry | operator | forks/page-data-design.md `## Taken` Q2 |

### Pitfalls

- P14. A template member's image alt has no reader on main. Buffalo template compositions hold `images[].by_page.<unit_id>.{media_path, alt}`. `dev-build-astro` has no `by_page` reader, and `content-extraction.md` Step 3 takes the member binding from `assignment-manifest.json`, which has no `alt` (census, the Step 3 text re-read). Removed by a probe before handoff: for every image in the snapshot, name the file that holds its identity and its alt.
- P15. Clearing a family folder deletes files the derivation does not write: `_section-map.ts` (`page-assembly.md` "Vocabulary Contract"), `_types.ts`, `_registry.ts`. Removed by a part of the option: the derivation clears by its own unit file list, as the first correction says, never by folder.
- P16. `IMAGE_PROP_ASSET_MISSING` needs published bytes, and the derivation runs before publish. Removed by a part of the option: the derivation only looks up the map, and the byte check stays after publish.
- P17. The image `source` value. `kit/contracts.md` lists a fourth value `"site-media-map"`, and the validator allows three (census, not re-checked). Removed by a probe before handoff.
- P18. A writer page is edited outside a review-edit walk and the stale data is deployed. Removed by a done-criterion: every route that edits writer pages ends through the build entry.

### Questions the fork should ask

- Four repair and change routes edit data files, and the fork does not list them: `targeted/missing-fields` (the repair for foundation data verify), `targeted/apply-site-annotations` "Step 2: Map Route And Source Owner", `targeted/apply-change`, and `dev-build-emdash` `targeted/apply-change` (census, not re-checked). After the derivation, such an edit is overwritten by the next build. Each must edit the source and derive again. This is the largest gap in Q4.
- Where does a template member's image alt come from (P14)?
- Is photo and provider integration still wanted (W4), and is the satellite adapter dead (W3)?

## Most important

1. Q1 and Q2 have different homes for different facts. The kind is a role fact and goes in the vocabulary's existing prop list. "Needs a body" is a component fact and is already read from Props. Neither needs a new module or a new field.
2. Both rest on one blocker that N3 will meet anyway: main's loader reads 1 of the 22 components Buffalo binds.
