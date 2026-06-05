# Seeded Framework Issue

## User Intent Snapshot

The operator wanted to know why analytics on a built site were effectively
inert, traced it to a Consent Mode default of `denied` that is never lifted,
and asked for the framework-level cause to be captured as a portable issue —
not a one-off app patch. The systemic question: should the framework's
analytics build path be able to ship a consent gate that can never open, with
nothing catching it?

## Observed Symptom

A site produced by the analytics build path initializes Google Consent Mode v2
with `analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization`
all set to `denied`, but no consent-granting mechanism is ever emitted alongside
it. There is no consent banner, no `gtag('consent', 'update', ...)` call, and no
cookie-restore path in the generated output. Consent can therefore never
transition to `granted`. GTM and the tags load, but run permanently in the
cookieless/denied state. The suppression is silent: no build halt, no
verification failure, no warning — the site looks fully instrumented while
collecting degraded data indefinitely.

## Expected Behavior

When the analytics build path injects a consent **default**, it must also
deliver — or provably require and verify — the matching consent **lifecycle
closure** for the configured consent mode:

- `mode: simple_banner` → a consent banner plus the grant/restore wiring that
  can move consent to `granted`.
- `mode: none` → honor `privacy.consent.default`; a configured `granted` must
  produce a granted default, not an unconditional `denied`.
- `mode: external_cmp` → the CMP-signal listener wiring.

A build that emits a deny-by-default state with no reachable grant path should
fail closed at a verification boundary, not ship silently.

## Violated Framework Intent

1. **"GDPR-safe by default" is documented as a complete, config-driven consent
   posture, not a half-state.** The published analytics guide presents consent
   as configurable per mode, and states for `mode: none` that the operator can
   "set default: granted to track immediately." The intent is that the build
   honors the configured consent mode and default — including a grant path —
   not that it always emits `denied`.

2. **Cross-phase promises must name an enforcement layer.** The framework's
   verification model (per the framework overview's `## Phase Contracts` /
   `framework:verify` concept) is that a downstream phase should not silently
   rely on a promise no layer enforces. The architecture phase's analytics
   deliverable promises a working consent banner (its own verification checklist
   includes "Consent banner displays and functions correctly"), but that promise
   is carried only as human-readable checklist prose with no blocking phase
   contract or verification gate binding the build phase to it.

## Why This Is Framework-Owned

The defect lives entirely inside framework surfaces and is fixable without any
consumer-app internals:

- The analytics build subroutine emits the deny-default unconditionally; it does
  not read `privacy.consent.mode` or `privacy.consent.default` from the config it
  is handed.
- The build path's dispatcher branches only on `container.type` (gtm vs
  ga4-direct). It never branches on consent mode, so the consent lifecycle is
  never dispatched as work.
- No subroutine in the analytics subroutine set produces a consent banner; the
  dispatcher's own notes acknowledge `simple_banner` "requires additional
  implementation" but bind no owner, no dispatch, and no verification to that
  required step.
- The build verification checklist asserts only that consent is "initialized
  with storage `denied`" — it has no check that a grant path exists.

