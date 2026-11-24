# Intake: website-at-source

## Scope

Each Buffalo-verified website defect is stopped at the step that makes it, before the final browser review: compositions use client photos for every trade, a family can share one approved image, writer prose shapes have components, section components own their container and chrome mounts once, links read as links, H1s vary within a family, required links sit inside the prose, every office reaches the site chrome, and the drawer menu ships finished.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#838 (mirrored seed issues/seeds/838-compositions-never-read-the-client-photo.md)
- GitHub: Tamdoma/tamdoma-framework#839 (mirrored seed issues/seeds/839-image-slot-check-has-no-shared-by-family.md)
- GitHub: Tamdoma/tamdoma-framework#840 (mirrored seed issues/seeds/840-writer-prose-with-sub-headings-has-no.md)
- GitHub: Tamdoma/tamdoma-framework#841 (mirrored seed issues/seeds/841-mockups-have-no-body-copy-link-style-so.md)
- GitHub: Tamdoma/tamdoma-framework#842 (mirrored seed issues/seeds/842-section-components-do-not-own-their.md)
- GitHub: Tamdoma/tamdoma-framework#843 (mirrored seed issues/seeds/843-h1-planning-has-no-uniqueness-or-variety.md)
- GitHub: Tamdoma/tamdoma-framework#844 (mirrored seed issues/seeds/844-writer-brief-makes-required-links-read.md)
- GitHub: Tamdoma/tamdoma-framework#845 (mirrored seed issues/seeds/845-shared-data-prepass-emits-one-office-so.md)
- GitHub: Tamdoma/tamdoma-framework#846 (mirrored seed issues/seeds/846-kit-drawer-mobile-nav-strategy-ships.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#838

# Compositions never read the client photo map, so pages ship generated images while client photos go unused

Source: Tamdoma/tamdoma-framework#838
URL: https://github.com/Tamdoma/tamdoma-framework/issues/838

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 6 (2026-11-21): none of the client's photos were used, although they fit many pages. Items 3 and 10 asked for heroes on every service and town page.
- After the fix on this site, 104 of 134 routes use client photos (final audit).
- In the same walk, the /services and /contact heroes had to be moved from generated scenes to client photos by hand (operator decision Q7 b), through a composition apply-change.

## Location

- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` and `page-composition.md`: no reference to `photo-map.json` (grep finds none in the skill).
- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts:58`: the client-gallery requirement applies only to `plumbing`, `hvac`, `electrical` and `roofing`, so a pest control site never needs one.

## Reproduction

1. A local business site with client photos in `media/web/photo-map.json`.
2. Run compositions.
3. Image slots take generated or stock images; no gallery is required outside the 4 trades.

Every site outside the 4 trades.

## Expected behavior

Compositions read the photo map. The slot audit flags a generated base image when a matching client photo exists. The client-gallery check applies to every local business trade.

## Urgency

Medium. The client sees their own photos missing and asks for it in review. Workaround: a manual composition round.

## Suspected cause

- Supported hypothesis (agent): the composition step has no input for the client photo pool, and the coverage check hard-codes 4 trades.
- Files read: `verify-local-business-coverage.ts` lines 50-62; grep of `design-create-compositions` for `photo-map`; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: #835 (image wiring voids extraction records) and #826 are about later steps, not compositions. Searched Tamdoma/tamdoma-framework, all states, query "photo-map composition" and "client-gallery trades", limit 5.

## Source: Tamdoma/tamdoma-framework#839

# Image slot check has no shared-by-family form, so town and geo pages of one family cannot share one approved image

Source: Tamdoma/tamdoma-framework#839
URL: https://github.com/Tamdoma/tamdoma-framework/issues/839

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 10 (2026-11-21): use one general image for all town pages and one pest image per geo service family, across the board.
- The slot check treats any repeat of one source image as a `shared_identity` gap, so the intended family-wide image reads as a defect.

## Location

- `.claude/skills/_shared/scripts/image-slot-assignment.ts:9-15`: the pool picker gives each entity the first unclaimed photo, "so one source_identity never repeats for a slot across entities", and `check` reports `shared_identity` gaps.

## Reproduction

1. Assign one image to the hero slot of every member of a template family.
2. Run `image-slot-assignment.ts check`.
3. It reports `shared_identity`.

Every family-wide image.

## Expected behavior

A `shared_by_family` form lets one approved image fill a slot across the members of one template family. Per-page reviewed fills stay exempt.

## Urgency

Low to medium. Forces either fake variety or a waived gap. Workaround: per-page fills.

## Suspected cause

- Supported hypothesis (agent): the check has one rule, never repeat, and no way to state that a repeat is intended per family.
- Files read: `image-slot-assignment.ts` lines 1-20; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found; #442 (closed) concerns template slots for product screenshots. Searched Tamdoma/tamdoma-framework, all states, query "shared_identity family", limit 5.

