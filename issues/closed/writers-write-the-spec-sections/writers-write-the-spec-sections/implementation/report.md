# Implementation report: writers-write-the-spec-sections

Slot A, implement, 2026-11-24. Mode: subagents. Wave 1 ran U1, U2 and U3 in parallel. Wave 2 ran U4. Wave 3 is A's paid capture (U5). Kept logs are under this folder, and each `check <label>` line names its log.

## Refreshes

- Before wave 1: base 5351fc6f3f → 4055186fd7, head 8f9b987a57 → 710c1323ff. No conflicts, and no main commit touched an owned path.

## Units and commits on the lane

| Unit | Worker commit | Lane commit | Files |
|---|---|---|---|
| U1 checker G1 (D1) | b891a1edfd | 19c6d49b8e | `.claude/skills/test-verify/scripts/check-writing-pages.ts` |
| U2 shared kit and prep (D2, D6-D9) | d16ff3d363 | e306b101ff | `write-content/libraries/writer-brief.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`, `SKILL.md`, `subroutines/prep/extract-unit-specs.md` |
| U3 local and core units (D3-D5) | c683add1b9 | 3c015e80fa | `subroutines/units/{service-page,location-page,core-homepage,core-about,core-contact,core-pricing,legal-page,custom-page}.md` |
| U4 national and ecommerce units (D3, D4) | fe62f0e45e | 8413031e01 | `subroutines/units/{solution-page,industry-page,resource-page,case-study-page,product-page,category-page,buying-guide,comparison-page,commerce-functional}.md` |

Changed files and reasons:
- `check-writing-pages.ts`:
  - `readSpec` now returns `h1: string | null` and never throws for it.
  - The new `heroH1Issues` replaces the literal-`hero` H1 line. It gives one `structure` finding when the spec's first section matches `^hero(-|$)`, its marker is on the page, and `inputs.seo.h1` is missing or differs from the section's first `# ` line.
- `writer-brief.md`:
  - § 4 gains seed #721 D1's three paragraphs with seed #722 decision 2's clause, and has no `word_ceiling` text.
  - § 5 gains the area-row use rule before the unchanged lock #724 paragraph.
  - § 7 bullets follow D3.
- `contracts.md`:
  - G2: the Required Sections and Section Markers blocks become one "### Sections" block that points to writer-brief § 4.
  - The `kit/templates.md` sentence is removed.
  - G3: legal required inputs add `seo.h1` and `sections`, and Legal Pages lists the hero H1 and legal text in the spec sections.
  - The hero display line rule exempts `hero-minimal`.
- `quickref.md`: Unit Templates block removed. Scope blocks kept.
- `templates.md`: only Reusable Blocks kept.
- `SKILL.md`: D9's two lines.
- `extract-unit-specs.md`: the Office phones paragraph now covers `custom-page` and `core-contact` units in one instruction.
- 17 unit files: one "Write the Page" step, the page-type constraints D4 lists, and D7 required inputs. Skeletons, interpolation and display-line paragraphs, minimum counts, area-facts copies, developer-guidance blocks and `kit/templates.md` input lines are removed.
- core-contact: reads `inputs.offices` and email, address and hours, used when present.
- legal-page: new Step 2 that puts the H1 in the hero and the legal text in the remaining spec sections.
- custom-page: keeps the child-page rule, the framing-copy sentence and the Status pages block, whose precedence clause now names writer-brief § 4.

## Non-structural rules removed (for review, plan implementation note)

U3:
- core-about: the team-names rule ("Use only names, credentials, and affiliations present in `inputs.team.*`; if the source is silent, use a role placeholder"). writer-brief § 5 and § 7 (proper nouns only from records) cover it.
- custom-page: "Every claim comes from spec fields or the voice/research sources. No invented facts, no filler." Covered by writer-brief § 5.
- location-page: the checklist line "Every area claim comes from an `inputs.area_facts` row". It copied the area rule, which is now in § 5.
- core-pricing: "Pricing is clear (no hidden costs or ambiguous language)" and "Highlight the recommended/most-popular tier visually".
- core-homepage: the note "Homepage has most internal links".
- core-about, core-contact and legal-page: their "Focus on …" notes.
- legal-page: "Include all required legal disclosures".

