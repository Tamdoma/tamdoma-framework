# Planning Brief

Seed report: `issues/open/form-delivery-verification.md`

## User Intent Snapshot

- Requested change: Make the framework's form validation contract able to catch silent delivery failures — submissions the provider accepts with HTTP 200 but never records — and give Formspark form wiring a single owned provider-contract surface.
- Outcome sought: A validation PASS on a lead-capture form means the conversion path actually delivers leads, not merely that the form is structurally valid and its endpoint reachable.
- Why this matters now: Two independent silent-delivery failure modes shipped to production and survived framework validation; a client received zero leads for an extended period while every visitor saw a success redirect.
- Constraints and exclusions: Local remediation already applied in the two client sites is excluded. Live probes must stay bounded and clearly labeled as test traffic; no CRM records, no email-delivery verification. Provider scope is Formspark only for the first pass, without precluding other providers in the contract shape.
- Decision trigger: Planning is done when the home and shape of the Formspark provider-contract surface, the validation extension mechanism, and the form-ID provenance mechanism are each settled into an execution-ready checklist.

## Observed Symptom

Two failure modes passed framework validation and shipped:

1. **Encoding drop:** A client-side `fetch` submission posted `multipart/form-data` to a correct Formspark endpoint. Formspark responded `200 OK` with response header `formspark-status: empty`, discarded the submission, and the page redirected to its thank-you page. Zero leads recorded; every visitor saw success.
2. **Wrong-but-live form ID:** A form pointed at a valid, reachable Formspark form ID belonging to a different property. Reachability probes and structure checks pass by construction; submissions deliver to the wrong (or effectively no) inbox.

## Expected Behavior

Validation that signs off a lead-capture surface distinguishes "the provider accepted and recorded this submission" from "the provider returned 200". Formspark exposes this cheaply: the `formspark-status` response header (`ok` vs `empty`) on the POST response. Validation FAILs (or at minimum WARNs in fallback mode) when the submission path produces a success-shaped response the provider demonstrably did not record, and when the configured form ID cannot be tied to the project being validated.

## Violated Intent

The validation phase exists so that PASS means the conversion path works end to end. Both failure modes produce PASS while the single business-critical outcome — a lead arriving — is impossible. A verdict uncorrelated with delivery gives false confidence exactly where silent failure costs most.

## Broken Systemic Contract

`validation/form-integration` claims FAIL when "the action path is invalid" (`.claude/skills/_shared/subroutines/validation/form-integration.md` Return Values) while its process is restricted to structure checks plus a non-destructive `HEAD`/`OPTIONS` reachability probe and explicitly prohibits live submissions. Its permitted evidence cannot detect a reachable-but-wrong action path or a provider-side silent drop. The no-live-submission boundary and the claimed verdict semantics are mutually inconsistent for exactly the failure class that matters most.

## Scope

- Shared subroutine `validation/form-integration` (`.claude/skills/_shared/subroutines/validation/form-integration.md`) and every blueprint validation phase that invokes it (e.g. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).
- The doc-referenced but non-existent `forms/formspark` surface: docs cite it as the canonical two-segment subroutine ID (`.claude/docs/creating-components.md`, `.claude/docs/input-manifests.md`, `.claude/workflow/orchestrator/input-resolution.md`, `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`), yet no `forms/` partition exists in any skill's `subroutines/` tree or under `_shared/subroutines/`.
- Build-time form wiring in framework projects shipping Formspark-backed forms, static POST or JS-driven.

## Non-Goals

- Re-fixing the two client sites already remediated locally.
- Auditing or re-validating already-shipped form-bearing projects; this issue fixes the framework contract only (operator decision).
- Implementing providers other than Formspark (the contract shape must not preclude them).
- CRM-record verification or email-delivery verification.
- Unbounded or unlabeled live test traffic.
- Suppressing or rerouting the probe's client-visible notification email; clear labeling suffices (operator decision), so no quieter-channel investigation is required.
- Standing consent flags or config-stored probe permission; consent is per-run only (operator decision).

## Deliverables

