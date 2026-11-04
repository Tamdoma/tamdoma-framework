# Brief: heading-floor-scale

## What

The deterministic `cross_site_heading_repeat` floor in `.claude/skills/write-satellite-content/scripts/verify-network.ts` is exercised through the real verify CLI at 10-site network scale with the heading spread reported in #530 ("What we cover" on 6 sites, "About this site" on 5, and the other exact repeats). Every exact repeat carried by an affected site produces a finding on that site's page; any case where it does not is reproduced and fixed in this leaf. The leaf records that the dr-v-wellness run's historical cause stays unverified (its run records were not available). Paraphrased headings stay out of scope.

## Why

Network dr-v-wellness-2026-q4 reached the human gate with exact wayfinding headings repeated across sites although the floor was in its release, and the operator rejected it there (Tamdoma/tamdoma-framework#530). Whether the floor fires at real network size has never been tested.

## Done-criteria

1. A 10-site verify run whose bodies carry the #530 heading table, with every site affected, reports `cross_site_heading_repeat` on each affected carrying page of each exact repeat, naming the other carrying sites.
2. With a mix of affected and peer sites, findings attach only to affected carriers and peers still count toward the repeat; when the affected set is empty the copy gate stands down as documented; an affected carrier whose body file is missing gets today's `page_unreadable` finding rather than silently dropping its headings, while a peer with missing content contributes no headings and receives no repair, as the read-only peer contract states. (B)
3. Any case in criteria 1-2 that fails on the current head is fixed in this leaf, with that case shown failing before the fix.
