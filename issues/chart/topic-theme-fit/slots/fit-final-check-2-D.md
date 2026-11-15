# Fit final-shape check 2, slot D

Checked slots/fit-final-shape-2.md C1 to C6 against code at HEAD 7f6b9be9a4 on 2026-11-13. Evidence tier for the code point: code read, not run.

C1, C2, C3, C5, C6: none.

## D1 on C4: the bound is keyed by page kind, but the draw fails by section and child pair

- Wrong: one site and one pair can fail three times in a row, and two of those carry the same page kind. `jointSelection` checks the section size, then the child size, then the group match, and it names the child kind for both the child size failure and the group failure. So a site whose article top-up brings enough articles can be named again for (site, article) on the group match, and C4 refuses it. That refusal can come before any search for the hubs those articles need. A top-up for one kind alone also brings stock the pair cannot use: new hubs without children, or new articles whose hub the site does not own.
- Evidence: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `jointSelection` (two `assertPoolSize` calls with `sectionKind` then `childKind`, then `PAGE_RECORD_GROUP_CAPACITY` with `page_kind: childKind`) and `buildPages` (`jointPairs`: topic hub with article, top-N list with comparison, QA topic with question).
- Change: key C4 by (site, pair), not (site, page kind). One top-up pass gathers the pair together: sections and the children that name their group. A shortfall the gate names again for the same (site, pair) after its own top-up refuses per 1a. The loop still ends, with at most one top-up per site and pair.