- A materialized `forms/formspark` provider-contract surface (home and exact shape to be settled in planning) that encapsulates Formspark form-wiring for both integration modes:
  - Static HTML POST: `action="https://submit-form.com/<id>"`, hidden control fields (`_redirect`, `_append`, `_email.*`), honeypot checkbox, native urlencoded submission.
  - JS/AJAX: `POST` with `Content-Type: application/json`, `Accept: application/json`, `JSON.stringify` body, control fields as nested objects. Raw `FormData` (multipart) forbidden — undocumented, silently dropped (`formspark-status: empty`).
- Kit/reference material sourced from <https://documentation.formspark.io/> at authoring time, with pinned rules citing the doc sections they derive from (accepted content types, `formspark-status: ok|empty` semantics, control-field conventions).
- Extended `validation/form-integration` (or a sibling delivery-verification subroutine) with two layered checks derived from the same `forms/formspark` reference material so build and validation cannot drift:
  - Always-on static gate: FAIL JS wiring that submits raw `FormData` to a Formspark action, before deploy, in browser and fallback modes alike.
  - Consent-gated live-delivery probe: one bounded, clearly-labeled test submission asserting `formspark-status: ok`; consent is a per-run Y/N prompt immediately before sending (mirroring the `dev-cf-domain-purchase` billable-boundary pattern); test-entry field values and subject loudly marked as framework validation test traffic (e.g. "TAMDOMA VALIDATION TEST — ignore"); one client-visible email and one quota submission per validation run is an accepted cost.
  - Verdict cap: when the probe does not run (consent declined, browser/network unavailable), the check returns at best WARN with an explicit delivery-unverified marker — never a clean PASS. Static-gate failures still FAIL.
- A dedicated per-project forms config file (name/location/schema settled in planning) declaring the project's Formspark form ID(s); build-time form wiring creates it as part of wiring, and validation FAILs any Formspark action URL whose form ID is not declared there — a missing config file on a Formspark-form-bearing project is itself a FAIL, catching cross-property copy-paste of action URLs at validation time.
- A reconciled `validation/form-integration` return-value contract whose verdict semantics are achievable from the evidence its process is permitted to collect.

## Inputs Reviewed

- Seed report: `issues/open/form-delivery-verification.md` (imported; lifecycle `seed_path`).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — full contract read.
- `.claude/docs/reference-index.md` — skills section (partial read; index does not list `validation/form-integration`).
- Repo-wide greps for `forms/formspark`, `formspark`, and `validation/form-integration` consumers.
- `.claude/skills/_shared/subroutines/` and `.claude/skills/_shared/libraries/` partition listings.

## Findings

- Confirmed: no `forms/` partition exists under `_shared/subroutines/` (partitions: batch, connectors, conventions, detection, discovery, invoke, loading, logging, mapping, media, prep, targeted, validation) and no skill has a `forms/formspark` subroutine.
- Confirmed: every `formspark` mention in `.claude/` is a docs/template/example citation; no build-time skill encodes the Formspark provider contract, so submission code is wired from general model knowledge.
- Confirmed: `validation/form-integration` is consumed by the advertising-landing-page blueprint (invocation at line 135, contract citation at line 702) and characterized in `.claude/docs/browser-pack-candidates.md` (row 4) as applying to "All skills that ship forms" with a load-bearing fallback mode — the blind spot is inherited framework-wide.
- Confirmed: the subroutine's Return Values claim FAIL on invalid action path while Step 2a limits evidence to structure checks, client-side validation behavior, and `HEAD`/`OPTIONS` reachability; "Do not submit live data" is explicit.
- The subroutine ID grammar is two-segment `<partition>/<name>`; skill-local dispatchers load `subroutines/forms/formspark.md` per `.claude/workflow/orchestrator/input-resolution.md` — so a subroutine home for the provider contract fits existing dispatch infrastructure, while `_shared/libraries/` is the existing home for reference-material contracts (e.g. `humanizer-contract`, `impeccable-design-contract`).

## Recommended Direction

