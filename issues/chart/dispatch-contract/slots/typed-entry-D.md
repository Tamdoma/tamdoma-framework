# Blind notes, fork typed-entry, Q1, slot D

Read 2026-11-12 at HEAD d8314d882d. Paths are under `.claude/`.

## 1. Pick: a, plus the declaration half of c for the three contradicting skills
- A new inline positional skill with the short name (`admin-mini-blueprint`, the first name #585 offers) takes the free text. Its instructions tell the agent to draft the planner's handoff with the resolver, call the Skill tool on the unchanged forked planner, then follow `workflow/orchestrator/mini-blueprint-plan.md`. The agent route stays as it is.
- Reason: a typed inline skill only puts instructions into the main agent's context. The Skill call the agent then makes is a normal call, so PreToolUse opens the record and window. Nothing in the hooks, the planner or its log contract changes, and nothing that blocks changes. The short name comes with it.
- Cost: one new skill folder. It has no script, no log and no output, so it is a third skill shape. `workflow/skill-shape-contract.md` (lane paragraph) only names fork and script, and must name this one.
- I picked b in the opening map. I change the pick because b cannot keep a log: a recordless run's log Write is refused (`hooks/validation/validate-log-route.ts`, `log-facts-context-missing`).

## 2. Rejected
- b (planner becomes positional and forked, plan in the reply): it changes the planner's contract in every place that reads it and drops what the dispatch record gives. Changes needed:
  - planner frontmatter and Step 0 (`skills/admin-design-mini-blueprint/SKILL.md`: `argument-kind`, `inputs`, `output-type: log`, "Read handoff JSON from `$ARGUMENTS`");
  - `workflow/orchestrator/mini-blueprint-plan.md` ("The planner skill owns log emission", "when a skill returns an execution log containing a `## Phase Plan` block");
  - the trigger row in `workflow/orchestrator.md` ("Returned log contains `## Phase Plan` block");
  - the agent route, which becomes a positional call with no handoff, no record, no completion notice and no log.
  - A typed forked run also skips the pretool effort guard, so the planner's opus/high pin is not checked. The short name still needs a rename, because an alias is not typeable (E3).
- c alone: no hook or skill work, but the operator loses the typed start that #585 asks for. Its declaration half is still needed (section 1): set `user-invocable: false` on admin-design-mini-blueprint, admin-create-resume-state and dev-lens-connector. That removes typed entries that are refused today, so it goes to the needs sheet (3a).
- d: ruled out by the 2026-10-17 host probe. No hook can rewrite a typed command into a Skill call.

## 3. Evidence
- E1 better-than-training: `hooks/userprompt/typed-entry.ts` passes every command whose skill is not `argument-kind: handoff`, so a positional entry expands unchanged. Read 2026-11-12.
- E2 better-than-training: the orchestrator's own invoke path is "draft with `bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> … --overlay <json>`, then call the Skill tool" (`workflow/orchestrator/invoke-contract.md`, draft step). Option a's entry is those instructions under a name. Read 2026-11-12.
- E3 practitioner (this session's host skill list, 2026-11-12): the list shows `admin-satellite-approve` and none of its registry aliases (`satellite-approve`, `admin-pbn-approve`, `pbn-approve`, declared in `skills/admin-satellite-approve/SKILL.md` `aliases:`). The host does not offer an alias as a name. This is the model's skill list, not the slash menu. Both come from skill folder names (model-knowledge).
- E4 better-than-training: no precedent in this repo for an inline skill that tells the agent to dispatch another skill. The 7 inline skills each run a script (grep of their SKILL.md for "Skill tool", "handoff", "dispatch", 2026-11-12).
- E5 better-than-training: `workflow/scripts/contracts-verify.ts` `collectSkillFrontmatterFindings` has no rule that an inline skill must declare `lane: script`. It only refuses `lane: script` outside the audited set and `effort` without `context: fork`. Read 2026-11-12.
- E6 better-than-training: the typed name is promised in `skills/admin-select-extensions/SKILL.md` (attach-point stop text and its checklist line) and asserted by `hooks/tests/extension-selection-flow.test.ts` ("post-boundary refusal is terminal and names mini-blueprint path"). Read 2026-11-12.
- E7 better-than-training: host probe of 2026-10-17, Claude Code 2.1.302 (`issues/chart/dispatch-records/forks/typed-skill-entry.md`, Probes). A typed command fires UserPromptExpansion and skips PreToolUse.
- E8 model-knowledge: `user-invocable: false` hides a skill from the slash menu and leaves the Skill tool working. Not re-read in host docs today.

## 4. Pitfalls
- P1 The agent plans inline instead of dispatching. Removed by the entry's text (it drafts and dispatches only, never plans) and by a probe before handoff: type the entry on the real host and show a Skill PreToolUse on the planner with a dispatch record. The probe needs a model call, so it needs the operator's approval.
- P2 The entry hand-writes `outputs.log_path`. Removed by a part of the option: it uses the resolver draft and never names a path. Until the log-path-rule chart lands, the draft reports the field missing, so this leaf depends on that one.
- P3 The short name declared as an alias of the planner would be refused by the hook, which resolves aliases. Removed by a done-criterion: the entry is its own skill, and a `typed-entry.test.ts` case shows it passes.
- P4 No active workspace, so the direct-mode handoff cannot be drafted. Removed by a part of the option: the entry stops with the resolver's own message.
- P5 Two names drift apart. Removed by a done-criterion: select-extensions and its test name the short entry, and the planner's description says it is dispatched by the agent only.
- P6 The new shape fails a check I did not read. Removed by a done-criterion: `bun run hooks:verify` and contracts-verify pass with the new folder.
- P7 Under inline-completion f, an agent Skill call on the entry is recordless and silent. That is correct. State it in the leaf.

## 5. Questions the fork does not ask
- Q-a Should every handoff skill declare `user-invocable: false`, so the menu shows only what can be typed and the hook refusal becomes a backstop? It needs E8 confirmed on the host first.
- Q-b Does the operator want the old long name kept as a typed entry at all? If not, hiding it is one more needs-sheet item.
