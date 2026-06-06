# Position

Codex supports the planning brief's locked direction: keep the digital PR angle library as provenance, then reconcile the merged angle phases directly into the existing `data-led-pr-campaign` runtime-pack prompt surfaces. The data-led PR campaign contract already names `filled-prompt.md`, `angle-options.md`, and `selected-angle.md` as runtime markdown artifacts for prompt preparation, candidate angles, and chosen-angle handoff, so those templates are the right implementation surface. `.claude/workspaces/seo/data-led-pr-campaign/README.md`

The implementation should not add a PR-domain authoring skill, a second master prompt, or a library injection path. The live blueprint uses `browser-core` for PR campaign phases and keeps PR-domain skill gaps explicit, while the framework skill registry discovers valid framework skills under `.claude/skills/**/SKILL.md`; `browser-core` lives at `.claude/browser-core/`, so registry-based library injection cannot target it as a normal framework skill. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/infrastructure/enforcement/normalize.ts`; `.claude/browser-core/SKILL.md`

The safest plan is a focused template reconciliation: make the runtime pack ask ChatGPT for the library's angle formulas, extraction steps, scoring gate, kill rules, and operator-facing pick menu. Keep the library as the auditable source of record, and record the mapping in `INDEX.md` so future leaf work can re-derive why each prompt instruction exists. `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

# Recommended Direction

Use Option Y exactly as scoped, with four implementation targets:

1. Update `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md` so `Anti-Index Steering` and `Dormant Overlay` carry the generation method: extraction Steps A-E, human-unit conversion, the formula menu's role, and the rule that the overlay is composed into ChatGPT's prompt rather than written back to the source prompt. The `prompt_snapshot` header should remain unchanged because the schema only governs the immutable source-prompt digest and shared runtime metadata. `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`

2. Update `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md` from three loose placeholders into a structured angle menu. It should require at least five angles, formula IDs, supporting data, journalist target, reader trigger, visual asset, caveat/risk, kill-rule result, weighted score, and a clear recommendation. This replaces the old 15-criterion source-prompt scorer with the library's weighted scorecard and 80+ lead-angle approval rule. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`

3. Update `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md` so the selected angle records the lead angle, best local/social/SEO/safest/provocative alternatives, rejected options, evidence requirements, and the explicit reason the selected angle survives the kill rules. The selected-angle artifact is the handoff into research build, so it should preserve the decision trail without turning into final copy. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

4. Update `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` after the prompt-surface edits to mark the merged 05s reconciliation complete and note any intentional overrides. The reference index already classifies `_shared/libraries/` as the home for reused reference libraries, so keeping provenance there matches the framework's existing shared-library placement. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

Do not change the blueprint phase list, runtime header schemas, open leaf plans, or `library-injection.ts`. Those would widen the issue beyond the already locked decision and create a second behavioral lane where the current contract only needs better prompt bodies.

# Risks

- The largest risk is preserving two scoring systems by accident. The old source prompt has a 15-criterion weighted score path; the template reconciliation should remove or supersede that in the runtime-pack angle-selection surface rather than adding a library scorecard beside it. `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- The second risk is schema churn. The runtime templates can express the method in markdown body sections without adding frontmatter fields, and `filled-prompt.schema.json` should remain valid if the header shape is unchanged. `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`
- The third risk is leaking client-specific examples into framework templates. The data-led PR campaign README treats templates as reusable skeletons and runtime artifacts as client-specific outputs, so implementation should keep examples generic or use placeholder tokens only inside template files. `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- The fourth risk is reintroducing `force_load` language in downstream plans or implementation notes. Library injection loads files relative to a registry skill path and only runs for registry-recognized framework skill invocations; this issue should keep the library as reference/provenance and put the method into prompt surfaces. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`; `.claude/hooks/infrastructure/enforcement/normalize.ts`

# Simpler Alternative

The simpler alternative is to update only `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` and leave the runtime-pack templates skeletal. That would preserve provenance but would not change the prompt surface that actually guides the angle-review flow, so it fails the operator's requested outcome.

Another alternative is to install a separate canonical master prompt. Codex rejects that because the existing contract references the operator-supplied master prompt by `prompt_snapshot` digest and keeps the framework-owned runtime pack as the adaptation layer. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`

# Checklist

