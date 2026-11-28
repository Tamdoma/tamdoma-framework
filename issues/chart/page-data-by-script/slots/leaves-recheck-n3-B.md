# Post-N3 leaf recheck, slot B (page-data-by-script, 2026-11-24)

Checked on framework main 915c373d08 and Buffalo HEAD 6159d9942 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only). Codes M1 to M6 for disagreements, B1 to B3 for probes.

## 1. Disagreements on current main

- M1. custom-and-status-page-data names a `mediaSource` gallery. Main has none.
  - Draft text: brief "What" ("`mediaSource` gallery sections") and criterion 6 ("a `mediaSource` gallery section gets its images from the media manifest").
  - Evidence: commit 234d44fc09 "delete mediaSource everywhere it is read". `design-create-compositions/kit/contracts.md` has no `mediaSource` field and rules 4 and 13 no longer name it. `design-create-components/libraries/canonical-sections/client-gallery.md` carries photos in composition `images[]` (`{slot, media_path, alt?, caption?}`). The only `mediaSource` left outside recordings is `dev-build-astro/test/offer-scoping/run-fixtures.ts`. Buffalo's one gallery (`custom/about-us.json` `client-gallery`) binds `photos` to four `#fragment` refs and holds four `images[]` entries.
  - Consequence: the fixture binds a field no composer can write and no validator admits, so the criterion proves a path no walk has.
  - Fix: delete criterion 6 and the phrase in "What". Prove the gallery on the snapshot's `about-us` `client-gallery` under derivation criterion 4 (item text from the four H3 units, image fields from `images[]` by position, count mismatch halts).

- M2. The new member roles fail main's new shape membership gate.
  - Draft text: page-data-spine-rerecord criterion 3 ("rule 14 names the new member-item roles, and the composition validator accepts them").
  - Evidence: `design-create-compositions/kit/contracts.md` rule 17 "Component shape membership" is new. `check-section-shape-membership.js` (Gate 4.7, run from `composition-validator.md`) halts `COMPONENT_SHAPE_MISMATCH` when a section's role is not in the bound component's `consumes_shape`. Component guidance (`design-create-components/kit/contracts.md`) tells components which roles to declare and does not know the new roles. Buffalo's map declares testimonials `[list-items, section-intro]`, office directory `[list-items, section-intro]`, TV appearances `[related-links]`.
  - Consequence: a composer who follows rule 14 and picks a new role halts at Gate 4.7. A composer who stays on `list-items` gets items in `list-items` sub-fields that the member-reading component does not read, which is the #837 class.
  - Fix: criterion 3 adds "component guidance tells a component that reads its own item members to declare the matching new role in `consumes_shape`, and `section-shape-membership-gate.test.ts` holds one passing case per new role". The text of `design-create-components/kit/contracts.md` sits in `declared-surfaces/recordings/components` and `shape-inline-trace`. Not observed: whether a test compares it.
  - Side fact: Gate 4.7 on Buffalo's real compositions exits 1 (`COMPONENT_SHAPE_MISMATCH: /about-us/hero-minimal shape=hero component=comp-section-hero-centered`), because main now requires hero components to declare `["hero"]`. The snapshot holds no component map, so no leaf runs this gate on it. Keep it that way.

- M3. Two new model-facing files teach the block shape. No leaf lists them.
  - Draft text: page-data-spine-rerecord criterion 2 lists `dev-build-astro` files and "the `design-create-compositions` files that name the block helpers".
  - Evidence: `design-create-components/libraries/canonical-sections/comp-section-text-units.md` (new) says "`items` carries the section's sub-headed units (`blocks[].heading` / `blocks[].content` in `body-prose` vocabulary)" and binds `heading`, `intro` and `items` by ref under `body-prose`. `comp-section-note.md` (new) binds `heading` and `body` under `section-intro`. `shape-membership-contract.test.ts` pins both files to their role token.
  - Consequence: after derivation criterion 1 retypes `body-prose`, component builders still read a doc that names `blocks[]` fields the contract no longer has.
  - Fix: add both canonical-section files to criterion 2's list. Derivation criterion 1 gives `body-prose` the props `intro` and `items` with sub-fields `heading` and `content`, the names main's own doc teaches (matches B2).

