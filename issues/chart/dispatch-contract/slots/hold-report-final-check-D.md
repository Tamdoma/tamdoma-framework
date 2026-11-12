# Final-shape check, fork hold-report, option a, slot D

Read 2026-11-12 at HEAD d8314d882d. Evidence is tier better-than-training (code read today). Paths are under `.claude/`.

- Second writer in the sweeping mutations: buildable. Both sites run inside `withProgression` under the lease lock (`hooks/infrastructure/hook-state-checkpoint.ts` `resolveGateTransition`, `workflow/scripts/advance-phase.ts` main), and that mutation already persists the delete of `skill_dispatches`, a strict-owned field. One correction.
  - C1 When step commit is disabled, `commitStepOutputs` returns `disabled` and commits nothing (`hooks/infrastructure/step-commit.ts`, outcome list in its doc comment). The sweep writer would still list every output of every phase, and none would ever leave. Both writers must skip under the same disabled check, with a fixture for it.
- Completion route: none. `hooks/posttool/skill-completion.ts` `processVerifiedSkillCompletion` commits before `processProgression`, so it has no sweep-then-commit gap.
- Exit test: accepted for files. One correction.
  - C2 Taken keeps unproven roots distinct but gives them no exit rule. "Tracked in HEAD and clean" is a file test. A root needs its own: no untracked or modified path under it (`git status --porcelain -uall -- <root>` empty, the form `hooks/infrastructure/step-baseline.ts` already uses), and missing-once when the root is gone. Add a root case to remover (4).
- Reader sites: two corrections.
  - C3 `admin-project-status` has no script. Its folder holds only `SKILL.md`, and its Process is the agent reading `config.md` and `state.md`. The agent cannot derive liveness by hand. The reader helper needs a runnable command that prints the live list, and the skill's Process names it.
  - C4 The checkpoint result is produced inside the UserPromptSubmit hook (`hooks/userprompt/userprompt-controls.ts`, `resolveCheckpointGate`). The live list must go out through that hook's context output, not through the commit code's stderr. Name that channel in the leaf.
- Ignored path stays listed: none. It differs from my rebuttal R4, and I accept it as the simpler single rule.

Verdict: accept a with corrections C1, C2, C3 and C4.
