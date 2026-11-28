# Focused final-shape check 4, slot B (page-data-by-script, 2026-11-24)

Checked slots/derivation-inputs-final-shape-4.md on main 915c373d08 and Buffalo 6159d9942 (read only). Paths under `core-pages/`, `custom-pages/`, `location-pages/` and `service-pages/` are Buffalo writer pages. Components and `src/data` are under Buffalo `website/src`.

## K1

- K1a. The empty-collection rule halts 52 sections, and the plain-line halt has no trigger.
  - Evidence: 52 `related-links` member sections hold prose only (`location-pages/east-amherst.md:120`, `service-pages/rodents.md:161`). They bind `heading`, `intro`, `items`, and their `shown` is `["heading"]` or `["heading", "intro"]`. K2 puts `items` in `related-links` `required_fields`. No role's `required_fields` on main names an item sub-field (`stats`, `links`, `items`, `heading` only). Main checks bound sections by `shown`, never by `required_fields` (`requiredSectionFieldErrors` in `lib/composition/section-contract.js`).
  - Consequence: the 52 sections halt, and the four plain lines K1 expects to halt pass as text items. That is the reverse of the stated snapshot result.
  - Change: an empty collection passes unless the section's `shown` names it. `related-links` `required_fields` becomes `items[].href`, which gives the four expected halts. No prose-only Buffalo section names its collection in `shown` without filling it.
- K1b. No role declares a `label` sub-field, so `Label: value` rows have no role to be rows in.
  - Evidence: location details sections are `list-items` (28 member sections), the same role as trust signals and feature blocks. K2 gives no role `label`. All 58 real rows sit in 15 lists where every line matches the form (`location-pages/depew.md:88`). The 4 colon sentences sit in 4 lists that mix forms (`core-pages/homepage.md:69`, `service-pages/mosquitoes.md:26`).
  - Consequence: either every row becomes one text item ("Address: 567 Exchange St"), or `list-items` gains `label` and the 4 sentences split.
  - Change: a list, table or run of paragraphs is read as rows when every line in it matches the form. `list-items` declares `label` and `value`.
- K1c. A table row with no link cell gets no title, and the header row has no rule.
  - Evidence: `service-pages/lockport-ny.md:39` (`| Inspection | A trained technician ... |`). Walk data has `{title: "Inspection", body: ...}`. `service-pages/wasps.md:45` has three columns (`| Insect | How to spot it | Where it nests |`). Walk data has `{heading, howToSpot, whereItNests}`, and the composition binds no `tableColumns`.
  - Consequence: five step cards have no title. The wasps rows merge two columns into one text and lose the column names.
  - Change: the first cell gives `title` (and `href` when it is a link), the other cell gives `content`, and the header row is never an item. A table with more than two columns is a named misfit (one Buffalo section).
- K1d. Process step headings carry their own number.
  - Evidence: 20 of 26 H3 headings in `process-steps` sections start with `N.` (`service-pages/restaurants-hospitality.md:72`, `### 1. Call us or send the form`). `SectionProcessSteps.astro` numbers each step by index. Walk data has `title: "Call us or send the form"`.
  - Consequence: steps render "1" beside "1. Call us or send the form".
  - Change: an H3 unit in `process-steps` drops a leading `N.` from the heading.
- K1e. The contact page office rows have two paragraphs with no label.
  - Evidence: `core-pages/contact.md:30` to `:38`. The link H3 is followed by an address paragraph, `Phone:`, `Hours:` and a rating sentence. Address and rating carry no label.
  - Consequence: `address` and `rating` have no rule on the contact page (3 offices).
  - Change: name it. Either the unlabeled paragraphs halt as named misfits, or the first is `address` and a later one is `rating`. I recommend the halt, because Q2 allows no fallback from an unmatched line.
- K1f. "The paragraph directly after the quote" also matches a paragraph that is not an attribution.
  - Evidence: `location-pages/gasport.md:73`. A quote with its attribution inside is followed by "Across our three offices, we have more than 1,500 Google reviews and a 4.9 average."
  - Consequence: read loosely, that sentence becomes an attribution.
  - Change: the paragraph after is the attribution only when the quote block holds one text line.
- K1g. One mixed section changes what the page shows.
  - Evidence: `core-pages/homepage.md:29`. Twelve link lines are followed by `### Commercial pest control` and a paragraph. Walk data has 12 `items` and leaves the H3 unit in `blocks`, rendered below the grid.
  - Consequence: the homepage grid gains a 13th card with no link.
  - Change: list it as an expected snapshot difference, or say an H3 unit after a headless list fills `outro`.

## K2

- K2a. `normalizePage` does change items whose `content` starts with a link.
  - Evidence: `normalizeItem` in the walk reader re-parses a record whose `content` starts with a link. Run with bun on Buffalo's file: `{title: "Phone", content: "[716-800-2847](tel:+17168002847)"}` returns `{title: "Phone", href: "tel:+17168002847"}`, so the number text is gone. `{title: "Insects", content: "[Ants](/ants/sanborn-ny), [fleas](...)"}` gains `href: "/ants/sanborn-ny"`. `{label, value}` with the same link is returned unchanged. Buffalo lines that hit this as bold leads: 8 in location details (`core-pages/homepage.md:105`), 1 bold paragraph (`location-pages/youngstown.md:86`) and 3 in a services grid (`location-pages/gasport.md:29`). 15 more label rows hit it if rows are written as `title` and `content`.
  - Consequence: criterion 10 fails, and phone rows render with no number.
  - Change: a body that is exactly one link writes the link text as the body and the target as `href`. A body that starts with a link and holds more text is a named misfit (`location-pages/gasport.md:30`). The derivation halts when the reader's `normalizeItem` would change an item it wrote, which makes criterion 10 true by check.
