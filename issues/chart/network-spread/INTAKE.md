# Intake: network-spread

## Scope

Destination framework. Cross-site footprints the gates miss: wayfinding heading formulas and the uncovered #530 part (why cross_site_heading_repeat did not fire), and design-lane convergence on lockup, header pinning, per-kind idea formula and package stock lines (#536). #537 split to chart about-titles at the opening map (its title pool needs a paid research capture).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#530
- GitHub: Tamdoma/tamdoma-framework#536
- Operator: door pane t5 (herdr-app session infra), 2026-11-03T12:45Z, autopilot switch-on

## Source: Tamdoma/tamdoma-framework#530

# Satellite sites in one network share wayfinding heading formulas ("What we cover" on 6 sites, "About this site" on 5, "Where to begin"/"Where to start", "Pages/Articles in this section") and network-review-verify passes

Source: Tamdoma/tamdoma-framework#530
URL: https://github.com/Tamdoma/tamdoma-framework/issues/530

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`, framework release 521ffe4a) was at `network-human-gate` after `network-review-verify` passed with 0 repairs. The operator reviewed the first three sites and rejected them because they repeat the same wayfinding headings. The headings come from built `index.html` h1-h4 across sites 1-10, deduplicated per site:

| Heading | Sites |
|---|---|
| What we cover | 1, 4, 6, 7, 8, 9 |
| About this site | 2, 4, 5, 6, 7 |
| Where to go next | 2, 5, 6 |
| Where to go from here | 3, 4 |
| Where to begin | 3, 9 |
| Where to start | 2, 4 |
| Pages in this section | 2, 4 |
| Articles in this section / Guides in this topic / Questions in this topic | 2 / 3 / 9 |
| What you will find here | 4, 6 |

Some are exact repeats across sites, for example "What we cover" on 6 sites. Others are paraphrases of one slot, such as "Where to begin" and "Where to start", or "Pages in this section" and "Articles in this section". The headings sit in writer bodies, for example `site-1/04-content/bodies/home.body.md:5` and `site-7/04-content/bodies/home.body.md:3` (`## What we cover`).

## Location

- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1431-1470` `headingRepeatFindings` (`cross_site_heading_repeat`)
- Workflow: satellite-network-v2 content-writing, network-content-verify, network-review-verify

## Reproduction

Write a 10-site network and build it. Collect h1-h4 text per site and count the sites that use each heading. Frequency: the table above.

## Expected behavior

Sites in one network do not share heading text, or one paraphrased heading formula, for the same structural slot (home intro, start-here, hub child list, next steps). Gates catch the repeats before the human gate.

## Urgency

This is a visible cross-site footprint, and the operator rejected the network at the human gate. Workaround: rewrite the headings by hand on every site. Nothing stops the next write or repair from bringing them back.

## Suspected cause

Partly supported hypothesis. `headingRepeatFindings` (`verify-network.ts:1431-1470`) compares only exact normalized text (`normalizeSentence`), so paraphrases of one slot ("Where to begin"/"Where to start", "Pages"/"Articles in this section") never group. Main condition: the home and topic_hub writer contracts include a "what this site covers", "where to start" and child-list section on every site, and writers name those slots with near-identical phrases.
Evidence gap: exact repeats such as "What we cover" (6 sites) and "About this site" (5 sites) should have produced `cross_site_heading_repeat` findings, but content-verify r10/r11 returned only `unknown_proper_noun` repairs and then `repairs: []`. The check arrived in release 083f4c5a (2026-10-29). Not inspected: whether the check scores only the affected pages of a repair round, or ran on this network at all after that update.
Whose view: both. The reporter saw the footprint, and the agent counted the headings and read the check.
Files read: `verify-network.ts:125-180,1205-1310,1431-1470`, built `index.html` across sites 1-10, the home bodies of sites 1 and 7. These are the consumer's vendored copies at release 521ffe4a, not the destination source.
Related reports: Tamdoma/tamdoma-framework#526 (open, home pages share one skeleton through a "who writes it" section. A related slot, but this report covers the wayfinding and child-list slots and paraphrase-blind matching). #398 and #400 (closed, home heading formulas and audit not flagging repeated headings). #504 and #408 (closed, fixed part lists and topic_hub outlines). Searched Tamdoma/tamdoma-framework, all states, "heading formulas network", "heading footprint" and "same headings", limit 6.

## Source: Tamdoma/tamdoma-framework#536

# Satellite design lane converges across a 10-site network on what network-plan does not require to vary: every logo is icon plus separate wordmark, no header is sticky, every about idea is one formula, and stock lines repeat in package chrome

Source: Tamdoma/tamdoma-framework#536
URL: https://github.com/Tamdoma/tamdoma-framework/issues/536

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

In network `sbb-greenwich-ct-2026-11` (10 sites, blueprint `satellite-network-v2`, designed 2026-11-02 on framework release 521ffe4a), the operator found these patterns at network-human-gate, after network-review-verify passed with 0 repairs:

1. All 10 logos are an icon plus a separate text wordmark. No site has its name integrated into the logo artwork.
2. None of the 10 headers is sticky.
3. All 10 `kinds.about` ideas in `00-network/homepage-directions.json` use one formula: one large sentence, the body in a single column, and the method points as a ticked or bulleted list. Every about page ended in a "How each guide is made/checked/read" list.
4. Designers wrote stock lines into chrome and templates, and those lines repeated across sites. Example: the footer "General education, not medical advice." appears on sites 1, 6 and 9 (45 pages). The variety judge and verify never compared text written in the package.

## Location

- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` (directions rules)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (package unit)
- Phases network-homepage-design → network-rendered-review → network-review-verify

