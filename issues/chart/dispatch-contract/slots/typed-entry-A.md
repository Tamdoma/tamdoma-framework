# Fork notes, typed-entry, slot A

Written 2026-11-12 before reading B, C, D for this fork.

1. Pick: a. Add one inline positional skill `admin-mini-blueprint` (the operator's first suggested name, `user-invocable: true`, `argument-kind: positional`, no `context: fork`, no `lane`). Its body tells the main agent to draft the handoff for admin-design-mini-blueprint with `inputs.operator_prompt` set to the typed text through the existing resolver (`handoff-resolver.ts draft`, `.claude/workflow/orchestrator/handoff-drafting.md`), then dispatch the unchanged forked planner through the Skill tool (invoke-contract). The typed hook admits it (positional), the host never opens a record for a typed command and, under inline-completion f, posttool would print nothing for it anyway; the Skill call it makes opens the normal record and window. Docs that name the typed command (`admin-select-extensions/SKILL.md` attach-point refusal, `extension-selection-flow.test.ts`) switch to `/admin-mini-blueprint`. Cost: one new skill folder of about ten lines; until log-path-rule lands, the drafted handoff's `outputs.log_path` follows whatever the resolver gives today.
2. Rejected:
   - b (planner positional and forked, plan in its reply): the orchestrator's crash resume reads the planner log (`mini-blueprint-plan.md`, resume section), so the plan must still be saved somewhere; a recordless forked positional log write is refused (`validate-log-route.ts` `log-facts-context-missing`), and the agent route through the Skill tool would hit the recordless completion path. It rewrites the planner contract and the orchestrator runbook to save one typed name.
   - c (hide and ask in words): loses the reported expected behavior (typed entry with a free-text request).
   - d (hook synthesis): ruled out by the 2026-10-17 host probe.
   - Alias only: a registry alias resolves to the same handoff skill, so the hook still refuses it, and the host builds its typed names from skill folders, so an alias is not a typed name (model-knowledge, unprobed).
   - Rename the planner: removes an operator-typed entry (signpost 3a: needs sheet) and changes nothing the new entry does not deliver.
3. Evidence:
   - better-than-training, `.claude/hooks/userprompt/typed-entry.ts` header and `main`, read 2026-11-12: refuses only `argumentKind === 'handoff'` after `resolveSkillAlias`; positional passes unchanged.
   - better-than-training, `.claude/workflow/scripts/contracts-verify.ts` lane rule: lane absent is accepted; `lane: script` must be in the audited set; an inline skill without lane passes.
   - better-than-training, no admin inline skill at HEAD tells the agent to call the Skill tool (grep "Skill tool" over `skills/admin-*/SKILL.md`, 2026-11-12): the entry is the first of its kind, so its proof is a pretool test of the dispatch it makes, not a precedent.
   - better-than-training, `mini-blueprint-plan.md` Scope: the planner owns log emission; the orchestrator owns parsing, approval and walking. Unchanged under a.
4. Pitfalls:
   - The other two `user-invocable: true` handoff skills (admin-create-resume-state, dev-lens-connector) and about 68 handoff skills without the key keep a menu entry the hook refuses. Removing those entries is signpost 3a needs-sheet work, recorded only, outside #585's outcome.
   - A typed `/admin-design-mini-blueprint` still refuses. Removed by: the refusal message names the typed entry when one exists for that skill? That adds a mapping; instead the docs stop naming it, and the refusal stays as is.
   - The entry could drift from the planner's handoff fields. Removed by: it drafts through the resolver, never by hand, and a test types the entry's expansion into a dispatch fixture and sees an admitted planner dispatch.
5. Question the fork does not ask: should `admin-design-mini-blueprint` drop `user-invocable: true` now that it misleads? (Needs sheet under 3a; recorded only.)