- K2b. Office directory is missing `phoneHref`.
  - Evidence: `SectionOfficeDirectory.astro` passes `href: office.phoneHref` for the phone fact. The writer has `Phone: [716-800-2847](tel:7168002847)`.
  - Consequence: office phone numbers render unlinked.
  - Change: add `phoneHref`.
- K2c. Testimonials `rating` is a second copy.
  - Evidence: `SectionTestimonials.astro` uses `attribution` as given and reads stars from `rating ?? attribution` by pattern.
  - Consequence: the same fact is written twice.
  - Change: write `content` and `attribution` only.
- K2d. Gallery photo names are not stated.
  - Evidence: `GalleryPhoto` in `SectionClientGallery.astro` is `{src, heading?, alt, caption, width, height, candidates}`. The component spreads each photo and uses no alias chain.
  - Consequence: under the default `title` and `content`, photos show no caption.
  - Change: photos write `heading` and `caption` from the H3 unit and `src`, `alt`, `width`, `height`, `candidates` from the fold.
- K2e. TV thumbnails have no source.
  - Evidence: 8 of 12 TV items in `src/data/pages/about-us.json` hold a `thumbnail` with a YouTube image URL. Neither the writer page nor the composition holds it. The composition holds `still-N` images for the other cards.
  - Consequence: those 8 cards lose their image.
  - Change: say `thumbnail` is not derived and list it as an expected snapshot difference.

## K3

- A group label in a section that does not bind `groups` has no rule.
  - Evidence: `location-pages/lancaster.md:27`, `:34`, `:40`. Three bold lines each sit over a link list in a `home` services grid that binds no `groups`. Walk data for it has `heading`, four `blocks`, `outro`, and neither `items` nor `groups`.
  - Consequence: K1 sends those lines to an unbound prop.
  - Change: a group label in a section that does not bind `groups` halts as a named misfit (one Buffalo member).
- "`child-listing` requires `items` or `groups`" is not needed once K1a keys on `shown`.

## K4

none

## K5

- K5a. The custom compositions hold 18 image slots, not 17 (about-us 10, homepage 4, contact, services, locations and commercial-pest-control 1 each).
- K5b. Four of them have no alt text in `src/data`.
  - Evidence: the about-us gallery `photos` in `src/data/pages/about-us.json` hold `src`, `heading` and `caption` only.
  - Consequence: the fixture edit has no text to copy for `photo-1` to `photo-4`.
  - Change: say those four are written by hand, or that a gallery photo's alt is its writer caption.
- K5c. The fold reads two files the snapshot does not hold.
  - Evidence: derivation criterion 2 lists writer pages, writer manifest, secondary unit list, compositions, assignment manifest and meta lookup. K5 reads `site-media-map.json` and `_component-map.json`. K9 says the snapshot holds no component map.
  - Consequence: image fields cannot be proven on the snapshot, or K9's reason is false.
  - Change: the snapshot gains both files. K9's last sentence becomes "no leaf runs Gate 4.7 on the snapshot".

## K6

none

## K7

- The image slot recheck runs before the derivation and halts.
  - Evidence: K7 puts the derivation after `phases/team-data-integration`. `phases/image-prop-wiring.md` "Step 6: Recheck Declared Slots" runs `image-slot-assignment.ts check --data <data_files_path>` earlier in the same route. Run on Buffalo's compositions with an empty data folder: every slot returns `missing`, exit 1. Step 6 maps `missing` to `IMAGE_SLOT_UNASSIGNED`.
  - Consequence: every site with an assignment manifest halts in `data-extraction-finalize` before the derivation writes a file.
  - Change: the switch moves the Step 6 recheck behind the derivation step. Not observed: what `media-asset-integration` Steps 4, 4B and 5 and `team-data-integration` Step 5 do when the page data files do not exist yet.

## K8

none

## K9

none beyond K5c.

## K10

none

## K11

none

## K12

- The pre-fix shape is at Buffalo 27035ebad, not ff1abd750.
  - Evidence: `website/src/data/home/kenmore.json` `services-grid` at ff1abd750 holds `heading`, `intro` and one `body-prose` block, with no `items`. At 27035ebad it holds 12 `items` and a `link-list` block with the same 12 items.
  - Consequence: an input built from ff1abd750 has nothing to render twice, so criterion 2 proves nothing.
  - Change: name 27035ebad.

## K13

none

## Most important

1. K1a: as written, 52 prose-only sections halt and the four expected halts do not fire.
2. K2a: the reader rewrites link-leading `content`, so criterion 10 fails and phone numbers vanish.
3. K7: the slot recheck halts before the derivation runs.
