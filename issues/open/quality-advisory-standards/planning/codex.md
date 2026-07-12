# Position

The issue should proceed as one bounded skill-contract change. The operator-settled shape is sound: keep blocking contract review unchanged, add one mandatory quality-assessment pass to implementation and checking, persist the evidence, and leave every measured quality threshold advisory until the operator explicitly promotes a named item.

The design must distinguish three different states that the current brief occasionally compresses into the word "finding":

1. A missed quality pass or fabricated/unsupported measurement is a workflow-compliance defect. `implement-issue` must not declare its own work complete without the required self-check, and `check-issue` may report absent evidence as a normal verification gap.
2. A measured threshold exceedance is advisory. It is visible and severity-ordered but has no effect on lifecycle composition.
3. An operator-promoted advisory becomes a normal required-fix item. From that point onward, the existing checklist and phase-composition rules apply without a second mechanism.

That separation fits the host contracts. `check-issue` composes review state from open required-fix checklist items and already requires each reviewer to persist only its own subsection; prose advisory bullets can therefore coexist with a clean verdict without becoming repair inputs. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`; `## Review Addendum Format`) `implement-issue` already has an explicit plan self-check followed by a mandatory QA pass, so the quality self-check belongs between those two existing seams rather than in a parallel completion workflow. (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Execution Workflow`; `## Mandatory QA Reviewer Pass`)

The standards sidecar is also the correct progressive-disclosure boundary. Both skill bodies remain below the documented 500-line budget today, and the framework standards direct long, specialized reference material into one-level-deep detail files. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 3-4) The operator-locked four-copy layout conflicts with the same document's single-source-of-truth preference, so byte identity must be a hard acceptance check rather than a convention. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, section 5)

# Recommended Direction

## 1. Make the sidecar a measurement contract, not an essay

Each `advisory-quality-standards.md` copy should contain the same sections in the same order:

- Purpose and precedence: advisory-only thresholds, operator promotion rule, and the existing blocking contract taking precedence when the same evidence proves an actual regression or unjustified net complexity growth.
- Applicability: Tier 1 applies only to the new or modified implementation surface; Tier 2 applies only to matching file types; unchanged pre-existing debt is context unless the change worsens it or creates a new clone/dependency relationship.
- Tier-1 and Tier-2 tables at the exact settled precision.
- Exact measurement rules for every numeric dimension.
- Severity calibration that orders advisory prose only.
- Required report fields and compact examples.
- Optional analyzers, explicitly described as measurement accelerators rather than prerequisites.
- Source list and the settled caveats that prevent MI-scale, performance-budget, axe, flake8, Beck-ordering, and NIST/McCabe misstatements.

The sidecar should define a stable advisory identifier for every reported item, such as `AQ-DRY-01` or `AQ-COMPLEXITY-02`. Promotion then names an existing persisted item instead of relying on paraphrase matching.

The tool-free procedure needs tighter rules than a raw pattern search. In particular:

- Cyclomatic complexity must state the base value, counted branch constructs, boolean-operator treatment, switch/case treatment, and exclusions for comments, strings, type syntax, and ternaries that are not control flow in the target language.
- Cognitive complexity must use the published Sonar counting algorithm. If the reviewer does not complete that algorithm, it must say `not measured`; it must not substitute cyclomatic complexity or an intuition-based estimate.
- Maintainability Index must name the Visual Studio rebased formula and its required Halstead inputs. If those inputs are not computed, the report must say `not measured`; a line-count proxy is not an MI value.
- Duplication must report both changed-surface density and every qualifying clone family, because either number alone misses one of the two calibrated failure classes.
- Execution speed must separate measured budget regression from qualitative hot-loop risk. In the absence of a declared timing budget, the required output is the settled low-severity note plus the qualitative loop-invariant/reparse scan, never a fabricated performance verdict.
- Every `not measured` result must include the reason and the smallest optional analyzer that would produce the number. It remains advisory; it is not silently treated as a pass.

This preserves the user's objective standard without pretending that manual review automatically yields analyzer-equivalent numbers. It also follows the framework rule that performance claims carry measurements and that instructions name executable checks when deterministic enforcement matters. (`.claude/docs/quality-standards.md`, `Part I - TypeScript`, section 11; `Part II - Agent Markdown`, section 8; `Part III`, item 7)

