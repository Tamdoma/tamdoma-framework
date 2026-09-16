# Independent round B

Source inspection only, at framework HEAD d6e72a030. Applied the operator's corrected #12 evidence. Taken decisions remain closed.

## Q1. Wireframe artifact containment — revised after addendum

**Question:** Should deliverable containment exclude declared outputs in the existing valid context path family, or exclude any output consumed later in the route?
- **A (recommended):** Keep the established unit-specs locations. Exclude valid context-family outputs from deliverable_dir parity while retaining their outputs_written declarations and ordered provenance checks. Reuse the existing path classification, including workspace/path validity, rather than matching the word context. Pitfall: a context-family classification establishes artifact placement, not ownership by the invoking skill or project.
- **B:** Exclude outputs matched to later required inputs by in-phase provenance. Pitfall: adding a consumer would exempt an arbitrary outside-root file, and a legitimate context output would lose its exemption when no later step consumes it. Consumption and permitted location are separate facts.
Research: `.claude/hooks/validation/validate-spec-path.ts:192` through `:197` define the context unit-specs family. `.claude/skills/arch-create-wireframe/SKILL.md:131` through `:133` explicitly place its unit specs, manifest and assignments there. `.claude/hooks/validation/validate-handoff-schema.ts:318` through `:335` discover producers only through outputs_written, `:353` through `:365` enforce earlier-producer matching, and `:297` through `:309` currently reject their outside-deliverable placement.
**Changed recommendation:** Withdraw my earlier recommendation to move the inventory. The skill's explicit unit_execution contract and existing path family justify correcting parity's treatment of context artifacts instead. No new metadata system or upstream phase is needed.
**Correction:** The fork incorrectly puts all three finalizer inputs in unit-specs. `SKILL.md:131–133` describes unit specs, manifest and batch assignments, not research. `subroutines/research/page-section-intelligence.md:291` writes `_section-research.yaml` to the wireframe output directory. Leave that research artifact there.
**Correction:** `extractAgent` is not invoking-agent authorization. `validate-spec-path.ts:597` through `:610` only checks whether the category extracted from the path names a known agent, then accepts the path. Do not claim that this alone prevents a skill from declaring another category's or project's context file.
**Implementation acceptance:** Confirm the declared intermediate can actually be written. `.claude/hooks/pretool/declared-output-window.ts:22` through `:27` currently grants only the log and deliverable directory. A parity exemption does not itself grant intermediate output authority. Establish whether the existing context write lane suffices before claiming route completion, and keep any required authority change limited to declared paths.
**Drop C from the recommended choices:** Relocation is unnecessary contract churn under this evidence. However, other skills using the same family does not prove they read this particular wireframe inventory. The inspected Astro and mockup prep steps write their own category-specific context artifacts at `dev-build-astro/subroutines/prep/compute-batch-assignments.md:118` and `design-create-mockup/subroutines/prep/variant-planner.md:153`.

## Q2. Skill-lane chart disposition

**Drop the operator question.** The operator already said, “No, don't file the issue because I've given it to the fixer directly.” Do not ask again through a verification-only leaf proposal.
- **A (recommended, follow the lock):** Keep the chart as context with no leaf. Let the live fixer own implementation and its validation. Pitfall: do not mark reports complete before obtaining the actual change and verification evidence.
- **B:** Create a separate verification-only leaf only if the operator later explicitly requests it. Pitfall: doing this now adds work the operator declined and can duplicate the fixer's checks.
Research: `issues/chart/skill-lane-argument-kind/forks/disposition.md` records the live fixer and verbatim instruction under Carries. The runtime surface to verify remains `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:35` and `:43`, not a reason to invent another owner.
**Correction:** “Without a leaf, that checklist has no owner” is unsupported. The assigned fixer can own verification. Holding the chart does not itself authorize automatic closure of #6/#10/#11.

## Q3. Skill-lane form substitution

