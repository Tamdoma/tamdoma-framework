# Fold-shape merged notes (A, B, C)

## Q1 shape and plan home
- a. positional + fork (opus, high), fork writes the plan file under `.spec/[workspaces/<ws>/]user/mini-blueprint/` and replies with its path (A,C). Reason: the file is the one source, no full-YAML transfer; probe shows fork Write is admitted. Cost: planner holds Write; edits after approval-time need the main session to update the same file (C).
- b. positional + fork read-only (`Read, Glob, Grep`), main session writes the plan file before any phase handoff (B). Reason: least privilege, malformed plans never land, edited YAML is what gets persisted. Cost: full YAML rides in the reply and is copied by the main session.
- c rejected (A,B,C): typed `/admin-mini-blueprint` refused by typed-entry.ts `main`.
- d rejected (A,B,C): contracts-verify `collectSkillFrontmatterFindings` refuses effort without fork (T45); W3/H-A lock.
- e rejected (A,B,C): signpost 3a; B adds inject-context.ts exits 1 on raw prose.

Evidence:
- P1 free hook probe 2026-11-27 (A,B,C each ran one): `user/mini-blueprint/` root and active-workspace paths pass `decideSpecPath`, `validateOrchestratorWork` (main and fork callers, B), `validateLogRoute`; the `logs/admin-mini-blueprint/` path is blocked by log-route `log-facts-context-missing` with no dispatch (A,B). The workspace path is refused with no active workspace or a different one (C).
- P2 paid probe 2026-11-27 (A): Claude Code 2.1.332, `claude -p '/probe-fork Plan "geo pages" redesign'` in a scratch project with a positional fork skill (haiku, effort high, Write): child transcript `isSidechain: true`, `output_config.effort: high`, model from frontmatter, Write admitted, file kept the quotes verbatim; parent `num_turns: 0`, `local_command: custom`, the fork's reply went straight to the user and the main session took no turn. Limit: print mode; interactive not observed (C asks for an interactive probe).
- `skill-completion.ts` `resolveSkillLogPath` treats a `Log:` line in a reply as a skill log (C): the handback must not use the `Log:` label.
- Precedent: `validate-orchestrator-work.test.ts` "main session writes the technical-seo-fix execution plan under the workspace user lane" (C).

Pitfalls and removers:
- Main session does not continue after the typed fork (P2): the reply names the plan path and tells the operator to reply to start approval; runbook `## Scope` names the plan-file trigger (A).
- Plan identity on resume: per-walk filename (UTC seconds plus normalized slug); resume uses the exact path from the handback or the approval record, and asks when ambiguous instead of picking the newest file (A,C).
- Edited plan: the main session writes the edited YAML into the same plan file before the first phase handoff (B,C).
- Hostile typed text: slug normalization `[a-z0-9-]+` and fixture tests with quotes, newlines, `../` and `Plan_V2 New FAQ` against the real judges (A,B,C).
- Fork has no caller history: the planner asks for a missing essential detail instead of guessing (B,C).
- Prose requests: the agent invokes `Skill(admin-mini-blueprint, "<request>")` with no planner handoff (B).

Open questions: B asks for a fallback tree if the probe disproves the pick; C asks whether storage needs to move at all (a registered log lane passed path judges with synthetic metadata, but log-route still blocks without a dispatch).

Points where slots differ: a vs b (who writes the plan file); whether an interactive probe is needed (C) or the design should assume the operator's next reply starts the walk (A).

## Q2 quickref
- Fold the scheduling example (`parallel-with`, `work.items`, `parallel_max`) into SKILL.md with `deliverable_dir`, delete `kit/quickref.md` and the `kit:` key (A,B,C). Retarget `handoff-inputs-checked.test.ts` and `variant-handoff-examples.test.ts` to the surviving SKILL.md (B,C).

## Q3 effort pin
- Rename the key in both `EFFORT_ORACLE` and `OPERATOR_2026_09_23`, keep basis operator-2026-09-23 W3/H-A (A,B,C); the dated map is a live assertion, git keeps the old spelling (C).

## Q4 orphaned shape text
- Delete the inline dispatching-entry paragraph only, keep the rest of the lane subsection (A,B,C); drop `admin-mini-blueprint` from `INLINE_POSITIONAL_SKILLS` in `posttool-skill.test.ts` and the phrase assertions in `mini-blueprint-entry.test.ts` (B,C).
