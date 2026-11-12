# Opening map, chart review-capture, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets the satellite rendered review judge something other than what a visitor sees. Two reports show it: (1) #607: the phone menu-open screenshot is taken right after the toggle click, so a package menu panel with an opening animation (220 ms opacity fade) is captured mid-fade and fails review as unreadable; site-9's close icon was captured mid-animation too; (2) #612: the header measure reports `wrapped: false, rows: 1, broken_labels: 0` for a 1024 px desktop header whose every nav label and the CTA wrap onto two lines between words, so the review passes it; the same was reported for a phone-width CTA. Do not stop at the reported lines. The session prefers fixing the producer so the bad output cannot be made, removing a mask in an existing check counts as a change to what blocks (signposts 4a); it prefers the fix that leaves fewer parts and merges duplicated logic into one shared part (1a, 3a); judgments of intent stay with the producing or reviewing agent, not fixed thresholds (4a); built networks get fixes forward through an existing path, no live migration (6a).

## Inputs

- Intake (operator words and reports #607, #612, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/INTAKE.md
- The session's direction (signposts, A's picks, needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/forks/signposts.md, sections "## Taken" and "## Needs". Row N4 (changes to what blocks) has no review-capture item yet; any change to what blocks goes to it. Row N6 (client data in fixtures) is pending. No live or paid call is approved.
- Live surfaces to inspect at HEAD be597f3f52 (both reports cite vendored consumer copies, so re-check each claim):
  - .claude/skills/_shared/libraries/page-measure.mjs: `captureMenuOpen`, `EXPR_MOTION`, the header measure (comment block above it, `rows`, `wrapped`, `broken_labels`), how the scrolled, anchor and nav-groups captures time their screenshots, and any existing settle or reduced-motion handling (emulation flags at browser launch, CDP `Emulation.setEmulatedMedia`)
  - .claude/skills/_shared/libraries/satellite-site-capture.ts (job list, `menu-open`, header jobs and widths)
  - .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md and the rendered-review phases; .claude/skills/test-rendered-satellite-batch/ (what the reviewer is told about header_fit and the menu capture)
  - Where a package may animate the menu or wrap labels: .claude/skills/design-satellite-homepage/ and .claude/skills/dev-render-satellite/ (renderer chrome, package CSS rules, any nowrap or reduced-motion rule the renderer owns)
  - Precedents: issues/chart/anchor-scroll-settle/, issues/chart/capture-session/, issues/chart/focus-order-identity/ (earlier capture-timing decisions); closed #87, #435, #497; git log on page-measure.mjs
- Consumer repos named in the reports are not on this machine; use framework fixtures and tests (find the page-measure tests and fixtures).
- Official references, with the date read: CSS `prefers-reduced-motion`, Web Animations `document.getAnimations()` and `Animation.finished`, Chrome DevTools Protocol `Emulation.setEmulatedMedia` and `Animation` domain, `Range.getClientRects()` / line-box counting for text wrap, Playwright or Puppeteer screenshot `animations: "disabled"` behavior, and how visual-regression practitioners (Percy, Chromatic, Playwright) settle animations before capture.
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4). Never read .env files or token values (operator instruction, whole session).

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences each. Is there one shared cause (the capture and the measure do not observe the settled, rendered state a visitor sees)?
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. Include: settle by waiting on animations versus emulating reduced motion versus a renderer rule; whether a capture should ever show an in-between state; how a wrapped label is measured (line boxes per link, height against line-height) and whether the result is a reported fact for the reviewer or a blocking finding; which widths and which elements (nav links, CTA, phone menu links) are measured; whether to fix at the producer (renderer or package rule forbidding wrap or opacity-start animation) instead.
4. Practitioner questions and pitfalls over the work's lifetime (infinite or looping animations, transitions with delay, JS-driven menus, font loading shifting wrap, hyphenation, a deliberate two-line label, icon-only links, zoom and device scale), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (local headless browser runs on framework fixtures first).
7. Anything redundant that can go with the fix.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/map-B.md"
