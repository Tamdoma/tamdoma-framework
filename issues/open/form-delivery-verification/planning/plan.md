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

- `_shared/libraries/formspark/INDEX.md` — a minimal single-file provider reference library holding **all** normative Formspark facts, each pinned rule citing its section of <https://documentation.formspark.io/>: endpoint shape (`https://submit-form.com/<id>`), static-POST requirements, JS/AJAX requirements (`Content-Type: application/json`, `Accept: application/json`, `JSON.stringify` body; raw `FormData` forbidden — silently dropped with `formspark-status: empty`), control fields (`_redirect`, `_append`, `_email.*`), honeypot convention, and `formspark-status: ok|empty` response-header semantics. This library is the sole home of normative rules; it grows subordinate files only if the material demands it.
- `_shared/subroutines/forms/formspark.md` — the invocable shared subroutine at the doc-cited canonical ID, encapsulating Formspark form-wiring procedure for both integration modes (static HTML POST and JS/AJAX). It cites the library's rules without restating them, and owns creating/updating the per-project forms config entry as part of wiring.
- `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` — the per-project, provider-neutral forms declaration written by build-time wiring, conforming to a new `forms-config-v1` schema registered at `_shared/schemas/forms-config.md`. Per-entry fields: `provider`, `form_id`, `name`, `owner`, `action`, `mode`, `source` (emitting file/component), `source_ref` (traceable reference to the operator intake artifact).
- Extended `validation/form-integration` with layered checks derived from the same library so build and validation cannot drift:
  - Always-on static gate: FAIL JS wiring that submits raw `FormData` to a Formspark action, before deploy, in browser and fallback modes alike.
  - Two-link provenance check: rendered action-URL form ID must match a declared `forms.yaml` entry, and the declaration must trace back to the operator intake artifact `/.spec/shared/business/integrations/form-access-key.txt`; FAIL on undeclared rendered ID, untraceable declaration, or a Formspark-form-bearing project with no `forms.yaml` at all.
  - Consent-gated live-delivery probe: one bounded, clearly-labeled test submission asserting `formspark-status: ok`; consent is a per-run blocking Y/N prompt immediately before sending (mirroring the `dev-cf-domain-purchase` billable-boundary pattern); test-entry field values and subject loudly marked as framework validation test traffic (e.g. "TAMDOMA VALIDATION TEST — ignore"); one client-visible email and one quota submission per validation run is an accepted cost.
  - Verdict cap: when the probe does not run (consent declined, browser/network unavailable) or errors before completing, the check returns at best WARN with an explicit delivery-unverified marker — never a clean PASS. Only a completed provider response proving `empty` FAILs on delivery evidence. Static-gate and provenance failures always FAIL.
- A reconciled `validation/form-integration` Return Values contract whose verdict semantics are achievable from the evidence its process is permitted to collect (see Decision, Fork 4).

## Inputs Reviewed

- Seed report: `issues/open/form-delivery-verification.md` (imported; lifecycle `seed_path`).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — full contract read.
- `.claude/docs/reference-index.md` — skills section (partial read; index does not list `validation/form-integration`).
- Repo-wide greps for `forms/formspark`, `formspark`, and `validation/form-integration` consumers.
- `.claude/skills/_shared/subroutines/` and `.claude/skills/_shared/libraries/` partition listings.
- `.claude/docs/llm-context.md` — shared-asset vs workspace-deliverable ownership split (lines 98-99).
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — billable-boundary consent precedent (line 138).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`) including one standard rebuttal round each plus an operator-requested deeper-debate round.

## Findings

- Confirmed: no `forms/` partition exists under `_shared/subroutines/` (partitions: batch, connectors, conventions, detection, discovery, invoke, loading, logging, mapping, media, prep, targeted, validation) and no skill has a `forms/formspark` subroutine.
- Confirmed: every `formspark` mention in `.claude/` is a docs/template/example citation; no build-time skill encodes the Formspark provider contract, so submission code is wired from general model knowledge.
- Confirmed: `validation/form-integration` is consumed by the advertising-landing-page blueprint (invocation at line 135, contract citation at line 702) and characterized in `.claude/docs/browser-pack-candidates.md` (row 4) as applying to "All skills that ship forms" with a load-bearing fallback mode — the blind spot is inherited framework-wide.
- Confirmed: the subroutine's Return Values claim FAIL on invalid action path while Step 2a limits evidence to structure checks, client-side validation behavior, and `HEAD`/`OPTIONS` reachability; "Do not submit live data" is explicit.
- The subroutine ID grammar is two-segment `<partition>/<name>`; skill-local dispatchers load `subroutines/forms/formspark.md` per `.claude/workflow/orchestrator/input-resolution.md` — so a subroutine home for the provider contract fits existing dispatch infrastructure, while `_shared/libraries/` is the existing home for reference-material contracts (e.g. `humanizer-contract`, `impeccable-design-contract` — INDEX.md-fronted rule libraries).
- Confirmed: `.claude/docs/llm-context.md:98-99` establishes that skills read shared assets under `.spec/shared/` and write workspace-specific deliverables under `.spec/workspaces/<name>/deliverables/` — generated state does not belong in the shared business-input tree.
- Confirmed: the blueprint requires operator-supplied form access at `/.spec/shared/business/integrations/form-access-key.txt` before build phases run (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:337,360,372`) — an operator-truth anchor the provenance chain can build on.

