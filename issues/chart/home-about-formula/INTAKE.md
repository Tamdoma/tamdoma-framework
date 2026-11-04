# Intake: home-about-formula

## Scope

#542 (home body and display lines share one skeleton: worry opening, topic-area inventory, open-this-guide-first close; reader_purpose formula) and #536 item 3 (every kinds.about idea is one formula; items 1, 2, 4 delivered by network-spread).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#542
- GitHub: Tamdoma/tamdoma-framework#536
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#542

# Satellite home pages still share one skeleton after #398/#526: every home opens on a reader worry, inventories the topic areas, and closes by telling the reader which guide to open first

Source: Tamdoma/tamdoma-framework#542
URL: https://github.com/Tamdoma/tamdoma-framework/issues/542

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

In network `sbb-greenwich-ct-2026-11` (10 sites, blueprint `satellite-network-v2`), the operator found at network-human-gate, after network-review-verify passed with 0 repairs, that all 10 home pages read alike:

1. **Opening:** every body opens on a reader worry, often ending "before you book/sign/decide". For example, site-9: "Before you book, ask which document stands behind the phrase."
2. **Middle:** a section lists the site's topic areas:
   - "Two areas to start from" (site-1)
   - "Read one area at a time" (site-3)
   - "Each area has its own timeline" (site-5)
   - "Four worries, four guides" (site-8)
   - "X is the first area… Y is the second area" (sites 4 and 9)
3. **Closing:** a section tells the reader which guide to open first:
   - "Choose the guide that fits your question" (site-1)
   - "If you are not sure where to begin" (site-3)
   - "Start with the comparison closest to your question" (site-4)
   - "Pick the stage you are at" (site-5)
   - "Open this guide first" (site-6)
   - "Pick an area and a label" (site-7)
   - "Your first step" (site-8)
   - "Short on time? Start with one guide" (site-9)
4. **Display lines:** the hero text in `home-display.json` repeats the same moves. Most sites have a "<topics>, one guide each for <Town> readers" line, and several have a "before you sign/agree/pay" line.

## Location

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` (home duties)
- `.claude/skills/write-satellite-content/subroutines/targeted/display-copy.md`
- `site-N/04-content/editorial-direction.json` `reader_purpose`, written at content-prep
- Phases content-writing → content-verify → network-rendered-review → network-review-verify

## Reproduction

Write the content of a multi-site network and compare the home bodies and the `home-display.json` files. This was seen on 10 of 10 sites, on bodies written after framework update 047c522, which includes the #526 fix.

## Expected behavior

Not provided. The operator expected home pages that a reader comparing the sites would not recognise as one template.

## Urgency

This is a visible network footprint on every home page, and neither verify nor rendered review catches it. Workaround in progress: an operator content-review round (r3) that rewrites the 10 home bodies and display sidecars, with a different shape per site and the shared moves banned.

## Suspected cause

Supported hypothesis, with two conditions:

- **Main:** `page-kind-home.md` gives every home the same ordered duties: a local opening line on what the reader came for, a summary of the core service set, local proof, "a direct but modest next step", and a closing line. When the site has 2 to 4 topic hubs, "summarize the core service set" becomes a list of the areas and "next step" becomes "open this guide first". `direction.section_intents` steers the section plan but did not break that order.
- **Contributing:** every `editorial-direction.json` `reader_purpose` in this network uses one formula, "<Town> readers … who want/need … (before they pay)". For example, site-1: "Fairfield County readers holding a quote … who want a second angle on it before they pay." The home opening and display lines are written from this field.

Whose view: both.
Files read: `page-kind-home.md`, `page-kind-about.md`, the start of `display-copy.md`, and the 10 `reader_purpose` values. These are the consumer's vendored framework copies, not the upstream source.
Not inspected: how content-prep drafts `reader_purpose`, and whether the variety judge compares body section order across sites.
Related reports:
- Tamdoma/tamdoma-framework#398 (closed): home pages share section order and heading formulas. This is a recurrence.
- #526 (closed): the "who writes it" home section. Fixed, but the remaining duties still give every home one skeleton.
- #504 (closed): fixed templates across one archetype.
- #530 (closed): shared wayfinding headings.
- Searched: "home page skeleton" (limit 8) and "home display lines" (limit 6), all states. The 2-day author search was run earlier this session, see #536 and #537.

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

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
