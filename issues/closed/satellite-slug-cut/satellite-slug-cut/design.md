# Design: satellite-slug-cut

## Binding decisions, verbatim

From issues/chart/satellite-client-links/forks/client-links.md `## Taken` (A's, not operator words):

> #1049, no question: cut first, then trim, in one home (`lib/pool-paths.ts` `slugify`), the two copies deleted.

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Excluded here: the rest of that fork (1a, 2a) belongs to client-link-texts and client-link-target.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: a fixed bug, so one run before and after is the record and no test is added.

## Leaf architecture

- Owned: `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`slugify`); in `.claude/skills/write-satellite-content/scripts/`, the copy in `update-units.ts` goes (nothing there calls it) and `prepare-briefs.ts` and `verify-network.ts` import the one that stays. (B)
- No live slug changes: `sitemap.schema.json` refuses a slug ending in a dash, so none was ever planned. The same function also feeds names that could hold a dash before a suffix (`geoKey` pool file names from a city, the sitemap's `site_id` from the niche, `dilutor-choice` unit ids); only a name over 50 characters cut at a word break changes, and both sides of each compare use this function. (C)
- Excluded: other skills' own slug helpers.
