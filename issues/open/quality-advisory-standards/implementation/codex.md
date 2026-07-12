# Position

Implement the approved planning decision as one coordinated eight-file documentation transaction: four existing `SKILL.md` files receive narrow insertions, and four new `advisory-quality-standards.md` sidecars receive one byte-identical payload. Do not improvise a new lifecycle mechanism, result schema, shared folder, or analyzer dependency.

The safest implementation shape is additive around explicit anchors. In `check-issue`, the blocking contract remains authoritative and lifecycle composition continues to inspect open required-fix checklist items; advisory prose therefore stays outside `#### Fix Checklist` and contains no checkbox syntax. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Contract`, `## Review Standard`)

In `implement-issue`, add one delegation bullet beneath Execution Workflow step 7, place the dedicated quality section immediately before the existing QA section, and extend that QA section without renumbering the workflow. The current file has step 7 as the plan self-check, step 8 as the QA spawn, and no quality-measurement contract. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` (`## Execution Workflow`, `## Mandatory QA Reviewer Pass`)

Treat preservation as an explicit implementation concern because the four targets are regular files outside this repository and outside any Git worktree; the lifecycle checkpoint cannot prove or restore their content. Capture the relevant pre-edit section text or hashes before editing, verify the frozen sections after editing, and persist the verification evidence in the implementation brief rather than claiming that the worktree diff covers these external files. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

# Recommended Direction

## 1. Freeze the live baseline

- Read all four live `SKILL.md` targets immediately before editing.
- Capture exact pre-edit text for `check-issue` `## Review Contract` and `## Review Standard`, plus the `D-merge` gating sentences in both skills.
- Capture the existing `## Review Addendum Format` and `## Output Standard` text so additive-only preservation can be checked line-for-line.
- Confirm the mirror baseline with a role-aware comparison: role-specific prose swaps Claude and Codex, while the two-reviewer fenced template remains invariant. The check-issue pair currently satisfies that rule when role swaps are applied outside fenced examples, and the implement-issue pair currently normalizes identically. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`

## 2. Author the sidecar as the single content payload

- Build one complete `# Advisory Quality Standards` payload with a short table of contents because the source will exceed the progressive-disclosure threshold for an unindexed detail file. `.claude/docs/quality-standards.md` (`Part II - Agent Markdown`, `Structure And Hierarchy`)
- Put precedence, changed-surface applicability, Tier-1 dimensions, Tier-2 bands, severity, exact measurement procedures, report shape, optional analyzers, and source caveats in that order.
- State the three outcomes without overlap: missing or fabricated pass is a workflow defect; a measured exceedance is advisory; an operator-promoted `AQ-` item becomes required work through the phase's existing checklist.
- Define every numeric result as procedure or command + measured value + threshold + primary source. If the exact procedure was not run, require `not measured`, its reason, and the smallest optional analyzer; prohibit numeric proxies.
- Define artifact-local stable IDs, including persistence of an existing ID across in-place refreshes.
- Use prose-only advisory examples and explicitly ban unchecked and checked checkbox syntax in advisory output.
- Apply the identical payload to all four folder-local sidecars, then prove byte identity with SHA-256 hashes.

## 3. Patch check-issue narrowly

- Insert `## Advisory Quality Pass` between `## Review Standard` and `## Review Addendum Format` in both mirrors.
- Reference only the folder-local sidecar and place the lockstep sentence beside that reference.
- Preserve the required order: decide blocking findings, measure advisory quality, persist advisory prose in the current reviewer's subsection, then compose lifecycle state from required-fix items exactly as before.
- Define one `#### Advisory (non-blocking)` block with the fixed no-bearing-on-merge-readiness lead sentence, stable `AQ-` bullets, no-exceedance behavior, Addendum Log summary, and explicit review-phase promotion into the owning reviewer's `#### Fix Checklist`.
- Add the advisory block to both reviewer examples in the normative fenced template. The live section calls itself the active structure, so omitting the block there would contradict the new rule. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Addendum Format`)
- Extend `## Output Standard` only with the conditional advisory summary table, the no-items prose line, and the one fixed merge-ready Next-step exception.
- Do not alter `## Review Contract`, `## Review Standard`, or existing state-transition prose.

