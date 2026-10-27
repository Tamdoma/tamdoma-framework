# Intake: satellite-copy-variety

## Scope

Satellite sites in one network must not read as siblings. The earlier chart `satellite-generated-design` made the look unique and left the words and structure to "a later chart" (its Off route: "Writer outline and phrasing repeats #397, #398, #400, #412: copy, not visual design; a later chart."). This chart takes those plus the copy and IA parts of #407, #408 and #409 that the earlier chart recorded as partial matches. Their visual parts are owned by `issues/open/satellite-generated-design`. No leaf `sources` hold any of these identities, so nothing is reassigned. The identities also appear in `chart/satellite-generated-design/INTAKE.md`, which deferred them here.

Not handed: #402 (accented slugs) and #404 (review staleness) block builds and do not bear on uniqueness. #394, #395, #401 are not satellite.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, message after the satellite-generated-design handoff
- GitHub: Tamdoma/tamdoma-framework#397
- GitHub: Tamdoma/tamdoma-framework#398
- GitHub: Tamdoma/tamdoma-framework#400
- GitHub: Tamdoma/tamdoma-framework#407
- GitHub: Tamdoma/tamdoma-framework#408
- GitHub: Tamdoma/tamdoma-framework#409
- GitHub: Tamdoma/tamdoma-framework#412

## Source: operator 2026-10-26

chart all of them with the help of slot b consultant. Use autopilot. Intent: make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer.

## Source: Tamdoma/tamdoma-framework#397

# Satellite pages open with "This site ...": all 20 editorial identity site_reason values start "This site exists", a shared phrasing across every network

Source: Tamdoma/tamdoma-framework#397
URL: https://github.com/Tamdoma/tamdoma-framework/issues/397

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Satellite home pages and many inner pages open with "This site ...". In network `metro-pain-clifton-2026-q4`, 6 of 10 home pages open with "This site ...", and the count of "this site" per site ranges from 2 to 16 (site-9 has 16).

All 20 `site_reason` values in `.claude/skills/arch-define-entity/data/editorial-identities.json` begin "This site exists ...". All 10 personas in that network (`seo/satellite-network/metro-pain-clifton-2026-q4/site-*/01-persona/persona.json`) carry a `site_reason` starting "This site exists".

A reader comparing sites in one network sees the same self-reference on every site, which makes the sites easy to link together.

## Location

- `.claude/skills/arch-define-entity/data/editorial-identities.json` (20 identities, `site_reason`)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (copies the identity into the persona)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` step 1 ("the opening ... tied to `editorial_identity.site_reason`")
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` step 1 ("state `editorial_identity.site_reason` as the reason this site exists")
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` (invitation consistent with `site_reason`)
- Network `metro-pain-clifton-2026-q4`, blueprint satellite-network-v2

## Reproduction

Build any network with these identities, then count pages starting with or containing "This site". Frequency: observed in all 10 sites of the one network checked. Other networks not checked.

## Expected behavior

`site_reason` values and writer guidance that do not produce one shared self-referential phrasing across a network.

## Urgency

Every network built with these identities carries the footprint. Workaround: hand-rewrite copy.

## Suspected cause

Main condition: every `site_reason` in the shared identity pool uses the same "This site exists ..." sentence frame, and personas copy it unchanged. Contributing: `page-kind-home.md` and `page-kind-about.md` tell the writer to tie or state the opening from `site_reason`, so the writer echoes the frame.
Whose view: reporter, partly confirmed by agent (pool count of 20 and persona copy checked in the files).
Files read: `editorial-identities.json` (count of "This site exists" values = 20), `page-kind-home.md`, `page-kind-about.md`, `page-kind-contact.md`, `quickref.md` grep, one persona.json. These are the project's installed framework copies; provenance to the Tamdoma source repo is not verified.
Not inspected: the 6-of-10 home page opening counts and per-site "this site" counts (taken from the reporter), other page kinds, `generate-persona.ts` logic. Would disprove: pages opening with "This site" despite differently phrased `site_reason` values.
Related reports: Tamdoma/tamdoma-framework#325 and #284 (both closed, concern identity pool topic framing, not phrasing). Searched Tamdoma/tamdoma-framework, queries "site_reason" and "editorial-identities", all states, limit 10, plus the filing account's reports from the last 2 days (none on this topic).

## Source: Tamdoma/tamdoma-framework#398

# Satellite home pages in one network share section order and heading formulas

Source: Tamdoma/tamdoma-framework#398
URL: https://github.com/Tamdoma/tamdoma-framework/issues/398

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

In network `metro-pain-clifton-2026-q4`, the home pages (`seo/satellite-network/metro-pain-clifton-2026-q4/site-*/04-content/pages/home.md`) share one section skeleton and repeat heading formulas. H2s read from the files:

- Closing heading: sites 4, 5, 7 and 8 end with `## Where to start`. Sites 3, 6 and 9 end with `## Next step`.
- Offer section: `What we cover` (site 9), `What we compare` (site 5), `What we check` (site 7), `What the site covers` (site 8), `What the guides cover` (site 4), `What we translate` (site 6).
- Method section: `How we read the rules` (site 9), `How we review claims` (site 7), `How the comparisons are built` (site 8), `How we read a plan` (site 4), `How the translations are made` (site 6).
- The design mockups reportedly mirror the same structure (not inspected here).

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md`: fixes one part order for every home page: opening, "what the site offers", "who writes it", optional local proof, "the call to action", closing line.
- Home page H2s in the network files above.
- Blueprint satellite-network-v2.

## Reproduction

Build any satellite network and compare the `##` headings across the `home.md` files. Seen on every site in this network.