Because each sidecar will exceed roughly 100 lines, add a short table of contents. That keeps the reference one hop from each `SKILL.md` and follows the configured progressive-disclosure vocabulary. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, section 3)

## 2. Add the check-issue advisory after blocking findings are decided

Insert one post-findings advisory step after the normal contract findings have been formed and before the review subsection is persisted and lifecycle composition is computed. The ordering matters:

1. Decide blocking contract findings under the unchanged `## Review Contract`.
2. Measure the diff-bounded quality surface using the local sidecar.
3. Persist the advisory inside the current reviewer's owned subsection.
4. Compose lifecycle state from required-fix checklist items exactly as before.

Use a fixed prose-only block:

```markdown
#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- `AQ-...` | Severity: ... | Metric: ... | Measured: ... | Threshold: ... | Source: ... | Smallest remedy: ...
```

When no threshold exceedance exists, write a prose statement saying so and still include any required `not measured` or no-timing-budget note. Do not use checkbox syntax anywhere in the advisory rules or examples. The existing review contract makes open required-fix items the composition input, so keeping advisory output outside `#### Fix Checklist` preserves lifecycle behavior. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 6; `## Review Addendum Format`)

Promotion should remain a check-issue-owned conversion because `check-issue` owns reviewer subsection content while implementation/QA may only verify and check existing repair items. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 7; `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Mandatory QA Reviewer Pass`) On explicit operator instruction, copy the named advisory ID and remedy into the same reviewer's `#### Fix Checklist` as a normal unchecked item, record its advisory provenance, and leave the advisory bullet in place as evidence. This uses the settled existing mechanism and avoids creating an unowned cross-agent checklist mutation.

The Addendum Log entry should record reviewer identity, advisory item count, and whether any values were not measured. It should not duplicate the full advisory prose.

## 3. Extend implement-issue's existing self-check before QA

Expand Execution Workflow step 7 rather than adding a second self-check elsewhere. The main implementer should:

1. Inspect only new and modified implementation surfaces plus directly created clone/dependency relationships.
2. Run Tier 1 and the applicable Tier-2 bands from its local sidecar.
3. Persist one active prose-only `### Quality Self-Check` block in `implementation/plan.md`.
4. Append one dated Addendum Log line.
5. Hand the block to the already-mandatory QA reviewer for evidence validation.

The active block should be refreshed in place on later implementation passes, while the Addendum Log retains history. Otherwise repeated repair cycles will accumulate stale, contradictory snapshots, which the framework's agent-markdown rules explicitly warn against. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 2 and 5)

The self-check should use the same item identifiers and fields as check-issue, with two additions: assessed changed-file inventory and measurement command/method. It must record exceedances, justified non-applicability, and honest `not measured` outcomes. It must not auto-fix an advisory exceedance merely because the threshold was crossed; a fix is allowed only when already required by the implementation plan or explicitly ordered by the operator.

