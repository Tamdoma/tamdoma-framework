# Seeded Issue

## User Intent Snapshot

Operator reported that the location pages "need real titles and keywords above them with subheadlines" and asked the team to "double check the SEO audit post live, so that the title tags and meta descriptions are actually in, because they're not right now." They pointed at the Caldwell, NJ location but meant all location pages. They also asked whether the cause was operator error or a systemic framework gap worth reporting.

## Observed Symptom

Every location page shipped with a bare hero: the `<h1>` was only the city name (e.g. "Caldwell, NJ") with no keyword eyebrow and no subheadline/tagline. The design component the hero is built from declares a three-slot content shape (eyebrow + heading + subheadline), but the assembled pages rendered only the heading slot. This pattern was identical across all four location pages, not a single-page mistake.

The operator's secondary claim — that `<title>` tags and meta descriptions were missing — did not reproduce. The live pages, the local build output, and the most recent Screaming Frog crawl all show correct, indexable `<title>` and `<meta name="description">` on every location page. The visible bare heading led the operator to infer that the head metadata was also broken; it was not. That part is a diagnosis mismatch, not a defect.

## Expected Behavior

When a page is assembled from a design component, the assembled page should render every content slot the component's contract declares, or a verification step should flag the shortfall. A hero component whose contract declares "heading + subheadline (+ eyebrow)" should not be able to ship rendering the heading alone, silently and repeatably, with nothing catching it.

## Violated Intent

The design layer defines a component's content slots as its contract. The page-assembly and content layers are expected to fulfill that contract. Here the assembly fulfilled only the mandatory `heading` slot and dropped the declared subheadline/eyebrow slots, and no verification phase noticed that the shipped page under-filled its own component contract.

## Why This Is Systemic

The failure is not one author forgetting one field. It is a structural gap between three layers:

- The component contract (design deliverables) declares the hero renders heading + subheadline.
- The content shape emitted for the consuming pages carried only a heading.
- The page template wired only the heading through to the component, so the component's optional-but-declared slots received nothing.

Because the component treats the extra slots as optional, an under-filled page renders without error and passes build. Nothing compares "slots the component contract declares" against "slots the assembled page actually populates." Any page type built from any multi-slot component can silently ship under-filled the same way; the location pages are just where it surfaced. There is no deterministic verification gate closing this loop.

## Broken Systemic Contract

The page-assembly pipeline does not guarantee content-slot coverage against the design component contract. A component may declare N content slots; a page may consume it populating a subset; the build succeeds and no verification phase reports the coverage shortfall. The design-to-assembly contract is one-directional (assembly may under-fill a component silently) when it should be enforced (assembly must fill every declared slot or explicitly record the omission).

## Scope Of The Problem

- Applies to any page built from a design component that declares more content slots than the page's shape populates.
- Surfaced on the location pages via the inner-page image hero, whose contract declares heading + subheadline but whose assembly wired heading only.
- Related verification blind spot: the operator's SEO-audit workflow does not distinguish "visible heading content" from "head `<title>`/meta description," which let a visible-content gap be misreported as a metadata gap. The metadata was present throughout.

## Recommended Direction

- Treat the design component contract's declared content slots as the coverage target for page assembly. When a page consumes a component, assembly should populate every declared slot or record an explicit, reviewable omission for that slot.
- Add a deterministic verification check that compares each assembled page's populated slots against the consumed component's declared slots and fails or flags on an unrecorded shortfall.
- Sharpen the post-live SEO-audit step so visible-content coverage (eyebrow/heading/subheadline present) and head-metadata coverage (`<title>`, meta description) are asserted as separate checks, so one can never be misread as the other.

## Acceptance Criteria

- A page that consumes a multi-slot component and leaves a declared slot unpopulated, without an explicit recorded omission, is caught by a verification step rather than shipping silently.
- The location-page hero contract (eyebrow + heading + subheadline) is the coverage baseline the check enforces for that component.
- The SEO-audit step reports visible-content coverage and head-metadata coverage as distinct assertions.

## Constraints And Exclusions

- The local remediation is already applied and is explicitly out of scope for this systemic issue: the four location data files now carry `eyebrow` and `tagline`, and the location template wires `eyebrow`/`description` through to the hero component. This seed captures only the systemic contract-coverage gap and the audit-distinction gap, not that one-off content edit.
- No head-metadata defect is in scope: `<title>` and meta descriptions were present on all location pages in source, build, live site, and the latest crawl.

## Sanitized Evidence Summary

- The inner-page image hero component's design contract declares a heading-plus-subheadline content shape; the assembled location pages populated only the heading slot, identically across all four pages.
- The component itself supports the additional slots — the shortfall was in what assembly emitted and wired, not in the component.
- The most recent site crawl reported every location page as indexable with a present `<title>` and meta description, contradicting the reported "metadata missing" symptom and isolating the real gap to visible hero content.

## Grounding Anchors

- .spec/workspaces/website/deliverables/design/components/essex-union-podiatry/_component-map.json
- .spec/workspaces/website/deliverables/design/components/essex-union-podiatry/_component-notes.md
- website/src/components/heroes/SectionHeroImage.astro
- website/src/pages/locations/[...slug].astro
- website/src/data/locations/caldwell-nj.ts
- website/src/layouts/BaseLayout.astro
- seo/essexunionpodiatry-com/crawls/2026.08.17.10.54.20/raw/page_titles_all.csv
- seo/essexunionpodiatry-com/crawls/2026.08.17.10.54.20/raw/meta_description_all.csv

## Doc/Code Tensions

The design contract (`_component-map.json`, `_component-notes.md`) declares `comp-section-hero-image` renders "centered heading + subheadline + single CTA." The live consuming surface (`website/src/pages/locations/[...slug].astro`) wired only `heading` and the CTA, omitting the subheadline slot the contract declares — a doc-declares / code-under-fills divergence. Resolved locally by wiring the subheadline (`description`) and eyebrow through; the systemic coverage-enforcement gap that allowed the divergence to ship remains open and is the subject of this seed.
