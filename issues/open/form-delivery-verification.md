# Seeded Issue

## User Intent Snapshot

The operator shipped client sites whose lead forms passed framework validation, yet the client received zero leads for an extended period. The operator wants the framework's form validation contract to be able to catch silent delivery failures — submissions the form provider accepts with HTTP 200 but never records — instead of only checking form structure and endpoint reachability.

## Observed Symptom

Two independent silent-delivery failure modes shipped to production and survived framework validation:

1. **Encoding drop:** A client-side `fetch` submission sent the form body as `multipart/form-data`. Formspark responds `200 OK` with the response header `formspark-status: empty`, discards the submission, and the page proceeds to its thank-you redirect. Every visitor saw success; zero leads were recorded.
2. **Wrong-but-live form ID:** A form pointed at a valid, reachable Formspark form ID belonging to a different property. Reachability probes and structure checks pass; submissions deliver to the wrong (or effectively no) inbox.

## Expected Behavior

Form validation that signs off a lead-capture surface should be able to distinguish "the provider accepted and recorded this submission" from "the provider returned 200". For Formspark specifically, the provider exposes this distinction cheaply: the `formspark-status` response header (`ok` vs `empty`) on the POST response. A validation pass should FAIL or at minimum WARN when the submission path produces a success-shaped response that the provider demonstrably did not record, and when the configured form ID cannot be tied to the project being validated.

## Violated Intent

The framework's validation phase exists so that a PASS verdict means the conversion path works end to end. Both failure modes produce PASS while the single business-critical outcome — a lead arriving — is impossible. A validation gate whose verdict is uncorrelated with delivery gives the operator false confidence exactly where the cost of silent failure is highest.

## Why This Is Systemic

- The only form-validation surface in the framework, the shared `validation/form-integration` subroutine, is scoped by contract to structure checks, client-side validation behavior, and a non-destructive `HEAD`/`OPTIONS` reachability probe. It explicitly prohibits live submissions. Both observed failure modes are invisible to every check it is allowed to perform: the malformed-encoding form is structurally perfect and its action URL is reachable; the wrong-ID form likewise.
- The subroutine is consumed by blueprint validation phases (e.g. the advertising-landing-page blueprint) and is characterized in framework docs as applying to all skills that ship forms, so every form-bearing project inherits the same blind spot.
- Framework docs repeatedly cite `forms/formspark` as the canonical subroutine ID example, but no `forms/formspark` subroutine exists anywhere in the skill tree. There is no owned surface encoding Formspark's provider-specific contract (accepted content types, `formspark-status` semantics, control-field conventions), so build skills wire form submissions from general knowledge and validation has no provider contract to check against.

## Broken Systemic Contract

"Validation PASS on a lead-capture form means the conversion path works" is broken at the delivery boundary. The `validation/form-integration` return-value contract claims FAIL when "the action path is invalid", but its permitted evidence (structure + reachability) cannot detect an action path that is reachable-and-wrong or a submission encoding the provider silently drops. The contract's no-live-submission boundary and its claimed verdict semantics are mutually inconsistent for exactly the failure class that matters most.

## Scope Of The Problem

- Shared subroutine: `validation/form-integration` (skill-local under `_shared`), and every blueprint validation phase that invokes it.
- Missing provider surface: the doc-referenced but non-existent `forms/formspark` subroutine (or equivalent provider-contract library) that build-time skills could consume for correct submission wiring and validation-time skills could consume for delivery verification rules.
- Any framework project shipping Formspark-backed forms, static POST or JS-driven.

## Recommended Direction

1. Materialize the `forms/formspark` subroutine the docs already cite, and make it the single owner that **encapsulates all Formspark form-wiring code**. Build-time skills invoke the subroutine instead of hand-writing submission code; it emits/dictates the canonical patterns for both integration modes:
   - **Static HTML POST:** `action="https://submit-form.com/<id>"` + hidden control fields (`_redirect`, `_append`, `_email.*`) + honeypot checkbox — the browser's native urlencoded submission.
   - **JS/AJAX submission:** the officially documented contract — `POST` with `Content-Type: application/json` and `Accept: application/json`, body `JSON.stringify({...})`, control fields as nested objects (e.g. `_email: { subject, from }`). Raw `FormData` (multipart) is not a documented submission format and is silently dropped (`formspark-status: empty`); the subroutine must forbid it.