- M4. section-reader-walk-port still waits on N3 and says N3 "verified".
  - Draft text: criterion 1 ("as N3 verified it"), `## Leaf architecture` ("status pending. The handoff waits on it", pointing at `forks/signposts.md`) and its open question on uncommitted walk files.
  - Evidence: `forks/signposts-2026-11-23.md` `## Needs`: "N3 supplied 2026-11-24 ... accepts the Buffalo walk's results ... without checking them now". Buffalo `git status --porcelain -- website/src` is empty at 6159d9942. `website/src/utils/section-content.ts` was last changed in 71d43ef27 (2026-11-22). It has 595 lines against the kit's 93 and keeps every kit export.
  - Consequence: the handoff gate reads a pending prerequisite, and the implementer has no named source state.
  - Fix: criterion 1 becomes "holds Buffalo `website/src/utils/section-content.ts` at 6159d9942, copied unchanged". The prerequisite line becomes "N3 supplied 2026-11-24 (forks/signposts-2026-11-23.md)". Drop the open question: nothing under `website/src` is uncommitted.

- M5. A zero-unit extraction phase now also has a phase-close commit to satisfy.
  - Draft text: page-data-spine-rerecord criterion 5 ("a website extraction phase with zero units advances (`advance-phase.ts` `checkManifestRule`)").
  - Evidence: `advance-phase.ts` now builds `closingRoots` from the phase's records and, when `--manifest` is passed, from the manifest's `output_dir`. `commitPhaseClose` (`hooks/infrastructure/step-commit.ts`) commits only paths under those roots and returns `nothing-changed` ("no declared roots") when there are none. `checkManifestRule` still refuses a `--manifest` that no admitted unit record names ("matches no admitted record's inputs.manifest_path").
  - Consequence: with no unit record, the advance either is refused (with `--manifest`) or loses the manifest's output root (without it). Derived `src/data` files then reach the phase commit only if another record's roots cover them. Not observed in a run.
  - Fix: criterion 5 adds "and the phase close commits the derived data files", proven by one case beside `phase-close-commit.test.ts`.

- M6. Deleting `_shared/schemas/section-shape-contract.md` leaves four pointers and drops one rule's only prose.
  - Draft text: page-data-spine-rerecord criterion 3.
  - Evidence: `composition-validator.md`, `lib/composition/section-contract.js` (two places) and `write-content/kit/contracts.md` point at the `.md`. Main added a closing paragraph there on `componentRequiresShape`. The function in the `.ts` has no comment.
  - Consequence: four dangling references. The implementer may also copy the paragraph somewhere, making a second home.
  - Fix: criterion 3 adds "the four pointers name the `.ts`, and the `componentRequiresShape` paragraph is dropped (the function is its home)".

Checked with no disagreement: every file, step and test the drafts name still exists. The two reader byte copies still match `kit/section-content.ts`. No test added since cd021adb3d names `dev-extract-batch`, `_approved`, `extract-template-family`, `component_props` or `extractor_projection`, so 5a adds no new deletion. Buffalo's `assignment-manifest.json` (283 slots) already has main's reviewed-fill shape. No validator script reads the template `chrome` key that all ten Buffalo templates still carry.

## 2. Probes

### B1 item census

- Read: Python over Buffalo `.spec/workspaces/website/deliverables`, HEAD 6159d9942. Compositions `design/compositions/buffalo-exterminators/{templates,custom}/*.json`. Writer pages `writing/pages/buffalo-exterminators/**` through `manifest.yaml` `units[]`.
- Method: take every section with a `ref` on `items`, `steps`, `groups` or `photos` (72 composition sections). For templates join `pages[]` to `units[].unit_id`. For custom pages join `page` to `units[].route`. Read the writer text between `<!-- section: <ref> -->` and the next section or `<!-- METADATA -->`. Classify each list line, H3 unit, quote block and table row by regex.
- Result: 768 member sections, none missing its writer section, 1,843 item occurrences.