U4:
- industry-page: "at least one case study reference".
- case-study-page: the customer-quote omission rule (writer-brief § 2 still forbids invented quotes) and the results count of 2 or more.
- resource-page: the pillar-spoke link rule (contracts.md still states it) and the "educational tone" note.
- product-page: "SEO title and H1 use the base product name". Covered by H1 = `inputs.seo.h1`.
- category-page: "each description unique".
- buying-guide: the top_picks count of 3 or more, and the intent note.
- comparison-page: "genuine pros AND cons, no puff pieces", "link to ALL compared product pages", the product and pros/cons counts, and "Must remain objective".
- commerce-functional: the trust-signals step and notes, the empty-state note, and the developer-handoff note.
- solution-page: a Purpose keyword hint.

## Proof results

Targeted runs as units landed:
- U1 on the lane, 19c6d49b8e: `check lane-u1-checker: 0 .../check-lane-u1-checker-1795542688463-3541022.log`, 58 pass.
- Spine after G1, 19c6d49b8e: `check lane-u1-spine: 1 .../check-lane-u1-spine-1795542702045-3543063.log`, 191 pass and 3 fail. All 3 are the planned spec-sections replays, red with no recording yet. Every existing checker replay passes under G1. Wall time 11 s.
- U2 on the lane, e306b101ff: `check lane-u2-doc-pins: 0 .../check-lane-u2-doc-pins-1795542723539-3549185.log`, 112 pass.
- U3 on the lane, 3c015e80fa: `check lane-u3-unit-pins: 0 .../check-lane-u3-unit-pins-1795542874815-3568875.log`, 442 pass.
- U4 on the lane, 8413031e01: `check lane-u4-unit-pins: 0 .../check-lane-u4-unit-pins-1795543179860-3603839.log`, 442 pass.

C1 and C5 renders on 3c015e80fa. U4 changed none of the four rendered unit files or the shared kit, so the renders hold on 8413031e01. The reviewing seat reads them:
- `check render-service-page: 0 .../check-render-service-page-1795542887531-3571671.log`
- `check render-location-page: 0 .../check-render-location-page-1795542887701-3571796.log`
- `check render-legal-page: 0 .../check-render-legal-page-1795542887869-3571938.log`
- `check render-core-contact: 0 .../check-render-core-contact-1795542888045-3572022.log`
- The handoffs are in `renders/{service-page,location-page,legal-page,core-contact}.json`, built from the happy write handoff with one item each.
- The prep paragraph for C5 is read in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` ("Office phones (all scopes)"), which is not part of a write-batch render.

C6 on 3c015e80fa, pass = exit 1:
- `check removed-heading-pointers: 1 .../check-removed-heading-pointers-1795542888159-3572116.log`
- `check contracts-templates-pointer: 1 .../check-contracts-templates-pointer-1795542888260-3572212.log`

Cheap check on 8413031e01: `check cheap: 0 .../check-cheap-1795543206384-3606075.log`, wall time 21 s.

## Paid capture (U5, slow run)

- Grant: readiness.yaml `grants[0]` (by: standing, 2026-11-23). The operation `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case spec-sections` is wrapped in run-check, on the claude CLI login on this host. It is the one paid launch of this operation. The driver takes no budget parameter, and the grant has no bound.
- Run on 8413031e01 (clean committed tree): `check capture-website-spec-sections: 0 .../check-capture-website-spec-sections-1795543520165-3622240.log`. Wall time 300 s (case_wall_ms 297874).
  - prep: 111 s, 0.633 USD.
  - write-1: 81 s, 0.383 USD.
  - verify: 105 s, 0.717 USD.
  - Total: 1.73 USD.
- The driver's absence check passed: case dir absent=true, evidence root absent=true, trust entries under root=0.
- Recording: `.claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/`. The driver wrote it and nothing patched it. It is committed as fc7d3737d4 with a `Test-Change` line for each added file. Hook captures hold the scratch consumer path, the same as the committed happy recording.
- There were no in-branch fixes, reused stages or blocked checks.

## Criterion map

| Criterion | Evidence | Commit | Result |
|---|---|---|---|
| C1 rendered workers hold no fixed section list, id or link minimum | four renders (above), read by the reviewer | 3c015e80fa (inputs unchanged on fc7d3737d4) | rendered, exit 0. The only "Minimum" is the tool-use budget table. |
| C2 18 sections in order, checker passes | `check spine-spec-sections: 0 .../check-spine-spec-sections-1795543540840-3684981.log` (3 pass) and `check final-spine: 0 .../check-final-spine-1795543619880-3703706.log` (194 pass) | fc7d3737d4 | green |
| C3 hero-minimal legal page: H1 and date, no hook or CTA, checker passes | the same replay (G1 compares "Privacy Policy" with seo.h1). Reviewer reads `.../spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md`. Its hero is `# Privacy Policy` then "Effective November 1, 2026", and nothing else. | fc7d3737d4 | green, model part read |
| C4 G1 checker | `check final-check-writing-pages: 0 .../check-final-check-writing-pages-1795543620503-3710641.log` (58 pass). The red at base and the breaks are recorded in plan.md. | fc7d3737d4 | green |
| C5 § 4 clause, core-contact inputs, prep paragraph, hero-minimal exemption | service and core-contact renders, plus `extract-unit-specs.md` "Office phones (all scopes)" | 3c015e80fa | read by the reviewer |
| C6 no pointer to removed headings, no templates pointer in contracts | `check removed-heading-pointers-final: 1 ...-1795543576846-3688247.log` and `check contracts-templates-pointer-final: 1 ...-1795543576945-3688333.log` (exit 1 = no match) | fc7d3737d4 | pass |

