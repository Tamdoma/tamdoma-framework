# Position

The implementation phase should not execute from the current `implementation/plan.md` as written, because that file is still a pending scaffold while the sibling `planning/plan.md` now carries the real synthesized decision. The authoritative lifecycle phase is `I-draft`, so the next implementation-planning work is valid, but the execution contract must first be rewritten from the planning decision instead of treating the placeholder implementation brief as complete. `issues/.scripts/lifecycle.ts`; `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/implementation/plan.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`.

The implementation itself should be a bounded knowledge extraction, not a new skill, blueprint, script, or runtime integration. The target framework already has the right homes for the artifacts: shared reusable libraries under `.claude/skills/_shared/libraries/` and principle doctrine under `.claude/skills/_principles/`. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/`; `.claude/skills/_principles/`.

Live target inspection confirms the exact planned landing files are still absent: the four craft docs, `report-build-method.md`, and `principles-intel.md` do not exist in the target. Live source inspection confirms the source owns the four craft docs and `principles-intel.md`, while the target already owns the other principle files. `.claude/skills/_shared/libraries/`; `.claude/skills/_principles/`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/`.

# Recommended Direction

First synthesize `implementation/plan.md` from the planning decision, then implement the plan as a small file-level extraction. The implementation plan should make the inherited planning decision executable, including the exact target paths, source paths, surgical edits, and verification commands. `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`.

I recommend this execution shape:

1. Preflight the target and source:
   - Confirm the target lacks `.claude/skills/_shared/libraries/conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md`, `report-build-method.md`, and `.claude/skills/_principles/principles-intel.md`.
   - Confirm the source has the four craft docs and `principles-intel.md`.
   - Confirm the target already owns the other principle files and do not copy them.
2. Land the four craft docs under `.claude/skills/_shared/libraries/`:
   - Copy `conversion-copy.md`, `seo-conversion-manual.md`, and `usability-readability.md` near-verbatim from source.
   - Copy `report-structure.md` with only the planned two-location visual-shell rephrase: remove the Tamdoma military/HUD shell and `_shared/brand/tamdoma-brand.md` pointer while preserving the method claim that the report itself proves rigor.
   - Preserve sibling-model references such as `resonance-model.md`, `relatability-model.md`, and `three-brain-blueprint.md` for the later integration QA leaf.
3. Create `.claude/skills/_shared/libraries/report-build-method.md` as a thin method document:
   - Include the inputs-to-sections synthesis map, services-catalog doctrine, gap-to-offer/package selection method, and `report_language` rule from `dev-build-report/SKILL.md` and `libraries/report-build-guide.md`.
   - Reference `report-structure.md` for the 17-section spine, headline formula, "7R Tamdoma Framework" branding, `.foryou`, trust placement, CTA table, and form-and-craft rule.
   - Exclude `office-extract.ts`, `report-qa.ts`, pricing extraction code, HTML assembly, inline token binding, and the Tamdoma visual shell.
4. Land exactly one principle:
   - Copy `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/principles-intel.md` to `.claude/skills/_principles/principles-intel.md`.
   - Do not create `.claude/skills/_shared/libraries/principles/`.
5. Verify scope:
   - Use targeted `rg` checks for excluded machinery and brand-shell strings.
   - Use `git --no-pager diff --check`.
   - Use targeted file existence checks to prove exactly the planned six files were added and the excluded principle files were untouched.

This should stay manual and transparent. A one-off script or generator would add more surface than it removes for six markdown artifacts, and the two required transforms are semantic edits that should be reviewed in the diff. `.claude/skills/_shared/libraries/`; `.claude/skills/_principles/`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`.

# Risks

1. **Executing from the scaffold.** The current implementation brief still says "Pending planning approval" throughout. If implementation starts before synthesis, the executor may miss the planning decision's corrected one-principle scope and DRY boundary. `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/implementation/plan.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`.
2. **Over-copying source machinery.** `dev-build-report/SKILL.md` and `report-build-guide.md` contain valid method and excluded build mechanics in the same surfaces, including office extraction, report QA, self-contained HTML assembly, token binding, and the Tamdoma shell. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`.
3. **Duplicating `report-structure.md`.** The source `report-structure.md` already owns the spine, headline rule, `.foryou`, trust placement, CTA table, and method branding. Repeating those in `report-build-method.md` creates drift. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`.
4. **Copying the wrong principles.** The target already has the established `_principles/` home and owns the non-intel principle files; implementation must add only `principles-intel.md`. `.claude/skills/_principles/`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_principles/`.
5. **Breaking future integration QA.** Sibling-model references are dangling until later series leaves land them, but deleting them now would hide the real cross-leaf dependency from `11-integration-qa`. `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`.

# Simpler Alternative

The simplest safe implementation is direct file copy plus two hand edits:

- Copy the three craft docs that do not need semantic transformation.
- Copy `report-structure.md` and manually remove only the visual-shell wording and brand pointer.
- Author `report-build-method.md` manually from the relevant method sections rather than trying to transform the whole source guide.
- Copy `principles-intel.md` directly.

I would not use a broader migration utility for this leaf. The source set is small, and the acceptance criteria are mostly about precise inclusion/exclusion boundaries rather than mechanical conversion.

# Checklist

