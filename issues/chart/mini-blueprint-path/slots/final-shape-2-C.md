# Final-shape check 2: mini-blueprint-path (slot C)

## walk-gates-carry-phase

1. **Minor target mismatch on `admin-mini-blueprint/SKILL.md` and leftover planner-edit wording in `design.md`.**
   - `brief.md` ("What") says `.claude/skills/admin-mini-blueprint/SKILL.md` *"loses any line that leaves the walk handoff mode to the drafting steps"* (and `design.md` "Owned" lists it). On main, `.claude/skills/admin-mini-blueprint/SKILL.md` (`Procedure` step 1) has no line about walk phase handoffs; the *"whatever the drafting steps choose"* clause governs only the **planner's own** `admin-design-mini-blueprint` handoff (`draft admin-design-mini-blueprint --mode <blueprint|direct>`).
   - `design.md` (standing-design paragraph) still says *"except the planner and entry-skill text"*, contradicting `design.md` "Exclusions" (*"no edit to `admin-design-mini-blueprint/SKILL.md`"*).
   - **Consequence:** An implementer looking for a walk-handoff mode line in `admin-mini-blueprint/SKILL.md` finds none (or guesses whether to rewrite the planner's own `--mode <blueprint|direct>` line to `--mode direct`). Clarify whether that planner-handoff line switches to `--mode direct` or drop `admin-mini-blueprint/SKILL.md` from "What"/"Owned", and drop *"planner and"* from `design.md`'s standing-design paragraph.

All other corrections (`--mode direct` + no `--phase` scoping, `Design Request Walk` exception, `effectiveProject` reading overlay `project_name`, `phase: completed` handling in `validateResolvedTarget`, two-handoff admission/bind/completion proof, repair-handoff admission checks, and `readiness.yaml` criterion 6 fix) hold against main `79ddb36cf2`.

## handoff-inputs-checked

none