## Source: Tamdoma/tamdoma-framework#840

# Writer prose with sub-headings has no library component, so it renders as one plain text box

Source: Tamdoma/tamdoma-framework#840
URL: https://github.com/Tamdoma/tamdoma-framework/issues/840

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 5 (2026-11-21): pure text prose inside one section looked bad; a designed component was needed.
- Fixed on this site with a new component; the census `item5_process_prose_box_with_h3` is 0 (final audit). 16 pages still have a process box with plain text and no H3.
- #805 covers the related half: grids with zero or one card. This report covers the other half: a writer content shape with no matching component.

## Location

- `.claude/skills/design-create-components/kit/contracts.md`: component contracts; no rule requires a component for each writer content shape (for example sub-headed prose).

## Reproduction

1. Writer copy has a section of sub-headed prose.
2. No library component consumes that shape.
3. It binds to a generic prose box.

Every site whose writer uses sub-headed prose.

## Expected behavior

Every writer content shape has a library component that consumes it. A shape with no component fails at composition.

## Urgency

Medium. Visible design defect, found only in review. Workaround: build a component per site in repair.

## Suspected cause

- Supported hypothesis (agent): the component library is made from the mockup, not from the shapes the writer produces, so writer shapes the mockup lacked have no home.
- Files read: `design-create-components/kit/contracts.md`; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: #805 (open; zero or one card grids, the other half of this item). Searched Tamdoma/tamdoma-framework, all states, query "zero card grid", limit 5.

## Source: Tamdoma/tamdoma-framework#841

# Mockups have no body-copy link style, so links outside prose blocks render like plain text

Source: Tamdoma/tamdoma-framework#841
URL: https://github.com/Tamdoma/tamdoma-framework/issues/841

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator items 9 and 11 (2026-11-21): the commercial card on the homepage did not read as a link, and inline links in copy were invisible.
- The census check `invisible_inline_link` was added in this walk and is 0 after the fix (final audit).

## Location

- Mockup CSS from `design-create-mockup`: link styles exist inside `.prose` only.
- No computed-style check in the build gates compares link color and decoration to body text.

## Reproduction

1. A component renders a link outside a `.prose` block.
2. It inherits body text color with no underline.

Every link outside prose blocks.

## Expected behavior

Mockups define a body-copy link style used everywhere. A computed-style check fails a link whose color equals the text color and has no underline.

## Urgency

Medium. Users miss links; found only in review.

## Suspected cause

- Supported hypothesis (agent): link styling was scoped to the typography plugin's prose class.
- Files read: final audit S table; census check list in the verify-render log; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, query "body copy link style", limit 5.

## Source: Tamdoma/tamdoma-framework#842

# Section components do not own their container, and site chrome is mounted per page composition

Source: Tamdoma/tamdoma-framework#842
URL: https://github.com/Tamdoma/tamdoma-framework/issues/842

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 8 (2026-11-21): a /bed-bugs section had scrambled layout with no container. Item 15 asked for the fixed bottom bar and chat popup on every page.
- Fixed on this site: `section_no_container` is 0, and the action bar and popup show on all 134 pages (final audit, `ActionBar.astro:18-19`, `ContactPopup.astro:15`).

## Location

- `.claude/skills/design-create-components/kit/contracts.md`: no rule that every `comp-section-*` renders its own container and band.
- Site-wide chrome placement is decided in page compositions.

## Reproduction

1. A section component without its own container is placed on a page.
2. It renders full-bleed and unstyled.

Any such section; chrome missing from any page whose composition omits it.

## Expected behavior

Every `comp-section-*` renders its own container and band. Site-wide chrome (action bar, popup, drawer) mounts in the layout, never in page compositions.

## Urgency

Medium. Layout breakage and missing chrome found only in review.

## Suspected cause

- Supported hypothesis (agent): container and chrome ownership are left to each composition instead of fixed in components and layout.
- Files read: final audit items 8 and 15; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, query "section container chrome layout", limit 5.

## Source: Tamdoma/tamdoma-framework#843

# H1 planning has no uniqueness or variety rule within a template family, and no check catches repeated H1s

Source: Tamdoma/tamdoma-framework#843
URL: https://github.com/Tamdoma/tamdoma-framework/issues/843

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 10 (2026-11-21): every H1 on geo service, town and service pages had the same form; each should be unique and keep its main keywords.
- Fixed on this site: all 134 H1s are unique (final audit), after 19 more H1 rewrites in a later round.
- #832 covers a different defect: the planned H1 is stored three times and never reached pages.

## Location

- `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:173-175` (H1 P4): names the subject, no rule on form or uniqueness within a family.
- `.claude/skills/test-verify/scripts/meta-plan-summary.js`: no H1 check (no match for "h1").

## Reproduction

1. Plan meta for a template family of town or geo pages.
2. Every H1 follows one form with the town swapped.

Every template family.