## 4. Patch implement-issue narrowly

- Add one sub-bullet under Execution Workflow step 7 that delegates to `## Quality Self-Check`; leave steps 8-11 numbered as they are.
- Insert `## Quality Self-Check` immediately before `## Mandatory QA Reviewer Pass` in both mirrors.
- Define changed-file inventory, Tier-2 band selection, applicability, the single active prose `### Quality Self-Check` block refreshed in place, Addendum Log history, required evidence fields, `not measured`, no automatic fix, and implementation-phase promotion into the main mandatory checklist.
- Extend the QA pass to validate actual inventory coverage, reproduce every reported exceedance, inspect every `not measured` or non-applicable basis, and sample below-threshold calculations.
- State explicitly that missing or unsupported self-check evidence is a normal verification defect while reproduced exceedances remain advisory.
- Do not alter finalization or lifecycle-transition semantics.

## 5. Verify contracts, not just files

- Require four equal sidecar hashes.
- Require role-aware mirror parity for both `SKILL.md` pairs while preserving the invariant two-reviewer examples.
- Require zero advisory-definition or advisory-example matches for checkbox syntax.
- Compare the frozen `check-issue` blocking sections and both skills' transition/finalization text to their pre-edit values.
- Confirm every old line remains in the additively edited template and output sections.
- Confirm the new sidecars remain outside `.claude/docs/reference-index.md` maintenance because all four targets are global skill-home files outside the configured indexed scopes. `issues/config.yaml` (`grounding.indexed_scopes`), `.claude/docs/reference-index.md` (`## Skills`, partial relevant index lookup)
- Record commands and results in `implementation/plan.md` so later checking can evaluate the external-file change without pretending it is represented by the repository worktree diff.

# Risks

1. **High - external-file durability is not supplied by the issue worktree.** A successful lifecycle checkpoint can coexist with missing or reverted global-skill edits. Mitigate by verifying all eight absolute paths after writing and persisting hashes plus section-preservation results in the implementation brief. The targets are regular, non-symlink files and their skill-home parent is not a Git repository. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`
2. **High - advisory checkboxes would silently change lifecycle composition.** `check-issue` derives `C-fix` from open required-fix items across reviewer subsections, so even an example checkbox in the advisory block is unsafe. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Standard` item 6)
3. **High - four copied sidecars can drift.** The operator explicitly chose duplication despite the framework's single-source guidance; equal hashes and an on-disk lockstep clause are the required compensating controls. `.claude/docs/quality-standards.md` (`Part II - Duplication And Single Source Of Truth`)
4. **Medium - a threshold table without exact procedures invites fabricated precision.** Cognitive complexity, Maintainability Index, duplication families, and performance budgets need explicit algorithms or honest `not measured` results.
5. **Medium - changing the rule without changing the normative example creates contradictory instructions.** Both the dedicated advisory section and the two-reviewer active template must land in the same patch. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Addendum Format`)
6. **Medium - careless global role replacement can corrupt the invariant reviewer template.** Mirror verification must swap role-specific prose only; it must not rewrite the Claude and Codex example identities inside shared fenced content.
7. **Low - line-ending or encoding drift can defeat byte comparisons.** Preserve each existing `SKILL.md` encoding and line endings, and generate all four new sidecars from the same byte payload.

# Simpler Alternative

The simplest compliant implementation is the approved shape itself: four identical sidecars plus narrow additions to the four existing skills. Do not add a generator, shared package, result schema, registry, or analyzer dependency. A shorter sidecar that omits exact measurement procedures is not a valid simplification because it would fail the reproducibility outcome.

# Checklist

- [ ] Re-read all four live target skills and capture the pre-edit preservation baseline.
- [ ] Author one complete sidecar payload with all settled standards and caveats.
- [ ] Create the four folder-local sidecars from the identical payload.
- [ ] Patch both check-issue mirrors at the three approved anchors only.
- [ ] Patch both implement-issue mirrors at the three approved anchors only.
- [ ] Verify four-way sidecar SHA-256 identity.
- [ ] Verify role-aware mirror parity without transforming invariant fenced examples.
- [ ] Verify no advisory rule or example contains checkbox syntax.
- [ ] Verify frozen blocking, transition, and finalization text is unchanged.
- [ ] Verify template and output edits are additive-only.
- [ ] Verify every sidecar reference resolves to its folder-local file.
- [ ] Persist commands, hashes, preservation results, and any measurement gaps in `implementation/plan.md`.
- [ ] Leave calibration of motion-driver-coverage for this issue's check phase, as required by the approved planning decision.

## Rebuttal Addendum

Claude's independent position agrees with the execution shape and adds two useful hazards that should be adopted: advisory examples inserted inside the existing `## Review Addendum Format` fence must remain unfenced prose, and the terminal advisory table must stay in the response body above the fixed footer. Both constraints prevent the new examples from corrupting the normative template or the existing output terminator. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Addendum Format`, `## Output Standard`)

