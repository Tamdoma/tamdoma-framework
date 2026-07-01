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
- The two derived doc copies (`csp-security-guide.md` example, `gtm.md` component comment) reconciled to the authoritative map and explicitly labelled derived, with a back-pointer to `security.csp_hints`, so they cannot silently re-diverge.
- A completeness verification gate in the technical-SEO security audit that raises a required, blocking High-severity finding when an enabled provider's runtime origin is absent from the emitted CSP.
- The `frame_src` directive key plumbed end to end through the `csp_hints` contract (generator + template + schema + contracts).

## Inputs Reviewed

- Imported seed report: `issues/open/analytics-csp-allowlist.md`.
- Generator subroutine, build CSP guide, GTM build subroutine, analytics `apply-config` subroutine, technical-SEO security-audit subroutine, analytics-config template, analytics-config contracts doc, and one website blueprint (see `## Grounding Anchors`).
- Both consultant positions (`planning/claude.md`, `planning/codex.md`), both owned rebuttal addendums, and the operator-requested rebuttal-of-rebuttal round on each side.

## Findings

- **The generator under-scopes origins by directive.** `security-hints.md` Step 2 adds `www.googletagmanager.com` to `script_src` only; Step 3 adds only `www.google-analytics.com` to `img_src` with the comment "GA4 may load images for debugging." GA4/Google-Tag routinely send measurement image-beacons to `www.googletagmanager.com` (`/td`, `/a`) and `region1.google-analytics.com`, and uploads via `/g/collect` — none of which reach `img_src`/`connect_src` in the current logic.
- **Clarity is under-mapped, contract-wide.** Both the generator (`security-hints.md` Step 4 + Domain Reference) and the contract doc (`contracts.md` CSP Hints, lines 347-355) add `www.clarity.ms` to `script_src`/`connect_src` only — no `img_src`, and no `*.clarity.ms` wildcard for subdomain ingestion endpoints. Clarity is missing an entire directive, not merely a wildcard.
- **No `frame_src` at all.** The generator emits only `script_src` / `connect_src` / `img_src`. The GTM `<noscript>` iframe host (`www.googletagmanager.com/ns.html`) has no directive. Introducing `frame_src` is a new key on the `csp_hints` contract, which also touches `analytics-config.yaml.j2`, the config schema, and `contracts.md`, not just the generator table.
- **Three surfaces, three different answers.** `gtm.md`'s component comment is the *most* complete copy — it already lists `img-src: https://www.googletagmanager.com https://www.google-analytics.com` and `frame-src: https://www.googletagmanager.com` — yet still omits `region1.google-analytics.com` and all Clarity origins. `csp-security-guide.md` and `security-hints.md` share the narrower `img-src` omission. So the copies disagree with each other *and* with provider runtime behavior; whichever a site copies from determines which subset of beacons it blocks.
- **No verification anywhere.** `apply-config.md` step 6 just prints "CSP hints: [list domains to whitelist]" for a human; `security-hints.md`'s validation checklist only checks that domains were *added*, never that the *set* is complete for the enabled providers. The one existing audit surface, `test-audit-technical-seo/subroutines/validation/security-audit.md`, checks that a CSP header *exists* (severity Medium) but never cross-references it against the enabled analytics providers.
- **Coupling makes this one issue, not a series.** The whole point is single-sourcing; the doc reconciliation and the gate both depend on the finalized map, so acceptance is coupled across surfaces. This is acceptance-coupled work → single issue.

## Judge Synthesis

Both consultants wrote independently and converged on the same structural path — A1, B1, and a C1 mechanism. Because neither read the other before writing, that convergence is evidence the host codebase forces this shape rather than either consultant preferring it. Judged on the six planning lenses and host-codebase fit, the convergence holds and the forks resolve as follows.

- **Fork A — single source of truth → A1.** Decisive. `security-hints.md` already emits `security.csp_hints`, the schema and template already serialize it, and the blueprint already names it as the CSP-header input (`.claude/workspaces/website/blueprints/local-business-website.md:804`). A2 (a new shared map artifact under `_shared/`) would add a second indirection before the existing generator contract is even correct — a DRY loss, not a gain. No fork survives.
- **Fork B — `frame_src` → B1.** The GTM `<noscript>` iframe host is a load-bearing origin; leaving it as a manual note (B2) preserves the exact drift class this issue removes. B1's wider blast radius (generator + template + schema + contracts) is a plumbing cost the checklist tracks end to end, not a reason to prefer B2. No fork survives.
- **Fork C — verification gate → C1 mechanism, with one open acceptance confirmation.** Both sides agree the *mechanism* is C1: `apply-config.md` only prints hint domains and never authors the final CSP transport, so a hard build HALT (C2) would inspect a file the build subroutine does not own, while `security-audit.md` already locates a CSP in codebase mode. The mechanism fork is closed. What remains is not a mechanism choice but an *acceptance-semantics* confirmation: AC#3 asks for a step that "fails the build/deploy," and C1 delivers that as a required, blocking High-severity audit finding in the deploy/review lane. Whether that reframing counts as satisfying the operator's "fail the build/deploy" intent is an operator call the brief itself already flagged ("This fork likely needs the operator's call"), and no codebase fact can close it. It is escalated in `## Decision`.