## Expected behavior

Home anatomy varies per site, so pages in one network do not share section order and heading formulas.

## Urgency

Impact: every network. The shared skeleton and heading formulas are a footprint across sibling sites. Workaround: hand-edit headings.

## Suspected cause

- Agent view: `page-kind-home.md` gives one fixed part order and no per-site variation input. The "choose headings a reader would choose" instruction gives the model no per-site seed, so sibling sites converge on the same phrasing. That does not explain the near-identical `What we ...` / `Where to start` formulas on its own.
- Reporter view: the fixed part order in `page-kind-home.md` is the cause.
- Files read: `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md`, the H2 lines of `site-3` to `site-9` `home.md`. Seen in `site-6`, `site-7` and `site-9`: the opening and closing line carry no heading, so those sites list fewer H2s. These are consumer-repo files, not installed copies.
- Not inspected: the `arch-differentiate-satellite-anatomy` skill (which may be the place where a per-site anatomy would be set), whether any other input already varies headings, `site-1`, `site-2`, `site-10`, and the design mockups.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, queries "home anatomy footprint" and "page-kind-home", limit 10. #323 (home H1 is "Home") is a different defect.

## Source: Tamdoma/tamdoma-framework#400

# Network audit does not flag short phrases, client-mention framings or headings repeated across satellite sites

Source: Tamdoma/tamdoma-framework#400
URL: https://github.com/Tamdoma/tamdoma-framework/issues/400

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

In network `metro-pain-clifton-2026-q4`, short phrases recur across sites and no audit flags them.

- The client is introduced with the same framing "Metro Pain Centers is one practice that publishes information for ..." (grep "one practice", case-insensitive, under `site-*/04-content/pages`): 6 matches across sites 2, 9 and 10. Site-9 has 4 (about, bergen-county, new-york-metropolitan-area twice), site-10 has 1 (home), site-2 has 1 in a variant ("One practice this site points readers to is ...", home).
- The heading "## Where to start" appears on the home pages of sites 4, 5, 7 and 8.

## Location

- `test-audit-satellite-network`: `subroutines/validation/check-cross-site-content-overlap-deferred.md`, `subroutines/validation/network-content-overlap-pairwise.md`, `scripts/network-content-overlap-pairwise.ts`, `data/jaccard-threshold.json`
- `write-satellite-content/scripts/verify-network.ts`
- Network: `seo/satellite-network/metro-pain-clifton-2026-q4`

## Reproduction

1. `grep -rniE "one practice" seo/satellite-network/metro-pain-clifton-2026-q4/site-*/04-content/pages`
2. `grep -rn "Where to start" seo/satellite-network/metro-pain-clifton-2026-q4/site-*/04-content/pages`

Seen once, in this network. Not provided: whether other networks show it.

## Expected behavior

The network audit (or `write-satellite-content` `verify-network.ts`) flags phrases, client-mention framings and headings that repeat across sites.

## Urgency

Every network carries a recognisable cross-site footprint. Workaround: manual grep.

## Suspected cause