Three details should be tightened before synthesis:

1. **Snapshot once, prove with SHA-256 only.** Claude is right that the global skill homes provide no Git baseline, but recording both MD5 and SHA-256 adds no useful proof. Before editing, retain scratch copies through the implementation QA pass and record each original file's SHA-256, each frozen section's SHA-256, the scratch paths, and the exact extraction/comparison commands in `implementation/plan.md`. Use those snapshots for the additive-subsequence checks, then persist the results; this supplies the audit trail without inventing a second repository or committing duplicate source files. Both global skill homes are outside Git, and the targets remain regular external files. `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`
2. **Do not require two independent hand edits.** Claude correctly rejects blanket Claude-to-Codex token substitution because the shared fenced template contains both reviewer identities in a fixed order. The safer rule is to author each new role-neutral insertion once and apply that same payload at the named heading anchors in both mirrors; patch any genuinely role-specific sentence deliberately, then run the role-aware normalized diff that leaves invariant fenced examples untouched. Requiring two hand-authored copies increases transcription drift without improving the final proof. The live template confirms why blanket replacement is unsafe, while the matched heading layout supplies stable symmetric anchors. `C:/Users/ijura/.codex/skills/check-issue/SKILL.md` (`## Review Standard`, `## Review Addendum Format`, `## Output Standard`), `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md` (`## Execution Workflow`, `## Mandatory QA Reviewer Pass`)
3. **Treat 250-350 lines as a heuristic, not an acceptance target.** The governing markdown standard requires a table of contents beyond roughly 100 lines, budgets skill bodies under 500 lines, and says clarity wins over brevity; it does not define a 250-350-line sidecar band. Size should follow the deletion test after every required measurement rule, caveat, Tier-2 band, and example is present. `.claude/docs/quality-standards.md` (`Part II - Agent Markdown`, `Part III - Behavior-Preserving Application Protocol`)

Claude's remaining ordering is sound with one wording adjustment: compare threshold transcription against the locked precision and caveats in the synthesized planning decision and its traced seed sources, without reopening the operator-set no-refetch decision. The resulting synthesis should therefore keep the five gated steps, the scratch baseline, plain-prose template insertions, fixed footer ordering, and persisted external-file evidence, while using one authored payload per repeated insertion and contract-driven sidecar length.

## Addendum Log

- 2026-07-12: Wrote Codex's independent implementation position from the synthesized planning decision and live target skills; pinned external-file durability evidence, exact insertion anchors, contract-granular preservation, and role-aware mirror verification.
- 2026-07-12: Wrote implementation rebuttal round 1 against Claude's independent position; adopted scratch-baseline, nested-fence, and footer-order safeguards while narrowing hash proof, repeated-edit mechanics, and sidecar sizing.