1. Materialize the `forms/formspark` surface the docs already cite as the single owner encapsulating all Formspark form-wiring code; build-time skills invoke it instead of hand-writing submission code, for both static-POST and JS/AJAX modes.
2. Source its kit/reference material from the official documentation at <https://documentation.formspark.io/> at authoring time, citing doc sections next to each pinned rule.
3. Extend `validation/form-integration` (or add a sibling delivery-verification subroutine) with both layers: an always-on static gate FAILing raw-`FormData` JS wiring against Formspark actions, plus a per-run-consented, bounded, clearly-labeled live-delivery probe asserting `formspark-status: ok`, with the verdict capped at WARN whenever delivery evidence is absent; derive validation rules from the same reference material as build wiring.
4. Add a form-ID provenance check tying the configured form ID to a dedicated per-project forms config file created at build-time wiring; undeclared or missing declarations FAIL.
5. Reconcile the `validation/form-integration` return-value contract with its evidence boundary: either the verdict language stops claiming action-path validity, or the process gains the evidence to back the claim.

## Decision Framing

- Fork 1 — Home and shape of the provider surface: shared subroutine `_shared/subroutines/forms/formspark.md`, shared library `_shared/libraries/formspark/`, or skill-local subroutine under the build skill? Docs cite the subroutine ID form; libraries are the existing home for reference-material contracts. **Open — the operator explicitly delegated this fork to the consultant positions; resolve at synthesis.**
- Fork 2 — Validation depth for v1: **settled by operator — both, layered.** The static gate always runs (FAIL raw-`FormData` JS wiring against Formspark actions); the live-delivery probe runs only with per-run operator consent.
- Fork 3 — Form-ID provenance source of truth: **settled by operator — a dedicated per-project forms config file** owned by the new `forms/formspark` surface; build reads it, validation checks the built action URL against it. Consultants settle the file's exact name, location, and schema.
- Fork 4 — Verdict-contract reconciliation direction: **substantially settled by the operator's WARN-cap decision** — without delivery evidence the form check returns at best WARN with an explicit "delivery unverified" marker, never a clean PASS; consented probes expand the evidence boundary. Consultants finish the exact Return Values wording so verdict semantics match collectible evidence.

## Detailed Checklist

### Workstream A: Provider-contract surface (`forms/formspark`)

- [ ] Settle home/shape (Fork 1) and materialize the surface at the canonical cited ID.
- [ ] Encode static-POST mode: action URL pattern, hidden control fields (`_redirect`, `_append`, `_email.*`), honeypot convention, urlencoded submission.
- [ ] Encode JS/AJAX mode: JSON content type + accept headers, `JSON.stringify` body, nested-object control fields; explicit prohibition of raw `FormData`.
- [ ] Pull relevant official doc pages (AJAX examples, spam protection/honeypot, redirection, notification email, hidden control fields, UTM parameters) into kit/reference material at authoring time; cite doc sections next to each pinned rule.
- [ ] Wire build-time consumption: identify where form submission code is currently authored (dev-build-astro page assembly / component contracts) and route it through the new surface.

### Workstream B: Delivery verification in validation

- [ ] Static gate (always on, both modes): detect JS wiring posting raw `FormData` to a Formspark action; FAIL before deploy.
- [ ] Live probe: one bounded test submission asserting `formspark-status: ok`, gated by a per-run Y/N consent prompt immediately before sending (dev-cf-domain-purchase billable-boundary pattern).
- [ ] Test-traffic labeling: field values and notification subject marked as framework validation test traffic (e.g. "TAMDOMA VALIDATION TEST — ignore"); document the accepted cost of one client-visible email and one quota submission per run.
- [ ] Verdict cap: probe not run (declined or unavailable) caps the verdict at WARN with an explicit delivery-unverified marker; never a clean PASS without delivery evidence.
- [ ] Derive all validation rules from Workstream A reference material — single source, no drift.
- [ ] Update blueprint validation phases that consume `validation/form-integration` if the invocation contract changes.

### Workstream C: Form-ID provenance

- [ ] Settle the dedicated forms config file's name, location, and schema (within the operator-locked "dedicated forms config file" decision).
- [ ] Build-time wiring creates/updates the forms config as part of form wiring.
- [ ] Validation check: built action-URL form ID must match a declared ID; FAIL on mismatch, undeclared ID, or a Formspark-form-bearing project with no forms config at all.

### Workstream D: Contract reconciliation and docs

- [ ] Reconcile `validation/form-integration` Return Values with its evidence boundary (Fork 4).
- [ ] Update `_shared/subroutines/README.md` row for the changed/added subroutines.
- [ ] Add `validation/form-integration` (currently unindexed) and the new `forms/formspark` surface to `.claude/docs/reference-index.md`.
- [ ] Verify doc citations of `forms/formspark` (creating-components, input-manifests, blueprint-quickref, `_template`) now resolve to a real surface.