Model-choice reading (plan C2, C3): how well each section is written, the date's presence and format, and the absence of a hook or CTA on the legal hero are the writer's choices. The reviewer reads them on the recording, and no test holds them. The service page's hero has the full form (H1, hook, value line, CTA line). The page is 990 words over 18 sections and never mentions the prohibited "Dry needling".

## Final verification

- Implement-end refresh: origin/main is still 4055186fd7, so head fc7d3737d4 is unchanged.
- `akrogon verify` on fc7d3737d4: `verify leaf fc7d3737d4aec883c1be546052770987a66ec5c9: green`. Wall time 25 s.
- Base 4055186fd7, committed head fc7d3737d4.

## Known limitations

- R1 (design held disagreement): custom-page's "framing copy only" sentence and § 7's `section: child-links` placement disagree on hub pages until writers-write-full-unique-pages lands its carve-out.
- R2: the unit files now treat `business.usps` as used-when-present, but `validate-handoff-schema.ts` `USPS_REQUIRED_UNIT_TYPES` still requires it at handoff validation. That file is outside the owned surfaces.
- Unit files list `seo.description` as used-when-present (D7 common fields), while contracts.md's custom-page block still lists it as required.
- Existing recordings (happy, refine, repair, rewrite, review/website, verify/website, ecommerce, local) are stale in content only (D11). All their replays pass.
- `kit/quickref.md` Quick Checks keeps "H1 is bare title; hook is the display line" without naming the `hero-minimal` exemption. contracts.md states the exemption.

## Unverified criteria

- None mechanically. The model parts of C1, C3 and C5 are left to the reviewing seat by design.

## check.fix, 2026-11-25

Input: review-B.md `2026-11-25 · check.repair` and its `Handed to A` list, which holds one item, B-F1. B repaired A-F1, B-F2, B-F3 and B-F4 in check.repair.

### Refresh

- Prior reviewed base 4055186fd7 and head fc7d3737d4. B's repair head was a0f02fe314.
- Refresh: base 4055186fd7 → 1d019a39dc, head a0f02fe314 → 8f9746c8b4. No conflicts.
  - Main changed `write-content/kit/contracts.md`, `subroutines/prep/extract-unit-specs.md` and `client-voice-spine.test.ts`.
  - The renders and the spine below ran again on the new head.
- Before the phase move, a second fetch found that main had not moved.
- Handed-off base 1d019a39dc, handed-off head 6f9bc0712d.

### B-F1: C2 capture inputs

