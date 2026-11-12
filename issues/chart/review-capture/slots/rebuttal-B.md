# Slot B disagreement-only rebuttal

Read 2026-11-12. Evidence tiers: T1 standards/implementation owner, T3 local source or probe.

## Verified at HEAD

- RB1 · “The CTA is measured nowhere” is too broad. A CTA inside a discovered top-level nav li is measured as a nav item; package phone brand geometry can include header CTA text incidentally. The missing fact is label line count, especially for controls outside nav lists. Change the sentence accordingly. T3: `.claude/skills/_shared/libraries/page-measure.mjs`, `EXPR_HEADER_FIT` and `EXPR_PHONE_HEADER`, read 2026-11-12; my probe and map-B F3/F4 establish the separate-CTA omission.

## Mechanisms

none.

## Options with tags

- RB2 · Remove B from “4 px grouping as rows.” My map Q3/R4/R5 explicitly requires fragment clustering to be proved against mixed fonts/transforms and warns against copying the unexplained fixed 4px tolerance. Keep the shared text walk, but settle the grouping method with representative browser fixtures. T3: `issues/chart/review-capture/slots/map-B.md`, read/written 2026-11-12; T1: https://drafts.csswg.org/cssom-view/#dom-range-getclientrects, read 2026-11-12, specifies text-fragment bounds from font metrics, not uniform line-top coordinates.
- RB3 · Remove B from “one more pass or a short bounded poll.” I required proof for chained/next-frame effects, not either implementation. A second pass is not a general chain-completion guarantee, and polling adds a timer policy. Name the supported effect lifecycle before choosing it. T3: map-B Q1/R1/R3, 2026-11-12; T1: https://drafts.csswg.org/web-animations-1/#dom-animation-finished, read 2026-11-12.
- RB4 · Correct “N4 ... or not stated (B,C)” for B. My map F9/Q4/L2 explicitly sends required-field and reviewer judgment changes to N4, even without a new code block. T3: map-B, 2026-11-12.

## Pitfalls and what removes them

- RB5 · Filtering finite end time alone does not make `finish()` safe: a finite animation with effective playback rate zero also throws InvalidStateError. Give paused/zero-rate effects an explicit treatment instead of silently ignoring them or calling them settled. T1: https://drafts.csswg.org/web-animations-1/#dom-animation-finish, read 2026-11-12; map-B R1 already named this condition.
- RB6 · “Motion inventory ... report after settling” is unsafe ordering if it means collect only after normalization. Preserve natural motion evidence before completion changes active effects; the separate reduced-motion comparison must remain meaningful. My support was for retaining those observations, not that ordering. T3: `page-measure.mjs:measureOnce` and `EXPR_MOTION`, read 2026-11-12; map-B Q2/R3.

## Split proposals

none. Independent outcomes can share a helper once merged without becoming one product dependency.

## Where slots differ

1. W1 · Reject blanket renderer nowrap; report geometry and repair a package only when its rendered design warrants it.
2. W2 · Keep loop evidence explicit without an automatic refusal; a loop has no endpoint, so do not claim its arbitrary frame is settled. Any new refusal goes to N4.
3. W3 · N4 is required for reviewer judgment changes too; my original map already states this.
4. W4 · Use existing chrome/menu hooks to cover visible action controls with per-control identity, keeping brand separate; do not require a new CTA hook to observe an existing button.
5. W5 · Include open phone-menu label facts; stacked layout is valid and line count alone must not fail it.
6. W6 · Prefer targeted package repair over a new blanket one-line instruction, which would contradict the accepted between-word rail wrap. T3: `issues/closed/satellite-nav-contract/package-desktop-nav/brief.md`, Done-criteria 5, read 2026-11-12.