All of these are `.claude/`-owned. A framework fix is validatable with fixtures
inside the framework checkout. The consumer-side correction (flipping the
shipped layout's consent default) is evidence of the symptom, not the scope.

**Confirmed blueprint-agnostic.** The framework's verification-heavy
landing-page blueprint — which carries explicit `test-verify` phases and roughly
thirty blocking `## Phase Contracts` rows — contains no consent-lifecycle
enforcement of any kind. Consent appears in that blueprint only as analytics-plan
guidance ("consent handling") and as a build action ("implement analytics
hooks"), never as a verified gate. Because the same defect surfaces regardless of
which blueprint drives the build, the fix cannot live in a blueprint; it belongs
in the analytics build skill and the framework's verification layer.

## Broken Systemic Contract

The analytics build path opens a consent lifecycle (sets `denied`) without
owning its closure (the grant mechanism), and no verification layer detects the
open lifecycle. Concretely:

- **Config-blind default.** The provider subroutine hardcodes the four consent
  signals to `denied` regardless of the configured `privacy.consent.mode` /
  `privacy.consent.default`. A `none / granted` config and a
  `simple_banner / denied` config produce the same `denied` output.
- **Undispatched closure.** The dispatcher decides provider by container type
  only; the consent mode never selects a code path that emits a banner, a CMP
  listener, or a granted default.
- **Unbound follow-up.** "Requires additional implementation" is a prose caveat
  with no enforcement, so the missing half can be omitted with zero signal.
- **Fail-open verification.** The only completeness checks confirm the deny-side
  exists; nothing fails when the grant-side is absent. The sole downstream audit
  available in practice is a static crawl, which cannot observe runtime consent
  state by construction.
- **Promise invisible to the verification scan.** The consent lifecycle is a
  genuine cross-phase promise — the analytics plan phase documents "consent
  handling" and the build phase "implements analytics hooks" — but it is never
  lifted into any blueprint's `## Phase Contracts` section. The `framework:verify`
  scan exists to ensure cross-phase promises name an existing enforcement layer
  before a downstream phase relies on them; because this promise was never
  declared as a contract row, the scan has nothing to evaluate. And across the
  framework's layered validation (deterministic deliverable verification,
  skill-gate scripts, `test-verify` phases), none is wired to consent:
  deterministic verification only confirms that declared outputs exist, which a
  deny-default-with-no-grant build satisfies in full.

The net contract failure: **the framework can emit a consent gate that is
guaranteed never to open, and treats that as a successful build.**

## Scope Of The Framework Problem

In scope:

- The analytics build dispatcher's responsibility to dispatch consent-lifecycle
  work based on the configured consent mode, not only the container type.
- The provider subroutines' obligation to honor `privacy.consent.mode` and
  `privacy.consent.default` when emitting the consent default.
- Ownership of the consent-granting mechanism (banner / CMP listener /
  granted-default) as dispatched, verified work rather than an unbound prose
  caveat.
- A verification boundary that fails closed on an open consent lifecycle (deny
  default with no reachable grant path).
- Binding the architecture phase's consent-banner promise to an actual
  enforcement layer.

Out of scope: any specific app's layout edit; the legal/regulatory question of
which consent mode a given business should use; GTM/GA4 apply-mode API behavior.

## Recommended Direction

1. **Make the consent default config-driven.** The provider subroutines should
   read `privacy.consent.mode` and `privacy.consent.default` and emit the
   corresponding default, so `none / granted` yields a granted default instead
   of an unconditional `denied`.
2. **Dispatch the lifecycle closure by consent mode.** The dispatcher should
   route `simple_banner` to a consent-banner + grant/restore emitter, and
   `external_cmp` to CMP-listener wiring — converting the "additional
   implementation" caveat into owned, dispatched work.
3. **Add a fail-closed verification.** Introduce a verification gate that fails
   when the build emits a `denied` consent default with no detectable grant
   path (banner, update call, or CMP listener) in the output.
4. **Bind the cross-phase promise.** Map the architecture deliverable's "consent
   banner displays" checklist item to a phase contract / verification gate so
   the build phase cannot silently drop it.

Direction only; full sequencing belongs to the consult/plan phase in the
framework repo.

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

## Constraints And Exclusions

- Exclude all consumer-app remediation; the shipped-layout consent flip is
  already done and is evidence, not scope.
- Do not relitigate consent-mode selection per business: the defect reproduces
  regardless of which mode the architecture phase chose, because the build
  ignores the mode entirely.
- Do not expand into GTM/GA4 apply-mode API changes or Clarity consent gating
  (Clarity's tag-level consent requirement is a separate, intact contract).
- Privacy/legal posture (e.g., healthcare tracking obligations) is outside
  framework scope.

## Sanitized Evidence Summary

- During the analytics build step, the provider subroutine set the Consent Mode
  v2 default to `denied` unconditionally and emitted no consent-granting
  mechanism, leaving the built site's analytics permanently in the denied state.
- The build dispatcher selected a provider by container type only and never
  acted on the configured consent mode, so no consent banner or grant path was
  ever dispatched.
- No subroutine in the analytics subroutine set emits a consent banner; the
  required closure was described in prose as needing "additional implementation"
  but was bound to no owner and no verification.
- Build-time verification confirmed only that the `denied` default was present;
  nothing checked that a grant path existed, so the open consent lifecycle
  passed silently.
- The architecture deliverable did promise a functioning consent banner via its
  verification checklist, but that promise was unenforced prose rather than a
  phase contract or verification gate, and the only downstream audit run against
  the site was a static crawl that cannot observe runtime consent state.
- A verification-heavy framework blueprint that ships analytics — carrying
  explicit verification phases and roughly thirty blocking cross-phase contract
  rows — contained no consent-lifecycle check among any of them. The gap
  therefore reproduces independent of which blueprint drives the build, and the
  one analytics deployment that happened to have working consent did so by
  circumstance, not by blueprint enforcement.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/` (subroutine set enumerated; no consent-banner subroutine present)
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/analytics-tracking.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/orchestrator.md` (activation presence check only; content not consulted this turn)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (framework-owned blueprint; full `## Phase Contracts` table and verification phases inspected for consent-lifecycle enforcement)

### Principles

- None consulted this turn.

### Root Artifacts

- None consulted this turn.

## Doc/Code Tensions

1. **Config-driven default (doc) vs hardcoded default (code).**
   `analytics-tracking.md` presents the consent default as configurable and says
   `mode: none` can "set default: granted to track immediately," and
   `apply-config.md` exposes `privacy.consent.default` in its schema. But the
   live `gtm.md` and `ga4-direct.md` subroutines hardcode all four signals to
   `denied` and never read `privacy.consent.mode` or `privacy.consent.default`.
   The documented config-driven consent default is not honored by the code.

2. **Acknowledged-required step (doc) vs unbound enforcement (code).**
   `apply-config.md` notes that `simple_banner` "requires additional
   implementation," and the architecture deliverable's checklist promises a
   working consent banner. Neither the dispatcher's verification checklist nor
   any verification gate enforces that this required closure exists, so the
   documented requirement has no owning code path.

3. **Cross-phase-promise enforcement (doc) vs undeclared promise (blueprint).**
   `framework-overview.md` states that `framework:verify` scans the
   `## Phase Contracts` section so cross-phase promises "name an existing
   enforcement layer before a downstream phase relies on them." The consent
   lifecycle is exactly such a promise (analytics plan phase → build phase), but
   no analytics-bearing blueprint declares it as a Phase Contract row, so the
   scan meant to guarantee enforcement never evaluates it. The guarantee holds
   only for promises someone remembered to declare — an undeclared promise is
   silently exempt.
