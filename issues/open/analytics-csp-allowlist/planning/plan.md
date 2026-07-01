# Planning Brief

Issue root: `issues/open/analytics-csp-allowlist/`
Imported seed: `issues/open/analytics-csp-allowlist.md`

## User Intent Snapshot

- Requested change: Make the analytics phase's provider→origin CSP map complete and single-sourced, so a framework-built site that enables GTM + GA4 (+ optional Microsoft Clarity) under an allowlist CSP measures traffic out of the box with no hand-edit to the CSP.
- Outcome sought: Enabling a provider yields a CSP allowlist that actually permits that provider's runtime measurement origins across every directive it uses (script, image/beacon, fetch/beacon, and the GTM `<noscript>` frame).
- Why this matters now: A real framework-built site shipped with GA4 beacons silently blocked in production until the CSP was hand-patched. The defect is in a shared contract, so every allowlist-CSP site inherits it by construction, not by a one-off local mistake.
- Constraints and exclusions: Excludes the one-off `_headers` remediation already shipped for the affected site; excludes nonce/hash-only CSP strategies and the separate `unsafe-inline` inline-script decision; does not mandate a CSP transport (`_headers` vs middleware vs Astro-native) — the origin-completeness contract holds regardless of transport.
- Decision trigger: Approve a planning direction that (a) fixes the directive-placement bugs, (b) collapses the divergent copies to one authoritative source, and (c) decides the shape and hard-fail behavior of a verification gate.

## Scope

The durable defect is an incomplete, duplicated provider→origin map plus the absence of any step that verifies the emitted CSP actually permits the enabled providers. Three framework surfaces independently encode the same map and disagree with each other:

1. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` — the **generator**. Produces `security.csp_hints` (with `script_src` / `connect_src` / `img_src` keys) inside `analytics-config.yaml`. This is the machine-readable directive map the build consumes.
2. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — the **reference example** ("Relaxed for Third-Party Services") operators/build follow when hand-authoring the CSP header.
3. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — the `Analytics.astro` **component header comment** (lines 30-38), a third independent copy of the CSP requirements.

The build does not mechanically translate `csp_hints` into a header file; the blueprint (`.claude/workspaces/website/blueprints/local-business-website.md:804`) says "CSP headers from analytics-config.yaml security.csp_hints", and the header is hand-authored from `csp_hints` plus the reference example. So `csp_hints` already carries directive placement — fixing the generator's directive assignment is the load-bearing change.

## Non-Goals

- No change to the CSP transport mechanism; no opinion on `_headers` vs middleware vs Astro-native CSP.
- No nonce/hash migration and no revisiting the `unsafe-inline` inline-script decision.
- No re-remediation of the already-patched affected site.
- No expansion into non-analytics third-party origins (fonts, Lens, Workers) beyond keeping their existing entries intact.

## Deliverables

- Corrected, single-sourced provider→origin map in the analytics generator, with each origin assigned to every directive the provider actually contacts at runtime.
- The two derived doc copies (`csp-security-guide.md` example, `gtm.md` component comment) reconciled to the authoritative map and marked as derived so they cannot silently re-diverge.
- A verification step that fails (or flags) when an enabled provider's runtime origin is absent from the emitted CSP.
- Any schema/template plumbing required if a new directive key (`frame_src`) is introduced to the `csp_hints` contract.

## Inputs Reviewed

- Imported seed report: `issues/open/analytics-csp-allowlist.md`.
- Generator subroutine, build CSP guide, GTM build subroutine, analytics `apply-config` subroutine, technical-SEO security-audit subroutine, analytics-config template, and one website blueprint (see `## Grounding Anchors`).

## Findings