Forms the Q2 list covers:

| Form | Count | Example | Notes |
|---|---|---|---|
| Bold lead with body, list line | 448 | `custom-pages/commercial-pest-control.md:32` | 326 ordered (process steps), 102 unordered, 20 under an H3. Lead ends with a period inside the bold 393 times, a colon inside the bold 49, nothing 6. |
| Lone link, list line | 212 | `custom-pages/commercial-pest-control.md:59` | 40 sit under an H3 group. |
| Leading link, colon, trailing text | 266 | `core-pages/homepage.md:33` | 12 sit under an H3 group. |
| `Label: value` list line, not bold | 62 | `location-pages/depew.md:88` | 58 real rows (Address, Phone, Hours, Serving office, Office address, Google rating). 4 are sentences with a colon (`service-pages/mosquitoes.md:29`). |
| H3 unit, paragraph body | 147 | `custom-pages/about-us.md:99` | 14 hold several paragraphs. 22 are process steps (`### 1. Call us or send the form`, `service-pages/restaurants-hospitality.md:72`). |
| H3 unit, body holds a list | 21 | `service-pages/bed-bugs.md:26` | Q2 names the nested list. 9 of them are link groups, see U4. |
| H3 unit, body is a lone link | 12 | `custom-pages/about-us.md:21` | TV appearances. |
| Question pair (H3 ending in `?`) | 350 | `core-pages/homepage.md:112` | 347 in FAQ. 3 sit in feature blocks and process steps (`service-pages/rodents.md:35`). |
| Quote, attribution inside the quote | 132 | `core-pages/homepage.md:78` | Last quote line after a blank `>` line. `Name, 5 stars` 100, `Name, 5 stars, Google review` 23, `Name, Google review, 5 stars` 8, `Name, customer review` 1 (`service-pages/ticks.md:117`). |
| Office row | 6 | `core-pages/contact.md:30`, `custom-pages/locations.md:23` | Two forms, 3 each. Contact: H3 that is a link, then address paragraph, `Phone:` paragraph, `Hours:` paragraph, rating sentence. Locations: plain H3 over four `Label: value` list lines. |

Forms the Q2 list does not cover:

- U1. No item lines at all: 365 of 767 sections hold a heading and prose only (`location-pages/alden.md:57`). Feature blocks 111, trust signals 107, testimonials 55, process steps 33, service area map 26, services grid 26, local pests 5, location details 2. The walk's data gives these sections `intro` and no collection.
- U2. Table rows: 61 rows in 13 sections. `| [link] | text |` in services grid (24 rows, `location-pages/lackawanna.md:29`). `| Label | value |` under an empty header in location details (24, `location-pages/kenmore.md:82`). Step name and text (5, `service-pages/lockport-ny.md:39`). Link and office (4, `service-pages/ants.md:194`). Three columns (4, `service-pages/wasps.md:47`).
- U3. Quote with the attribution as a normal paragraph below it: 37 (`location-pages/kenmore.md:64`). `Name, 5 stars` 22, `Name, 5 stars on Google` 15.
- U4. Group label over a link list. H3 over a list of links: 9 groups (`custom-pages/locations.md:50`, `custom-pages/services.md:36`, `location-pages/locations-sanborn-ny.md:33`). Bold line directly over a list: 3 (`location-pages/lancaster.md:27`). These feed `groups`, see B3.
- U5. Bold lead whose body is only links: 11 (`location-pages/gasport.md:29`, three group labels each over a comma list of links, and `core-pages/homepage.md:105`, a phone link).
- U6. Plain list line with no form: 73 (`core-pages/homepage.md:69`). Q2 writes these as text items. Four of them sit in two `related-links` sections whose role has a required item field, so they halt as written (`service-pages/cockroaches-east-aurora-ny.md:89`).
- U7. Bold `**Label:** value` paragraph outside a list: 5 (`location-pages/youngstown.md:82`).
- U8. Two forms in one collection: 7 sections mix a headless list with H3 units (`core-pages/homepage.md:29`, twelve link lines then one H3 with a paragraph). 8 lists mix line forms (`service-pages/bed-bugs.md:227`).
- U9. Quotes inside a child-listing section: 2 (`location-pages/hamburg.md:29`).
- Not found: nested list lines, H4 headings.
- The `Label: value` pattern also matches 5 plain paragraphs inside H3 units (`service-pages/fleas.md:42`, "Fleas have four life stages: egg, ...").