## Judge Synthesis

Both consultants independently converged on the load-bearing decisions: materialize `forms/formspark` as a shared subroutine, extend `validation/form-integration` in place, run the static raw-`FormData` gate always-on, gate the probe behind per-run consent, cap verdicts at WARN without delivery evidence, and rewrite Return Values to match collectible evidence. Two genuine forks emerged and were both closed on evidence during the rebuttal rounds:

- **Provider-rule home.** Claude proposed embedding pinned rules inside the subroutine (single file, no drift); Codex proposed a separate `_shared/libraries/formspark/` reference library (facts-vs-procedure split matching the existing contract-library pattern). Codex's one-home-per-rule formulation — normative rules live only in the library; subroutine and validator cite without restating — resolves Claude's drift objection, and Claude's proportionality bound (start as a single `INDEX.md`) resolves the over-scaffolding concern. Merged: library split, bounded.
- **Forms config location.** Claude proposed `/.spec/shared/business/integrations/forms.yaml` (provenance anchored in operator intake); Codex proposed workspace development deliverables (generated state belongs with generated output per the documented ownership split). Codex wins location on host-codebase fit — Claude's placement would have build wiring write into the read-side shared tree, violating `llm-context.md:98-99`. Claude's attestation-by-the-suspect objection survives as a requirement rather than a location: the two-link provenance check (declaration must trace to intake) makes the deliverables-side config catch the original wrong-ID wiring, not just post-build edits. Merged: Codex's location, Claude's anchoring requirement, Claude's provider-neutral `forms.yaml` filename (Codex conceded).

Schema registration (`forms-config-v1` in `_shared/schemas/`), the Return Values wording with the probe-error-WARN vs provider-empty-FAIL distinction, and the consent-gate mapping were agreed outright. No fork required a user call.

## Decision

