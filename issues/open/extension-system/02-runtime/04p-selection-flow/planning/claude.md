# Position

Both the up-front ask and later add/remove should live in `admin-select-blueprint`, re-invoked, rather than in a new admin skill. The skill already owns the moment where the operator binds a blueprint to the workspace (`.claude/docs/framework-overview.md`, init lifecycle), and re-invocation for adjustment matches how other admin surfaces behave as operator-facing wrappers. Zero new skills is the lowest-complexity shape that satisfies the leaf.

# Recommended Direction

- Extend `admin-select-blueprint`: after blueprint choice, read the blueprint's `extension_points:` (contracts wave), present each offered extension with its `extension.md` description, record answers into the workspace state `extensions.selected` block (contracts wave).
- Add/remove flow: re-invoking `admin-select-blueprint` on a workspace with an active blueprint enters adjust mode — it diffs requested selections against state, and for each change checks the attach-point boundary: allowed strictly before the walk has completed the `after:` phase of that extension's attach point; refused afterwards with a message that names the mini-blueprint escape hatch verbatim ("run admin-design-mini-blueprint for a post-attach-point upgrade"), keeping `mini-blueprint-plan.md` untouched (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).
- Boundary predicate: "attach point passed" = the `after:` phase has a completed verified log per the walk-composition leaf's definition; this leaf consumes that predicate, it does not define it — record the dependency explicitly.
- All state writes go through the same workspace state write path hooks already validate; no direct frontmatter string surgery.

# Risks

- Adjust mode overloads one skill with two behaviors (initial select vs. adjust); mitigate by making adjust mode an explicit subroutine partition within the skill so dispatch stays partitioned per the skill shape contract (`.claude/workflow/skill-shape-contract.md`).
- Race between "operator answers" and "walk advances past the attach point" in a live session; the refusal check must re-read state at write time, not at prompt time.
- If the blueprint offers many extensions the ask becomes a questionnaire; fine for v1 (operator-locked up-front decision), but the prose should group by attach point.

# Simpler Alternative

A separate tiny `admin-manage-extensions` wrapper skill (pbn-wrapper pattern). Cleaner separation of concerns, but it duplicates blueprint+state reading logic that select-blueprint already has, and the operator gains a second command to learn for what is conceptually "change my blueprint selection." Prefer re-invocation; flag the wrapper as the fallback if select-blueprint's structure resists an adjust partition.

# Checklist

- [ ] `admin-select-blueprint` gains the post-choice extension ask reading `extension_points:`.
- [ ] Answers written to `extensions.selected` via the validated state write path.
- [ ] Adjust mode: re-invocation diffs selections, applies pre-boundary changes, appends `extensions.log` entries.
- [ ] Post-boundary refusal message names the mini-blueprint escape hatch; mini-blueprint contract untouched.
- [ ] Boundary predicate consumed from the walk-composition leaf's definition (cross-leaf dependency recorded).
- [ ] Selections survive session-boundary resume (manual proof against the resume runbook).

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
