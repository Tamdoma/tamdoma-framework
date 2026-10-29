# Proposed final shape after leaf review (A, 2026-10-28)

Sources: slots/leaf-review-B.md, slots/leaf-review-C.md. Corrected drafts, changed lines tagged with the agreeing slots, at /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/785474e4-434b-4094-88bc-1bc7d700abb9/scratchpad/draft/satellite-sameness/.

Contract corrections (marked [M] when they add a mechanism or change a contract):

1. qa-disjoint-draws [M] (C): new criterion 4, totals sufficient but topic groups too thin after earlier draws halt at preflight naming site and topic-group need/have; research instructions cover topic-group capacity. QA identity fields settled: `slug`, `topic_slug`, slugify(`geo_scope`); no QA exclusion for appended update pages (B,C). Fixture sizing moved to design (B,C).
2. anchor-visible-target (B,C): no id field added; criterion 1 proven by scroll position and `target_visible true`; satellite-site-capture.ts unchanged; existing measurementIdentity invalidates captures (B). Proof interpretation settled: existing page-measure browser tests through `launchIsolatedBrowser` are the smallest real check; no Playwright, no harness (A). All-hidden case unchanged: fail truthfully (A,C; B dissents).
3. reader-focused-copy [M] (B,C): rule prohibits narrating drafting inputs, missing sources and drafting constraints; allows source attribution, reader-facing ranking or review method and the about page's research coverage; new criterion 5 keeps about's method section consistent; `research_method` stays in every brief; test mechanics moved to design.
4. copy-repair-limit: unchanged.
5. content-prune-replan [M] (B,C,A): kept-slug criterion no longer freezes regenerated briefs; keep-set = sitemap slugs + effective slugs of accepted pending new_article ideas, after rejection resolution; finalize's assembly loop and refusal collection admit only the keep-set, with one shared keep-set function for prep and finalize (A); new criterion 7 for accepted update-cycle new pages; inputs validated are the sitemap and ledger update state; a first build with no weave manifest prunes normally.
6. contact-form-profiles [M] (B,C,A): uniqueness signature is the set of field names; peers' recorded profiles are excluded and unchanged; build failure stays `SITE_PACKAGE_INVALID` with the contact detail; compatibility: the shared checker applies the profile rule to every package with no version branching, frozen bundles keep their rule, no migration (A); fixture-network contact templates owned and brought to their profiles (C); test mechanics moved to design.

## Second correction batch after final check (A, 2026-10-28; sources slots/final-check-B.md R1 R2, slots/final-check-C.md)

7. content-prune-replan [M]: keep-set is the current sitemap only, for prep and finalize; network-plan already appends accepted new_article pages to the sitemap (arch-plan-satellite-network SKILL.md; network-plan.ts appended pages). The shared keep-set function and ledger reads are dropped. Criterion 7: an appended new page is listed and survives the next prep while pending and after applied. Prep's planned_slug-null acceptance stays unchanged and is recorded Off route (renderer already refuses such pages).
8. contact-form-profiles [M] (B R2): design-prep upgrades every site designed in the run whose pin is below RENDERER_VERSION; PACKAGE_MIN_RENDERER unchanged; new criterion clause: a redesigned 1.12.1 site with a split-name, no-message profile builds with the new renderer. (C) The current 8 profiles keep ids and field sets; new profiles are additive.

## Adopted after second check (A, 2026-10-28; sources slots/final-check-2-B.md, slots/final-check-2-C.md)

- Correction 7 withdrawn (C point 2, B binding conflict): the keep-set returns to correction 5 and Taken item 5, sitemap slugs plus pending non-rejected new_article effective slugs, for prep and finalize through one function; the null-planned_slug prep path is supported and tested, so its content survives; finalize places pending non-sitemap slugs after sitemap order, sorted (C).
- Correction 8 narrowed (C): design-prep raises the upgrade threshold only for sites with an emitted design unit this run; a packaged site with no design unit keeps its pin.
- Both adopt the consultants' own proposed fixes and restate the checked contract; no third check.