The overlap check compares whole-page five-word shingle sets pairwise (per the deferred-check subroutine, which suppresses site-invariant shingles). A short phrase or heading repeated on a few pages changes the page-level overlap very little, so pages that are otherwise different pass. Nothing else compares phrases, client-mention sentences or headings across sites. Reporter also states no framework instruction produces "one practice", so it is writer habit that no cross-site check catches.
Whose view: reporter and agent (agent confirmed the grep counts above; reporter supplied the mechanism).
Files read: the deferred-check subroutine, `data/jaccard-threshold.json` (a url-slug Jaccard mirror, not a content threshold), the existence of `verify-network.ts`. Content: grep output above only.
Not inspected: `network-content-overlap-pairwise.ts` and `verify-network.ts` logic, writer prompts, and whether the suppression of site-invariant shingles hides these phrases.
Related reports: Tamdoma/tamdoma-framework#74 (closed; image alt text repeats descriptor vocabulary across sites, a different surface and defect). Searched Tamdoma/tamdoma-framework, all states, queries "cross-site phrase" and "verify-network", limit 8 each, plus the account's reports since 2026-10-24.

## Source: Tamdoma/tamdoma-framework#407

# Satellite phone menu variants drawer, overlay and sheet render the same full-screen panel with the toggle top right, and every site nav is section roots plus About

Source: Tamdoma/tamdoma-framework#407
URL: https://github.com/Tamdoma/tamdoma-framework/issues/407

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites. The operator rejected the network at `network-human-gate` partly because the header nav, footer nav and phone menu look the same on every site.

Phone menu assignments differ by name: site-1 and site-4 `menu-drawer`, site-2 and site-5 `menu-overlay`, site-3 `menu-sheet` (class on `<details class="site-menu menu-...">` in each `07-build/dist/index.html`). Open, all of them look the same: one full-screen panel with the same ☰/× toggle in the same spot.

Nav items from each home page's menu:

- site-1: Neuromodulators | Hyperpigmentation | Crow's Feet | About
- site-2: Skin Tightening | Treatment Safety | Laser Resurfacing | About
- site-3: Aging Skin | Collagen Injectables | Scars, Stretch Marks | Cellulite Basics | About
- site-4: Acne Scars | Microneedling | Filler Safety | Vein Treatments | About
- site-5: Age Spots | Chemical Peels | Dermabrasion Types | About

Every site follows one shape: 3-4 topic roots, then About, with Contact in the footer.

The local renderer in this repo (1.10.8) carries uncommitted operator styling, so the cause below is read from the release source rather than the local copy.

## Location

- `.claude/skills/dev-render-satellite/templates/styles.ts`, phone menu block (release 063376a0f lines 245-262)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `siteMenu()` (line ~201) and nav builders
- `.claude/skills/dev-render-satellite/templates/context.ts` `nav: NavEntry[]` ("section-root routes with chrome.json labels")

## Reproduction

Build a network where sites draw different `mobile_menu` values, open the menu on each at phone width and compare. Read the nav list on each site. Seen on all 5 sites.

## Expected behavior

The menu variants look and behave differently (position, size, toggle placement), and nav composition and labels vary across sites in a network.

## Urgency

The repeated menu and nav shape is a cross-site fingerprint and fails the operator's visual review. Workaround: none without editing the renderer.

## Suspected cause

In release 063376a0f `styles.ts`, every open menu gets one rule: `.site-menu[open] { position: fixed; inset: 0; ... align-items: flex-end; }`. The variants then differ only in the nav child: `menu-drawer > nav { width: 22rem; max-width: 85vw; }`, while `menu-overlay > nav` and `menu-sheet > nav` both get `align-self: stretch`, so overlay and sheet are identical and drawer is a narrower column in the same full-screen box. The toggle is the same `<summary>` in all three. For nav, `context.ts` builds `nav` from section-root routes plus About for every site, so the item pattern cannot vary.

Whose view: agent, from the reporter's observation.

Files read: release `styles.ts` lines 240-266, release `render-page.ts` lines 200-206, local `context.ts` line 53, the five built `index.html` menus. Local files are an installed copy with operator edits, not the destination source.

Not inspected: footer nav builder in full, and whether a commit after 063376a0f changed the menu rules.

