# Position

The implementation should treat the synthesized planning brief as the real inherited contract, because `implementation/plan.md` is still a scaffold with every execution field pending. The first implementation-planning repair is therefore to migrate that planning decision into an execution-grade implementation brief before synthesis, not to let implement-issue run from the placeholder. `issues/open/form-delivery-verification/planning/plan.md`; `issues/open/form-delivery-verification/implementation/plan.md`

The lowest-risk implementation shape is a three-layer contract:

1. Provider facts live once in `_shared/libraries/formspark/INDEX.md`.
2. Wiring procedure lives in `_shared/subroutines/forms/formspark.md`.
3. Validation consumes the same provider fact source through `validation/form-integration`.

That split fits the host codebase better than embedding everything into the validator, because `_shared/subroutines/README.md` already treats shared subroutines as callable two-segment procedures while `_shared/libraries/` already contains single-purpose rule libraries with `INDEX.md` entrypoints. `.claude/skills/_shared/subroutines/README.md`; `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`

The implementation should not create a new framework subsystem for forms. It should add the missing `forms/` shared-subroutine partition, add one provider library, and then thread those existing concepts through the landing-page blueprint, dev-build-astro page assembly, and pre-deploy validation. The dispatcher contract already names `forms/formspark` as a normal two-segment subroutine example, and the current repo has no `_shared/subroutines/forms/` partition. `.claude/workflow/orchestrator/input-resolution.md`; `.claude/skills/_shared/subroutines/README.md`

# Recommended Direction

Implement in this order:

1. **Migrate the execution brief before implementation synthesis.**
   - Rewrite `implementation/plan.md` from the synthesized planning decision.
   - Preserve the inherited intent, operator decisions, non-goals, and exact verdict semantics.
   - Add `## Grounding Anchors` and `## Doc/Code Tensions` to the implementation brief, because the current implementation scaffold lacks both.

2. **Add the provider fact source first.**
   - Create `_shared/libraries/formspark/INDEX.md`.
   - Keep it as the only normative Formspark rule home.
   - Pin facts to the current official Formspark documentation during implementation, rather than copying unchecked provider claims from the issue text.
   - Include endpoint shape, allowed submission modes, JS/AJAX header and body requirements, static POST requirements, control fields, honeypot convention, and `formspark-status` response-header interpretation.

3. **Add the callable wiring surface second.**
   - Create `_shared/subroutines/forms/formspark.md`.
   - Keep the file procedural: inputs, static POST recipe, JS/AJAX recipe, emitted config recipe, and validation handoff notes.
   - Cite `_shared/libraries/formspark/INDEX.md` instead of restating provider rules.
   - Register `forms/formspark` in `_shared/subroutines/README.md`.

4. **Add the provider-neutral forms declaration.**
   - Create `_shared/schemas/forms-config.md` for `forms-config-v1`.
   - Use `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` for generated declarations, because framework docs distinguish operator/shared inputs from workspace deliverables. `.claude/docs/llm-context.md`
   - Require `provider`, `form_id`, `name`, `owner`, `action`, `mode`, `source`, and `source_ref`.
   - Make `source_ref` point back to operator intake such as `/.spec/shared/business/integrations/form-access-key.txt`, which the landing blueprint already requires before build phases. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

5. **Wire dev-build-astro at the page-assembly boundary.**
   - Page assembly is the least surprising insertion point, because the landing blueprint's form input exists before development and dev-build-astro already uses page assembly for interactive form behavior. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
   - The implementation plan should require the implementer to inspect the actual page-assembly emitted form code before editing, because the current framework has no dedicated form-wiring subroutine to reuse. `.claude/skills/dev-build-astro/subroutines/`

6. **Extend validation last, after the rule source exists.**
   - Update `validation/form-integration` to detect Formspark actions.
   - Add the always-on static gate for raw `FormData` posted to Formspark.
   - Add the two-link provenance check: rendered action URL to `forms.yaml`, then `forms.yaml.source_ref` to operator intake.
   - Add the per-run consent-gated live probe and rewrite Return Values so PASS requires recorded delivery evidence, WARN marks delivery-unverified, FAIL covers static/provenance failures and `formspark-status: empty`, and SKIP remains no form. The current validator cannot support that promise because it explicitly performs no live submission and only probes reachability. `.claude/skills/_shared/subroutines/validation/form-integration.md`

7. **Update the blueprint and lookup surfaces in the same change.**
   - Keep the existing `pre-deploy-validation` phase and `validation/form-integration` subroutine, but update its contract language so deployment readiness now depends on the stronger form verdict. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
   - Add the new provider surfaces and the formerly unindexed validator to `.claude/docs/reference-index.md`, because the index currently routes issue work through framework lookup surfaces. `.claude/docs/reference-index.md`
   - Resolve existing docs that cite `forms/formspark` so they now point to a real surface rather than an example-only path. `.claude/docs/creating-components.md`; `.claude/docs/input-manifests.md`; `.claude/workflow/orchestrator/input-manifest.md`; `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`

# Risks