The QA pass should verify that the self-check covered the real changed surface and that cited values are reproducible. Missing self-check evidence is a contract-compliance problem; the measured exceedances themselves remain advisory. The current QA contract already checks compliance, changed files, verification gaps, duplication, and codebase fit, so this is a narrow extension of its evidence input. (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Mandatory QA Reviewer Pass`)

## 4. Preserve mirror behavior with mechanical proofs

Implementation should make the four sidecars from one final content payload, then verify their hashes are identical. The two `implement-issue` files should remain role-swap mirrors, and the two `check-issue` files should preserve their invariant two-reviewer template while changing only owner-specific role text outside that template.

Use explicit pre/post preservation checks for the existing blocking surfaces:

- `check-issue` `## Review Contract` remains byte-identical.
- `check-issue` lifecycle-composition and `D-merge` approval prose remains byte-identical.
- `implement-issue` transition/finalization semantics remain byte-identical except for the narrow quality step insertion.
- No advisory definition or example contains unchecked checkbox syntax.
- Each `SKILL.md` references only the sidecar in its own folder.
- The global target files remain outside this repository's configured indexed scopes, so this issue does not add misleading rows to the repository-local reference index. (`issues/config.yaml`, `grounding.indexed_scopes`; `.claude/docs/reference-index.md`, `## Skills`)

The calibration run belongs in this issue's check phase, as settled. It should report whether all five known motion-driver findings reproduce, including the full-file clone despite a passing aggregate duplication density, and should record any mismatch as calibration evidence rather than quietly adjusting thresholds.

# Risks

1. **High - false precision from manual metrics.** Cyclomatic complexity can be counted manually with a strict rule, but Sonar cognitive complexity and Halstead-based MI are easy to approximate incorrectly. The sidecar must prohibit proxy values and require an honest `not measured` status when the exact procedure was not completed.
2. **High - advisory/blocking contamination.** A threshold exceedance must not enter `Fix Checklist` automatically, while a missing mandatory self-check remains a workflow defect. Without the three-state distinction in this position, reviewers may either block on advisory debt or silently skip the pass.
3. **Medium - pre-existing debt attribution.** Whole-file metrics can blame an issue for old code. Reports must identify what the change introduced, worsened, or newly coupled, while still showing relevant whole-function values when a changed function crosses a threshold.
4. **Medium - four-copy drift.** The operator-locked sidecar duplication contradicts the framework's normal single-source rule. Byte-identical hashes in acceptance verification are the minimum adequate drift control. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, section 5)
5. **Medium - stale artifact accumulation.** Appending a new full Quality Self-Check on every implementation pass would leave contradictory current-state evidence. Keep one active block and use Addendum Log for history.
6. **Medium - review cost on large diffs.** An unbounded instruction to calculate every metric for every function will consume the review. Inventory the changed surface first, run cheap cross-surface scans once, and perform function metrics on new or modified functions plus directly implicated siblings.
7. **Low - terminology drift.** Use `required fix`, `advisory item`, `promotion`, and `measurement gap` consistently. Do not reuse `finding` without a qualifier when lifecycle consequences differ.

# Simpler Alternative

The lowest-complexity compliant implementation is the settled eight-file change with no scripts, schemas, hooks, dependencies, or new lifecycle concepts:

- four byte-identical reference sidecars;
- one post-findings advisory step and prose block in each `check-issue` mirror;
- one expanded self-check step and active prose block in each `implement-issue` mirror;
- one operator-promotion sentence that converts a named advisory ID into the existing reviewer Fix Checklist;
- mechanical parity, checkbox-safety, byte-preservation, and calibration checks.

Do not add a quality-results schema, a new issue phase, a shared global folder, an analyzer dependency, or an advisory registry. Stable prose fields and IDs are sufficient for this issue.

# Checklist

## Standards contract

- [ ] Preserve all operator-settled Tier-1 and Tier-2 thresholds and caveats at exact precision.
- [ ] Add applicability rules for diff-bounded surfaces, language bands, old debt, and directly created clone/dependency relationships.
- [ ] Specify exact manual counting/formula rules; prohibit proxy values for cognitive complexity and Maintainability Index.
- [ ] Define honest `not measured` output and require the reason plus smallest optional analyzer.
- [ ] Define stable advisory IDs, severity ordering, required fields, and prose-only examples.
- [ ] Include a table of contents and keep the sidecar one reference hop from `SKILL.md`.

## check-issue integration

- [ ] Place the advisory pass after blocking findings and before persistence/composition.
- [ ] Add `#### Advisory (non-blocking)` only inside the current reviewer's owned subsection.
- [ ] Keep advisory items outside `#### Fix Checklist` and exclude unchecked checkbox syntax from all advisory definitions/examples.
- [ ] State explicitly that advisory items have no bearing on merge readiness.
- [ ] Convert only explicitly named advisory IDs on operator instruction, preserving provenance in the advisory bullet.
- [ ] Log reviewer identity, item count, and measurement gaps without duplicating the report.
- [ ] Keep `## Review Contract`, phase composition, and `D-merge` approval behavior byte-identical.

## implement-issue integration

- [ ] Expand the existing step-7 self-check before the mandatory QA pass.
- [ ] Maintain exactly one active prose-only `### Quality Self-Check` block and one short Addendum Log entry per pass.
- [ ] Record assessed files, method/command, values, thresholds, sources, exceedances, non-applicability, and measurement gaps.
- [ ] Prevent automatic cleanup of advisory exceedances outside the plan or explicit operator instruction.
- [ ] Require QA to reproduce the evidence and surface missing self-check coverage as a workflow-compliance defect.

## Parity and calibration

- [ ] Verify all four sidecar hashes are identical.
- [ ] Verify each skill references only its folder-local sidecar.
- [ ] Verify role-specific mirror parity while preserving the invariant two-reviewer template.
- [ ] Search all advisory definitions/examples for unchecked checkbox syntax and require zero matches.
- [ ] Freeze and compare the existing blocking review, phase-composition, finalization, transition, and `D-merge` text.
- [ ] Run the settled motion-driver calibration during check phase and record all five expected results or an explicit calibration mismatch.

## Rebuttal Addendum

Claude's position is directionally compatible with mine and usefully pins several implementation seams. I agree with its folder-local sidecar reference, no-frontmatter sidecar shape, dedicated `## Advisory Quality Pass` section, step-7 delegation to a dedicated `## Quality Self-Check` section without renumbering later workflow steps, explicit mirror-contract sentence, changed-surface applicability rule, severity ordering, and aggregation of repeated violations. Those choices fit the current skill structure and the framework's progressive-disclosure guidance. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`; `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Execution Workflow`; `.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 3-4)