Related reports: Tamdoma/tamdoma-framework#79 (closed, "one mobile-menu pattern" across sites; a fix that added variants merged, but the variants still render alike here); Tamdoma/tamdoma-framework#403 (open, nav-minimal renders like brand-left, same pattern of slot names that do not change the look, header and footer rather than menu); Tamdoma/tamdoma-framework#373 and #382 (closed, toggle overlap, different defect). Searched Tamdoma/tamdoma-framework, query "phone menu nav", all states, limit 6; plus @me reports since 2026-10-24.

## Source: Tamdoma/tamdoma-framework#408

# Satellite topic_hub pages are one short link list with the same outline on every site, and some print template part names ("Topic intro", "Linked subtopics") as headings

Source: Tamdoma/tamdoma-framework#408
URL: https://github.com/Tamdoma/tamdoma-framework/issues/408

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 sites, 17 `topic_hub` pages. The operator rejected the network at `network-human-gate` partly because the category pages look alike: one list of links to the posts in that category.

Every hub page is an intro, a bulleted list of 1-4 child links, an optional glossary and "Next steps". Pages run 140-252 words. Headings from `site-*/04-content/pages/<slug>.md`:

| Site | H2s (all hubs on the site) |
|---|---|
| site-1 | Topic intro / Linked subtopics / (Glossary) / Next steps |
| site-2 | Pages in this guide / Terms you will see or Who the guidance is written for / Next steps |
| site-3 | <topic title> / Pages in this topic or Treatment paths / Next steps |
| site-4 | Topic intro / Linked subtopic list / Next steps |
| site-5 | Guides in this handbook or section / (Glossary) / Next steps |

Sites 1 and 4 print the template's own part names ("Topic intro", "Linked subtopics", "Linked subtopic list") as reader-facing headings on all 7 of their hubs. All 17 hubs end with "Next steps".

