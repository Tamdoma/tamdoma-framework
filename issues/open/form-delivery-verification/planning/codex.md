# Position

The planning brief should resolve the provider-surface fork by creating the missing shared subroutine `/.claude/skills/_shared/subroutines/forms/formspark.md`, backed by a small shared reference library at `/.claude/skills/_shared/libraries/formspark/`. The subroutine is the right executable home because the framework already models exact targets as two-segment `partition/name` dispatcher IDs, existing docs already use `forms/formspark` as that example, and shared subroutines are the documented home once a pattern needs reuse across skills. `/.claude/docs/creating-components.md`; `/.claude/workflow/orchestrator/input-resolution.md`; `/.claude/skills/_shared/subroutines/README.md`

A library-only solution would preserve reference text but would not give build phases an invokable Formspark target. A skill-local `dev-build-astro/subroutines/forms/formspark.md` would fit the dispatcher path for one producer but would leave validation and future form-producing skills either duplicating the provider rules or reaching into a development skill's private surface. The existing framework split is cleaner: shared subroutine for the provider process, shared library for the provider facts, and `validation/form-integration` as the validator that consumes those facts. `/.claude/skills/_shared/subroutines/README.md`; `/.claude/docs/browser-pack-candidates.md`

The provider contract should also own a dedicated per-project forms config at `/.spec/workspaces/[workspace]/deliverables/development/forms/formspark.yaml`. That location keeps the file in workspace deliverables, ties it to build output rather than global business intake, and gives pre-deploy validation a stable artifact to compare against rendered action URLs. The repo's landing-page blueprint already routes form access through shared business inputs and development output through workspace deliverables, so this config belongs with the generated implementation evidence, not as another hand-written input. `/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `/.claude/docs/llm-context.md`

# Recommended Direction

1. Add `/.claude/skills/_shared/subroutines/forms/formspark.md` as the canonical Formspark provider-contract surface.
   - Purpose: produce and verify Formspark wiring rules for static HTML POST and JS/AJAX modes.
   - Inputs: form identity, project/workspace identity, submission mode, fields, redirect behavior, spam-protection controls, and output config path.
   - Outputs: wiring guidance/contract, the generated or updated `formspark.yaml`, and validation facts that `validation/form-integration` can consume.
   - Required rule: JS/AJAX Formspark submissions use JSON with `Content-Type: application/json`, `Accept: application/json`, and `JSON.stringify`; raw `FormData` to a Formspark action is forbidden.

2. Add `/.claude/skills/_shared/libraries/formspark/` for official-doc-derived facts.
   - Include an `INDEX.md` or equivalent short reference file with pinned rules for endpoint shape, static form requirements, AJAX headers/body shape, `_redirect`, `_append`, `_email.*`, honeypot fields, and `formspark-status` interpretation.
   - Cite the official Formspark documentation beside each rule during implementation so future maintainers can tell provider facts apart from framework policy.
   - Keep the library factual; keep workflow decisions in the `forms/formspark` subroutine and validator.

3. Define `/.spec/workspaces/[workspace]/deliverables/development/forms/formspark.yaml` as the project-owned Formspark ID declaration.
   - Suggested schema:
     ```yaml
     provider: formspark
     forms:
       - id: "<formspark-form-id>"
         name: "<stable local form name>"
         owner: "<project or property identifier>"
         action: "https://submit-form.com/<formspark-form-id>"
         mode: "static-post" # or "ajax-json"
         source: "<file or component that emitted the form>"
     ```
   - Validation should compare every rendered `https://submit-form.com/<id>` action to this file.
   - Missing file, undeclared ID, mismatched action URL, or duplicate ambiguous declarations should FAIL.

4. Update `validation/form-integration` rather than replacing it with a browser pack.
   - It is already the shared pre-deploy form validator and the browser-pack candidate note correctly says its fallback path is load-bearing. `/.claude/docs/browser-pack-candidates.md`
   - Add a Formspark branch that loads the shared Formspark contract when it detects a Formspark action.
   - Keep the existing structure and client-side validation checks.
   - Add the always-on static gate for raw `FormData` against Formspark actions.
   - Add the consent-gated live probe that sends one labeled test submission and requires `formspark-status: ok` for delivery evidence.
   - Cap the verdict at WARN when the probe is not run or cannot establish delivery, and preserve FAIL for static wiring and provenance violations.

5. Update the existing docs and registry surfaces only where they currently point at the missing contract.
   - Add the new shared subroutine to `/.claude/skills/_shared/subroutines/README.md`.
   - Add `forms/formspark` and `validation/form-integration` to `/.claude/docs/reference-index.md`.
   - Leave generic examples alone except where they can now link to the real shared surface.

# Risks