Three material corrections should enter synthesis.

### 1. Update the canonical review template instead of freezing it

Claude recommends a new advisory section while leaving every existing `check-issue` section untouched. That produces two competing format descriptions: the new section would require an advisory block, but `## Review Addendum Format` would still call its fenced structure the active structure and omit that block from both reviewer subsections. The smallest coherent change is to preserve `## Review Contract` and the phase-composition rules byte-for-byte, while minimally adding the prose-only `#### Advisory (non-blocking)` block to both reviewer examples in the canonical template. The live format explicitly says reviewers use that active structure, so leaving it stale would violate the framework rule that instructions and examples agree. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Addendum Format`; `.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 2 and 6)

This template edit does not weaken lifecycle isolation. Composition still keys on open required-fix items, and the advisory block remains outside `#### Fix Checklist` with no unchecked checkbox syntax. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 6)

Use the brief's exact heading capitalization, `#### Advisory (non-blocking)`, rather than introducing `Non-Blocking` as a second spelling. One term and one fixed shape reduce cross-mirror drift. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 2-3)

### 2. Require evidence at every severity, not only high severity

Claude's proposal that high-severity bullets show a count basis while low and medium bullets may cite a rule qualitatively weakens the operator's objective-measurement trigger. Severity orders advisory attention; it must not determine whether a numeric claim is reproducible. Every numeric advisory item should carry its method or command, measured value, threshold, and source. When the exact algorithm was not performed, the result should be `not measured`, not a lower-severity qualitative estimate. The already-settled qualitative hot-loop scan remains qualitative because it is a different kind of assessment, not because it received a lower severity. This follows the framework's requirement that performance claims carry measurements and that deterministic requirements name an executable check. (`.claude/docs/quality-standards.md`, `Part I - TypeScript`, section 11; `Part II - Agent Markdown`, section 8; `Part III`, item 7)

Stable advisory IDs should also survive synthesis. The operator's promotion instruction needs an unambiguous persisted target; `AQ-...` IDs let `check-issue` copy the exact named item into the owning reviewer's existing Fix Checklist without paraphrase matching or a new registry. The reviewer already exclusively owns its subsection, so this remains an extension of the existing mechanism. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 7; `## Review Addendum Format`)

### 3. Do not prohibit QA from reproducing measurements

Claude's absolute "inherit and sanity-check; it does not re-measure" rule is too weak for a mandatory evidence gate. The current QA pass already checks verification gaps and unnecessary duplication; after this issue, it should additionally confirm that the Quality Self-Check covered the actual changed-file inventory and that reported threshold exceedances are reproducible. (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Mandatory QA Reviewer Pass`)

The proportional rule is: QA need not recalculate every clean metric on every file, but it must reproduce each reported threshold exceedance, inspect the basis of each `not measured` or non-applicable result, and sample below-threshold calculations when no analyzer output makes them mechanically reproducible. This avoids a full duplicate pass while still detecting fabricated numbers and omitted surfaces. Missing or unsupported self-check evidence is a workflow-compliance defect; the reproduced exceedance remains advisory.

Finally, the active `### Quality Self-Check` block should be refreshed in place on later implementation passes, with history kept only in `## Addendum Log`. Claude identifies proportionality but does not pin current-state replacement; without it, repair cycles can leave contradictory measurements in the canonical implementation brief, contrary to the framework's cross-file consistency and single-source guidance. (`.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 2 and 5)

With those corrections, the two positions have no remaining architectural disagreement: one eight-file change, four byte-identical sidecars, no new lifecycle mechanism or dependency, unchanged blocking composition, and a calibration run during check phase.

