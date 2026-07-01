# Seeded Issue

## User Intent Snapshot

When an operator enables an analytics stack (GTM + GA4, optionally Microsoft Clarity) through the analytics-config phase and ships a site that enforces an allowlist-based Content-Security-Policy, the analytics should measure traffic out of the box. The operator's mental model: "the framework generated the CSP from the analytics plan, so the analytics it planned is allowed to run."

## Observed Symptom

A framework-built site with GTM + GA4 + Clarity and an allowlist CSP (authored from the analytics phase's `csp_hints`) had GTM Preview / Tag Assistant report the CSP blocking analytics resources — specifically `https://www.googletagmanager.com/td` and `https://www.googletagmanager.com/a` under `img-src`. GA4's measurement beacons were silently blocked in production until the CSP was hand-edited.

## Expected Behavior

Enabling GTM/GA4/Clarity should produce a CSP allowlist that permits every origin those providers contact at runtime — script loads, image/beacon collection, fetch/beacon uploads, and the GTM `<noscript>` frame — so measurement works with no manual CSP patch.

## Violated Intent

The analytics-config skill states its `csp_hints` "tell build skills which domains to whitelist" so analytics functions. The generated allowlist instead omits real, load-bearing measurement origins, so the very providers the phase enabled are blocked by the CSP that same plan informed.

## Why This Is Systemic

The gap is in a shared contract, not one site. The provider→origin mapping lives in the analytics phase's security-hints subroutine and is reproduced as a reference allowlist in the build skill's CSP guide. Any site that (a) enables GTM/GA4(/Clarity) and (b) enforces an allowlist CSP inherits the same missing origins. Two framework surfaces encode the same incomplete set, so the defect recurs by construction rather than by a one-off local edit.

## Broken Systemic Contract

"Enabling an analytics provider yields a CSP allowlist that actually permits that provider's runtime measurement origins." The mapping is incomplete on several axes:

- The GA4/Google-Tag collection host `www.googletagmanager.com` (first-party `/td`, `/a`, and gtag `/g/collect`) is added to `script-src` only — never `img-src`/`connect-src`.
- The GA4 regional endpoint `region1.google-analytics.com` is missing from `img-src`.
- Clarity is mapped to `script-src`/`connect-src` for `www.clarity.ms` only — no `img-src`, and no `*.clarity.ms` wildcard for its subdomain ingestion endpoints.
- No `frame-src` origin for the GTM `<noscript>` iframe host.

## Scope Of The Problem

Systemic. The durable defect is the incomplete, duplicated provider→origin map. A coupled second gap: no phase verifies that the emitted CSP permits the enabled providers' origins, so the omission ships silently — the same "no verification gate" theme already seeded in `sitemap-discoverability`.

## Recommended Direction

- Make the provider→origin map complete and single-sourced: GTM/GA4 → `www.googletagmanager.com` + `www.google-analytics.com` + `region1.google-analytics.com` in `img-src` and `connect-src` (not only `script-src`); Clarity → `www.clarity.ms` + `*.clarity.ms` across `script-src`/`img-src`/`connect-src`; add a `frame-src` origin for the GTM noscript frame when a container is enabled.
- Fix the build skill's "Relaxed for Third-Party Services" reference CSP so the example is not itself a second source of the gap.
- Add a lightweight verification gate (build or deploy phase) that fails when an enabled provider's runtime origin is absent from the emitted CSP.

## Acceptance Criteria

- Enabling GTM + GA4 (+ Clarity) with an allowlist CSP produces headers that pass GTM Preview / Tag Assistant with zero CSP resource blocks and no manual edit.
- The provider→origin map is defined once and consumed by the build skill — no divergent hardcoded copy.
- A verification step fails the build/deploy if an enabled provider's runtime origin is missing from the CSP.

## Constraints And Exclusions

- Excludes the one-off local remediation already shipped for the affected site (the hand-patched `_headers` CSP).
- Excludes non-allowlist CSP strategies (nonce/hash-only) and the separate inline-script `unsafe-inline` decision.
- Does not mandate a CSP transport (`_headers` vs middleware vs Astro-native) — the origin-completeness contract holds regardless.

## Sanitized Evidence Summary

A framework-built site with GTM + GA4 + Clarity and an allowlist CSP had GA4's measurement image-beacons to the tag-manager collection host blocked by the site's own generated CSP. The analytics phase's origin map lists the tag-manager host for scripts but not for images/connections, and the build skill's reference CSP repeats the same omission — so doc guidance and generator agree with each other while disagreeing with provider runtime behavior.

## Grounding Anchors

- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md
- .claude/skills/arch-create-analytics-config/SKILL.md
- issues/open/sitemap-discoverability.md

## Doc/Code Tensions

- `security-hints.md` Step 3 comments "GA4 may load images for debugging" and adds only `www.google-analytics.com` to `img_src`; GA4/Google-Tag routinely send measurement image-beacons to `www.googletagmanager.com` (`/td`, `/a`) and `region1.google-analytics.com`, which the subroutine never adds to `img_src`.
- `security-hints.md` Step 2 adds `www.googletagmanager.com` to `script_src` only; the same host is also a runtime image/connect origin, so the directive placement under-scopes it.
- `csp-security-guide.md` "Relaxed for Third-Party Services" example encodes the identical `img-src` omission, so the doc guidance and the generator reinforce the same gap.
