# Position

Codex supports implementing the synthesized planning decision, with one implementation-level correction: the execution plan should preserve each unit file's current step shape while adding the same two obligations everywhere. The framework treats `SKILL.md` as the local skill entrypoint and subroutine files as target-specific execution procedures, so the change should bind the humanizer contract in `write-content/SKILL.md` and then thread short target-specific instructions into each `subroutines/units/*.md` file without introducing a new `_common-*` placement type (`.claude/workflow/skill-shape-contract.md`).

The highest-confidence path is a narrow documentation-and-contract edit, not a runtime-code feature. The existing library-injection rule already loads `libraries.required` entries relative to the skill directory and blocks missing required libraries, and the schema already permits `libraries.required[].path` plus `default_load`; the implementation should reuse that primitive instead of adding a new loader (`.claude/docs/creating-components.md`). The verified shared-library path is `../_shared/libraries/humanizer-contract/INDEX.md`; `Test-Path .claude/skills/write-content/../_shared/libraries/humanizer-contract/INDEX.md` succeeds in this worktree.

The live unit files are not as uniform as the planning prose implies. Twelve unit files have `### Step 3: Apply Kit Context`, but `core-about.md`, `core-contact.md`, `core-homepage.md`, and `legal-page.md` use compact direct-writing steps instead. Paragraph validation also appears under local numbering (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`). The implementation plan should therefore require "add the contract-context line at the earliest draft-context point, preferably the existing Apply Kit Context section where present" and "add the mechanical-check line to the existing Paragraph Validation Pass regardless of its step number." That preserves the planning intent while matching the host-codebase reality.

# Recommended Direction

Implement in six small passes, verifying after each pass with targeted `rg` checks before running the heavier hook verification.

1. Create `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` first. Keep it skill-local, prose-first, and limited to the six approved carve-outs, the cumulative-signals caveat, and the version pair `humanizer-contract@2.5.1` / `seo-conversion-blueprint@6.0`.
2. Update `.claude/skills/write-content/SKILL.md` frontmatter to add `../_shared/libraries/humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md` with `default_load: true`. Then update Step 2, Step 4, Validation Checklist, and Quality Criteria so SEO and humanizer are co-equal write-time contracts. This follows the existing kit/library model rather than changing the dispatch model (`.claude/docs/creating-components.md`).
3. Update `.claude/skills/_principles/principles-write.md` with one additive section, "Avoid AI-tells at draft time." Keep the five existing principles intact, distinguish hard-fail versus density-capped pass-1 rules, and state that brand voice composes underneath the contracts.
4. Update all 16 unit subroutines. For the 12 files with `Step 3: Apply Kit Context`, add the informational line there. For the four compact files, add the same informational obligation immediately before the first writing step or under the brand-voice step if that is the existing draft-context surface. Add the humanizer mechanical-check line to each existing Paragraph Validation Pass, preserving local step numbering.
5. Update `.claude/skills/write-content/subroutines/batch/batch-writer.md` with only `humanizer_contract_version` in the batch log example plus one validation item. Do not add `seo_conversion_blueprint_version`.
6. Update `.claude/docs/reference-index.md` in the same edit pass so the `write-content/` row and `principles-write.md` row match the new live contract. The framework's Tamdoma implementation workflow expects reference-index alignment for touched framework surfaces (`.claude/docs/reference-index.md`).

# Risks

- **Mechanical heading drift:** If implementation blindly searches for `Step 9a`, it will miss most unit files. Use the actual `Paragraph Validation Pass` heading as the insertion anchor.
- **Contract loaded too late:** If unit files mention humanizer only during validation, the writer still drafts from SEO alone. The context line must appear before section writing starts.
- **Shared/local catalog confusion:** The reconciliation file belongs under `write-content/libraries/`, so `reference-index.md` should attach it to the `write-content/` row, not the Shared table.
- **Version-source ambiguity:** `humanizer-contract/INDEX.md` has rule IDs and caveat but the observed version lives in `humanizer-contract/SKILL.md`. The reconciliation file can pin `humanizer-contract@2.5.1`, but the batch log wording should say "observed contract version" and the implementation should document where the value is sourced.
- **Over-broad verification:** Full `framework:verify` may be expensive. Still run it if feasible, but the implementation plan should also require focused checks that prove the changed surfaces are actually bound.

# Simpler Alternative

The simpler acceptable implementation is to skip any attempt to normalize unit file headings. Add two short standard sentences to every unit file using local anchors: one before writing begins, one inside the existing Paragraph Validation Pass. This achieves the user intent with the smallest diff and avoids a style cleanup across 16 files.

# Checklist

- [ ] Confirm `../_shared/libraries/humanizer-contract/INDEX.md` resolves from `.claude/skills/write-content/`.
- [ ] Create `write-content/libraries/humanizer-seo-reconciliation.md` with the six approved carve-outs, cumulative-signals caveat, and version pair.
- [ ] Add the two `libraries.required` entries to `write-content/SKILL.md` with `default_load: true`.
- [ ] Update `write-content/SKILL.md` body sections so both SEO and humanizer contracts are visible before drafting and during validation.
- [ ] Add the new draft-time AI-tells section to `_principles/principles-write.md` without changing the existing five principles.
- [ ] Update all 16 unit files, preserving their current step numbers and headings.
- [ ] Verify all 16 unit files contain the shared Step-context sentence and the shared Paragraph Validation humanizer sentence.
- [ ] Update `batch-writer.md` with exactly one new summary field, `humanizer_contract_version`, and one validation item.
- [ ] Update `reference-index.md` rows for `write-content/` and `_principles/principles-write.md`; do not add the reconciliation file to the Shared table.
- [ ] Verify `_shared/libraries/humanizer-contract/**`, `write-content/libraries/seo-conversion-blueprint.md`, `structure/paragraph-validation.md`, and `admin-design-mini-blueprint/` are unchanged.
- [ ] Run targeted `rg` checks for library paths, unit-file coverage, batch-log field, and reference-index linkage.
- [ ] Run `bun run hooks:verify` if available in the worktree; if it fails outside this issue's scope, capture the failing command and first relevant error for synthesis.

## Rebuttal Addendum

Claude's implementation position is directionally right and improves the execution plan in two concrete places. I accept the version-source correction: `humanizer-contract/INDEX.md` is the bound contract surface, but the observed version string lives in `humanizer-contract/SKILL.md`, so `batch-writer.md` should source `humanizer_contract_version` from the `SKILL.md` frontmatter while continuing to bind `INDEX.md` for write-time rules. I also accept the batch-writer correction: the single new field must appear in the Step 4 `batch_summary` data example and in the Step 5 rendered log example, because the live file has both surfaces.

I do not accept Claude's exact-text plan as written for the unit subroutines. It says the Step 3 informational line should be placed "after the existing `kit/contracts.md` block" in every unit file, but the live unit set does not support that uniform anchor. Twelve files have `### Step 3: Apply Kit Context`; `core-about.md`, `core-contact.md`, `core-homepage.md`, and `legal-page.md` do not. Those four compact files move directly from brand voice into writing or customization steps, and the framework contract says each `subroutines/<partition>/<name>.md` owns its target-specific execution procedure (`.claude/workflow/skill-shape-contract.md`). Synthesis should keep Claude's desired sentence shape as the default for the twelve standard units, but for the four compact units it should require the same obligation at the earliest draft-context point, preserving local structure instead of inventing a fake kit-context block.

I also would not carry Claude's phrase "exact Step 9a line" into synthesis. The live paragraph-validation headings are `3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, and `14a`, so the stable anchor is the existing `Paragraph Validation Pass` heading plus the `Apply structure/paragraph-validation with fix_mode: true` line, not a step number. The implementation should add one common mechanical-check sentence immediately after that invocation in all 16 files, while leaving each file's current numbering intact.

Claude's proposed mechanical-check wording is close but slightly too subjective for a contract edit: "restructure when a section visibly clusters AI-tells" asks the writer to eyeball density without naming the actual rule surface. The synthesized plan should keep the two-tier model Claude names, but phrase it around `humanizer-contract/INDEX.md` rule IDs: zero matches for hard-fail rules, density-capped review for the seven pass-1 density rules, and the reconciliation file only for the six SEO/humanizer conflict carve-outs. That keeps the instruction tied to the loaded contract instead of creating a parallel heuristic.

One verification point also needs tightening. Claude says to confirm `library-injection` emits a `library-injected` notice during `bun run hooks:verify`. The hook source does emit that notice during Task pretool injection, but the package script may not surface a live spawn notice in a way the implementer can grep. The execution plan should require three checks instead: path existence from the skill directory, registry/library loading through the existing hook tests or `hooks:verify-libraries`, and full `bun run hooks:verify` when feasible. That proves the resolver accepts the new `libraries.required` shape without depending on a transient notice string.

Net: merge Claude's stronger details on version source, dual batch-log surfaces, `default_load: true`, and the reconciliation-file order. Keep Codex's correction on local unit anchors and step-number preservation. The implementation should be exact about obligations, not exact about headings that the repo does not actually share.

## Addendum Log

- Placeholder file created during issue import from portable seed report.
- Added Codex independent implementation position grounded in the synthesized planning plan, framework docs, and live `write-content` surfaces.
- Added Codex rebuttal to Claude's independent implementation position, accepting the version and batch-writer corrections while preserving live unit-file anchors.