The built hubs render the list as a plain bulleted list: no excerpt, image, date or card per child.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_hub.md` (output structure lines 21-24)
- `dev-render-satellite` `render-page.ts` body rendering for `topic_hub`
- Network: `seo/satellite-network/sbb-scarsdale-ny-2026-q4/site-*/04-content/pages/`

## Reproduction

Build any satellite network with `topic_hub` pages and compare the hub H2s and rendered lists across sites. Seen on all 17 hubs here.

## Expected behavior

Hub pages present their child posts in a way that varies across sites and gives the reader more than a bare link (for example summary, image or date), and headings never repeat template part names.

## Urgency

Category pages are a cross-site fingerprint and read as thin. They fail the operator's visual review. Workaround: none inside the pipeline.

## Suspected cause

`page-kind-topic_hub.md` fixes one outline for every hub: `the topic intro`, `the subtopic list` as "Markdown list of supplied subtopics ... one `[title](url)` Markdown link each", optional `the glossary`, `the next steps`. The renderer has no hub-specific module, so the Markdown list renders as-is. The writer rule "choose headings a reader would choose, never placeholder or field names" did not stop sites 1 and 4 from using part names, and no check caught it.

Whose view: agent, from the reporter's observation.

Files read: local `page-kind-topic_hub.md` (identical to `tamdomasource/release` 063376a0f), the 17 hub pages. The release `render-page.ts` and `templates/` have 0 matches for "hub" or "category". Installed copy, not the destination source.

Not inspected: whether the release's `network-variety-review` phase checks hub pages.

Related reports: Tamdoma/tamdoma-framework#294 (closed, hubs did not link children; the fix added this list, different defect); Tamdoma/tamdoma-framework#398 (open, home pages share one outline, same pattern on a different page kind); Tamdoma/tamdoma-framework#400 (open, audit does not flag repeated headings). Searched Tamdoma/tamdoma-framework, queries "topic hub list" and "topic_hub layout", all states, limit 6; plus @me reports since 2026-10-24.

## Source: Tamdoma/tamdoma-framework#409

# Satellite about and contact pages repeat one outline on every site, and contact pages offer no way to reach anyone (no form, email or other method)

Source: Tamdoma/tamdoma-framework#409
URL: https://github.com/Tamdoma/tamdoma-framework/issues/409

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, 5 `info_or_blog` sites. The operator rejected the network at `network-human-gate` partly because the About pages read as copy-paste across sites and the five contact pages share headings and messages and have no contact form.

About page H2s (`site-*/04-content/pages/`):

- site-1: Why this site exists | What we cover | How we research | Values | Community | Next step
- site-2: Why this site exists | What we cover | How we research | What we value | Where we are looking from | What to do next
- site-3: Why this site exists | What we cover | How we research | What we value | A note on Bronxville | Where to go next
- site-4: Why this site exists | What we cover | How the research works | Values | Community | Next step
- site-5: Why this site exists | What we cover | How we research | What we value | Community | Next step

Contact page H2s:

- site-1: An invitation | Please note
- site-2: An invitation | About this page | Local references
- site-3: An invitation | Reach note | Local reference points
- site-4: An invitation | How to reach us | Local reference points
- site-5: Invitation | Reach note

None of the five built contact pages (`07-build/dist/<contact slug>/index.html`) contains a `<form>` or a `mailto:` link. Site-1's copy says "This page carries no way to send a message". A reader on a contact page has no way to contact anyone.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` lines 21-27
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` lines 19-22
- `dev-render-satellite` contact page rendering (no form module)

## Reproduction

Build any satellite network and compare the about and contact H2s across sites. Grep the built contact pages for `<form` or `mailto:`. Seen on all 5 sites.

## Expected behavior

About and contact pages vary in outline and wording across sites. A contact page gives readers a working way to send a message or reach the publisher. Not provided: which contact method the framework should support.

## Urgency

About and contact pages are cross-site fingerprints, and a contact page with no contact method looks fake to readers and reviewers. The operator cannot approve the network. Workaround: none inside the pipeline.

## Suspected cause

The about template fixes 7 parts in order, the first four bound to persona fields: `why the site exists` (from `site_reason`), `what it covers` (`topic_focus`), `how it researches` (`research_method`), `what it stands for`, `the community connection`, optional `the timeline`, `the call to action`. Writers turn the part names straight into headings, so every about page has the same skeleton. The contact template fixes `the invitation` and `the no-reply note`, which tells the writer to "state that the page carries no way to send a message and that nothing is sent or stored from it". That rule came from the #297 fix, which removed the non-working form instead of giving the page a working contact path. So every info site's contact page now says it cannot be used.

Whose view: agent, from the reporter's observation.

Files read: local `page-kind-about.md` and `page-kind-contact.md` (identical to `tamdomasource/release` 063376a0f), the 10 about and contact pages, the 5 built contact pages. Installed copy, not the destination source.

Not inspected: whether sites with real `entity_intake` facts get a different contact outline (step 2 of the contact template), since none here do.

Related reports: Tamdoma/tamdoma-framework#297 (closed, form sent nothing; the fix removed the form and added the no-reply note, which leads to this defect); Tamdoma/tamdoma-framework#398 (open, home pages share one outline, same pattern); Tamdoma/tamdoma-framework#408 (open, topic_hub pages share one outline, same pattern); Tamdoma/tamdoma-framework#397 (open, "This site exists" phrasing from `site_reason`, overlaps the about first heading); Tamdoma/tamdoma-framework#400 (open, audit misses repeated headings). Searched Tamdoma/tamdoma-framework, queries "about contact outline" and "contact form", all states, limit 6; plus @me reports since 2026-10-24.

## Source: Tamdoma/tamdoma-framework#412

# Satellite contact pages take slugs like parking, billing-finance and insurance from the contact slug pool and appear in the nav under those names, but the page says the site has no such service

Source: Tamdoma/tamdoma-framework#412
URL: https://github.com/Tamdoma/tamdoma-framework/issues/412

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `metro-pain-clifton-2026-q4`, 10 sites (1-6 `info_or_blog`, 7-10 `local_qa`).

Each site has exactly one `contact` page (`site-*/03-ia/sitemap.json`). Its slug names a practice service, and the header and footer show it as the last menu item under that name:

| Site | Contact slug | Menu label |
|---|---|---|
| 1 | billing-checklist | Billing Checklist |
| 2 | insurance-plans | Insurance Plans |
| 3 | appointments | Appointments |
| 4 | hours-locations | Hours Locations |
| 5 | billing-insurance | Billing Insurance |
| 6 | billing-finance | Billing Finance |
| 7 | parking | Parking |
| 8 | insurance | Insurance |
| 9 | appointments-locations | Appointments Locations |
| 10 | contact-us | Contact Us |

The page bodies (`site-*/04-content/bodies/<slug>.body.md`) say the site offers no such thing. Site 7's "Parking" page opens: "Looking for parking information? We are an independent publication, so there is no building, no lot, and no entrance to describe." Site 4's "Hours Locations" page says "You cannot contact anyone from here." Site 2's "Insurance Plans" page says it "does not list which plans cover what."

The operator saw this while comparing the 10 homepages. The varied names look unique, but behind each one is the same page that turns the reader away. A reader comparing two sites can spot it, and on any one site a "Parking" or "Billing Finance" link that leads to "we have none" reads as odd.

## Location

- `arch-plan-satellite-network` network plan, contact slug draw: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:660-677`
- Contact slug pool: `seo/satellite-network/metro-pain-clifton-2026-q4/00-network/pools/slug-pools/contact/default.json`, built by `arch-discover-providers` (pools)
- Page mix: `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`

