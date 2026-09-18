# Intake: consent-jurisdiction-path

## Scope
Destination: `arch-create-analytics-config` and the consent lifecycle document and accept a first-class no-banner, analytics-granted path for a US-only site, without weakening the fail-closed behaviour for unknown jurisdictions. Single issue, one or two leaves.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#22

## Source: Tamdoma/tamdoma-framework#22
# consent-patterns library steers to denied default and omits the no-banner US-only path

Source: Tamdoma/tamdoma-framework#22
URL: https://github.com/Tamdoma/tamdoma-framework/issues/22

Unverified intake.

## Observation

`.claude/skills/_shared/libraries/consent-patterns.md` line 12 still states the rule of thumb "when in doubt, default to `denied`", and its US-only example uses `regions: [us_ca]` rather than `regions: []`.

A US-only local-business site running no consent banner needs `privacy.consent.mode: none`, `default: granted`, `regions: []`. The library does not present that shape as a documented pattern, so the guidance reads as steering toward `denied` for a case where `granted` is the correct configuration.

Surfaced by `arch-create-analytics-config` while recording a client consent decision for the `dr-maintenance` project. The skill correctly left the shared library untouched, since editing it is out of scope for a deliverable edit.

## Location

`.claude/skills/_shared/libraries/consent-patterns.md` (line 12 and the adjacent US-only example). Consumed by `arch-create-analytics-config`.

## Reproduction

Run `arch-create-analytics-config` for a US-only local-business project whose client has chosen no consent banner with analytics granted at page load. The library offers no matching pattern and its rule of thumb points the opposite way.

## Expected behavior

The library should document the no-banner / analytics-granted US-only path as a first-class pattern, with `mode: none`, `default: granted`, and `regions: []`, alongside the existing banner-based patterns, rather than presenting `denied` as the general fallback.

## Urgency

Low. Documentation only, no runtime effect. Workaround is to override the consent block per deliverable, which is what happened for this project.

## Agent findings
- The library lives at `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`, not under `_shared/libraries/` as reported. Line 12 carries the rule of thumb and lines 232-238 the `[us_ca]` US-only example.
- `privacy.consent.regions` is a framework-internal jurisdiction list. It never reaches the emitted `gtag('consent','default', {region: ...})` call: `dev-build-astro/subroutines/analytics/consent-lifecycle.md:117-129` only uses it to decide `consent_required`, and no analytics subroutine emits a `region` key. Google's `region` semantics (omitted = everyone not covered elsewhere) therefore do not apply to this field.
- `regions: []` is defined as "unknown, fail closed" in four places that must move together: `analyze-requirements.md:155-158,212-221` (HALT on `mode: none`), `kit/config-schema.yaml:117-122`, `kit/contracts.md:383-386`, `consent-lifecycle.md:123-129,190`. The reporter's requested shape (`mode: none, default: granted, regions: []`) HALTs at analyze-requirements Step 2 today.
- The enum `[eu, us_ca, uk, br]` has no value meaning "United States outside California" or "US, no opt-in jurisdiction". The operator prompt at `analyze-requirements.md:141-155` offers only "Opt-in regions", "California only", "Global or unknown".
- Clarity (session replay) is the named CIPA litigation trigger in practitioner sources; the current rule of thumb does not condition on it.