- **The generator under-scopes origins by directive.** `security-hints.md` Step 2 adds `www.googletagmanager.com` to `script_src` only; Step 3 adds only `www.google-analytics.com` to `img_src` with the comment "GA4 may load images for debugging." GA4/Google-Tag routinely send measurement image-beacons to `www.googletagmanager.com` (`/td`, `/a`) and `region1.google-analytics.com`, and uploads via `/g/collect` — none of which reach `img_src`/`connect_src` in the current logic.
- **Clarity is under-mapped.** Step 4 adds `www.clarity.ms` to `script_src`/`connect_src` only — no `img_src`, and no `*.clarity.ms` wildcard for subdomain ingestion endpoints.
- **No `frame_src` at all.** The generator emits only `script_src` / `connect_src` / `img_src`. The GTM `<noscript>` iframe host (`www.googletagmanager.com/ns.html`) has no directive. Introducing `frame_src` is a new key on the `csp_hints` contract, which also touches `analytics-config.yaml.j2` and the config schema, not just the generator table.
- **Three surfaces, three different answers.** `gtm.md`'s component comment is the *most* complete copy — it already lists `img-src: https://www.googletagmanager.com https://www.google-analytics.com` and `frame-src: https://www.googletagmanager.com` — yet still omits `region1.google-analytics.com` and all Clarity origins. `csp-security-guide.md` and `security-hints.md` share the narrower `img-src` omission. So the copies disagree with each other *and* with provider runtime behavior; whichever a site copies from determines which subset of beacons it blocks.
- **No verification anywhere.** `apply-config.md` step 6 just prints "CSP hints: [list domains to whitelist]" for a human; `security-hints.md`'s validation checklist only checks that domains were *added*, never that the *set* is complete for the enabled providers. The one existing audit surface, `test-audit-technical-seo/subroutines/validation/security-audit.md`, checks that a CSP header *exists* (severity Medium) but never cross-references it against the enabled analytics providers.
- **Coupling makes this one issue, not a series.** The whole point is single-sourcing; the doc reconciliation and the gate both depend on the finalized map, so acceptance is coupled across surfaces. This is acceptance-coupled work → single issue.

## Decision Framing

### Fork A — Where does the single source of truth live?

- Option A1 (recommended): Keep `security-hints.md` as the authoritative generator (it already produces the machine-consumed `csp_hints`), fix its directive placement, and demote the two doc copies to explicitly-derived illustrations that point at `csp_hints` instead of re-encoding origins.
- Option A2: Introduce a new shared canonical map artifact (e.g. under `.claude/skills/_shared/`) that the generator and both docs reference.
- Known option space: A1 reuses the existing primitive and adds no new abstraction; A2 adds a new shared file and a new indirection. Grounding favors A1 unless the team wants the map consumable outside the analytics phase.

### Fork B — Introduce a `frame_src` directive key, or document the noscript frame manually?

- Option B1: Add `frame_src` to the `csp_hints` contract (generator + `analytics-config.yaml.j2` + config schema) so the GTM noscript origin is machine-emitted like every other directive.
- Option B2: Leave `csp_hints` at three keys and cover the noscript frame only as a manual note in the CSP guide.
- Known option space: B1 is the complete, consistent fix but has a wider blast radius (schema/template plumbing must be verified end to end); B2 is smaller but leaves one load-bearing origin outside the machine-emitted contract.

### Fork C — Verification gate: hard build/deploy failure, or audit finding?

- Option C1: Extend the existing `security-audit.md` (codebase mode) to cross-check enabled providers (from `analytics-config.yaml`) against origins present in the emitted CSP, raising a High-severity finding when a load-bearing origin is missing.
- Option C2: Add a hard-failing check in the build path (`apply-config.md` step 5 verify) that HALTs when an enabled provider's origin is absent.
- Known option space: The build skill does not author the final CSP header (transport-agnostic, authored downstream), so a hard build HALT (C2) may have nothing to inspect at build time; the audit surface (C1) already knows how to locate a CSP in codebase mode. Acceptance criterion #3 asks for a step that "fails the build/deploy," which leans C2, but grounding suggests C1 is where the check can actually run. This fork likely needs the operator's call.

## Detailed Checklist

### Workstream 1 — Correct and single-source the provider→origin map (generator)

- [ ] In `security-hints.md` Step 2, add `www.googletagmanager.com` to `img_src` and `connect_src` (not `script_src` alone).
- [ ] In Step 3, add `region1.google-analytics.com` to `img_src` and `connect_src`; keep `www.google-analytics.com` and `analytics.google.com`; add `www.googletagmanager.com` `/g/collect` collection host coverage to `img_src`/`connect_src`.
- [ ] In Step 4, add `www.clarity.ms` and `*.clarity.ms` to `script_src`, `img_src`, and `connect_src` when Clarity is enabled.
- [ ] Update the "Domain Reference" tables (lines ~146-185) and the Step 7 output block to match the corrected directive assignments.
- [ ] Update the Validation checklist to assert directive-level completeness, not just "domain added."
- [ ] Preserve existing Tamdoma first-party entries (Lens, `*.pages.dev`, `*.workers.dev`) exactly.

### Workstream 2 — `frame_src` decision plumbing (only if Fork B resolves to B1)

- [ ] Add `frame_src` initialization + GTM noscript origin (`www.googletagmanager.com`) to `security-hints.md`.
- [ ] Add the `frame_src` key to `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`.
- [ ] Add `frame_src` to the analytics-config schema (`kit/config-schema.yaml`) and any contract doc (`kit/contracts.md`).
- [ ] Confirm `apply-config.md`'s config-schema reference block includes `frame_src`.

