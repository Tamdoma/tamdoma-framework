# Planning Brief — consent-lifecycle-gap

Imported seed: `issues/open/consent-lifecycle-gap.md`

## User Intent Snapshot

- **Requested change:** Close the framework-level gap where the analytics build
  path can emit a Consent Mode v2 deny-default that no code path can ever lift,
  and have a verification boundary catch it.
- **Outcome sought:** The analytics build honors `privacy.consent.mode` /
  `privacy.consent.default`, dispatches the matching consent-grant mechanism
  (banner / CMP listener / granted default), and fails closed when a `denied`
  default ships with no reachable grant path.
- **Why this matters now:** A built site shipped analytics permanently stuck in
  the cookieless/denied state — fully "instrumented" yet collecting degraded
  data indefinitely, with no build halt, warning, or verification failure.
- **Constraints and exclusions:** Framework-only fix validatable with fixtures
  inside the `.claude/` checkout; no consumer-app edits; do not relitigate which
  consent mode a business should pick; do not touch GTM/GA4 apply-mode API
  behavior or Clarity consent gating; legal/privacy posture is out of scope.
- **Decision trigger:** Both consultants agree on (a) where the config-driven
  default is read, (b) where the lifecycle-closure emitters live and how they
  dispatch, and (c) which validation layer owns the blueprint-agnostic
  fail-closed gate.

## Scope

In scope (all `.claude/`-owned):

- The analytics dispatcher's responsibility to dispatch consent-lifecycle work
  by configured consent **mode**, not only `container.type`
  (`.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`).
- The provider subroutines' obligation to honor `privacy.consent.mode` and
  `privacy.consent.default` when emitting the consent default
  (`analytics/gtm.md`, `analytics/ga4-direct.md`).
- Ownership of the consent-granting mechanism (banner / CMP listener /
  granted-default) as dispatched, verified work rather than an unbound prose
  caveat.
- A blueprint-agnostic verification boundary that fails closed on an open
  consent lifecycle (deny default with no reachable grant path).
- Binding the architecture phase's consent-banner promise to an actual
  enforcement layer.

## Non-Goals

- Any specific app's layout edit (the shipped-layout consent flip is already
  done and is evidence, not scope).
- The legal/regulatory question of which consent mode a given business should
  use.
- GTM/GA4 apply-mode API behavior changes; Clarity tag-level consent gating.
- Privacy/legal posture (e.g., healthcare tracking obligations).

## Deliverables

1. Config-driven consent default in the provider subroutines so
   `none / granted` yields a granted default instead of an unconditional
   `denied`.
2. Mode-driven dispatch of lifecycle closure: `simple_banner` →
   consent-banner + grant/restore emitter; `external_cmp` → CMP-signal listener
   wiring; `none` → honor `privacy.consent.default`.
3. A fail-closed verification that detects a `denied` consent default with no
   reachable grant path in the generated output.
4. A binding that lifts the consent-lifecycle promise to an enforced contract
   so the build phase cannot silently drop it.

## Inputs Reviewed

- Seed report `issues/open/consent-lifecycle-gap.md` (imported; treated as
  pre-planning source, not a canonical brief).
- Live build subroutines: `analytics/apply-config.md`, `analytics/gtm.md`,
  `analytics/ga4-direct.md` (full set enumerated — no consent-banner subroutine
  exists).
- Architecture consent library:
  `arch-create-analytics-config/libraries/consent-patterns.md`.
- Verification model: `.claude/docs/framework-overview.md` (`## Verification`,
  `framework:verify` / `## Phase Contracts`) and `.claude/docs/validation.md`
  (layered validation, post-skill deterministic verification).
- Blueprint check: `landing-pages/blueprints/advertising-landing-page.md`
  (`consent` appears only as analytics-plan prose, never as a contract row).

## Inherited Agreements

None — this is a fresh import. Recommended direction below is carried from the
seed as framing only; sequencing and layer ownership are open planning decisions.

## Findings

Confirmed against live surfaces this turn:

1. **Config-blind default.** `gtm.md` (the `gtag('consent','default',…)` block)
   and `ga4-direct.md` hardcode all four signals to `denied` and never read
   `privacy.consent.mode` or `privacy.consent.default`. A `none / granted`
   config and a `simple_banner / denied` config produce identical `denied`
   output. The default block is duplicated verbatim across both providers.
