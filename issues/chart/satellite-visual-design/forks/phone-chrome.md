# Phone chrome

## Question

Q1. How does the phone menu open and close?
- 1a Keep native `<details>` (works with JS off), add a close button inside the open panel, style the toggle as a button-sized target (icon plus label, at least 44px), keep the panel non-modal with no focus trap, focus returns to the toggle on close.
- 1b Replace with a `<button aria-expanded>` disclosure (W3C APG pattern), JS required, nav shown inline when JS is off.

Q2. How does the phone header fit?
- 2a Brand name wraps to a second line instead of being clipped by ellipsis; the review's `header` state capture adds 360 and 390 and fails on clipped brand text, overflow or the toggle off-screen; a focused renderer test checks 320 (WCAG 1.4.10).
- 2b Keep ellipsis; add phone widths to `header_fit` with the desktop one-row rule.

### Carries

- Default 360/390 captures already fail on page overflow (`rendered-satellite-review.md` Step 2).
- Menu kinds drawer, overlay, sheet from `chrome-plan.ts`; header behaviours static, pinned, pinned-bar.
- Map: [slots/map-merged.md](../slots/map-merged.md).

## Findings

Notes: [merged](../slots/phone-chrome-merged.md), [B](../slots/phone-chrome-B.md), [C](../slots/phone-chrome-C.md), rebuttals [B](../slots/phone-chrome-rebuttal-B.md), [C](../slots/phone-chrome-rebuttal-C.md); A in [map-A](../slots/map-A.md).

- better-than-training, `render-page.ts:198-218` `siteMenu()` details, label summary, Escape-only close; `styles.ts:106-107` summary unstyled; `styles.ts:124-130` fixed panel, overlay `inset: 0` covers its summary (A,B,C), read 2026-10-21.
- better-than-training, `_shared/libraries/page-measure.mjs:1050-1064` `captureMenuOpen` clicks open, never closes; `:243-260` header fit measures visible nav items only, closed phone menu returns rows 0 overflow 0 (B,C). Changed: phone header needs explicit brand-visibility and toggle fields.
- better-than-training, `_shared/libraries/satellite-site-capture.ts:286-325` state captures: header-fit 1024/1440 only (C).
- practitioner, Cloud Four "A details element as a burger menu is not accessible"; Scott O'Hara "details and summary" 2018 (A). better-than-training, W3C APG Disclosure Navigation; W3C SC 1.4.10 Reflow 320 px (A,B). WCAG 2.5.5 AAA 44px, 2.5.8 AA 24px (C).
- `styles.ts:79-83` brand-center excepted from wrap; `styles.ts:111-118` hand-measured pinned offsets (C).
- Rebuttal B: JS-off open/close is not measured today; focus returns only on explicit close or Escape, never after a link or intentional Tab-out; brand clip needs visible-text and clipping-ancestor inspection.
- Rebuttal C: one control (summary on top) over B's in-panel button; retire overlay; two-line brand cap.

## Taken

A's pick (autopilot, 2026-10-21): `1a 2a`.

- Q1 1a: keep native `<details>`. The summary is one 44px button-sized toggle (icon plus label), painted above the open panel in every menu kind, showing a close affordance while open; the same control closes with JS on or off. Escape closes and refocuses it. Non-modal, no focus trap. The sanctioned script also closes the menu when focus leaves it, without redirecting focus. Focus returns to the toggle only on Escape or toggle close. Proof extends `captureMenuOpen`: tap close, assert closed and focus, and a JS-off open and close. Rejected 1b in-panel button (two close paths, load jump, desktop hiding rule), 1c retire overlay (changes chrome-plan and recorded-overlay upgrades). Cost carried: with JS off, Tab can move behind an open overlay.
- Q2 2a: brand wraps, no ellipsis on the business name, no line cap. Phone `header` state capture at 360 and 390 on the visible chrome (topbar on pinned-bar) fails on clipped brand text (visible text and clipping ancestors), overflow, or toggle off-screen; desktop `rows` rule unchanged. A renderer test at 320 with the longest names and menu labels across all header variants and behaviours, including brand-center and pinned-bar. Pinned offsets re-measured in the same leaf. Logo aligns to the first brand line. Rejected 2b (certifies clipped names).
- Standing dissent: B (in-panel close button hidden until JS), C (retire overlay; two-line cap with a font step).