Goes into: page-data-derivation `design.md`, criterion 4's form list. It adds U1 to U5 and U7 as named forms or named halts, scopes `Label: value` to roles that declare a label sub-field, and says what a section with two forms writes.

### B2 role census

- Read: `bun -e` dump of `SECTION_SHAPE_VOCABULARY` on main. Buffalo `_component-map.json`, the 181 composition sections, the `Props` of each component under `website/src/components/**`, and `website/src/utils/section-content.ts`, HEAD 6159d9942. A key census of `website/src/data/*/*.json` collections.
- Result, common to all roles: `blocks` leaves every role. Collection components read items through alias chains, not one name: `itemTitle` is `title ?? heading ?? label ?? name ?? question ?? lead`, `itemBody` is `content ?? body ?? description ?? text ?? value ?? answer`, `itemHref` is `href`. Today's agent-written data uses up to six key sets per component (feature blocks: `{heading, content}` 63, `{title, description}` 30, `{title, body}` 13, `{heading, body}` 9, two more). `normalizeItem` rewrites only two cases: a string that starts with a link becomes `{label, href, content?}`, and a record's `quote` moves to `content`.

| Role (sections) | Vocabulary on main | Snapshot binds by ref | Renames |
|---|---|---|---|
| hero (16) | `eyebrow`, `heading`, `subheadline`, `body`, `ctaText`, `ctaHref` | `heading` 16, `content` 15, `cta` 6, `ctaText` 1 | `body` to `content`. Add `cta` (`{text, href}` in the data). `eyebrow` and `subheadline` are unbound and unread. `ctaHref`, `formTitle`, `submitLabel`, `secondaryCta*`, `ratingLabel`, `action` are literals. |
| cta (15) | `headline`, `body`, `ctaText`, `ctaHref` | `heading` 15, `body` 14, `content` 1 | `headline` to `heading`. The contact form binds `content` where the banner binds `body`. `ctaText` and `ctaHref` are literals in all 15. |
| body-prose (64) | `heading`, `body`, `blocks[].heading/content/shape` | `heading` 64, `content` 62, `intro` 2, `items` 2, `eyebrow` 1 | `body` to `content`. Add `intro`, `eyebrow`, and `items[].heading` with `items[].content`. |
| section-intro (16) | `heading`, `body` | `heading` 16, `body` 16 | None. |
| list-items (35, 23 after the new roles) | `items[].title`, `items[].description` | `heading` 35, `items` 35, `intro` 28, `content` 1 | Add `heading`, `intro`, `content`. Item fields read through the chains. Location details data is `{label, value, href?}`. Feature blocks also read `list`, `howToSpot`, `whereItNests`, `outro`. |
| new: testimonials (10) | none | `heading`, `intro`, `items` | Component reads `items[].content`, `attribution`, `author`, `source`, `detail`, `rating`. |
| new: office directory (2) | none | `heading`, `intro`, `items` | Component reads `items[].name`, `href`, `address`, `phone`, `phoneHref`, `hours`, `rating`, plus `outro`. |
| new: TV appearances (1, now `related-links`) | none | `heading`, `intro`, `items` | Component reads `items[].heading`, `href`, `linkText`, `thumbnail`. |
| faq (10) | `heading`, `items[].question`, `items[].answer` | `heading` 10, `items` 10, `outro` 9 | Add `outro`. The component also reads `intro`, bound 0 times. |
| process-steps (10) | `steps[].step`, `steps[].title`, `steps[].description` | `heading` 10, `steps` 10, `content` 9 | Add `heading`, `content`. Data is `steps[].title` with `body` (351 items, 18 with `number`). `step` and `description` are unread. |
| related-links (5 after TV moves) | `links[].label`, `links[].href`, required `links` | `heading`, `intro`, `items` | `links` to `items`, in `required_fields` too. Add `heading`, `intro`. Data mixes `label` and `title`. |
| child-listing (8) | `items[].title/href/description`, `disclaimer`, required `items` | `heading` 8, `intro` 7, `items` 6, `outro` 5, `groups` 3 | Add `heading`, `intro`, `outro`, and `groups[].heading` with `groups[].items[]`. `disclaimer` is unbound. Two sections bind `groups` and no `items`, so required `items` fails them. |
| client-gallery (1) | `images[].slot/media_path`, `items[].title/description`, `disclaimer` | `headline`, `subhead`, `photos` | `items` to `photos`, with `photos[].heading` and `caption` from the writer and `src`, `alt`, `width`, `height`, `candidates` from the image fold. Add `headline`, `subhead`. |
| callout, stats, service-area-grid | as on main | 0 sections | Nothing to census. |