## Expected behavior

Within a family no two H1s share a form, and each keeps the pest and town. The meta plan check fails duplicate or same-form H1s.

## Urgency

Medium. SEO and client-visible sameness, found only in review.

## Suspected cause

- Supported hypothesis (agent): the H1 rule is per page with no family view, and the summary checker does not read H1s.
- Files read: `meta-tag-generation.md` lines 171-176; grep of `meta-plan-summary.js`; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: #832 (H1 stored three times; the gate checks only the count), #808 (review edited H1 cells). Searched Tamdoma/tamdoma-framework, all states, query "H1 uniqueness", limit 5.

## Source: Tamdoma/tamdoma-framework#844

# Writer brief makes required links read as bolted-on lines and allows meta-page copy like "this has its own page"

Source: Tamdoma/tamdoma-framework#844
URL: https://github.com/Tamdoma/tamdoma-framework/issues/844

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 11 (2026-11-21): gibberish copy on geo service pages (the Kenmore example). Item 12: an unrelated block at the bottom of geo pages.
- Cause seen: required internal links were placed as standalone lines with their `anchor_text` used verbatim, plus copy that talks about the site itself.
- Fixed on this site: `meta_page_copy` and `zero_card_grid` are 0 (final audit).

## Location

- `.claude/skills/write-content/libraries/writer-brief.md` (the "Real links only" rule, around line 68): places every `inputs.internal_links` entry but does not require it to read as part of a sentence, and does not ban copy about the site's own pages.

## Reproduction

1. Give the writer required internal links with anchor text.
2. Links land as standalone lines with the exact anchor, plus "X has its own page" style copy.

Frequent on template pages.

## Expected behavior

Required links read as part of the sentence. `anchor_text` is a hint. Copy never talks about the site's own pages.

## Urgency

Medium. Reads as gibberish to the client.

## Suspected cause

- Supported hypothesis (agent): the brief treats link placement as a slot to fill, not part of the prose.
- Files read: `writer-brief.md` lines 30-33 and 66-69; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, query "anchor_text writer-brief", limit 5.

## Source: Tamdoma/tamdoma-framework#845

# Shared data prepass emits one office, so a multi-office business shows only one address in the footer

Source: Tamdoma/tamdoma-framework#845
URL: https://github.com/Tamdoma/tamdoma-framework/issues/845

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 2 (2026-11-21): the footer needed all three office locations (Buffalo, Niagara Falls, Sanborn) with embedded maps.
- Fixed on this site: all 134 pages show 3 addresses and at least 3 map embeds (final audit, `SiteFooter.astro:51`).

## Location

- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md:240` (Contact chrome): populates one `contact` with `phone`, `email`, `address` from the business profile, with no list of offices.

## Reproduction

1. A business with several offices under `.spec/shared/business/locations/`.
2. Run the prepass.
3. The footer gets one address.

Every multi-office business.

## Expected behavior

The prepass emits every office. A check confirms each footer office address equals its record in `.spec/shared/business/locations/*/info.md`.

## Urgency

Medium. Missing offices are a business fact error.

## Suspected cause

- Supported hypothesis (agent): the contact chrome schema has a single contact, not a list of offices.
- Files read: `shared-data-prepass.md` lines 236-242; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, query "footer offices shared-data-prepass", limit 5.

## Source: Tamdoma/tamdoma-framework#846

# Kit drawer mobile nav strategy ships without styles or motion, so the phone menu looks unfinished

Source: Tamdoma/tamdoma-framework#846
URL: https://github.com/Tamdoma/tamdoma-framework/issues/846

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

## Observation

- Operator item 14 (2026-11-21): the mobile menu looked rudimentary; it should be a drawer sliding in from the right with animation and fades.
- Fixed on this site (`MobileNav.astro:21-22`, review screenshot drawer-open-360.png).

## Location

- `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro:52`: `strategy: 'accordion' | 'drawer'`; the drawer strategy has no backdrop, slide transform or motion.

## Reproduction

1. Build with `strategy: 'drawer'`.
2. The menu opens as an unstyled panel.

Every site using the drawer strategy.

## Expected behavior

The drawer strategy ships a backdrop, a transform slide, Escape to close, a focus trap, `aria-expanded` and reduced-motion handling.

## Urgency

Low to medium. Client-visible polish and accessibility.

## Suspected cause

- Supported hypothesis (agent): the drawer option was declared in the type but never given its styles.
- Files read: `typed-mobile-nav-template.astro`; plan `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md` (Handoff Notes S items, lines 342-353); final audit `.spec/workspaces/website/deliverables/testing/qa-reports/2026-11-22-dev-build-astro.md` (S table).
- Not inspected: whether another site's run already patched this locally.
- Related reports: none found; #407, #373, #382 (closed) are satellite renderer menus. Searched Tamdoma/tamdoma-framework, all states, query "mobile drawer nav", limit 5.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