## Reproduction

Plan a satellite network whose contact slug pool was gathered from a clinic's contact-area URLs, then compare each site's contact slug, nav label and contact body. Seen on 9 of 10 sites in this network. Site 10 (`contact-us`) is the exception.

## Expected behavior

A menu item's name matches what the page offers. No satellite page is named for a service such as parking, billing or insurance that the page says the site does not provide.

## Urgency

Affects every satellite network that draws contact slugs from this kind of pool. It adds a cross-site fingerprint and a confusing link to each site's main menu. Workaround: none short of re-planning the network by hand.

## Suspected cause

Agent hypothesis, supported by files read, not run. `page-mix-tables.json` sets the `contact` page kind to `min: 1, max: 1` in all four tables (lines 33-35, 81-83, 117-119, 153-155), so every site gets one contact page. `network-plan.ts:660-677` draws each site's slug from the single network contact pool `00-network/pools/slug-pools/contact/default.json`. In this network that pool was sourced from Cleveland Clinic contact, appointments, billing and parking URLs (its `sources`), so it holds service-named slugs: `parking`, `parking-faq`, `billing-finance`, `billing-insurance`, `insurance`, `insurance-plans`, `hours-locations`, `appointments-locations`, `appointments-checklist`, `billing-checklist`, plus `contact` and `contact-us`. The writer then has to fill a page named for a clinic service on a site that has no clinic and takes no contact, which produces the refusal copy. Contributing condition: the page is a nav item on every site.
Whose view: operator (observation), agent (cause).
Files read: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (lines 655-690), `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`, the network's `contact/default.json` pool, the 10 sitemaps and the 10 contact bodies. These are the project's installed framework copies, not confirmed as the destination source.
Not inspected: the pools step that gathers contact slugs (`arch-discover-providers`), the renderer code that puts the contact page in the nav, and whether a pool rule limits contact slugs to neutral names.
Related reports: Tamdoma/tamdoma-framework#409 (open, contact pages repeat one outline and offer no contact method, a different defect from service-named slugs). Tamdoma/tamdoma-framework#407 (open, every site nav is section roots plus About, the shared menu shape). Tamdoma/tamdoma-framework#83 (closed, satellites had no contact page). Searched Tamdoma/tamdoma-framework, all states: my reports since 2026-10-24 (limit 20), "contact slug pool" (limit 8), "satellite nav menu" (limit 8).

## Agent findings

Opening map 2026-10-26, A and B blind, merged in slots/map-merged.md, B rebuttal in slots/map-rebuttal-B.md.

- Every page kind prescribes one part order, the same on every site (`page-kind-home.md:19-26`, `page-kind-about.md:21-27`, `page-kind-contact.md:17-22`, `page-kind-topic_hub.md:19-24`). (A,B)
- All 20 `site_reason` values start "This site exists" (`arch-define-entity/data/editorial-identities.json`), copied by `generate-persona.ts:437,448`, stated by home and about. (A,B)
- Persona voice fields never reach the brief (`prepare-briefs.ts:872`). (A)
- Briefs are written per site with no network-wide editorial view (`prepare-briefs.ts:673`). (B)
- Nav is section roots plus About (`chrome-copy.ts:73`, parser `:137`). (A,B)
- Contact slugs come from a pool of client contact-area URLs (`build-pools.ts:328-340`, `network-plan.ts:663-674`, `site-draws.ts:564,762`). (A,B)
- Cross-site checks cover About bodies and disclaimers only (`verify-network.ts:1153,1216`) and whole-page shingles (`audit-core.ts:991-1001,1922`). (A,B)
