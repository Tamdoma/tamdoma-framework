# Intake: review-capture

## Scope

The rendered review judges what a visitor sees: the menu capture is taken in its settled open state, and a nav or CTA label that wraps across lines is measured.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#607
- GitHub: Tamdoma/tamdoma-framework#612
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#607

# Rendered-review phone menu-open screenshot is taken right after the toggle click, so menus with an opening animation are captured mid-fade and fail review (suspected)

Source: Tamdoma/tamdoma-framework#607
URL: https://github.com/Tamdoma/tamdoma-framework/issues/607

Origin repo: MDConsultingNY/ankle-and-foot-surgery-llc

Unverified intake.

## Observation

On network `ankle-foot-elk-grove-il-2026-11` (2026-11-10/11), site-8's package CSS opens the phone menu panel with `animation: panel-down 220ms ease-out` (opacity 0 to 1). The `home-390-menu-open` capture showed the panel half-transparent, with the hero heading and speech bubbles painting through the links. Rendered review round 3 noted it, and round 4 failed site-8 with "the capture shows the panel mid-fade ... the links are unreadable". Because site-8 had spent its one design repair, the gate wrote a `design-blocked` row and the operator had to remove the fade by hand.

A headless Chromium probe at 390x844 showed the same menu fully opaque and readable once the 220 ms animation had ended (`opacity: 1`, no running animations). The operator had separately reported the same "menu behind bubbles" look from the review captures. In round 5, site-9's menu close icon was also captured as a single slash instead of an X, which the reviewer called "probably mid-animation".

## Location

- `.claude/skills/_shared/libraries/page-measure.mjs`, `captureMenuOpen`: clicks `details.site-menu > summary`, then immediately runs `['screenshot', target, pngPath]`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`, `menu-open` job at 390x844 on home
- Workflow: `review-prep` captures feeding `network-rendered-review` and `network-review-verify`

## Reproduction

1. Give a site-design package a phone menu panel with an opening animation that starts at `opacity: 0` (for example 220 ms).
2. Run `review-prep` and the rendered review.
3. The `home-390-menu-open` PNG shows the panel partly transparent, and the reviewer fails the site.

Seen on 1 site failing (site-8) and 1 site noted (site-9) in one network, across several rounds.

## Expected behavior

The menu-open screenshot shows the menu in its settled open state, as a visitor sees it a moment after tapping.

## Urgency

Medium. It produces false design failures that block the gate. Once a site has used its design repair, the only way out is an operator edit to the package. Workaround: remove the opacity animation from the package CSS.

## Suspected cause

Agent view: `captureMenuOpen` takes the screenshot directly after the toggle click, with no wait for CSS animations or transitions to finish (for example waiting on `document.getAnimations()` or a fixed settle delay). Packages are allowed to animate the panel, and the reduced-motion rule (`@media (prefers-reduced-motion: reduce) { animation: none }`) is not applied during capture.

Files read: `.claude/skills/_shared/libraries/page-measure.mjs` (`captureMenuOpen`), `.claude/skills/_shared/libraries/satellite-site-capture.ts` (job dispatch), site-8 `05-design-system/site-design/site.css` lines 245-255.

Not inspected: how the `scrolled` and `nav-groups` captures time their screenshots.

Related reports:
- Tamdoma/tamdoma-framework#87 (closed): mid-fade captures in `check-rendered-contrast` on dev-build-astro output, a different tool.
- Tamdoma/tamdoma-framework#435 and #497 (closed): other `captureMenuOpen` defects, not timing.
- Searched Tamdoma/tamdoma-framework, all states, queries "menu animation capture", "mid-animation", "phone-menu-open", "captureMenuOpen", "menu panel animation", limit 3 to 5.

## Source: Tamdoma/tamdoma-framework#612

# Rendered review passes a desktop header whose nav labels each wrap onto two lines: header_fit reports wrapped false, rows 1, broken_labels 0 because whole-word wraps inside one link are not measured

Source: Tamdoma/tamdoma-framework#612
URL: https://github.com/Tamdoma/tamdoma-framework/issues/612

Origin repo: MDConsultingNY/good-vibe-medical

Unverified intake.

## Observation

On network `good-vibe-chester-nj-2026-11`, site-8's desktop header at 1024px rendered every nav label on two lines ("Weight Loss / Stages", "Aftercare / Stages", "Mendham / Borough", "Planning / Ahead", and the CTA "Share Your / Stage"). The rendered review passed the site with zero findings. The operator caught it on a localhost preview, and it was fixed through an operator redesign.

The review's own capture for that build (`site-8/08-review/capture/home-1024-header.json`, commit 16bf9fc66, 2026-11-10) reads:

```json
{"form":"inline","wrapped":false,"broken_labels":0,"overflow_px":0,"links":5,"rows":1}
```

The paired screenshot `home-1024-header.png` from the same commit shows all five labels on two lines.

The operator also reported the same pattern on site-9's "Start here" CTA button at phone width: the label wrapped onto two lines. It passed the review too.

## Location

- `.claude/skills/_shared/libraries/page-measure.mjs`: the header nav measure (comment block around lines 415-432, `wrapped` at line 475, and the return at line 504)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` step 2 (header-fit at 360, 390, 1024 and 1440)
- `test-rendered-satellite-batch` site units judging those captures

