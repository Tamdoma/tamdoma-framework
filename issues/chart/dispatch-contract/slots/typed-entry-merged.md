# Merged notes: typed-entry

Merged by A, 2026-11-12, from typed-entry-A.md, -B.md, -C.md, -D.md. Tags name the slots that wrote the line.

## Options

- a (A,B,C,D): a new inline positional skill `admin-mini-blueprint` (#585's first suggested name), `user-invocable: true`, no `context: fork`, no `effort`, no `output-type`, no `lane: script` (A,B,C,D). The operator types `/admin-mini-blueprint <request>`; the entry tells the main agent to draft the planner's handoff with the resolver, `inputs.operator_prompt` set to the typed text as literal data (B), dispatch the unchanged forked planner through the Skill tool, then follow `mini-blueprint-plan.md`, whose operator approval step still runs before any phase handoff (B,C,D). typed-entry.ts, the planner, its log and the agent route are unchanged (A,B,C,D). admin-select-extensions and `extension-selection-flow.test.ts` repoint to the short name (A,B,C,D). Under inline-completion f the entry needs no completion (A,B,D). Cost: one small new skill folder; it is the first inline skill that dispatches another skill (A,B,C,D), and `workflow/skill-shape-contract.md` names only fork and script shapes, so it must name this one (D).
- b (rejected A,B,C,D; D changed its map pick): the planner becomes positional and forked and returns its plan in its reply. Breaks Step 0 and the inject-context lines, removes the log that plan parsing and crash resume read, a recordless log write is refused (`validate-log-route.ts` `log-facts-context-missing`), forked positional completion stays log-based so it would print NO_LOG, the typed run skips the effort guard, and the short name still needs a rename (A,B,C,D).
- c alone (rejected A,B,C,D): loses the typed start #585 asks for. Fallback only if the operator declines a new skill (B,C).
- d (rejected A,B,C,D): ruled out by the 2026-10-17 host probe.
- alias only (rejected A,B,C,D): the hook resolves aliases to the same handoff skill and refuses; the host builds typed names from skill folders: this session's host skill list shows `admin-satellite-approve` and none of its registry aliases (D E3); the installed host is a compiled binary with no documented alias guarantee (B F8).

## Evidence

- better-than-training, `typed-entry.ts` `main`: refuses only `argumentKind === 'handoff'` after `resolveSkillAlias`; a positional entry passes unchanged (A,B,C,D).
- better-than-training, the draft-then-dispatch idiom (resolver draft, then Skill tool) already lives in positional forked skills: admin-satellite-decommission and its abort and stage2 variants, admin-satellite-publish-cadence, admin-satellite-status (B,C); `invoke-contract.md` draft step is the orchestrator's own route (D). No inline skill does it yet (A,B,C,D).
- better-than-training, resolver draft measured at HEAD: a direct draft for the planner leaves `operator_prompt` and `outputs.log_path` MISSING; overlaying both gives a complete draft (C).
- better-than-training, `mini-blueprint-plan.md`: the planner owns log emission; the orchestrator parses `## Phase Plan`, asks approval, walks and resumes from the log (A,B,C,D).
- better-than-training, 2026-10-17 host probe H1 (Claude Code 2.1.302): a typed command fires UserPromptExpansion, expands the skill's instructions into the conversation and skips PreToolUse (A,B,C,D).
- better-than-training, `contracts-verify.ts`: an inline skill without `lane` passes; `lane: script` must be in the audited set; `effort` needs `context: fork` (A,B,C,D).
- New, A after the notes: the session's needs row N4 lists "typed entry stops refusing user-invocable skills (#585)" as a foreseen change to what blocks; under a the refusal is unchanged, so that N4 item is not consumed. N4 also lists the resolver's `outputs.log_path` fill (#594, now chart log-path-rule).

## Pitfalls and what removes them

- The entry hand-writes `outputs.log_path` (A,B,C,D). Removers differ: an isolated overlay line marked for removal when log-path-rule lands (C); make this leaf wait on log-path-rule (D, which waits on N4); resolver-owned outputs (A,B). A's merge: the entry tells the agent to draft through the orchestrator's existing handoff-drafting steps for the planner, the same steps the agent route uses today, so whatever fills `log_path` for the agent route fills it for the typed route, and log-path-rule's fix reaches both with no dependency and no second path rule.
- The typed request is taken as plan approval (B,C). Removed: the entry ends by following the runbook, whose approval step runs before any phase handoff; a done-criterion checks the entry text names that step (not exact prose).
- The agent plans inline instead of dispatching (D). Removed by the entry's text and a deterministic check that the draft plus Skill call admits a planner dispatch (pretool test); a live typed run on the host needs a model launch, so it needs N1 and a grant (D,B).
- Frontmatter traps: `lane: script`, `effort`, `context: fork` (C,B). Removed by contracts-verify and `bun run hooks:verify` passing with the new folder (C,D).
- The short name declared as an alias would be refused (D). Removed: it is its own folder, and a `typed-entry.test.ts` case shows it passes (B,D).
- No active workspace (D): the entry stops with the resolver's own message.
- Other declarations keep promising a refused typed entry: admin-create-resume-state, dev-lens-connector, about 70 handoff skills without the key, and the planner's own long name (A,B,C,D). `user-invocable: false` on them removes typed entries: needs sheet under signpost 3a (A,B,C,D); C wants a host probe of what `user-invocable: false` and `aliases:` do before any mass edit; B wants it after a Needs decision. Their typed workflows (resume parking, Lens) are not served by the planner's entry (B).
- A typed long name is refused and does not name the short one (C asks; A keeps the refusal as is, docs stop naming the long name).

## Points where slots differ

- `log_path` handling: overlay (C), wait on log-path-rule (D), resolver/orchestrator-owned (A,B).
- Hiding the other declarations: needs sheet only (A), needs sheet plus a host probe first (C), Needs decision with an inventory (B), the three contradicting skills now via the needs sheet (D).
- Whether the long-name refusal names the short entry (C asks; A no).
