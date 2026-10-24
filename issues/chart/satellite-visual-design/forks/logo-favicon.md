# Logo and favicon

## Question

Q1. Does "a logo with a matching favicon" reopen the satellite-favicon lock ("separate from its logo", catalog Q5 5a untied)?
- 1a Reopen in one direction only: the header logo becomes the site's recorded favicon mark (already network-distinct and drawn for small sizes) plus the business name as HTML text in the profile's heading font; favicon assignment, catalog and records stay unchanged; the duplicated name beside a wordmark logo goes away.
- 1b Keep the lock: favicon and logo stay untied; logos get richer deterministic compositions with long-name and final-size legibility fixtures; harmony through shared colour only.

### Carries

- Lock: `issues/chart/satellite-favicon/CHART.md` destination; `forks/catalog.md` Q5 5a; `forks/favicon-identity.md` Q2 2a live sites keep recorded marks.
- satellite-favicon-pin (handed off): pinned favicon record.
- No model-drawn SVG (`design-bootstrap-image-slots/SKILL.md`).
- Depends on [design-profiles](design-profiles.md) for the heading font.

## Findings

Merged notes [logo-favicon-merged](../slots/logo-favicon-merged.md), rebuttals [B](../slots/logo-favicon-rebuttal-B.md) and [C](../slots/logo-favicon-rebuttal-C.md).

- Header places the logo image beside the name string, so wordmark logos repeat the name (`render-page.ts:221-222`) (A,B,C).
- 1a derives the header from the favicon, not the favicon from a logo, so the favicon catalog and live marks stay untouched (B,C).
- "Same bytes" only fits `/favicon.png` itself; a recipe-redrawn SVG is the same mark with different bytes (B,C, rebuttals).
- `site-dist.ts:783-796`: favicon is null in prepare and preview, `/favicon.png` in final. Writing it in every page-emitting mode is new work (C, rebuttal).
- 96px canvas (`catalog.ts:8`) is downsized at 2rem on normal density. Final-size visual inspection stays (B, rebuttal).

## Taken

A's pick (autopilot, 2026-10-21): `1a`, asset form `/favicon.png` itself (B,C).

- Header identity is the recorded favicon mark plus the business name once as HTML text in the profile heading font. Favicon assignment, recipe, bytes, catalog and records stay unchanged.
- `/favicon.png` is written in every page-emitting mode, prepare and preview included, from the existing assignment. The header reads the assignment and never reassigns. No second allocator and no fallback to the old logo.
- Header only. The leaf inventories `logo.svg` consumers (prepare preview, schema, og-card) and keeps those still consumed.
- Final-size visual inspection of the mark in the header, and the mark checked against the header surface in each theme mode the profile declares.
- Old pinned sites keep template logos (simplify Q16). The upgrade note names the header change.
- Rejected 1b: keeps two identity selections and the logo artwork work.
- Standing dissent: none.
