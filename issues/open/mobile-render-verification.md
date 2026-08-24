Archived: imported into satellite-render-fidelity/mobile-render-verification on 2026-08-24
# Seeded Issue

## User Intent Snapshot

The satellite-network blueprint builds each site, anonymizes it, audits it, and then presents it at a human approval gate. The operator expects that by the time a site reaches that gate, the framework has already verified the site *renders correctly*, including on mobile — because a satellite site's traffic is majority mobile and a broken mobile header is an immediately visible defect. The operator expects not to be the first line of mobile-layout QA.

## Observed Symptom

At the phase-14 human approval gate, sites that had passed the full automated audit were visibly broken when rendered at a phone viewport (≈390px). The defects were a recurring class of mobile-header layout failures across multiple sites: the hamburger toggle pinned flush to the screen edge (an absolute `right:0` that ignores container padding); the header phone-number CTA wrapping onto two rows; the hamburger glyph deformed or laid out horizontally instead of as stacked bars; the brand wordmark overlapping the toggle; and horizontal page overflow from an unbreakable in-content URL. None of these were caught by any automated stage; all were found only by the operator manually emulating a mobile viewport in a browser.

## Expected Behavior

The blueprint should render each built site at one or more mobile viewports and verify that the header (and page) has no layout breakage before the site reaches the human gate: the nav toggle is inside the viewport with breathing room, the brand/CTA/toggle do not overlap or wrap pathologically, the toggle glyph has its intended shape, and there is no horizontal overflow. Layout defects visible at a common phone width should fail (or at minimum flag) an automated verification stage, not survive silently to the operator.

## Violated Intent

The audit/verification phases exist so that a site arriving at the human gate is presentable and the human decision is about quality and fit, not about catching first-order rendering breakage. A pipeline that renders and audits a site but never looks at it below desktop width delegates mobile-layout QA back to the human it was meant to relieve, on the device class that dominates the site's real traffic.

## Why This Is Systemic

The gap is in the blueprint's verification contract, not in any per-site authoring. The satellite audit stage checks content, cross-site similarity, and runs a headless Lighthouse pass over a desktop `file://` render — but no stage renders a site at a mobile viewport and inspects layout geometry (element bounds, overlap, overflow, off-screen controls). Because no stage does this, *every* site in *every* network reaches the human gate with its mobile layout unverified. The recurring, near-identical nature of the header defects across sites (the same `absolute right:0` mistake repeated) is a symptom of the same missing guard: there is no automated feedback that would have surfaced the pattern before it shipped ten times.

The per-site CSS mistakes themselves are local authoring defects. The systemic defect is the absence of any verification stage that would catch mobile-layout breakage of any origin — whether from framework-generated header templates or per-site header customization — before the human gate.

## Broken Systemic Contract

The blueprint's verification phases implicitly promise that a site reaching the human approval gate has been checked for rendering correctness. That promise is only honored at desktop width. There is no declared verification contract covering mobile-viewport layout integrity, and no gate that fails on off-screen controls, element overlap, pathological wrapping of header elements, or horizontal overflow at a mobile viewport. Rendering verification is single-form-factor while the deliverable is multi-form-factor.

## Scope Of The Problem

- **Primary surface:** the satellite audit/verification stage, which renders only at desktop (`file://` + headless Lighthouse default form factor) and performs no mobile-viewport layout inspection.
- **Secondary surface:** the blueprint's phase/verification contract, which declares no mobile-render verification gate between build and the human approval gate.
- **Tertiary surface (context, not scope):** the satellite header template(s) and per-site header customization, where the actual CSS defects live. These are where breakage *originates*, but the systemic issue is that nothing *detects* breakage regardless of origin.
- **Out of scope:** the specific per-site CSS fixes already applied to the `comfort-first-hvac-2026-q3` network (one-off local remediation); visual-design/aesthetic judgment, which legitimately remains a human-gate concern; brand identity and layout-section variance (tracked under `brand-identity-wiring` and `blueprint-layout-variance`).

## Recommended Direction

1. Add a mobile-render verification step to the satellite audit path that loads each built site at one or more representative mobile viewports (e.g. ~390px, device-scaled) and asserts machine-checkable layout invariants: no interactive control positioned outside the viewport bounds; no horizontal overflow (scrollWidth ≤ viewport width within tolerance); no overlap between the brand wordmark, CTA, and nav toggle in the header; and the nav toggle within its intended size envelope. Prefer a real headless-browser geometry check (element bounding boxes) over static CSS inspection, since these defects are computed-layout properties.
2. Treat Lighthouse's existing mobile signals (tap-target sizing, content-wider-than-screen) as a complementary input by running the Lighthouse pass in mobile form factor as well, not only desktop.
3. Declare the mobile-render verification as a contract in the blueprint's phase-contract graph with a stable failure code, so its absence or failure is visible rather than implicit.
4. Emit the mobile-viewport findings into the per-site audit report the human gate reads, so the operator sees an explicit mobile-layout verdict rather than having to discover breakage manually.

## Acceptance Criteria

1. A full satellite-network run renders each site at a mobile viewport and records a machine-checkable layout verdict in the per-site audit report.
2. A site with a nav toggle positioned outside the viewport, header-element overlap, pathological header wrapping, or horizontal overflow at the mobile viewport fails (or is prominently flagged in) the audit rather than passing silently.
3. The mobile-render verification is a declared phase contract with a stable failure code.
4. The Lighthouse pass runs in mobile form factor in addition to desktop.
5. The blueprint test asserts the presence of a mobile-render verification step and its report output for a per-site fixture.

## Constraints And Exclusions

- Do not scope this to the header only; the header is where the observed defects clustered, but the verification should cover mobile-viewport layout integrity of the page (overflow, off-screen controls) generally.
- Do not attempt to encode aesthetic/visual-design judgment into the gate; the scope is objective layout breakage (off-screen, overlap, overflow, deformed control geometry), not taste.
- Do not fix this by hand-correcting per-site CSS; per-site fixes are local remediation and do not close the systemic detection gap.
- Do not retroactively re-run previously approved networks as part of the framework fix.

## Sanitized Evidence Summary

A 10-site satellite network passed its full automated audit (content, cross-site similarity, headless desktop Lighthouse) and reached the phase-14 human approval gate. When the operator manually emulated a ~390px mobile viewport, multiple sites showed first-order header breakage: nav toggles pinned flush to the screen edge from an absolute offset that ignored container padding; a header phone-number CTA wrapping to two rows; a hamburger glyph deformed or laid out horizontally rather than as stacked bars; a brand wordmark overlapping the toggle; and horizontal page overflow from an unbreakable in-content URL. No automated stage rendered any site below desktop width, so none of these defects was detected before the human gate. The recurrence of the same offset mistake across several sites indicates the absence of an automated mobile-layout signal, not an isolated slip.

## Grounding Anchors

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/docs/reference-index.md`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/07-build/src/components/Header.astro`

## Doc/Code Tensions

- **Verification breadth vs. form factor — diverged.** The audit stage is positioned as the guard that a site is presentable before the human gate, but its only rendering-based check (`audit-core.ts`) invokes Lighthouse over a desktop `file://` render and performs no mobile-viewport layout inspection. The guard's role implies multi-form-factor rendering correctness; its implementation covers one form factor.
- **Phase-contract completeness — diverged.** The blueprint declares a phase-contract graph intended to cover the promises between build and the human gate, but no contract row covers mobile-render layout integrity, so a load-bearing expectation (the site renders on mobile) is unowned and unenforced. (This is a coverage gap consistent with, but distinct from, the adjacency-shaped coverage gap in `phase-contract-coverage`.)