2. Feed the subroutine from the official API documentation at <https://documentation.formspark.io/> — pull the relevant pages (AJAX examples, spam protection/honeypot, redirection, notification email, hidden control fields, UTM parameters) into the subroutine's kit/reference material at authoring time, so the provider contract is sourced from vendor docs rather than model memory, and cite the doc sections next to each pinned rule (accepted content types, `formspark-status: ok|empty` header semantics, control-field conventions).
3. Extend `validation/form-integration` (or add a sibling delivery-verification subroutine) with a bounded live-delivery probe for providers that support it: one clearly-labeled test submission whose provider response is asserted (`formspark-status: ok`), gated behind operator consent, or at minimum a static gate that FAILs JS form wiring that submits raw `FormData` to a Formspark action. The validation rules should be derived from the same `forms/formspark` reference material so build and validation cannot drift.
4. Add a form-ID provenance check: the configured form ID must be declared in project state (not inherited from another workspace's artifacts), so cross-property copy-paste of action URLs is caught at validation time.
5. Reconcile the return-value contract of `validation/form-integration` with its evidence boundary: either the verdict language stops claiming action-path validity, or the process gains the evidence needed to back the claim.

## Acceptance Criteria

- The `forms/formspark` subroutine exists at the canonical ID and encapsulates the form-wiring code for both static-POST and JS/AJAX modes; build-time skills invoke it rather than hand-writing Formspark submission code.
- The subroutine's kit/reference material is sourced from the official documentation at <https://documentation.formspark.io/>, with pinned rules citing the doc sections they derive from.
- A form whose JS submission path posts `multipart/form-data` to a Formspark action fails (or hard-warns in fallback mode) framework validation before deploy.
- A form whose action URL points at a Formspark form ID not declared for the current project fails validation.
- `validation/form-integration`'s stated verdict semantics are achievable from the evidence its process is permitted to collect.

## Constraints And Exclusions

- Excluded: the local remediation already applied in this repository (correcting form IDs and converting `fetch` submissions to urlencoded in the two client sites). Those are one-off fixes, not part of this issue.
- Live-delivery probes must remain bounded and clearly labeled as test traffic; no CRM records, no email-delivery verification, consistent with the existing subroutine's non-destructive philosophy.
- Provider scope for the first pass is Formspark only; the contract shape should not preclude other providers but need not implement them.

## Sanitized Evidence Summary

- A structurally valid form posting via `fetch(FormData)` to a correct Formspark endpoint received `200 OK` + `formspark-status: empty` on every submission; the identical payload sent urlencoded received `200 OK` + `formspark-status: ok`. The framework validation contract in force at ship time could not have distinguished these outcomes.
- A second production surface shipped with a reachable Formspark form ID belonging to a different property; reachability and structure checks pass by construction.
- Framework docs cite `forms/formspark` as the canonical two-segment subroutine ID example while no such subroutine exists in the skill tree.
- The official Formspark documentation (<https://documentation.formspark.io/>, AJAX examples page) specifies JSON (`Content-Type: application/json`, `Accept: application/json`, `JSON.stringify` body, control fields as nested objects) as the AJAX submission contract; it documents no `multipart/form-data` AJAX path. The failing production code posted raw `FormData`, an undocumented format the provider accepts with 200 and discards.

## Grounding Anchors

- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/browser-pack-candidates.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/creating-components.md`
- `.claude/docs/input-manifests.md`
- `.claude/skills/dev-build-astro/subroutines/` (verified: no forms partition)

## Doc/Code Tensions

- `creating-components.md`, `input-manifests.md`, `meta-create-blueprint/libraries/blueprint-quickref.md`, and the skill `_template` all cite `forms/formspark` as a canonical subroutine ID, but no `forms/formspark` subroutine exists in any skill's `subroutines/` tree — the docs name a surface the codebase never materialized.
- `validation/form-integration.md` claims FAIL when "the action path is invalid" while its process is restricted to structure checks and a `HEAD`/`OPTIONS` reachability probe, which cannot establish action-path validity for reachable-but-wrong endpoints or provider-side silent drops.
- `reference-index.md` does not index `validation/form-integration` at all; the subroutine is discoverable only through blueprint references and `browser-pack-candidates.md`.