- The biggest planning risk is making `forms/formspark` only a prose reference. The failure being fixed is operational: validation passed while leads were not delivered. The new surface has to produce artifacts and validation facts, not just explain Formspark.
- The second risk is pushing provider facts straight into `validation/form-integration`. That would fix the immediate validator blind spot but leave build-time wiring free to drift again.
- The live probe changes the current "no live submissions" boundary. The plan's per-run consent, one-submission limit, clear test labels, and WARN cap are enough to make that boundary explicit without turning validation into CRM or email verification.
- The config file can become false comfort if it records only an ID. It needs enough local context to make wrong-but-live IDs visible: name, owner/project, action URL, mode, and source file/component.
- Official Formspark behavior is external. Implementation should cite the current official docs in the shared library and treat undocumented behavior, including response headers, as provider contract evidence that must be verified in the probe path rather than assumed everywhere.

# Simpler Alternative

The smaller change is to update only `validation/form-integration`: detect Formspark actions, fail raw `FormData`, ask for consent before one live probe, and add a `.spec` forms config check.

That is acceptable only as a short-lived patch. It does not satisfy the issue's "single owned provider-contract surface" requirement because build-time code would still be authored from scattered knowledge. The lowest net-complexity durable fix is the shared subroutine plus tiny shared reference library, with validation consuming the same contract.

# Checklist

- [ ] Create `/.claude/skills/_shared/subroutines/forms/formspark.md` with a narrow provider-contract purpose, inputs, outputs, static-POST rules, JS/AJAX JSON rules, reserved control-field rules, and form-config ownership.
- [ ] Create `/.claude/skills/_shared/libraries/formspark/` with official-doc-derived facts and citations for endpoint shape, AJAX headers/body, redirection controls, notification controls, spam controls, and response-status interpretation.
- [ ] Define and document `/.spec/workspaces/[workspace]/deliverables/development/forms/formspark.yaml` with `provider`, `forms[].id`, `forms[].name`, `forms[].owner`, `forms[].action`, `forms[].mode`, and `forms[].source`.
- [ ] Update the build path that emits Formspark-backed forms so it invokes or follows `forms/formspark` and writes `formspark.yaml` as part of form wiring.
- [ ] Extend `validation/form-integration` to load the Formspark contract for `https://submit-form.com/<id>` actions.
- [ ] Add a static validation fixture where JS submits raw `FormData` to Formspark and the validator FAILs before deploy.
- [ ] Add a provenance fixture where the rendered action ID is missing from `formspark.yaml` and the validator FAILs.
- [ ] Add or update a healthy fixture where a declared static POST form keeps passing structure checks and is not falsely failed by the new Formspark branch.
- [ ] Add the consent-gated probe behavior with one labeled submission, `formspark-status: ok` assertion, explicit delivery-unverified WARN cap when the probe is skipped or unavailable, and no clean PASS without delivery evidence.
- [ ] Update `/.claude/skills/_shared/subroutines/README.md`, `/.claude/docs/reference-index.md`, and the existing docs/templates that cite `forms/formspark` so the references resolve to a real surface.
- [ ] Reword `validation/form-integration` Return Values so PASS, WARN, FAIL, and SKIP match the evidence the subroutine can actually collect.

## Rebuttal Addendum

Claude gets the highest-impact decision right: the missing `forms/formspark` surface should be materialized as `/.claude/skills/_shared/subroutines/forms/formspark.md`, not as a skill-local build helper or a library-only reference. The dispatch contract already models selected subroutines as two-segment IDs and loads them from `subroutines/<partition>/<name>.md`, and the shared-subroutines README is the existing registration surface for procedures used by multiple skills. `/.claude/workflow/orchestrator/input-resolution.md`; `/.claude/skills/_shared/subroutines/README.md`

I would not adopt Claude's inline-only provider-facts shape. The issue asks for official-doc-derived kit/reference material, and the existing shared-library contract pattern already keeps rule indexes, provenance, severity, and source facts in `INDEX.md` plus subordinate rule/reference files rather than embedding all facts inside an invocable procedure. `/.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `/.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`

Claude is right that a split can drift if the subroutine re-states the library's rules. The smaller durable fix is to make the shared library the provider-fact source and make both `forms/formspark` and `validation/form-integration` consume or cite that library without duplicating its normative rules. That preserves one source of truth while keeping the subroutine readable as a procedure and the library readable as the vendor contract. `/.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`; `/.claude/skills/_shared/subroutines/validation/form-integration.md`

I also disagree with storing the dedicated form-ID declaration at `/.spec/shared/business/integrations/forms.yaml`. Claude's argument correctly notes that the landing-page blueprint already has `/.spec/shared/business/integrations/form-access-key.txt`, but that file is a required operator/business input, while the new config is supposed to be created or updated by build-time wiring and then compared against rendered action URLs by validation. The framework docs distinguish shared business memory from workspace-specific outputs, and the advertising landing-page blueprint already creates downstream workspace deliverable anchors for development and testing. `/.claude/docs/llm-context.md`; `/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

