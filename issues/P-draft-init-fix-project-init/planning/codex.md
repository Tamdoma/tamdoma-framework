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

Pending rebuttal. This should be written after the peer planning position exists.

## Addendum Log

- 2026-04-23: Wrote initial independent planning position from the seed report, `planning/plan.md`, and `.claude/skills/admin-project-init/SKILL.md`; peer position not read.
