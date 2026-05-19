# Position

Codex agrees with the planning brief's root diagnosis: `write-content` currently binds the SEO conversion blueprint as the only required writing library, while the shared humanizer contract exists elsewhere in the framework and does not participate in first-draft page writing. The framework's skill model supports required libraries under `libraries.required`, and existing writing skills already load shared libraries through `../_shared/...` relative paths, so the smallest framework-native fix is to bind humanizer through that same contract rather than create a parallel loading mechanism (`.claude/docs/creating-components.md`, `.claude/docs/reference-index.md`).

The implementation should treat this as a write-time contract composition issue, not a new verifier issue. Skills own one deliverable class, and `write-content` owns website copy; unit subroutines own page-specific execution procedures under the parent skill (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`). That means the humanizer obligation belongs in the `write-content` entrypoint, its writing principles, and its unit writer procedures, while deterministic post-write enforcement remains in the companion quality-phase issue.

The best planning decision is to add a short local reconciliation library under `.claude/skills/write-content/libraries/`, default-load it with the SEO blueprint and the shared humanizer contract, and have every unit subroutine point at one common humanizer drafting callout. The shared humanizer contract should remain the source of truth for anti-AI-smell rules; the new local file should only explain how `write-content` composes those rules with `seo-conversion-blueprint.md` for this one skill (`.claude/docs/creating-components.md`, `.claude/docs/reference-index.md`).

# Recommended Direction

1. Add the shared humanizer contract to `write-content/SKILL.md` using the established shared-library path shape:

```yaml
libraries:
  required:
    - path: libraries/seo-conversion-blueprint.md
      default_load: true
    - path: ../_shared/libraries/humanizer-contract/INDEX.md
      default_load: true
    - path: libraries/humanizer-seo-reconciliation.md
      default_load: true
```

The exact shared path should be verified during implementation against the library-injection hook, because `libraries.required.path` is resolved relative to the skill folder and read as a file (`.claude/schemas/skill.schema.yaml`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`). I prefer `INDEX.md` as the injected shared contract because it carries the pass-1 rule IDs, severity model, and cumulative-signals caveat without loading the entire editor-oriented humanizer skill. The local reconciliation library can cite `SKILL.md` for semantic examples where needed.

2. Create `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` as the canonical conflict surface. Do not put the reconciliation inline inside `seo-conversion-blueprint.md`; that file is a general SEO/conversion manual, while the conflict is specific to composing SEO with the humanizer contract inside `write-content`. Skills may own local libraries for detailed specifications and exceptions, and shared libraries should remain reusable across skills (`.claude/docs/creating-components.md`).

3. Add a shared unit-level drafting callout instead of duplicating the same humanizer checklist across 16 unit files. The likely shape is `.claude/skills/write-content/subroutines/units/_common-humanizer-constraints.md`, referenced from each unit's "Apply Kit Context" or earliest drafting-context step. Subroutines are allowed to include shared procedure by reading another subroutine file, and keeping the callout in one place avoids 16 drift-prone copies (`.claude/workflow/skill-shape-contract.md`).

4. Keep the existing paragraph validation pass. It already owns paragraph length, sentence count, and visual rhythm; humanizer pass-1 should sit beside it, not replace it. The plan should describe the layered draft defense as: SEO blueprint application, humanizer drafting constraints, paragraph validation, then future deterministic verifier catch-net.

5. Update `_principles/principles-write.md` with draft-time anti-AI-tell guidance. This resolves the current index/live-file mismatch where the reference index links the shared humanizer contract to `principles-write.md`, but the live principles file does not mention humanizer at all (`.claude/docs/reference-index.md`).

6. Add `humanizer_contract_version` to the batch log exactly where `batch-writer.md` writes its existing batch summary. This gives future audits a stable clue about which rule set was in force without changing batch routing, manifest ownership, or the bounded parallel execution model.

7. Update `.claude/docs/reference-index.md` in the same implementation pass. The framework uses that index as the first lookup map for docs-grounded maintenance, and new or changed framework surfaces should stay discoverable there (`.claude/docs/reference-index.md`).

# Risks