## Reproduction

Render a satellite site whose design gives the desktop nav links less width than their labels need, so each label wraps between words. Run review-prep and the rendered review. `header_fit` reports `wrapped: false`, `rows: 1`, `broken_labels: 0`, and no finding is raised. Seen once on site-8, plus the reported site-9 CTA case.

## Expected behavior

A header nav link or CTA label that breaks across lines is reported by the rendered review.

## Urgency

Medium. A visibly broken header ships through every gate unless the operator previews each site by hand. Known workaround: the operator spots it and names the site in `00-network/homepage-design-request.json` for a redesign.

## Suspected cause

Supported hypothesis (agent): the measure has no metric for a label that wraps between words inside one link.
- `rows` groups link rects by their top within 4px. Links that each wrap still share one top, so `rows` stays 1 and `wrapped` (rows > 1 with a row of 2+ links) stays false.
- `broken_labels` counts only mid-word splits ("a word split across lines") and words clipped at the viewport edge. A wrap at a space between words is neither.

So a link that grows to two lines is invisible to all of `rows`, `wrapped`, `broken_labels` and `overflow_px`. Nothing indicates the batch reviewer is told to judge label wrapping from the screenshot instead.

Files read: the two Location files above, plus the site-8 capture JSON and PNG at commit 16bf9fc66. These are the project's vendored copies, not the destination source.

Not inspected: the site-9 CTA capture metrics, and the reviewer's unit subroutine wording. A metric elsewhere in `page-measure.mjs` that counts line boxes per link would disprove this.

Related reports: Tamdoma/tamdoma-framework#79 (closed, chrome convergence, different defect). Searched Tamdoma/tamdoma-framework, all states: "broken_labels", "nav label wraps", "header_fit wrapped", "label two lines" (limit 5 each), plus own reports since 2026-11-09 (limit 40). No covering report found.

## Agent findings

Opening map 2026-11-12 at HEAD be597f3f52 (slots/map-merged.md, slots A to D): both reports hold at HEAD and were reproduced locally on synthetic fixtures. #607 is one case of a class: all seven screenshot sites in `.claude/skills/_shared/libraries/page-measure.mjs` shoot right after load or action, and the header measure never awaits fonts. #612: `EXPR_HEADER_FIT` reports second rows, split words and overflow, never lines per label; the between-word pass was a decision for rail labels (issues/closed/satellite-nav-contract/package-desktop-nav/brief.md); `broken_labels` skips text inside nested spans; the CTA is measured at no width.
