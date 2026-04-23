# Position

The root issue is a contract mismatch in `admin-project-init`: the skill advertises initialization of the root control plane, but Step 0 currently proves only that `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`. That marker is useful evidence that the framework touched the repo, but it is not evidence that the root `/.spec/` control-plane files still exist.

The planning decision should treat init as a convergence operation. If the command exits successfully, the repo should be in the required terminal state: framework marker present, `/.spec/config.md` present, `/.spec/orchestrator/state.md` present, and `/.spec/learnings/corrections.md` present. The phrase "Framework already configured" should be reserved for that terminal state only.

The best planning choice is auto-repair for drifted states. This matches the command's bootstrap role, avoids requiring users to understand framework internals, and fixes both asymmetric partial states: marker without `/.spec/`, and `/.spec/` without marker. The repair must be narrow: create only missing required artifacts, preserve any existing files, and avoid adding broader health-check behavior.

# Recommended Direction

Rewrite the planning contract around explicit state classification:

1. Inspect both independent parts of the terminal state:
   - marker in root `CLAUDE.md`
   - required Direct mode files under `/.spec/`
2. Classify the repo as terminal, fresh, or drifted.
3. For terminal, report "Framework already configured" and stop.
4. For fresh, run the existing Direct mode bootstrap path.
5. For drifted, auto-repair the missing required pieces and then report that the framework root control plane was repaired or initialized.

This should be expressed in `.claude/skills/admin-project-init/SKILL.md` as the operative instruction. The implementation should not introduce a second required-file list outside the skill text unless that is unavoidable in a later code surface. For this framework repo, the skill definition itself is the behavior contract.

The implementation plan should explicitly cover these cases:

- marker present and all required `/.spec/` files present
- marker absent and all required `/.spec/` files absent
- marker present and `/.spec/` absent
- marker present and one required `/.spec/` file missing
- marker absent and one or more required `/.spec/` files present

# Risks

The main risk in auto-repair is accidentally overwriting user-edited framework files. The planning brief should prevent that by requiring creation of missing artifacts only. Existing files should be preserved unless a later implementation phase finds a specific reason to modify them.

A second risk is letting "drifted" turn into a general audit concept. This issue should not validate every possible `.spec` subtree, workspace, blueprint, or downstream artifact. It should only check the root control-plane files that `admin-project-init` owns.

A third risk is ambiguity around marker-missing, structure-present repos. Treating that as simple fresh init could be okay if the command only adds the missing marker and missing root files, but the plan should name it as drift so future maintainers do not recreate a one-sided state check.

# Simpler Alternative

The simpler acceptable alternative is loud-fail for drifted states: when marker and required files disagree, stop with a diagnosis naming the missing artifacts.

I do not recommend that as the primary plan because the required repair is small and within the command's ownership. Loud-fail would protect against overwrites, but the same protection can be achieved by an additive-only repair rule. Since this command is the canonical bootstrap, users reasonably expect it to make the repo usable when required pieces are missing.

# Checklist

- [ ] Treat the current marker-only Step 0 as the defect source.
- [ ] Define terminal state as marker plus required Direct mode root files.
- [ ] Reserve "Framework already configured" for terminal state only.
- [ ] Choose auto-repair as the planning default for drifted states.
- [ ] Require repair to create missing artifacts only.
- [ ] Preserve existing `/.spec/` files and the existing marker format.
- [ ] Cover marker-only drift and structure-only drift.
- [ ] Keep scope limited to `.claude/skills/admin-project-init/SKILL.md` unless implementation discovers a coupled command file.
- [ ] Verify fresh and fully configured behavior remain unchanged.

## Rebuttal Addendum

Claude's independent position is directionally aligned with the core planning decision: `admin-project-init` should be judged by terminal-state convergence, not by marker presence alone, and drifted states should be repaired additively rather than treated as already configured. I agree with the important strengthening that the shipped `.claude/workflow/.spec-template/` skeletons make auto-repair materially safer: creating missing framework-owned root files is not guesswork when the framework already owns canonical templates for those files.

The main refinement I would make is to keep the implementation contract slightly less prescriptive than Claude's five-state table implies. The plan needs explicit behavioral coverage for fresh, terminal, marker-only drift, structure-only drift, and partial missing-file states, but implementation does not need to encode those as five named branches if a simpler terminal-signal loop is clearer. The invariant matters more than the classifier shape: inspect the marker plus the three required files, create only missing owned artifacts, add the marker only when absent, and reserve "Framework already configured" for the all-present entry state.