### Workstream 3 — Reconcile the derived copies

- [ ] Fix `csp-security-guide.md` "Relaxed for Third-Party Services" example so `img-src`/`connect-src`/`frame-src` match the corrected map.
- [ ] Reconcile `gtm.md`'s `Analytics.astro` header comment (lines 30-38) to the corrected map (add `region1.google-analytics.com`; add Clarity origins when applicable).
- [ ] Add a one-line pointer in both derived copies that the authoritative source is the analytics phase's `csp_hints`, so future edits do not re-diverge.

### Workstream 4 — Verification gate (shape per Fork C)

- [ ] Decide C1 (audit finding) vs C2 (build HALT) with the operator.
- [ ] If C1: extend `security-audit.md` codebase mode to read `analytics-config.yaml` enabled providers and assert each provider's required origins appear in the located CSP; emit High-severity finding on a miss.
- [ ] If C2: add a verify step in `apply-config.md` step 5 (or a deploy preflight) that HALTs when an enabled provider's origin is absent from the emitted CSP, and define where the CSP is located.
- [ ] Ensure the check is transport-agnostic (locates the CSP wherever authored: header file, middleware, or meta).

### Verification and regression

- [ ] Enabling GTM + GA4 (+ Clarity) produces `csp_hints` whose union across directives permits every provider runtime origin.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` still pass if any `.ts`/schema is touched.
- [ ] No regression to non-analytics origins (fonts, Lens, Workers, Pages) already in the map.
- [ ] The three surfaces agree after the change (no divergent hardcoded copy remains).

## Acceptance Criteria

- Enabling GTM + GA4 (+ Clarity) with an allowlist CSP produces headers that pass GTM Preview / Tag Assistant with zero CSP resource blocks and no manual edit.
- The provider→origin map is defined once and consumed by the build skill — no divergent hardcoded copy across the three surfaces.
- A verification step fails the build/deploy (or raises a High-severity audit finding, per Fork C) if an enabled provider's runtime origin is missing from the CSP.

## Done Means

Enabling any supported analytics provider yields a CSP that already permits every origin that provider contacts at runtime, the map lives in exactly one authoritative place, and a verification step catches a future omission before it ships silently.

## Grounding Anchors

- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md
- .claude/skills/arch-create-analytics-config/SKILL.md
- .claude/skills/dev-build-astro/subroutines/analytics/gtm.md
- .claude/skills/dev-build-astro/subroutines/analytics/apply-config.md
- .claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md
- .claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2
- .claude/workspaces/website/blueprints/local-business-website.md

## Doc/Code Tensions

- `security-hints.md` Step 2 adds `www.googletagmanager.com` to `script_src` only; the same host is also a runtime image/beacon and connect origin (`/td`, `/a`, `/g/collect`), so the directive placement under-scopes it. **Confirmed against the live surface.**
- `security-hints.md` Step 3 comments "GA4 may load images for debugging" and adds only `www.google-analytics.com` to `img_src`; GA4/Google-Tag send measurement image-beacons to `www.googletagmanager.com` and `region1.google-analytics.com`, which the subroutine never adds. **Confirmed.**
- `security-hints.md` Step 4 maps Clarity to `script_src`/`connect_src` for `www.clarity.ms` only — no `img_src`, no `*.clarity.ms` wildcard. **Confirmed.**
- `csp-security-guide.md` "Relaxed for Third-Party Services" example encodes the same `img-src` omission, reinforcing the gap. **Confirmed.**
- Third divergent surface not named in the seed: `gtm.md`'s `Analytics.astro` header comment (lines 30-38) is an independent, *more complete* copy of the CSP map (it already includes `img-src` for googletagmanager.com and `frame-src`), yet still omits `region1.google-analytics.com` and all Clarity origins. Single-sourcing must reconcile this third copy too. **Diverged: live surface is more complete than the generator, in a different direction.**
- Seed grounding anchor `issues/open/sitemap-discoverability.md` (cited as the "no verification gate" precedent) no longer exists in the repo — the referenced precedent resolves to nothing. The "no verification gate" theme is retained here on its own merits, not on that anchor. **Diverged: anchor missing.**

## Addendum Log

- 2026-07-01 — Imported from seed `issues/open/analytics-csp-allowlist.md`; planning brief authored; Claude independent planning position written. Grounding pass added a third divergent map surface (`gtm.md` component comment) and flagged the missing `sitemap-discoverability.md` anchor.
