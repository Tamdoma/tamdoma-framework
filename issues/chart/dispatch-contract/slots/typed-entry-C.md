# Blind notes: typed-entry Q1, slot C

Evidence detail: slots/work-C-typed-entry.md.

## 1. Pick: a, a thin inline positional entry named admin-mini-blueprint

The operator types `/admin-mini-blueprint <request>`. The entry skill is inline positional, expands into the main-lane conversation, drafts the planner's handoff with the handoff-resolver (overlaying `operator_prompt` from the typed text and, until the log-path-rule chart lands, `outputs.log_path`), dispatches the unchanged forked planner through the Skill tool, then runs the existing mini-blueprint-plan runbook tail. The planner, typed-entry.ts, and the agent route do not change. admin-select-extensions and its flow test repoint to the short name.

Reason: every primitive already exists and is in production. Five positional skills carry the verbatim idiom "draft handoff with the resolver, invoke via the Skill tool", and inline removes the one oddity in that precedent (forked skills calling Skill without declaring it), because the main lane has the Skill tool natively. The planner keeps its record, window, log, gates and resume properties, and the log the runbook parses is untouched.

Cost: one new small skill, the only added part. Typing the long name is still refused, correctly. The entry is the first inline positional dispatcher in the repo, so its shape is new even though its steps are the orchestrator's daily flow.

## 2. Rejected

- b, planner becomes positional and returns the plan in its reply. It breaks Step 0 and all ten inject-context lines, removes the on-disk log that plan parsing and session-crash resume read, and makes the run recordless: no window, no gates, no step-commit, nothing judging the reply. It trades one refusal for a planner, runbook and resume rewrite, and breaks the agent route that works today. Its only win, an honest `user-invocable: true`, is not worth that.
- c, hide typed entry and tell the operator to ask in words. It refuses the expected behavior #585 names, and it needs `user-invocable: false` on about 73 handoff skills on host semantics nobody has probed. If false also hides a skill from the agent's own Skill listing, c breaks the agent route it claims to preserve. Keep only as fallback if the operator declines a new skill.
- d, hook synthesizes a handoff. Impossible on the probed host. No hook can rewrite a typed command into a Skill call (host probe H1, 2026-10-17, carried). Option a is d with the agent doing the synthesis instead of the hook.

## 3. Evidence

- practitioner, .claude/hooks/userprompt/typed-entry.ts, read 2026-11-12: blocks only `argumentKind === 'handoff'` after alias resolution. A positional entry passes with no hook change.
- practitioner, admin-satellite-decommission, its abort and stage2 variants, admin-satellite-publish-cadence and admin-satellite-status SKILL.md, plus _template/SKILL.md and skill-shape-contract.md, read 2026-11-12: the draft-then-dispatch idiom is sanctioned and in production in five skills.
- practitioner, handoff-resolver draft behavior measured at HEAD, 2026-11-12: direct draft leaves `operator_prompt` and `outputs.log_path` MISSING; overlaying both returns a complete resolved draft. No other planner input is needed.
- practitioner, .claude/workflow/orchestrator/mini-blueprint-plan.md, read 2026-11-12: the runbook parses the planner log's `## Phase Plan`, gates on operator approval, and resumes from the log on disk. The planner's log is the contract, which b would delete.
- practitioner, issues/chart/dispatch-records/forks/typed-skill-entry.md Taken and Probes, read 2026-11-12: UserPromptExpansion carries command_name and command_args, decision block stops expansion, and nothing rewrites a typed command into a Skill call.
- practitioner, skill frontmatter census at HEAD, 2026-11-12: exactly 3 skills declare both flags, about 70 handoff skills omit `user-invocable`, and only the planner has a doc trail promising a typed entry (admin-select-extensions SKILL.md and extension-selection-flow.test.ts asserting the literal string).
- practitioner, alias handling in skill-registry.ts and typed-entry tests, read 2026-11-12: the hook resolves aliases, but nothing proves the host offers an alias as a typed command. No option needs that settled, because a's short name is a real skill directory.
- operator, intake #585, read 2026-11-12: the planner callable typed with free text and through the Skill tool, and a shorter name, with admin-mini-blueprint the first example given.

## 4. Pitfalls

- P1 The entry silently stalls after planning if it does not name the runbook. Removed inside the option: the entry's last step runs mini-blueprint-plan, including its operator approval gate.
- P2 The entry hand-writes `outputs.log_path` and that guess fossilizes. Removed by ordering or isolation: land this leaf after log-path-rule fills the path, or isolate the overlay to one line the SKILL.md marks for removal when that chart lands.
- P3 The entry's frontmatter copies a trap: `lane: script` (closed audited set), `effort` (refused inline) or `context: fork` (allowed-tools then hides the Skill call it depends on). Removed inside the option and by contracts-verify, with a done-criterion typed-probe in a disposable project showing expansion, draft and dispatch before handoff.
- P4 An operator typing the long name is refused and never learns the short one. Removed by the admin-select-extensions and test repoint, plus the leaf decides whether the typed-entry refusal reason names the entry skill for this one planner.
- P5 Declarations keep lying for admin-create-resume-state, dev-lens-connector and the 70 omitters. Removed only by a probe before handoff: one scratch skill settles what `user-invocable: false` and `aliases:` actually do on this host (same claude -p form as probe H1). No mass frontmatter edit before that probe answers. Until then the hook refusal is the honest surface for those skills.

## 5. Question the fork does not ask

Does typing the request count as approving the plan? The runbook has a separate operator approval step after the plan exists. The typed flow should state that the typed request starts planning only, and the approval step still runs before any phase dispatch, so a typed shortcut cannot skip the one judgment the operator is there to make.