### Round 2 - Response to Claude's Rebuttal

Claude's rebuttal resolves most of round one's differences. I accept the dedicated-section placement, the written lockstep clause alongside the mechanical hash checks, the three-state distinction, exact-procedure-or-`not measured` discipline, and refresh-in-place for the active Quality Self-Check. Four synthesis points remain.

#### 1. Use dedicated sections and update the canonical template

There is no conflict between Claude's dedicated `## Advisory Quality Pass` section and my template correction. The dedicated section should own applicability, ordering, measurement, promotion, and prose-only rules; the canonical `## Review Addendum Format` must still show the resulting `#### Advisory (non-blocking)` block in both reviewer examples. Otherwise the skill would define a required output in one section while its self-described active template omits it. The framework explicitly treats example/rule mismatch as a failure source. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Addendum Format`; `.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, sections 2 and 6)

This changes neither `## Review Contract` nor lifecycle composition. The composition rule continues to inspect open required-fix items, while the added template content is prose outside `#### Fix Checklist`. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 6)

#### 2. Scope IDs locally, but retain them for persistent items

I accept Claude's clarification that `AQ-<DIMENSION>-<NN>` identifiers are local artifact labels rather than entries in a cross-issue registry. I reject automatic renumbering of an unchanged item on each refreshed pass. A persistent advisory must retain its ID while it remains in the active Quality Self-Check or review subsection; only genuinely new items receive new IDs. Otherwise an operator instruction issued against a recently observed ID can silently point at a different item after refresh, defeating the deterministic promotion benefit.

This requires no registry or history block. The active artifact is the ID scope, and `## Addendum Log` remains the compact history trail. That fits the live single-active-review-container contract and the framework's preference for one current source of truth. (`C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 7; `.claude/docs/quality-standards.md`, `Part II - Agent Markdown`, section 5)

#### 3. Bound QA by reported risk, not by a random sample of exceedances

Claude is right that QA should not rerun the full 11-dimension pass. Its proposed generic sample is still too weak for the values that actually drive advisory attention. QA should reproduce every reported threshold exceedance, inspect every `not measured` or non-applicable basis, and sample only below-threshold calculations. This is bounded by the emitted risk set rather than by the full changed surface, so it avoids doubling the complete measurement pass while preventing the highest-consequence numbers from escaping verification.

The existing QA pass already checks changed-file coverage and verification gaps; this rule adds evidence validation at that seam without turning advisory exceedances into required fixes. Missing or unsupported evidence is the workflow defect, not the threshold crossing. (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Mandatory QA Reviewer Pass`; `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Contract`)

#### 4. Resolve promotion ownership with phase-appropriate existing checklists

Claude correctly identifies a real ownership seam in the settled "any phase" promotion rule. Before review, no reviewer-owned subsection necessarily exists, and `implement-issue` is not authorized to invent or edit a reviewer's content. During implementation planning or execution, an explicitly promoted Quality Self-Check item should therefore enter the main implementation checklist as a normal mandatory plan item. During review, an explicitly promoted advisory should enter the owning reviewer's `#### Fix Checklist`. Both paths preserve the operator's ability to promote in any phase and reuse the phase's existing mandatory checklist instead of creating a new mechanism. (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`, `## Start Gate`; `## Execution Contract`; `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`, `## Review Standard`, item 7; `## Review Addendum Format`)

Synthesis should sharpen the planning brief's phrase "reviewer Fix Checklist" into this two-route rule rather than pretending a pre-review implementer owns a reviewer subsection. This is a mechanical resolution of the operator-settled promotion intent, not a new decision fork.

After round two, the only substantive choice for synthesis is evidence strictness: I recommend reproducing every reported exceedance while sampling clean calculations. The remaining mechanics are now converged.

## Addendum Log

- 2026-07-12: Wrote the initial independent Codex planning position after the planning grill, grounded in the live check/implement skill seams and framework quality standards; rebuttal remains pending.
- 2026-07-12: Added planning rebuttal round 1 against Claude's independent position; accepted the shared mechanical shape and tightened canonical-template consistency, evidence requirements, QA reproduction, stable advisory IDs, and active-block refresh behavior.
- 2026-07-12: Added planning rebuttal round 2 against Claude's rebuttal; converged on dedicated sections, durable lockstep prose, local persistent IDs, phase-appropriate promotion ownership, and bounded QA, while retaining reproduction of every reported exceedance.
