# Rebuttal: typed-entry, slot C

## Options and evidence

- None, including the new N4 line. Checked: under a the typed-entry refusal is unchanged, so the N4 item "typed entry stops refusing user-invocable skills" is correctly not consumed, and the hiding question for the other declarations stays a needs-sheet item. Practitioner, forks/signposts.md Needs N4 and typed-entry.ts, read 2026-11-12.

## Pitfalls

- D1 One disagreement on A's log_path merge, on its reason, not its outcome. Nothing fills `outputs.log_path` for the agent route today. The resolver measured at HEAD returns it MISSING (slots/work-C-typed-entry.md), invoke-contract.md's draft step only says write it under `/.spec/`, input-resolution.md shows a bracketed placeholder, and the planner's concrete formula lives only in mini-blueprint-plan.md's locate step. So "whatever fills it for the agent route fills it for the typed route" is true only in the weaker form: the same agent hand-writes it on both routes until log-path-rule lands. That still gives no dependency, but only if the entry text states no path rule of its own and just points at the existing draft step and runbook. If the entry SKILL.md carries an explicit overlay instruction with the formula, that is the second rule A says does not exist, and my isolated-overlay remover is back. The leaf needs that as a stated condition, not an assumption. Practitioner, .claude/workflow/orchestrator/invoke-contract.md, input-resolution.md and mini-blueprint-plan.md, read 2026-11-12.
- None on the other pitfalls.

## Points where slots differ

- D2 I keep my ask on the long-name refusal. Docs stopping naming the long name does not reach an operator who already knows it, and the generic refusal then sends them to the agent-dispatch workaround when a self-serve entry exists. typed-entry already resolves the specific skill before refusing, so naming `/admin-mini-blueprint` in that one refusal reason is a string, not a mechanism. Practitioner, .claude/hooks/userprompt/typed-entry.ts, read 2026-11-12.
- None on the rest. I withdraw my overlay remover in favor of A's merge under D1's condition, and my probe-first condition on hiding the other declarations stands as merged.