### Verification and regression

- [ ] A fixture or worked example demonstrating the encoding-drop failure is caught (multipart JS wiring → FAIL/hard-WARN).
- [ ] A fixture or worked example demonstrating the wrong-ID failure is caught (undeclared form ID → FAIL).
- [ ] Existing PASS behavior for healthy urlencoded static forms preserved (no false FAILs).
- [ ] Fallback mode (no browser automation) still returns a coherent verdict with honest evidence labeling.

## Acceptance Criteria

- The `forms/formspark` surface exists at the canonical cited ID and encapsulates form-wiring for both static-POST and JS/AJAX modes; build-time skills invoke it rather than hand-writing Formspark submission code.
- Its kit/reference material is sourced from <https://documentation.formspark.io/>, with pinned rules citing the doc sections they derive from.
- A form whose JS submission path posts `multipart/form-data` to a Formspark action fails framework validation before deploy, in browser and fallback modes alike (static gate).
- A form whose action URL points at a Formspark form ID not declared in the project's dedicated forms config fails validation; a Formspark-form-bearing project with no forms config fails validation.
- The live-delivery probe never fires without a per-run operator Y/N confirmation, and every probe submission is clearly labeled as framework validation test traffic in its field values and notification subject.
- A validation run without delivery evidence (probe declined or unavailable) reports at best WARN with an explicit delivery-unverified marker; a clean PASS requires an asserted `formspark-status: ok`.
- `validation/form-integration`'s stated verdict semantics are achievable from the evidence its process is permitted to collect.

## Constraints And Exclusions

- Excluded: the local remediation already applied in this repository (correcting form IDs and converting `fetch` submissions to urlencoded in the two client sites).
- Excluded: any sweep of already-deployed form-bearing projects (operator decision).
- Live-delivery probes must remain bounded and clearly labeled as test traffic; no CRM records, no email-delivery verification, consistent with the existing subroutine's non-destructive philosophy. One client-visible labeled notification email and one plan-quota submission per validation run is the accepted, documented cost (operator decision).
- Probe consent is per-run only: a Y/N prompt immediately before each test submission; no standing consent state (operator decision).
- Provider scope for the first pass is Formspark only; the contract shape should not preclude other providers but need not implement them.

## Done Means

A validation PASS on a Formspark-backed lead form is backed by evidence that the provider records submissions and the form ID belongs to this project, and every Formspark form the framework builds is wired through one documented provider-contract surface.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/skills/_shared/subroutines/README.md`
- `.claude/docs/browser-pack-candidates.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workflow/orchestrator/input-resolution.md`
- `.claude/docs/creating-components.md`
- `.claude/docs/input-manifests.md`
- `.claude/skills/_template/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`

## Doc/Code Tensions

- `creating-components.md:240`, `input-manifests.md:157`, `input-manifest.md:114`, `input-resolution.md:251-261`, `meta-create-blueprint/libraries/blueprint-quickref.md:79`, and `_template/SKILL.md:86` all cite `forms/formspark` as the canonical subroutine ID example, but no such subroutine exists in any `subroutines/` tree — confirmed by grep and partition listing during this import's grounding pass (diverged).
- `validation/form-integration.md` Return Values claim FAIL when "the action path is invalid" while its process permits only structure checks and a `HEAD`/`OPTIONS` reachability probe — confirmed against the live file (confirmed; the tension is the seed's core contract inconsistency).
- `reference-index.md` does not index `validation/form-integration`; it is discoverable only through blueprint references and `browser-pack-candidates.md` (confirmed by grep).

## Addendum Log

- 2026-07-02: Issue imported from portable seed `issues/open/form-delivery-verification.md`; grounding anchors re-resolved against live surfaces; all seed-asserted contracts confirmed.
- 2026-07-02: Grill round 1 — operator settled probe depth (both, layered), provenance source (dedicated forms config file), fleet-audit exclusion, and delegated the surface-home fork to consultants.
- 2026-07-02: Grill round 2 — operator settled per-run consent prompt, WARN cap without delivery evidence, FAIL on undeclared/missing forms config, and labeled client-visible test traffic as accepted cost.