The rebuttal-of-rebuttal round folded in two refinements both sides accept:

1. **Clarity is a full missing directive, not just a missing wildcard.** Re-confirmed this pass against both live surfaces: `contracts.md` CSP Hints (lines 347-355) and `security-hints.md` Step 4 map Clarity to `script_src`/`connect_src` only, with no `img_src` and no wildcard. This strengthens the "directive-assignment bug" framing rather than qualifying it.
2. **The single-source acceptance test is authoritativeness, not the mere absence of directive examples.** A legitimately-derived, explicitly-labelled illustrative CSP in `csp-security-guide.md` or the `gtm.md` comment may survive reconciliation; only an *authoritative* provider-origin table outside `security.csp_hints` must not. This is encoded into AC#2 below so a future reviewer does not delete a valid derived example thinking it is a divergent copy.

The exact provider-origin matrix — and `*.clarity.ms` specifically — is an implementation-phase evidence item (provider docs via the analytics skill's existing docs lane, or reproducible network captures), not a planning blocker. The structural decision is already grounded: the three surfaces demonstrably disagree and under-model the contract.

## Decision

- **Fork A → A1 (settled).** `security-hints.md` remains the single authoritative producer of `security.csp_hints`; the two doc copies become explicitly-derived illustrations with a back-pointer.
- **Fork B → B1 (settled).** `frame_src` becomes a first-class `csp_hints` directive, plumbed through the generator, `analytics-config.yaml.j2`, the config schema, and `contracts.md`.
- **Fork C → C1 mechanism (settled); acceptance reading open.** The completeness gate is a required, blocking High-severity finding in `security-audit.md` codebase mode. Whether that required audit gate satisfies AC#3's "fail the build/deploy" language: **User choice required** (see escalation in the terminal walkthrough). If the operator requires a literal build/deploy hard-fail, implementation must additionally define where the CSP is located at build/deploy time before adding a HALT (Fork C2 scope).
- **Directive-assignment corrections** (Google Tag / GA4 / Clarity across script/img/connect, plus `region1.google-analytics.com`, plus the Clarity `img_src` directive and `*.clarity.ms` candidate) are settled and not in dispute; exact hosts are verified at implementation time.

Status: Synthesized. Approve-ready on every fork except the one AC#3 acceptance confirmation above. Phase remains `P-synth`; planning does not advance to implementation planning until the operator confirms that reading and approves the phase.

## Detailed Checklist

### Workstream 1 — Correct and single-source the provider→origin map (generator)

- [ ] In `security-hints.md` Step 2, add `www.googletagmanager.com` to `img_src` and `connect_src` (not `script_src` alone).
- [ ] In Step 3, add `region1.google-analytics.com` to `img_src` and `connect_src`; keep `www.google-analytics.com` and `analytics.google.com`; add `www.googletagmanager.com` `/g/collect` collection host coverage to `img_src`/`connect_src`.
- [ ] In Step 4, add `www.clarity.ms` and `*.clarity.ms` to `script_src`, `img_src`, and `connect_src` when Clarity is enabled.
- [ ] Update the "Domain Reference" tables (lines ~146-185) and the Step 7 output block to match the corrected directive assignments.
- [ ] Update the Validation checklist to assert directive-level completeness, not just "domain added."
- [ ] Preserve existing Tamdoma first-party entries (Lens, `*.pages.dev`, `*.workers.dev`) exactly.

### Workstream 2 — `frame_src` directive plumbing (Fork B resolved → B1)

- [ ] Add `frame_src` initialization + GTM noscript origin (`www.googletagmanager.com`) to `security-hints.md`.
- [ ] Add the `frame_src` key to `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`.
- [ ] Add `frame_src` to the analytics-config schema (`kit/config-schema.yaml`) and the contract doc (`kit/contracts.md`).
- [ ] Confirm `apply-config.md`'s config-schema reference block includes `frame_src`.

### Workstream 3 — Reconcile the derived copies

- [ ] Fix `csp-security-guide.md` "Relaxed for Third-Party Services" example so `img-src`/`connect-src`/`frame-src` match the corrected map.
- [ ] Reconcile `gtm.md`'s `Analytics.astro` header comment (lines 30-38) to the corrected map (add `region1.google-analytics.com`; add Clarity origins when applicable).
- [ ] Add a one-line pointer in both derived copies that the authoritative source is the analytics phase's `csp_hints`, and label each retained example explicitly "derived," so future edits do not re-diverge.

### Workstream 4 — Verification gate (Fork C1)

- [ ] Extend `security-audit.md` codebase mode to read `analytics-config.yaml` enabled providers and assert each provider's required origins appear in the located CSP; emit a required, blocking High-severity finding on a miss.
- [ ] Ensure the check is transport-agnostic (locates the CSP wherever authored: header file, middleware, or meta).
- [ ] **Operator confirmation pending (AC#3 acceptance):** if the operator requires a literal build/deploy hard-fail rather than a required audit gate, additionally define where the CSP artifact is located at build/deploy time before adding a HALT in `apply-config.md` step 5 or a deploy preflight (Fork C2 scope).

### Verification and regression

- [ ] Enabling GTM + GA4 (+ Clarity) produces `csp_hints` whose union across directives permits every provider runtime origin.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` still pass if any `.ts`/schema is touched.
- [ ] No regression to non-analytics origins (fonts, Lens, Workers, Pages) already in the map.
- [ ] The three surfaces agree after the change: no *authoritative* hardcoded provider-origin table remains outside `security.csp_hints`; any retained doc example is explicitly labelled derived and points back to the hints.

## Acceptance Criteria

- Enabling GTM + GA4 (+ Clarity) with an allowlist CSP produces headers that pass GTM Preview / Tag Assistant with zero CSP resource blocks and no manual edit.
- The provider→origin map is defined once in `security.csp_hints` and consumed by the build skill — **no *authoritative* hardcoded provider-origin table remains outside `security.csp_hints`**; any retained doc example is explicitly labelled derived and points back to the generated hints.
- A verification step raises a required, blocking High-severity audit finding (Fork C1) when an enabled provider's runtime origin is missing from the emitted CSP. **Open confirmation:** whether this required audit gate satisfies the seed's original "fails the build/deploy" wording is pending operator confirmation; if a literal build/deploy hard-fail is required, implementation must additionally define where the CSP is located at build/deploy time (Fork C2 scope).

## Done Means

Enabling any supported analytics provider yields a CSP that already permits every origin that provider contacts at runtime, the map lives in exactly one authoritative place, and a verification step catches a future omission before it ships silently.

## Grounding Anchors

- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md
- .claude/skills/arch-create-analytics-config/kit/contracts.md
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
- `contracts.md` CSP Hints section (lines 347-355) maps Clarity to `script_src`/`connect_src` only — the same under-mapping as the generator, confirming the gap is contract-wide, not a single-file slip. **Confirmed this synthesis pass.**
- `csp-security-guide.md` "Relaxed for Third-Party Services" example encodes the same `img-src` omission, reinforcing the gap. **Confirmed.**
- Third divergent surface not named in the seed: `gtm.md`'s `Analytics.astro` header comment (lines 30-38) is an independent, *more complete* copy of the CSP map (it already includes `img-src` for googletagmanager.com and `frame-src`), yet still omits `region1.google-analytics.com` and all Clarity origins. Single-sourcing must reconcile this third copy too. **Diverged: live surface is more complete than the generator, in a different direction.**
- Seed grounding anchor `issues/open/sitemap-discoverability.md` (cited as the "no verification gate" precedent) no longer exists in the repo — the referenced precedent resolves to nothing. The "no verification gate" theme is retained here on its own merits, not on that anchor. **Diverged: anchor missing.**

## Addendum Log

- 2026-07-01 — Imported from seed `issues/open/analytics-csp-allowlist.md`; planning brief authored; Claude independent planning position written. Grounding pass added a third divergent map surface (`gtm.md` component comment) and flagged the missing `sitemap-discoverability.md` anchor.
- 2026-07-01 — Planning synthesis: both independent positions, both rebuttal addendums, and the operator-requested rebuttal-of-rebuttal round judged. Forks resolved A→A1, B→B1, C→C1 (mechanism); AC#2 tightened to "no *authoritative* provider-origin table outside `security.csp_hints`"; Clarity re-confirmed as a full missing `img_src` directive against `contracts.md`. One residual escalated to the operator: whether the required High-severity audit gate satisfies AC#3's "fail the build/deploy" intent. Phase remains `P-synth` pending that confirmation and approval.
