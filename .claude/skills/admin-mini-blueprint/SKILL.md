---
name: admin-mini-blueprint
model: claude-opus-5-5
description: |
  Typed entry point for one mini-blueprint walk. Takes the operator's typed request, drafts the admin-design-mini-blueprint handoff by writing the text as literal data into a handoff file, resolves it through the handoff resolver's --existing-handoff lane, dispatches the unchanged planner through the Skill tool, and follows the runbook's approval-gated walk.
user-invocable: true
argument-kind: positional
---

# admin-mini-blueprint

The request arrives as `$ARGUMENTS`, the raw text the operator typed after `/admin-mini-blueprint`.

## Procedure

1. Draft the `admin-design-mini-blueprint` handoff through the existing drafting steps in `/.claude/workflow/orchestrator/invoke-contract.md` and `handoff-drafting.md`:
   - Write a handoff JSON file carrying `inputs.operator_prompt` set to `$ARGUMENTS` as literal data — the exact typed text, including any quotes, newlines, or path-looking text. Never interpolate the typed text into a shell `--overlay` argument or any other command string; the JSON file carries it.
   - Leave `outputs.log_path` unset; the resolver fills it per `## Planner Log Location` in `/.claude/workflow/orchestrator/mini-blueprint-plan.md`.
   - Draft the handoff's remaining fields with `bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-design-mini-blueprint --mode <blueprint|direct> --existing-handoff <file>`, passing the file you wrote; the handoff's mode is whatever the drafting steps choose for the session.
   - Write the resolved `draft_handoff` as the dispatch handoff at the location `invoke-contract.md` Step 5 names; the planner's log path is `draft_handoff.outputs.log_path`.
2. Dispatch the unchanged `admin-design-mini-blueprint` planner through the `Skill` tool with the handoff path as the argument.
3. Follow `/.claude/workflow/orchestrator/mini-blueprint-plan.md`; its Plan Approval step runs before any phase handoff is written.

## Must Not

- Pass the typed text through a shell argument, overlay string, or any interpolated command — only through the handoff JSON file.
- Restate the planner log path here; `mini-blueprint-plan.md` `## Planner Log Location` owns it.
- Edit or bypass `typed-entry.ts` refusals; this skill exists because the planner name must stay refused.