2. **Undispatched closure.** `apply-config.md` §3 dispatches only on
   `container.type` (`gtm` vs `ga4-direct`). Consent mode never selects a code
   path. No subroutine in the analytics set emits a banner or CMP listener.
3. **Unbound follow-up.** `apply-config.md` Notes call `simple_banner` a step
   that "requires additional implementation," but bind no owner, no dispatch,
   and no verification to it.
4. **Fail-open verification.** `apply-config.md` §4 and `gtm.md` / `ga4-direct.md`
   Validation checklists assert only that consent is "initialized with storage
   `denied`." Nothing checks a grant path exists. `validation.md` post-skill
   deterministic verification confirms only that declared outputs exist on disk
   — which a deny-default-with-no-grant build satisfies in full.
5. **Promise invisible to the scan.** `framework-overview.md` says
   `framework:verify` scans `## Phase Contracts` so cross-phase promises name an
   enforcement layer. The consent lifecycle is exactly such a promise, but no
   analytics-bearing blueprint declares it as a contract row — the advertising
   blueprint mentions consent only as plan prose — so the scan has nothing to
   evaluate.

Net failure: **the framework can emit a consent gate guaranteed never to open,
and treats that as a successful build.**

The architecture side already carries the full vocabulary the build side
ignores: `consent-patterns.md` documents `none / granted` → "Analytics runs
immediately," a `simple_banner` banner-requirements checklist, an `external_cmp`
dataLayer `consent_update` pattern, and cookie-restore patterns. The fix is
largely a matter of teaching the build path to consume what the architecture
library already specifies.

## Decision Framing

Open planning decisions to resolve before an execution plan:

- **Fork A — Where is the config-driven default read?** In each provider
  subroutine (`gtm.md`, `ga4-direct.md`) independently, or factored into a
  shared `analytics/consent` subroutine both providers invoke (the default block
  is currently duplicated)?
- **Fork B — Where do the lifecycle-closure emitters live and how do they
  dispatch?** New mode-keyed subroutines (e.g. `analytics/consent-banner`,
  `analytics/cmp-listener`) dispatched from `apply-config.md` on
  `privacy.consent.mode`, sourcing patterns from `consent-patterns.md` — versus
  inlining the closure into the provider subroutines.
- **Fork C — Which validation layer owns the fail-closed gate, and how is it
  blueprint-agnostic?** A skill-specific verification-gate script (validation
  layer 10) bound to `dev-build-astro`, versus deterministic deliverable
  verification (layer 9), versus a blueprint `test-verify` phase. The seed
  asserts the gate cannot live in a blueprint because the defect reproduces
  across all of them — so the enforcement must travel with the build skill.
- **Fork D — How is the cross-phase promise bound without a blueprint home?**
  If Fork C lands on a skill-bound gate, does the `## Phase Contracts` binding
  still get added per blueprint, or is the skill-gate the canonical enforcement
  with the contract row as documentation only?

## Detailed Checklist

### Workstream 1 — Config-driven consent default

- [ ] Make `analytics/gtm.md`'s consent-default block read
      `privacy.consent.mode` and `privacy.consent.default` from the parsed
      config instead of hardcoding four `denied` signals.
- [ ] Apply the same change to `analytics/ga4-direct.md`.
- [ ] Decide and record (Fork A) whether the default block is factored into one
      shared consent subroutine to avoid the current duplication.
- [ ] Define the mapping: `default: granted` → all four signals `granted`
      (subject to ad-signal nuance from `consent-patterns.md`); `default: denied`
      → `denied`.
- [ ] Preserve the existing GDPR-safe behavior when mode is `simple_banner`
      with `default: denied` (deny first, then banner grants).

### Workstream 2 — Mode-driven lifecycle closure dispatch

- [ ] Extend `apply-config.md` §3 dispatch to branch on `privacy.consent.mode`
      in addition to `container.type`.
- [ ] Author the `simple_banner` closure emitter (banner UI + accept/reject +
      `gtag('consent','update',…)` + cookie/localStorage restore), sourcing the
      banner-requirements checklist and cookie-restore pattern from
      `consent-patterns.md`. Decide its home (Fork B).
- [ ] Author the `external_cmp` listener wiring (dataLayer `consent_update`
      bridge) per `consent-patterns.md`'s GTM integration pattern.
- [ ] Convert the "requires additional implementation" caveat in
      `apply-config.md` into an owned, dispatched step.