- [ ] Preserve the existing issue scope: merged angle phases only, with open leaves owning their own research, QA, pitch, and deliverable phases.
- [ ] Edit only the 05s runtime-pack surfaces needed for the locked Option Y path: `filled-prompt.md`, `angle-options.md`, and `selected-angle.md`.
- [ ] In `filled-prompt.md`, make `Anti-Index Steering` and `Dormant Overlay` describe how the library's Steps A-E, human-unit conversion, and formula menu are composed into the ChatGPT prompt.
- [ ] In `angle-options.md`, require at least five candidate angles and include formula ID, supporting data, target journalists, reader trigger, visual asset, client expert lens, caveat, risk, score, and lead/no-lead rationale.
- [ ] In `angle-options.md`, replace the old 15-criterion scorer with the library scorecard and 80+ lead-angle approval gate.
- [ ] In `angle-options.md`, include kill-rule evaluation so weak, promotional, non-localizable, unverifiable, or high-risk angles are killed before selection.
- [ ] In `selected-angle.md`, record the selected lead plus rejected alternatives and explain why the chosen angle survives the kill rules.
- [ ] Keep all template examples generic and framework-safe; do not embed client facts.
- [ ] Leave `filled-prompt.schema.json` and `runtime-artifact-header.schema.json` unchanged unless implementation proves a header field is strictly required.
- [ ] Leave `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` unchanged unless implementation discovers a direct contradiction in the blueprint contract.
- [ ] Do not edit `library-injection.ts`, `normalize.ts`, or `skill-registry.ts`; the invalid injection premise is already resolved by prompt-surface reconciliation.
- [ ] Update `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` to mark merged 05s reconciliation complete and record any library-over-prompt overrides.
- [ ] Verify `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Verify no second scoring system or formula menu remains in the reconciled runtime-pack surfaces.
- [ ] Verify no `force_load` or runtime library-injection instruction is introduced for `browser-core`.
- [ ] Verify the edited templates still satisfy the reusable-template contract: placeholders are allowed in templates, but no final runtime or hard deliverable contract is weakened.

## Rebuttal Addendum

Claude's independent position agrees with the core path: Option Y, no runtime library injection, no installed master prompt, and no PR-domain authoring skill. Codex accepts Claude's useful tightening that the framework `angle-options.md` template does not currently contain the old 15-criterion scorer; it is a skeletal placeholder surface, while the contradictory scorer lives in the operator source prompt artifact. The implementation wording should therefore be "author the library scorecard and 80+ lead gate into the framework template, and do not echo the old 15-criterion prompt scale," not "delete an existing framework scorer from `angle-options.md`." `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

That correction does not weaken the issue's library-precedence decision. The runtime-pack README defines `angle-options.md` as the candidate-angle and selection-rationale artifact, and the library defines the scoring matrix, 80+ approval rule, operator pick menu, and kill rules that should steer that artifact. The implementation plan should preserve the result, not the earlier wording: the framework template must make the library method the active selection scaffold for future runs. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

Codex also accepts Claude's dormant-overlay caution. `filled-prompt.md` says the `Dormant Overlay` is dormant by default, attaches only on recorded evidence at leaf 05s, and is never written back to the source prompt, so implementation should not make every Phase 6 generation instruction depend only on that evidence-gated block. The synthesis should distinguish always-on angle-generation guidance from evidence-gated framing-diversity overlay guidance inside `filled-prompt.md`; the exact split can still stay inside the existing `Anti-Index Steering` and `Dormant Overlay` sections without schema changes. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`

The one point Codex would not soften is scope discipline. Claude's "additive, not corrective" phrase is accurate for the current framework template bodies, but it should not become permission to leave the operator prompt's older method semantically alive in the runtime handoff. The prompt snapshot remains immutable source material, yet the framework-owned adaptation surfaces should clearly instruct future operators that the library method supersedes conflicting older angle-scoring or formula guidance during angle review. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

Operator-requested rebuttal of rebuttal: Codex accepts Claude's second-pass correction on scoring precision. The target is not the numeric 1-5 scale itself: both the source prompt and the library use weighted 1-5 scoring. The target is the criteria set, the library's subtractive risk-control treatment, and the explicit 80+ lead-angle approval gate. The synthesis should therefore say "replace the prior 15-criterion criteria set with the library scorecard and 80+ gate; do not preserve the old Phase 7 criteria," not "remove the 1-5 scale." `issues/open/pr-blueprint-phasing/source-pr-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

Codex also accepts Claude's "additive in the file, superseding in runtime behavior" framing as the cleanest wording. Since `angle-options.md` is a blank template and the source prompt is referenced by immutable snapshot digest, implementation should add an explicit runtime instruction in `angle-options.md` that the library scorecard supersedes conflicting Phase 7 scoring criteria from the referenced master prompt during angle review. That preserves Option Y without pretending a framework scorer already exists to delete. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/workspaces/seo/data-led-pr-campaign/schemas/filled-prompt.schema.json`

On the dormant overlay, Claude's rebuttal sharpens rather than defeats Codex's position. Always-on generation guidance should live in `Anti-Index Steering` and/or `angle-options.md`; the `Dormant Overlay` should carry only evidence-gated framing-diversity material that honors its dormant-by-default contract. `INDEX.md` can be corrected during implementation to record that split instead of mapping all extraction Steps A-E only to the dormant overlay. `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/filled-prompt.md`; `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`

## Addendum Log

- 2026-06-06: Codex independent planning position written from the planning brief, configured framework grounding, and targeted runtime-pack/library surfaces.
- 2026-06-06: Codex rebuttal addendum accepted Claude's template-surface correction while preserving Option Y, library precedence, and schema-safe runtime-pack reconciliation.
- 2026-06-06: Operator-requested rebuttal-of-rebuttal added: accepted the scale-vs-criteria correction, kept runtime supersession explicit, and separated always-on generation guidance from the dormant overlay.