- **Fork 1 — home and shape of the provider surface: RESOLVED.** Two artifacts, one rule home. `_shared/libraries/formspark/INDEX.md` is the sole normative home of pinned Formspark facts with per-rule official-doc citations, starting as a single file. `_shared/subroutines/forms/formspark.md` is the invocable wiring procedure at the doc-cited canonical ID; it and `validation/form-integration` cite the library and never restate its normative rules.
- **Fork 2 — validation depth: settled by operator.** Both, layered: always-on static gate plus consent-gated live probe.
- **Fork 3 — form-ID provenance: RESOLVED within the operator-locked dedicated-config decision.** Config at `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, provider-neutral, schema `forms-config-v1` registered at `_shared/schemas/forms-config.md` with per-entry `provider`, `form_id`, `name`, `owner`, `action`, `mode`, `source`, `source_ref`. Build wiring (via `forms/formspark`) resolves the operator intake artifact and writes the declaration; validation enforces the two-link chain: rendered action URL ↔ declared entry ↔ intake artifact `/.spec/shared/business/integrations/form-access-key.txt`. FAIL on undeclared rendered ID, declaration untraceable to intake, or missing `forms.yaml` on a Formspark-form-bearing project.
- **Fork 4 — verdict-contract reconciliation: RESOLVED.** `validation/form-integration` Return Values are rewritten as:
  - **PASS** — structure checks pass, client-side behavior healthy, form ID satisfies the two-link provenance chain, and a consented live probe asserted `formspark-status: ok`.
  - **WARN** — structure passes but delivery is unverified (probe declined, browser/network unavailable, or probe errored before a completed provider response); report carries an explicit `delivery-unverified` marker. Fallback mode can never exceed WARN.
  - **FAIL** — structure broken, client-side validation missing, static gate hit (raw `FormData` to a Formspark action), provenance violation (undeclared ID / untraceable declaration / missing config), or a consented probe's completed response proved `formspark-status: empty`.
  - **SKIP** — no form exists on the target page.
- **Consent gate:** per-run blocking Y/N immediately before the single probe submission, mirroring the `blocked_pending_operator_approval` billable-gate state; decision and probe outcome recorded in the validation report.
- **Sequencing:** Workstream A (library then subroutine) first, because B (validation rules) and C (provenance) derive from the library's pinned material; D (contract reconciliation + registry rows) lands with B.

Status: awaiting operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream A: Provider-contract surface

- [ ] Create `_shared/libraries/formspark/INDEX.md`: all pinned Formspark facts with per-rule citations to documentation.formspark.io sections — endpoint shape, accepted content types, JS/AJAX header/body requirements, raw-`FormData` prohibition with `formspark-status: empty` consequence, control fields (`_redirect`, `_append`, `_email.*`), honeypot convention, UTM notes, `formspark-status: ok|empty` semantics. Single file; grow subordinate files only if material demands it.
- [ ] Create `_shared/subroutines/forms/formspark.md`: purpose, inputs (form identity, workspace identity, mode, fields, redirect behavior, spam controls, config path), static-POST wiring procedure, JS/AJAX wiring procedure, `forms.yaml` create/update step resolving `source_ref` from the intake artifact. Cite library rules; do not restate them.
- [ ] Register the subroutine in `_shared/subroutines/README.md` (new `forms/` partition row; note partition creation in the table).
- [ ] Define `forms-config-v1` at `_shared/schemas/forms-config.md` (fields: `provider`, `form_id`, `name`, `owner`, `action`, `mode`, `source`, `source_ref`) and register it in the README schema table.
- [ ] Route dev-build-astro form wiring through `forms/formspark` (page-assembly path; confirm exact insertion point during implementation planning — no form-wiring subroutine exists there today).

### Workstream B: Delivery verification in validation

- [ ] Static gate (always on, both modes): detect JS wiring posting raw `FormData` to a Formspark action; FAIL before deploy. Scan for the subroutine's sanctioned emitted patterns first, generic `FormData` heuristics second.
- [ ] Formspark branch: `validation/form-integration` loads the `_shared/libraries/formspark/INDEX.md` rules when it detects a `https://submit-form.com/<id>` action.
- [ ] Live probe: one bounded test submission asserting `formspark-status: ok`, gated by a per-run blocking Y/N consent prompt immediately before sending (dev-cf-domain-purchase billable-boundary pattern); record consent decision and probe outcome in the validation report.
- [ ] Test-traffic labeling: field values and notification subject marked as framework validation test traffic (e.g. "TAMDOMA VALIDATION TEST — ignore"); document the accepted cost of one client-visible email and one quota submission per run.
- [ ] Verdict cap: probe not run or errored → at best WARN with explicit delivery-unverified marker; completed response proving `empty` → FAIL; never a clean PASS without delivery evidence.
- [ ] Derive all validation rules from the Workstream A library — single source, no restated normative rules.
- [ ] Update blueprint validation phases that consume `validation/form-integration` (advertising-landing-page invocation at line 135, contract citation at line 702) in the same change.

### Workstream C: Form-ID provenance

- [ ] Build-time wiring creates/updates `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` as part of form wiring, populating `source` and `source_ref`.
- [ ] Validation two-link check: rendered action-URL form ID must match a declared entry (FAIL on mismatch or undeclared ID); the declared entry's `source_ref` must trace to `/.spec/shared/business/integrations/form-access-key.txt` (FAIL on untraceable declaration); a Formspark-form-bearing project with no `forms.yaml` FAILs outright.

### Workstream D: Contract reconciliation and docs

- [ ] Rewrite `validation/form-integration` Return Values per the Decision's Fork 4 wording so every verdict is achievable from permitted evidence.
- [ ] Update `_shared/subroutines/README.md` rows for the changed/added subroutines.
- [ ] Add `validation/form-integration` (currently unindexed) and the new `forms/formspark` surface to `.claude/docs/reference-index.md`.
- [ ] Verify doc citations of `forms/formspark` (creating-components, input-manifests, blueprint-quickref, `_template`) now resolve to a real surface.

### Verification and regression

- [ ] Fixture: multipart JS wiring against a Formspark action → FAIL (static gate), browser and fallback modes alike.
- [ ] Fixture: rendered action ID undeclared in `forms.yaml` → FAIL; declaration with no traceable `source_ref` → FAIL; missing `forms.yaml` on a form-bearing project → FAIL.
- [ ] Fixture: healthy declared urlencoded static form → structure checks unchanged, PASS with consented `ok` probe, WARN (delivery-unverified) when probe declined — no false FAILs.
- [ ] Fallback mode (no browser automation) still returns a coherent verdict with honest evidence labeling, capped at WARN.

