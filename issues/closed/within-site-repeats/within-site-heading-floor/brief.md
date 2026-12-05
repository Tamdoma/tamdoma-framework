# Brief: within-site-heading-floor

## What

Content verify reports an exact heading repeated on two or more pages of one site. A new function in `.claude/skills/_shared/libraries/network-text/` reads the same collected entries and normalizer as `repeatGroups` and groups entries with `field === 'heading'` and a non-null page in the content lane, by site and exact normalized text, across distinct pages. (A,B) One page keeps the heading: a read-only page if one carries it, else the first entry in collection (manifest) order. Each other writable carrier page gets one `within_site_heading_repeat` finding (repair kind `paragraphs`, remedy: rename the heading from this page's own subject, naming the kept page), emitted by `verify-network.ts`, recorded in `finding-records.ts` and listed in `repair-paragraphs.md`. Headings that are section-root titles or only a recorded business name are exempt. `repeatGroups` and `gate.ts` code stay as they are.

The shared rule `write-satellite-content/subroutines/shared/cross-site-copy-rule.md` covers "another page, on this site or another network site", its single writer bullet says a section intent or required fact is a move to make and never wording to reuse as a heading or opening, and `verify.md` Purpose and Judge step follow, so the judge flags repeated framing within a site. `verify.md` also states that the gate rerun after `write-review-copy` rechecks the within-site floor, and that floor repairs stay under the shared HALT Protocol round bound with no per-page limit. (A,C)

## Why

#1007: on network `360wellness-houma-la-2026-12` one site carried "The question patients ask next" on 15 pages and another shared six H2s across five provider profiles. Every gate passed, and the judge left them as "within-site voice", because the floor groups only across sites (`network-text/index.ts`, `sites.size < 2`) and the rule names only other sites. Three review rounds renamed 51 headings by hand. The stored direction files show the producer: every page of a kind gets the same intent list, and site-5's required fact became the opening of 23 pages. Exact repeats belong on the deterministic floor (LESSONS `cross-site-repeat-fix-layer`, signpost 1a). Framing shapes stay the judge's call.

## Done-criteria

1. In content verification of a network where three writable pages of one site carry the same `##` heading, `verify-network.ts` emits `within_site_heading_repeat` on two of them, each naming the kept page (the first in manifest order) and routed to the `paragraphs` repair kind. On the base it emits nothing for that site.
2. When a read-only page of the site carries the heading, every writable carrier is flagged and the read-only page is the kept page.
3. No `within_site_heading_repeat` is emitted for a heading repeated only on one page, for a section-root title, or for a heading that is only a recorded business name. A heading shared by two sites still emits `cross_site_heading_repeat` as before, except a bare business-name heading, which the rule file's bare-name line already exempts.
4. The render gate's output (`network-text/gate.ts`) is unchanged for its existing cases.
5. `cross-site-copy-rule.md` Rule says "another page, on this site or another network site" and its single writer bullet states that a section intent or required fact is a move and never heading or opening wording. `verify.md` Purpose and Judge step match and state that the post-review rerun rechecks the within-site floor under the shared round bound. (A,B,C)
