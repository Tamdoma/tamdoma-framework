# Intake: pinning-css-parse

## Scope

#552 (checkPackagePinning reads CSS comments into selectors, so a comma in a comment before the header rule fails a correctly sticky header with SITE_PACKAGE_PINNING).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#552
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#552

# Header pinning check misreads CSS comments that contain commas, so a correctly sticky header fails SITE_PACKAGE_PINNING

Source: Tamdoma/tamdoma-framework#552
URL: https://github.com/Tamdoma/tamdoma-framework/issues/552

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network apollo-house-nyc-2026-q4 (framework snapshot 5ff37838c650bed1257a1637a94d8adc407ed889), the site-3 homepage-design worker reported that `check-site-design.ts` failed its sticky header with SITE_PACKAGE_PINNING ("the spec declares sticky; no rule gives the chrome header position: sticky or fixed") while the stylesheet did make the header sticky. Rewording a CSS comment that sat before the header rule and held a comma made the check pass.

## Location

`.claude/skills/_shared/libraries/site-design.ts` `checkPackagePinning`, called from `.claude/skills/_shared/scripts/check-site-design.ts:209`, network-homepage-design phase.

## Reproduction

Put a comment with a comma just before the header rule in a site package's site.css, for example `/* Header: brand left, links right */` followed by `.site-header { position: sticky; top: 0; }`, declare pinning sticky, and run `check-site-design.ts --network <N>`. Reported once.

## Expected behavior

Comments do not affect which selectors the check reads.

## Urgency

False failure blocks the design phase. Workaround: remove commas from comments before header rules.

## Suspected cause

Agent view. `checkPackagePinning` matches rules with `/([^{}]+)\{([^{}]*)\}/g` on the raw CSS without stripping comments, so the selector text includes the preceding comment. It then splits that text on `,`. With a comma in the comment, the last piece is like `links right */ .site-header`, which `querySelectorAll` rejects, and the `catch` returns false, so the header rule never matches.

Files read: site-design.ts lines 780-830, check-site-design.ts:209. Not inspected: the exact comment text the worker changed. Comments without commas may also leak into the selector, which this report did not test.

Related reports: #84 (closed, sticky headers never decided, different). Searched Tamdoma/tamdoma-framework, all states, "checkPackagePinning comment", "position sticky pinning", limit 5.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