- **Implementation-plan drift:** The lifecycle is already `I-draft`, but the implementation brief is still a placeholder. If synthesis proceeds without migrating it, the eventual implementer can run from the wrong contract. `issues/open/form-delivery-verification/implementation/plan.md`
- **Rule duplication:** If Formspark facts are copied into the library, subroutine, validator, and blueprint, the next provider correction will drift. The implementation should enforce one normative rule home and cite it everywhere else.
- **Static detection false positives:** A broad search for `FormData` could catch unrelated auth, analytics, or internal forms. Scope the failure to code paths posting to a Formspark action.
- **Self-certifying config:** A generated `forms.yaml` alone does not prove the ID is correct. The validator must require the upstream `source_ref` chain back to operator intake.
- **Consent boundary confusion:** The live probe changes the validator from strictly non-destructive to bounded test traffic. The consent prompt and report fields must be explicit so a declined probe caps at WARN rather than accidentally passing.
- **Blueprint-wide blast radius:** The landing blueprint treats `validation/form-integration` as a pre-deploy gate. A stricter validator may block existing workflows, which is intended for Formspark failures but should not regress no-form or non-Formspark surfaces. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Simpler Alternative

The simplest acceptable version is narrower than the full plan but must still close both shipped failure modes:

- Add `_shared/libraries/formspark/INDEX.md`.
- Add `_shared/subroutines/forms/formspark.md`.
- Add `forms-config-v1` and generated `forms.yaml`.
- Extend `validation/form-integration` with the raw-`FormData` static gate, the forms-config provenance gate, and the consented `formspark-status` probe.

Do not split this into a docs-only first pass. A docs-only pass would materialize the missing `forms/formspark` surface but still let validation PASS on exactly the silent-delivery failures this issue exists to stop.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning brief before implementation synthesis.
- [ ] Verify current official Formspark documentation and pin every provider fact in `_shared/libraries/formspark/INDEX.md`.
- [ ] Create `_shared/subroutines/forms/formspark.md` with wiring procedures for static POST and JS/AJAX.
- [ ] Register the new `forms/` partition and subroutine in `_shared/subroutines/README.md`.
- [ ] Create `_shared/schemas/forms-config.md` for `forms-config-v1`.
- [ ] Define the generated declaration path as `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`.
- [ ] Update dev-build-astro page assembly or the smallest adjacent surface that actually emits Formspark form markup/script.
- [ ] Update `validation/form-integration` with Formspark detection, raw-`FormData` static failure, forms-config provenance failure, consented live probe, and reconciled Return Values.
- [ ] Update advertising landing-page validation contract references without changing unrelated blueprint phases.
- [ ] Update `.claude/docs/reference-index.md` and existing docs that cite `forms/formspark`.
- [ ] Add fixtures for raw `FormData` failure, undeclared ID failure, untraceable `source_ref` failure, missing config failure, consent-declined WARN, provider `empty` FAIL, provider `ok` PASS, fallback-mode WARN cap, and no-form SKIP.
- [ ] Run the focused fixture checks plus the repo's framework verification command named by the implementation plan.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in one important way: `forms.yaml` must not be written directly from parallel page-assembly batches. `dev-build-astro` explicitly runs page assembly as bounded parallel work and then a single `finalize/page-assembly-finalize` pass for shared outputs, so the synthesized implementation plan should adopt Claude's split-write rule: per-page Formspark wiring happens during page assembly, while the project-level `forms.yaml` merge happens in the finalize pass. `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`

I also accept Claude's insertion-point call. The live page-assembly procedure names Svelte island wiring for "form validation" as the only existing form-adjacent step, and there is no current `_shared/subroutines/forms/` partition or dedicated dev-build-astro form-wiring subroutine to reuse. That makes `phases/page-assembly.md` step 6 the right place to invoke `forms/formspark`, with finalize owning the emitted declaration file. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/skills/_shared/subroutines/README.md`

The one place I would narrow Claude's recommendation is the probe mode. Claude is right that the delivery probe should be a direct HTTP POST rather than a browser-driven redirect flow; response-header evidence is cleaner that way. But because a direct POST does not depend on browser automation, the implementation plan should not make the probe browser-mode-only. It can still be consent-gated and run as a delivery diagnostic in fallback mode, while the verdict remains capped at WARN because client-side behavior was not verified. That preserves the planning decision that fallback mode cannot produce a clean PASS, without discarding useful provider evidence. `issues/open/form-delivery-verification/planning/plan.md`; `.claude/skills/_shared/subroutines/validation/form-integration.md`

Claude's intake-artifact concern is valid, but the fix should be a contract decision rather than an ad hoc dependence on one local sample. The landing blueprint currently requires `/.spec/shared/business/integrations/form-access-key.txt` to exist and mentions `FORM_ACCESS_KEY`, but it does not define that file's parseable contents. If implementation wants "the ID is recoverable from intake," it must define that required shape in `forms/formspark`, `forms-config-v1`, and the landing blueprint. Otherwise the enforceable rule should be the weaker but still useful one from planning: the rendered ID matches `forms.yaml`, and `forms.yaml.source_ref` resolves to the required intake artifact. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/_shared/schemas/media-manifest.md`

Finally, I would tune Claude's verification lane. `bun run hooks:verify` is real, but this issue touches docs, shared subroutines, schemas, dev-build-astro, and blueprint/reference-index surfaces, so the synthesized plan should keep focused fixture checks and then run the broader `bun run framework:verify` when feasible. `package.json`

## Addendum Log

- 2026-07-02: Scaffold created at issue import.
- 2026-07-02: Codex wrote the initial independent implementation position from the synthesized planning brief and live grounding surfaces; noted that `implementation/plan.md` still needs migration from placeholder to execution brief.
- 2026-07-02: Codex wrote the implementation rebuttal addendum, accepting Claude's single-writer finalize constraint and narrowing the probe-mode and intake-shape recommendations.