## Acceptance Criteria

- The `forms/formspark` subroutine exists at the canonical cited ID and encapsulates form-wiring for both static-POST and JS/AJAX modes; build-time skills invoke it rather than hand-writing Formspark submission code.
- All normative Formspark provider facts live exactly once, in `_shared/libraries/formspark/INDEX.md`, each pinned rule citing its <https://documentation.formspark.io/> section; the subroutine and validator cite the library without restating rules.
- A form whose JS submission path posts `multipart/form-data` to a Formspark action fails framework validation before deploy, in browser and fallback modes alike (static gate).
- A form whose action URL points at a Formspark form ID not declared in the project's `forms.yaml` fails validation; a declaration that cannot be traced to the operator intake artifact fails validation; a Formspark-form-bearing project with no `forms.yaml` fails validation.
- The live-delivery probe never fires without a per-run operator Y/N confirmation, and every probe submission is clearly labeled as framework validation test traffic in its field values and notification subject.
- A validation run without delivery evidence (probe declined, unavailable, or errored) reports at best WARN with an explicit delivery-unverified marker; a clean PASS requires an asserted `formspark-status: ok`; a completed provider response proving `empty` FAILs.
- `validation/form-integration`'s stated verdict semantics are achievable from the evidence its process is permitted to collect.
- `forms-config-v1` is registered at `_shared/schemas/forms-config.md` and the `forms.yaml` shape does not preclude non-Formspark providers.

## Constraints And Exclusions

- Excluded: the local remediation already applied in this repository (correcting form IDs and converting `fetch` submissions to urlencoded in the two client sites).
- Excluded: any sweep of already-deployed form-bearing projects (operator decision).
- Live-delivery probes must remain bounded and clearly labeled as test traffic; no CRM records, no email-delivery verification, consistent with the existing subroutine's non-destructive philosophy. One client-visible labeled notification email and one plan-quota submission per validation run is the accepted, documented cost (operator decision).
- Probe consent is per-run only: a Y/N prompt immediately before each test submission; no standing consent state (operator decision).
- Provider scope for the first pass is Formspark only; the contract shape must not preclude other providers but need not implement them.
- Generated state stays in workspace deliverables; the shared business-input tree remains operator-written only (`.claude/docs/llm-context.md:98-99`).

## Done Means

A validation PASS on a Formspark-backed lead form is backed by evidence that the provider records submissions and the form ID traces from operator intake through the declared config to the rendered action URL, and every Formspark form the framework builds is wired through one documented provider-contract surface whose rules live in exactly one place.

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
- `.claude/docs/llm-context.md`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`

## Doc/Code Tensions

- `creating-components.md:240`, `input-manifests.md:157`, `input-manifest.md:114`, `input-resolution.md:251-261`, `meta-create-blueprint/libraries/blueprint-quickref.md:79`, and `_template/SKILL.md:86` all cite `forms/formspark` as the canonical subroutine ID example, but no such subroutine exists in any `subroutines/` tree — confirmed by grep and partition listing during this import's grounding pass (diverged). This plan materializes the cited ID.
- `validation/form-integration.md` Return Values claim FAIL when "the action path is invalid" while its process permits only structure checks and a `HEAD`/`OPTIONS` reachability probe — confirmed against the live file (confirmed; the tension is the seed's core contract inconsistency, closed by the Fork 4 rewrite).
- `reference-index.md` does not index `validation/form-integration`; it is discoverable only through blueprint references and `browser-pack-candidates.md` (confirmed by grep).

## Addendum Log

- 2026-07-02: Issue imported from portable seed `issues/open/form-delivery-verification.md`; grounding anchors re-resolved against live surfaces; all seed-asserted contracts confirmed.
- 2026-07-02: Grill round 1 — operator settled probe depth (both, layered), provenance source (dedicated forms config file), fleet-audit exclusion, and delegated the surface-home fork to consultants.
- 2026-07-02: Grill round 2 — operator settled per-run consent prompt, WARN cap without delivery evidence, FAIL on undeclared/missing forms config, and labeled client-visible test traffic as accepted cost.
- 2026-07-02: Planning synthesis — both consultant positions plus two rebuttal rounds merged; Fork 1 resolved (subroutine + single-file provider library as sole rule home), Fork 3 detailed (workspace-deliverables `forms.yaml`, `forms-config-v1` schema, two-link intake-anchored provenance), Fork 4 finalized (Return Values rewrite). No fork left open; awaiting approval to advance.