For that reason, I still prefer `/.spec/workspaces/[workspace]/deliverables/development/forms/formspark.yaml` as the generated declaration. It makes the artifact provenance match the issue's requirement: build writes the declaration, validation reads the built declaration, and the shared business integration file remains the human-provided access/source material rather than a generated validation ledger. `/.claude/docs/llm-context.md`; `/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

Claude's schema suggestion is useful with one boundary adjustment: if implementation adds a schema, it should follow the existing shared schema home under `/.claude/skills/_shared/schemas/`, where `media-manifest-v1` and `team-data-v1` live, rather than the root framework config schemas under `/.claude/schemas/`. `/.claude/skills/_shared/subroutines/README.md`

I would largely adopt Claude's Return Values wording for `validation/form-integration`: PASS requires structure, healthy client behavior, declared form ID, and positive delivery evidence; WARN covers delivery-unverified cases; FAIL covers structural, static-gate, provenance, and explicit provider-empty failures; SKIP remains no form. The one synthesis detail to keep sharp is that an errored or unavailable probe should WARN, while a completed Formspark response that proves `empty` should FAIL, because only the latter is direct provider evidence of silent delivery loss. `/.claude/skills/_shared/subroutines/validation/form-integration.md`; `/.claude/docs/browser-pack-candidates.md`

Claude's consent-gate mapping to the domain-purchase approval precedent is directionally sound: the probe is not billable like a registration, but it is a live external mutation, so the validation path should block immediately before the single labeled submission unless the operator approves that run. `/.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`

My synthesis recommendation is therefore: adopt Claude's shared-subroutine home, adopt Claude's verdict vocabulary with the probe-error/empty distinction above, keep Codex's separate shared provider library, and keep the form-ID declaration as a workspace development deliverable rather than shared business input.

Operator-requested second-round note: Claude's rebuttal correctly identifies the self-certification risk in a generated declaration that is merely copied from the same rendered action URL validation later checks. That is a real planning hazard. I would solve it by adding source provenance to the generated workspace declaration, not by moving the generated declaration into `/.spec/shared/business/integrations/`, because the framework vocabulary distinguishes shared business inputs from workspace-specific outputs and the landing-page blueprint already creates development and testing deliverable anchors for generated phase evidence. `/.claude/docs/llm-context.md`; `/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

The sharper shape is: operator intake remains the upstream source at `/.spec/shared/business/integrations/form-access-key.txt`; `forms/formspark` resolves that input during build wiring; the generated per-project declaration lives under workspace development deliverables; and validation compares the rendered action URL to the declaration and the declaration back to the named upstream source. That makes the wrong-ID path fail when the rendered action has no matching declared ID, when the generated declaration lacks a source reference, or when the source reference cannot be traced to the intake artifact. The current input-resolution contract already treats shared business paths and deliverable paths differently, so making this a two-link check fits the framework better than writing generated validation state into the business-input tree. `/.claude/workflow/orchestrator/input-resolution.md`; `/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

I accept Claude's provider-neutral filename/schema point. The deliverable should be `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, not a provider-specific `formspark.yaml`, with each entry carrying `provider: formspark`, `form_id`, `name`, `owner`, `action`, `mode`, `source`, and `source_ref` to the operator intake artifact. That keeps v1 Formspark-only behavior while avoiding a schema shape that forces one config file per provider later. The schema contract should still live under `/.claude/skills/_shared/schemas/forms-config.md`, where the shared subroutine README says handoff artifact schemas such as `media-manifest-v1` and `team-data-v1` live. `/.claude/skills/_shared/subroutines/README.md`

I still would not collapse the Formspark facts into the subroutine file. Claude is right that duplicated rule text would create drift, so the implementation checklist should say "rules live once in `/.claude/skills/_shared/libraries/formspark/INDEX.md`; `forms/formspark` and `validation/form-integration` cite that library and do not restate normative rules." The existing library indexes are not only large-contract examples; they demonstrate the pattern of a resolver/rule index carrying source, rule IDs, severity, and files. Formspark's contract is small today, but it is external provider material with official-doc citations and response-header semantics, so giving it a tiny reference library is still the cleaner single source of truth. `/.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `/.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`; `/.claude/skills/_shared/subroutines/validation/form-integration.md`

With that refinement, the remaining synthesis choice is no longer "operator input versus generated deliverable." It is a two-artifact provenance chain: source input in shared business, generated resolved declaration in workspace development deliverables, validation requiring both links to agree. That preserves Claude's strongest wrong-ID objection while keeping generated state in the framework zone designed for generated project evidence.

## Addendum Log

- 2026-07-02: Scaffold created at issue import.
- 2026-07-02: Codex independent planning position written from the planning brief and grounded framework surfaces.
- 2026-07-02: Codex rebuttal addendum written against Claude's independent planning position.
- 2026-07-02: Codex second-round rebuttal note written after operator explicitly requested rebuttal-of-rebuttal.