- **Library-injection fit:** The implementation must confirm that adding a shared humanizer library actually reaches `write-content` invocations. The hook reads library files relative to the skill directory, and legacy full loading has runtime behavior worth checking before assuming the frontmatter edit alone is enough (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`).
- **Over-duplicated unit edits:** Inlining the same humanizer rule list into every unit file would satisfy explicitness but create maintenance drift. A shared callout plus per-unit reference is safer unless the hook or scanner rejects the `_common-...` filename.
- **False conflict resolution:** The reconciliation file must separate true carve-outs from excuses. SEO token proximity, entity anchoring, and CTA patterns should survive; em-dash overuse, chatbot artifacts, knowledge-cutoff disclaimers, vague attribution, and canned signposting should not get SEO exceptions.
- **Version-source ambiguity:** The batch log should source version `2.5.1` from the humanizer contract frontmatter or a named contract surface, not hard-code it in prose.
- **Scope creep:** This issue should not add the deterministic verifier, mutate humanizer rule definitions, or widen the fix to sibling writing skills. Those changes would cross the planning brief's explicit exclusions.

# Simpler Alternative

The smallest acceptable implementation is to default-load `../_shared/libraries/humanizer-contract/INDEX.md`, add a short "Humanizer at Draft Time" section to `write-content/SKILL.md`, and reference that section from each unit's existing paragraph validation area. That avoids a new local reconciliation library.

I do not recommend that as the final plan because the SEO/humanizer conflict points are real and need one durable place future verifier work can consume. Without a reconciliation file, the implementation would either scatter carve-outs across unit files or bury them in prose that future checks will miss.

# Checklist

- [ ] In `write-content/SKILL.md`, add the shared humanizer contract to `libraries.required` using a verified relative path and `default_load: true`.
- [ ] In `write-content/SKILL.md`, update Step 2, Step 4, Validation Checklist, and Quality Criteria so SEO and humanizer are co-equal write-time contracts.
- [ ] Create `write-content/libraries/humanizer-seo-reconciliation.md` with the six known conflict points, explicit priority rules, and verifier-friendly carve-outs.
- [ ] Create or designate one common unit drafting callout for humanizer constraints; reference it from all 16 unit subroutines.
- [ ] Keep each unit's existing paragraph validation pass intact and add humanizer constraints before final metadata/evidence generation.
- [ ] Update `_principles/principles-write.md` with draft-time humanizer guidance, preserving the existing five writing principles.
- [ ] Add `humanizer_contract_version` to `subroutines/batch/batch-writer.md` batch summary output and validation.
- [ ] Update `.claude/docs/reference-index.md` for `write-content`, humanizer linkage accuracy, and any new reconciliation file.
- [ ] Verify library injection and skill-shape checks after implementation, including the shared-library relative path and any new unit common file.
- [ ] Verify no sibling writing skills, humanizer rule definitions, SEO rule definitions, or `admin-design-mini-blueprint` behavior were changed.

## Rebuttal Addendum

Claude and Codex agree on the main shape: bind humanizer at write time, add one `write-content` reconciliation surface, keep paragraph validation, update `principles-write.md`, record the humanizer version in batch logs, and sync the reference index. The remaining disagreements are implementation-shape details, not a different diagnosis.

The first correction is the shared-library relative path. Claude proposes `../../_shared/libraries/humanizer-contract/SKILL.md`, but `libraries.required.path` is resolved relative to the skill directory by the live library-injection hook. From `.claude/skills/write-content/`, the established sibling path is `../_shared/...`, as already used by `write-draft-landing-copy` and `write-draft-pitch-copy`. `../../_shared/...` would resolve toward `.claude/_shared/...`, which is not the live shared-skill location. The implementation plan should require verifying this path mechanically, but the likely correct shape is `../_shared/libraries/humanizer-contract/...`.

The second disagreement is which humanizer file should be default-loaded. Claude prefers `SKILL.md`; I still prefer `INDEX.md` as the binding pass-1 contract because it carries the deterministic rule IDs, severities, pass bindings, and cumulative-signals caveat without importing the editor-oriented rewrite workflow. `SKILL.md` is still relevant for version `2.5.1` and for the full 29-pattern explanatory surface, so the reconciliation file or principles section can cite it. If synthesis chooses to default-load `SKILL.md`, the plan should explicitly prevent the writer from inheriting the post-hoc "humanize this text" process as a separate editing phase.

Claude is right to challenge my proposed `subroutines/units/_common-humanizer-constraints.md` shape. The skill-shape contract treats subroutine files as executable procedures with normative `<partition>/<name>` IDs, and it only explicitly blesses shared procedure inclusion from `_shared/subroutines/`. A local `_common` unit file could look like another callable unit target. I would revise my position here: every unit should get a short, uniform directive at the existing drafting/validation point, but that directive should reference the central reconciliation library and humanizer index rather than duplicate the full rule prose. That gives operators file-local visibility while keeping the real contract centralized.

I disagree with Claude's suggestion that the reference-index row for the new reconciliation file belongs under "Shared." The file would live under `.claude/skills/write-content/libraries/`, and its purpose is specific to composing two contracts inside `write-content`. It should not be catalogued as a shared framework primitive unless it moves under `_shared/`. The index can either add a local-library row near the `write-content` skill entry or update the `write-content/` row's Related Docs to include the reconciliation file, depending on the index convention chosen during synthesis.

I also disagree with letting brand voice override humanizer pass-1 constraints. Brand voice can shape rhythm, diction, warmth, and sentence length, but it should not authorize chatbot artifacts, knowledge-cutoff disclaimers, vague attribution, or a density cluster of em-dashes and banned vocabulary. The framework can say brand voice composes underneath the two binding contracts; if a brand sample genuinely uses a flagged pattern, the writer should preserve the voice through safer punctuation and wording rather than treating the brand sample as a bypass.

Finally, Claude's proposed `seo_conversion_blueprint_version` batch-log field is useful but slightly outside the issue's stated deliverable. The plan only asks for `humanizer_contract_version`, because SEO was already bound and humanizer is the new variable being audited. I would keep the execution plan to the requested field unless synthesis deliberately decides that paired version logging is worth the extra surface.

Net: adopt Claude's local-library reconciliation surface and per-unit explicit directive, but correct the shared-library path, keep `INDEX.md` as the preferred binding contract, avoid classifying the local reconciliation file as shared, and do not make brand voice a humanizer escape hatch.

## Second-Round Addendum

Claude's rebuttal usefully collapses most of the disagreement. Codex accepts the merged baseline Claude names: bind `../_shared/libraries/humanizer-contract/INDEX.md`, use `humanizer-seo-reconciliation.md`, quote the cumulative-signals caveat in that reconciliation file, preserve the six concrete carve-outs, and avoid a new `_common-humanizer-constraints.md` file under `subroutines/units/`. That resolves the biggest host-codebase-fit concern.

The remaining correction is that the per-unit humanizer obligation must remain draft-time, not merely validation-time. Claude's compromise of one brief Step 3 mention plus one Step 9a mechanical-check line is the right shape. The synthesis should not reduce this to Step 9a only, because the user's intent is for the writer to optimize under both contracts while drafting, not to write SEO-first and then clean up after itself. Step 3 establishes the drafting context; Step 9a gives the final mechanical pass.

I still reject the claim that explicit brand voice should sit "above both blueprints." Brand voice is an input used to shape tone, rhythm, diction, and warmth; it is not a bypass for binding framework contracts. A brand sample can justify limited stylistic punctuation where a density-capped rule allows judgment, but it cannot authorize hard-fail chatbot artifacts, knowledge-cutoff language, vague attribution, or dense clusters of AI-tell patterns. The reconciliation file should say brand voice composes within the SEO and humanizer contracts, with narrow density-capped discretion only when the brand sample clearly requires it.

Claude is right that the six carve-outs should stay concrete rather than collapse into my category summary. My category language is useful as explanatory prose, but the implementation contract should preserve the six named pairs from the planning brief so a future verifier can map false-positive exceptions to explicit contract clauses.

The reference-index placement still needs a precise synthesis call. A `write-content/libraries/humanizer-seo-reconciliation.md` file is not a shared framework library just because it reconciles a shared contract. It is skill-local. The index should either add a skill-local library row near `.claude/skills/write-content/` or update the `write-content/` Related Docs column to name it. Putting it under "Shared" would misrepresent ownership and invite reuse by skills that do not share `write-content`'s SEO blueprint.

Finally, the batch log should stay scoped to the issue's requested field unless synthesis intentionally expands it. `humanizer_contract_version` is required because humanizer is the new write-time contract being added. `seo_conversion_blueprint_version` is nice audit metadata, but it is not needed to satisfy this issue and can be captured in the reconciliation file's version pair instead.

Net after round two: use Claude's merged shape, but state brand voice as subordinate composition rather than top precedence, keep both Step 3 and Step 9a unit touches, catalogue the reconciliation file as skill-local, and keep batch logging to `humanizer_contract_version` unless the final synthesis explicitly chooses the paired SEO version field.

## Addendum Log

- Replaced placeholder with Codex independent planning position from `planning/plan.md`, framework docs, and live `write-content` surfaces. Did not read `planning/claude.md`.
- Added rebuttal against Claude's independent planning position. Read only Claude's content before `## Rebuttal Addendum`.
- Added second-round rebuttal after the user explicitly requested a rebuttal of Claude's rebuttal.