Goes into: page-data-derivation `design.md`, criterion 1's `fields` and `component_props` per role and `NARRATIVE_FIELD_PATHS_BY_ROLE`. The design must pick one item name set per role, because the components accept several. Criterion 10 holds only if quotes are written as `content` and a link item is written as a record, never a string. The three new roles also go into page-data-spine-rerecord criterion 3 (M2).

### B3 `location-sanborn`

- Read: `templates/location-sanborn.json`, the six members' `services-grid` writer sections, `website/src/data/location-sanborn/*.json`, `website/src/pages/[...location2].astro`, `normalizeEntry` in the walk reader, Buffalo HEAD 6159d9942. Run on main: `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family location-sanborn --composition <template> --members <six slugs> --writer-manifest <manifest> --writer <pages dir> --out <scratch>`.
- Binding: section `services-grid`, component `comp-section-services-grid`, shape `child-listing`. Props `heading`, `intro`, `items`, `groups` and `outro` are all `{ref: "services-grid"}`. `shown` is `["heading", "items"]`.
- Writer sections: `locations-sanborn-ny.md` has an H2, three H3 groups each over a list of `[Label](/href): sentence` lines, and an outro. No intro, no headless list. `gasport.md` has an H2, three `**Label:** <links>` lines and an outro. `east-amherst`, `getzville`, `lockport` and `wheatfield` have an H2, an intro, twelve `[Label](/href): sentence` lines and an outro.
- Walk data: the office page has `groups` (3 of `{heading, items: [{title, href, body}]}`) and `outro`, no `items`. Gasport has `items` (`{title: "Rodents", description: "[mice and rats](/rodents/sanborn-ny)"}`) and `outro`. East Amherst has `intro`, 12 `items` (`{title, href, description}`) and `outro`.
- Reader and page: `normalizeEntry` normalizes `items` and passes `groups` through unchanged, dropped when empty. The route file renders `<SectionServicesGrid {...data['services-grid']} groupsAs="cards" />`, which shows the groups' items as cards when `groups` exists and `items` otherwise.
- Answer: one ref is bound to both props, but no member fills both. The office page fills `groups`, the five towns fill `items`.
- Main's old extractor on this family: `HALT: SECTION_FIELD_EMPTY: east-amherst/services-grid:shown:items`, exit 1. Not traced: why it blanks `items` on a member that has twelve link lines.

Goes into: page-data-derivation `design.md`. It adds the split rule for one ref on `items` and `groups` (lines under a group label go to `groups`, headless lines go to `items`), makes `child-listing` require `items` or `groups`, and decides `shown: ["items"]` on the office page (a `groups` fill satisfies it, or the snapshot's `shown` is a listed fixture edit). The inner `groups[].items[]` names must be the derivation's own, since the reader does not normalize them.

## Most important

1. M2: the new member roles halt at main's new Gate 4.7 unless component guidance names them.
2. B1 U1 and U4: half the collection-bound sections hold no item lines, and grouped link lists are a form Q2 does not name.
3. M1 and M4: two drafts name things main no longer has (`mediaSource`, a pending N3).