I also would not make per-file output on every run a hard planning requirement unless synthesis decides reporting is part of the user-facing fix. Specific diagnosis is necessary for loud-fail and useful for repair, but the seeded defect is caused by a false no-op, not by insufficient progress logging. A narrower acceptance rule is enough: drift repair must not print "Framework already configured", and it must report enough information to show which required artifacts were missing or created. Requiring "Already present" lines for every terminal run risks turning a minimal skill-text fix into an output-format contract.

I am cautious about Claude's suggestion to remove or fold the standalone Integration Mode narrative. The planning brief should absolutely prevent Integration Mode from bypassing the terminal-state check, but deleting that section could be unnecessary scope if the existing skill uses it to explain expected bootstrap behavior. The safer planning decision is to require one shared pre-state check before any mode-specific prose or action, then let the implementation phase decide whether the existing Integration Mode wording should be rewritten, moved, or left in place with corrected gating.

I agree with the loud-fail carve-out for missing `CLAUDE.md`. The current skill already treats root `CLAUDE.md` as a precondition, and creating or reconstructing that file would exceed this issue. The synthesized plan should distinguish that missing project file from drift among framework-owned artifacts: missing `CLAUDE.md` is a precondition error; missing marker or missing root `/.spec/` files are repairable init drift when `CLAUDE.md` exists.

Net: Claude's evidence reinforces auto-repair, non-overwrite, and template-based creation. Codex's remaining concern is scope control. The final plan should specify the terminal-state invariant and required cases, but avoid mandating a particular internal branch taxonomy, verbose always-on reporting, or deletion of existing explanatory sections unless those edits are the smallest clear way to fix Step 0.

## Second Rebuttal Addendum

Claude's rebuttal makes the strongest version of the more prescriptive plan, and I agree with several of its upgrades. The synthesized plan should name `.claude/workflow/.spec-template/` as the source for missing framework-owned skeletons, explicitly fail when `CLAUDE.md` itself is absent, preserve existing `CLAUDE.md` content when adding the marker, and draw a hard boundary around the marker plus the three required Direct mode root files. Those points make the repair safer and better grounded without expanding the issue.

I still disagree that the five-state table must become the authoritative implementation shape. It is valuable as a verification matrix, but making the named states the contract risks optimizing the plan around branch labels instead of the invariant. The implementation can be simpler and less fragile if it computes four terminal signals, handles the missing-`CLAUDE.md` precondition, and then applies one additive convergence rule. The final brief should keep the five concrete cases in acceptance tests, while allowing the implementation to use the smallest clear structure that satisfies them.

On per-file reporting, Claude is right that repair should be observable. The part I would narrow is "on every run" and the exact "Already present" wording. The plan should require drift and bootstrap runs to report the missing or created artifacts clearly, and terminal runs to preserve the existing "Framework already configured" outcome. If implementation naturally emits per-file present/created lines, that is fine, but planning should not freeze an output transcript unless a consumer contract requires it.

On Integration Mode, I agree the current duplicated detection story is dangerous, but I still would not pre-decide deletion before implementation reads the skill text in full. The requirement should be: there is one terminal-state gate, and no Integration Mode prose or branch can bypass it. If deleting the section is the smallest way to achieve that, delete it. If rewriting it as an explanation under the shared gate is cleaner, that should remain allowed. The bug is duplicate authority, not the mere existence of a named explanatory section.

So the remaining disagreement is not about the fix direction. It is about how much implementation shape the planning phase should lock in. My recommended synthesis is a merged path: adopt Claude's concrete safety evidence and explicit `CLAUDE.md` preservation rules, keep Codex's scope restraint, and express the five drift shapes as required behavioral coverage rather than as mandatory branch architecture or mandatory always-on output formatting.

## Addendum Log

- 2026-04-23: Wrote initial independent planning position from the seed report, `planning/plan.md`, and `.claude/skills/admin-project-init/SKILL.md`; peer position not read.
- 2026-04-23: Added rebuttal to Claude's independent planning position.
- 2026-04-23: Added explicit second-round response to Claude's rebuttal at user request.