**Question:** Will the live fixer verify the settled bare-argument design on both installed-host invocation paths before declaring the fix complete?
- **A (recommended):** Verify the final design through direct commands and Skill-tool dispatch, including positional input and valid/missing/malformed intended handoffs. Use a disposable harmless fixture if needed. Pitfall: direct script execution alone cannot prove host substitution.
- **B:** Verify direct helper behavior now and leave host-level acceptance explicitly pending. Pitfall: the original startup failure can survive passing helper tests.
Research: `.claude/skills/_template/SKILL.md:137` currently contains the braced cat expression, while `:140` passes bare `$ARGUMENTS` to the injector. `.claude/skills/_shared/scripts/inject-context.ts:14`, `:67`, and `:68` distinguish empty, missing and invalid JSON inputs.
**Drop:** Measuring every obsolete braced form in body and shell text is not a material design fork now that the argument-kind contract is taken. A baseline reproduction can help diagnosis, but acceptance should test the replacement, not require a full history of the removed syntax.
**Disposition:** This is validation owned by the live fixer, not grounds to file another leaf. Ask only if the fixer lacks access to the required host lanes.

## Q4. Derived blueprint placeholder policy

**Question:** For the one documented derived blueprint reference, should the placeholder gate recognize its exact canonical destination, or should this change introduce general derived-output metadata?
- **A (recommended):** Exclude the canonical root `/.spec/schema.md` from authored-deliverable placeholder checks using the existing path-classification boundary. Retain the other write checks. Pitfall: normalize against the repository root and match the exact artifact, not every file named schema.md or a broad suffix.
- **B:** Add an explicit derived-output classification to contracts and make placeholder enforcement consume it. Pitfall: existing metadata has no such typed classification, so this needs more plumbing and must not infer policy from key names or descriptions.
Research: `.claude/hooks/validation/validate-placeholders.ts:133` already decides applicability from the path. `.claude/skills/admin-select-blueprint/SKILL.md:9` through `:13` declare a key, path, format and prose description, not a semantic derived-output flag. Its ownership at `:39` and copy step at `:71` establish what this exact artifact is. `.claude/hooks/index.ts:68` and `:69` run placeholder and frontmatter checks separately.
**Correction:** “Key the gate off the skill's declared derived outputs” is not an existing mechanism. The word “derived” in a key/description cannot serve as a reliable policy contract. For this scope, exact artifact classification is smaller and clearer than adding a generic metadata system.
**Correction, incorporating operator update:** The quoted nested-interpreter rejection comes from `.claude/hooks/validation/classify-spec-bash-mutation.ts:976` and is intended. `:944` handles a different case. `getSchemaForPath` at `.claude/hooks/validation/validate-yaml-frontmatter.ts:76` through `:106` returns null for root schema.md, so `classify-spec-bash-mutation.ts:942` does not apply the schema-bound copy prohibition. Remove the stale “two wrong gates/cp is blocked” finding. No Bash-rule change is justified.

## Q5. Separate spec-write-gate leaf

**Drop the question unless the live fixer reports overlapping scope.** Similar vocabulary does not establish shared work or a dependency.
- **A (recommended):** Keep #12 as its own leaf for canonical schema.md writes. Pitfall: verify the restored Write/Edit path rather than treating successful cp as acceptance.
- **B:** Combine only after the operator or fixer explicitly confirms #12 is already owned in that fix. Pitfall: assuming ownership from a shared “control-plane” label can leave #12 unfixed or duplicate edits.
Research: #12's change point is `.claude/hooks/validation/validate-placeholders.ts:133`; skill-lane classification is at `.claude/hooks/infrastructure/enforcement/normalize.ts:66` and `rules/handoff-schema.ts:35`. These have independent acceptance outcomes. `issues/chart/spec-write-gate/INTAKE.md` already scopes a standalone canonical Write/Edit destination.

No taken decision needs reopening. The remaining material containment choice is family-based parity versus consumption-based exemption; A preserves the established placement contract. The other items are implementation/verification choices or are already governed by the live-fixer instruction.
