# Intake: anchor-scroll-settle

## Scope

#553 (rendered-review anchor capture reads target visibility right after fragment navigation, so pages with scroll-behavior: smooth fail target_visible).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#553
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#553

# Rendered-review anchor capture reads target visibility right after fragment navigation, so pages with scroll-behavior: smooth fail target_visible

Source: Tamdoma/tamdoma-framework#553
URL: https://github.com/Tamdoma/tamdoma-framework/issues/553

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network apollo-house-nyc-2026-q4 (framework snapshot 5ff37838c650bed1257a1637a94d8adc407ed889), network-review-verify halted on site-2's phenol peels page: the in-page anchor check said the target heading was not visible. The site's package set `scroll-behavior: smooth`. The page and anchor were correct. Removing smooth scroll from the package made the check pass on the next round.

## Location

`.claude/skills/_shared/libraries/page-measure.mjs` `captureAnchor` (around lines 1470-1485), used by rendered review (test-rendered-satellite-batch) and network-review-verify.

## Reproduction

Give a site package `html { scroll-behavior: smooth; }`, build, run rendered review. The anchor capture for a heading far down the page reports target_visible false. Seen once, on the one site with smooth scroll.

## Expected behavior

The capture waits for the scroll to settle, or forces instant scrolling, before taking the screenshot and reading anchor state.

## Urgency

False failure that halts the review gate. Workaround: remove smooth scroll from the site design, which changes the design to suit the check.

## Suspected cause

Agent view. `captureAnchor` navigates to `url#id` and immediately takes the screenshot and evaluates `EXPR_ANCHOR_STATE`. A same-document fragment navigation has no load to wait for, and with smooth scrolling the scroll is still animating, so the target is read before it arrives.

Files read: page-measure.mjs `captureAnchor`. Not inspected: `navigateTab`'s wait logic for same-document navigations, and whether the review contract treats smooth scroll as allowed.

Related reports: #463 (closed, anchor capture picked a hidden h2, different cause). Searched Tamdoma/tamdoma-framework, all states, "captureAnchor", "anchor visible smooth", "smooth scroll anchor", limit 5.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