## Reproduction

Run network-homepage-design for a 10-site network and inspect `homepage-directions.json` and the built packages. Seen once, on all 10 sites of this network.

## Expected behavior

Not provided. The operator expected brand lockup, header pinning and per-kind layout ideas to differ across a network the way the nav treatment does.

## Urgency

These are network-wide footprints visible at the human gate, and review-verify does not catch them. Workaround used: hand-edit `homepage-directions.json` (integrated lockups on 5 sites, sticky headers on 6, a distinct about idea per site), then run an operator-named redesign of all 10 packages through `homepage-design-request.json`.

## Suspected cause

Supported hypothesis: network-plan rule 4 only requires each idea to be distinct as text, and rule 5 requires variety only in the desktop nav treatment (added after #531). Nothing requires variety in brand lockup (`logo.svg` is free form, `mark.svg` has no text), header pinning or the layout structure of a per-kind idea. Without such a rule, each designer defaults to the same choices. Package-authored text such as footer lines falls outside the content checks, so it is not compared across sites.
Contributing condition (operator-owned): the orchestrator's network-plan objective in this run asked that "the logo and wordmark match the site name", which may have nudged the separate-wordmark pattern on all sites. This does not explain items 2 to 4.
Whose view: both.
Files read: `network-plan.md` rules 1-5, `site-design.md`. These are the consumer's vendored framework copies, not the upstream source.
Not inspected: the variety judge and rendered-review units' comparison scope. A rule elsewhere that requires header or lockup variety would disprove this.
Related reports:
- Tamdoma/tamdoma-framework#84 (closed): the design chain never decides header behaviour. Item 2 is a recurrence.
- #531 (closed): the flat nav fix, which added rule 5.
- #530 (open): shared wayfinding heading formulas from templates. This is a different defect, about template headings.
- Searched: `--author @me created:>=2026-11-01` (limit 30), "logo wordmark" (limit 8), "network-plan design variety" (limit 8), all states.

## Source: operator door pane t5 2026-11-03T12:45Z

I've pulled the latest batch of issues. Spawn slot b (codex) and slot c (pi) consultants,  according to the new herdr-app issue (using you in the new environment), consolidate all of them and then chart them all out. Autopilot mode.

Mid-turn, same pane: Read ~/.config/herdr-app/AGENTS.md <- this is the new herdr-app instructions file.

## Agent findings

Opening map shared across the batch: issues/chart/stale-dispatch-close/slots/map-{A,B,C,merged}.md.