- [ ] Ensure the new subroutines follow the existing analytics subroutine
      structure (Purpose / Inputs / Process / Output / Validation / HALT / Notes).

### Workstream 3 — Fail-closed verification

- [ ] Decide the owning validation layer (Fork C) and the blueprint-agnostic
      binding to `dev-build-astro`.
- [ ] Define the failing condition: output contains a `denied` consent default
      AND no detectable grant path (no `gtag('consent','update',…)`, no banner
      artifact, no CMP listener) for the configured mode.
- [ ] Add the matching completeness check to `apply-config.md` §4 and the
      provider Validation checklists so the deny-side-only assertion is replaced
      by a deny-AND-reachable-grant assertion where the mode requires it.
- [ ] Author framework-checkout fixtures: `simple_banner/denied`,
      `none/granted`, `none/denied`, `external_cmp/denied` configs and their
      expected pass/fail outcomes.

### Workstream 4 — Bind the cross-phase promise

- [ ] Map the architecture deliverable's "consent banner displays and functions
      correctly" checklist item to the enforcement layer chosen in Fork C/D.
- [ ] If a `## Phase Contracts` row is added, place it so `framework:verify`
      evaluates it for every analytics-bearing blueprint, or record why the
      skill-gate supersedes per-blueprint rows.

### Preservation constraints

- [ ] Do not change SPA page-view tracking, custom-event delegation, dataLayer
      ordering, or the noscript fallback in either provider.
- [ ] Do not alter the `container.type` dispatch behavior for non-consent paths.
- [ ] Keep the GDPR-safe deny-first default intact for `simple_banner`.
- [ ] No consumer-app remediation; fixtures only.

## Acceptance Criteria

- A config with `mode: simple_banner` yields output containing both a consent
  default and a reachable consent-grant mechanism, or fails verification.
- A config with `mode: none, default: granted` yields a `granted` consent
  default — no permanent suppression.
- A config with `mode: external_cmp` yields CMP-signal listener wiring.
- A build that sets consent `denied` with no grant path fails a verification
  gate rather than completing successfully.
- The provider subroutines demonstrably read `privacy.consent.mode` and
  `privacy.consent.default` rather than hardcoding `denied`.
- All criteria are verifiable with fixtures inside the framework checkout, with
  no consumer-app edits required.

## Done Means

The analytics build path can no longer emit a consent gate that is guaranteed
never to open: the default is config-driven, the closure is dispatched and
owned, and a blueprint-agnostic verification layer fails closed on an open
consent lifecycle — all provable with framework fixtures.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`

### Documentation

- `.claude/docs/framework-overview.md` (`## Verification`, `framework:verify` /
  `## Phase Contracts`)
- `.claude/docs/validation.md` (layered validation; post-skill deterministic
  verification)

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` (lifecycle law /
  configuration for state creation).

## Doc/Code Tensions

1. **Config-driven default (doc) vs hardcoded `denied` (code) — diverged.**
   `consent-patterns.md` documents `mode: none, default: granted` → "Analytics
   runs immediately," and `apply-config.md`'s schema exposes
   `privacy.consent.default`. The live `gtm.md` and `ga4-direct.md` consent
   blocks hardcode all four signals to `denied` and read neither
   `privacy.consent.mode` nor `privacy.consent.default`.

2. **Acknowledged-required step (doc) vs unbound enforcement (code) —
   diverged.** `apply-config.md` calls `simple_banner` a step that "requires
   additional implementation"; the architecture deliverable promises a working
   banner. No dispatcher checklist or verification gate enforces that closure,
   so the documented requirement has no owning code path.

3. **Cross-phase-promise enforcement (doc) vs undeclared promise (blueprint) —
   diverged.** `framework-overview.md` states `framework:verify` scans
   `## Phase Contracts` so cross-phase promises name an enforcement layer before
   a downstream phase relies on them. The consent lifecycle is such a promise,
   but `advertising-landing-page.md` carries `consent` only as analytics-plan
   prose, never as a contract row, so the scan never evaluates it. The guarantee
   holds only for promises someone remembered to declare.

## Addendum Log

- 2026-06-05 — Imported from seed `issues/open/consent-lifecycle-gap.md`;
  planning brief seeded and all three Doc/Code Tensions re-resolved against live
  framework surfaces (all confirmed diverged).