Cause, from the committed run's `website-spec-sections-verify-001/findings.json` (verdict fail):
- The testimonials brief cited `customers/testimonials.md`. Prep copies reviews into `inputs.reviews` only from `customers/google-reviews-by-page.md` (extract-unit-specs.md Step 5d), and that file was missing from the fixture business. So the spec had `reviews: []`.
- The location brief asked for parking and distance from the train station. Prep's `location_details` template (extract-unit-specs.md:416-421) has no field for either, so the writer, which may not read the business folder, could not get them.

Repair, commit b54c4ca49d:
- New `inputs/spec-sections/business/customers/google-reviews-by-page.md` with one fixture row for `/services/sports-injury/`.
- The testimonials brief and source map now cite that record.
- The location brief now asks for the address and phone that prep carries.
- The README overlay line was updated.
- The 18-section service list and the `hero-minimal` legal list are unchanged.

Free reproduction before the paid call:
- `check f1-free-repro: 1 .../check-f1-free-repro-1795561712836-767709.log`: carry-page-reviews.ts refused the first record with `LABEL_UNKNOWN`, because a prose line is not a row. The FIXTURE note became a `#` line.
- `check f1-free-repro-2: 0 .../check-f1-free-repro-2-1795561718060-769132.log`: on a scratch copy of the recorded specs, sports-injury got one review and homepage and privacy got `[]`. The recorded `location_details` carries the address and phone.

Cheap check on b54c4ca49d, before the slow run: `check cheap-fix: 0 .../check-cheap-fix-1795561762716-773671.log`. Wall time 20 s.

Paid capture, the leaf grant's operation (readiness.yaml `grants[0]`), run once on b54c4ca49d:
- `check capture-website-spec-sections-fix: 0 .../check-capture-website-spec-sections-fix-1795562097204-786667.log`. Wall time 330 s (case_wall_ms 327875).
  - prep: 150 s, 0.871 USD.
  - write-1: 88 s, 0.409 USD.
  - verify: 89 s, 0.670 USD.
  - Total: 1.95 USD. The leaf's paid total is now 3.68 USD over two launches. This second launch is the recapture that B-F1 asked for, after the free reproduction passed.
- Absence check: case dir absent=true, evidence root absent=true, trust entries under root=0.
- The recording was written by the driver only and committed unchanged as 6f9bc0712d, with `Test-Change` trailers.
- Model-choice reading of the new run, for the reviewer:
  - verify verdict `pass` with no findings.
  - `testimonials` quotes J.T.'s review word for word with its source.
  - `location` gives the address and the tel-linked phone.
  - The service page has 18 markers in spec order, a full-form hero and no "Dry needling".
  - The privacy hero is `# Privacy Policy` and then "Effective November 1, 2026".
  - The Handoff Notes name the topics the records do not support.

### Proof on 6f9bc0712d

- C2/C3 replay and full spine: `check fix-spine: 0 .../check-fix-spine-1795562125085-823951.log`, 197 pass. That includes the 3 spec-sections tests.
- C4: `check fix-check-writing-pages: 0 .../check-fix-check-writing-pages-1795562125607-826433.log`, 58 pass.
- C1/C5 renders, rerun because main changed contracts.md and the prep file. All four exit 0, and each holds only the tool-use budget "Minimum" and no "write no contact detail":
  - `check fix-render-service-page: 0 ...-1795562165817-847275.log`
  - `check fix-render-location-page: 0 ...-1795562165972-847363.log`
  - `check fix-render-legal-page: 0 ...-1795562166129-847457.log`
  - `check fix-render-core-contact: 0 ...-1795562166276-847546.log`
- C6, with B's corrected command:
  - `check fix-c6-pointer-proof: 0 ...-1795562167056-847632.log` returns the same six non-pointer candidates that B classified.
  - `check fix-c6-contracts-pointer: 1 ...-1795562167150-847748.log` (no match).
- `akrogon verify` on 6f9bc0712d: `verify leaf 6f9bc0712d15292f87b78b2014af7df16f345afa: green`. Wall time 22 s.

### Limitation added

- A wireframe brief can name `client_fact` topics (such as parking) that prep's unit-spec template has no field for. Prep does not carry them, and the writer cannot read the business folder. The fixture now asks only for carried facts. The prep and wireframe contract is outside this leaf's owned surfaces.