- [ ] Rewrite `implementation/plan.md` before execution so it no longer contains pending scaffold language and instead lists exact source paths, target paths, edits, exclusions, and verification commands.
- [ ] Preflight target absence for the six planned additions:
  - [ ] `.claude/skills/_shared/libraries/conversion-copy.md`
  - [ ] `.claude/skills/_shared/libraries/seo-conversion-manual.md`
  - [ ] `.claude/skills/_shared/libraries/report-structure.md`
  - [ ] `.claude/skills/_shared/libraries/usability-readability.md`
  - [ ] `.claude/skills/_shared/libraries/report-build-method.md`
  - [ ] `.claude/skills/_principles/principles-intel.md`
- [ ] Copy `conversion-copy.md` from source, preserving Rule of One, VOC mirrors, awareness-to-depth calibration, Seven Sweeps, and sibling-model references.
- [ ] Copy `seo-conversion-manual.md` from source, preserving the master formula, 7-point paragraph check, thresholds, and readability dependency.
- [ ] Copy `usability-readability.md` from source, preserving hard readability limits, scannability guidance, Krug guidance, and Nielsen 0-4 heuristic rubric.
- [ ] Copy `report-structure.md` from source with only the approved visual-shell edit:
  - [ ] Remove the Tamdoma military/HUD shell detail.
  - [ ] Remove the `_shared/brand/tamdoma-brand.md` pointer.
  - [ ] Preserve the report-craft trust claim.
  - [ ] Preserve the 17-section spine, headline rule, `.foryou`, trust-placement table, Data-driven CTA table, and sibling references.
- [ ] Create `report-build-method.md` with only the non-overlapping method:
  - [ ] Inputs-to-sections synthesis map.
  - [ ] Services catalog and funnel-stage doctrine.
  - [ ] Gap-to-offer/package selection and one-primary-recommendation method.
  - [ ] `report_language` rule and VOC quote exception.
  - [ ] References to `report-structure.md` instead of restating its owned material.
- [ ] Copy only `.claude/skills/_principles/principles-intel.md`.
- [ ] Exclude `report-qa.ts`, `office-extract.ts`, pricing extraction code, HTML assembly mechanics, inline token binding, the Tamdoma visual shell, target-owned canon copywriting, the five target-owned principle files, and non-journey principles.
- [ ] Verify with targeted searches:
  - [ ] No `report-qa.ts`, `office-extract.ts`, `tamdoma-brand.md`, `Tamdoma military`, `HUD shell`, or token-binding instructions in the new target files.
  - [ ] No duplicate spine/headline/`.foryou`/trust/CTA/form-and-craft blocks in `report-build-method.md`.
  - [ ] No `.claude/skills/_shared/libraries/principles/` directory exists.
- [ ] Run `git --no-pager diff --check -- .claude/skills/_shared/libraries .claude/skills/_principles`.
- [ ] Inspect the final diff manually for scope creep before marking implementation ready for checking.

## Rebuttal Addendum

Claude's implementation position is directionally right and materially improves the execution contract. I agree with its main correction: the `report-structure.md` visual-shell edit should cover the third live source reference at line 16, not only the two locations estimated in planning. That is not scope expansion; it is the smallest way to satisfy the already-approved exclusion of the Tamdoma visual shell and avoid leaving a dangling shell reference in the copied craft doc. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`.

I would ratify Claude's three-location transform with one wording constraint: the line 16 replacement should keep the structural client-slot meaning without introducing replacement shell terminology. "Client-branded identity panel" or "client identity slot" is cleaner than any phrase that still implies a house shell. The implementation plan should name the three exact edits:

1. Line 16: remove "inside the Tamdoma shell" while preserving the OCEAN / archetype / identity-panel role.
2. Line 86: remove "the Tamdoma military shell + " while preserving the craft-of-report trust claim.
3. Line 91: remove the visual-shell sentence and `_shared/brand/tamdoma-brand.md` pointer while preserving the G9 medium-is-message method clause. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/report-structure.md`.

I also agree with Claude's sharper split for `report-build-method.md`: carry the synthesis map and services doctrine from `report-build-guide.md`, carry the `report_language` rule from `dev-build-report/SKILL.md`, and strip the HTML assembly, token binding, `office-extract.ts`, and `report-qa.ts` surfaces. The language rule's source matters because an executor reading only the guide would miss it. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`.

My remaining constraint is procedural: do not let these useful implementation details bypass the still-pending execution brief. The current `implementation/plan.md` is a scaffold, while the sibling planning brief is the real contract. The synthesis pass should rewrite `implementation/plan.md` to include Claude's third visual-shell location, the exact carry/strip map for `report-build-method.md`, the one-file `principles-intel.md` scope, and the verification commands before anyone runs `implement-issue`. `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/implementation/plan.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`.

So my rebuttal position is: adopt Claude's added grounding, especially the third `report-structure.md` edit and the language-rule source note, while preserving Codex's gate that implementation must wait for a synthesized implementation brief. The disagreement is not over direction; it is over making sure the extra precision lands in the canonical plan rather than living only in consultant prose.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added; it treats the current implementation brief as a scaffold that must be synthesized from the approved planning decision before execution.
- Codex rebuttal addendum added; it accepts Claude's third `report-structure.md` visual-shell reference and language-rule source correction while keeping the implementation-plan synthesis gate.
