# What separates a positional invocation from a handoff dispatch?

## Question
Q1: Nothing in the lane tells a name argument from a handoff path. Declare a static per-skill contract `argument-kind: positional | handoff` in frontmatter, parsed once at `skill-registry.ts:177` and applied by injection, `normalize.ts:66` and `posttool-skill.ts:480-489` (A), or infer at runtime from `user-invocable`, `context: fork`, or whether the argument resolves to an existing file (B)?

### Carries
- Operator 2026-09-15: "Consult with codex about the most elegant way to solve the issue. Do not any add lines of code that shouldn't be there."
- Operator 2026-09-15: "No, don't file the issue because I've given it to the fixer directly."
- Both documented argument path forms in `invoke-contract.md:124` stay supported for handoff skills.

## Findings
- (both) Layers L0-L4 inventoried in INTAKE.md. No `user-invocable` check exists under `.claude/hooks/`.
- (B) Capability metadata is not invocation origin: admin-activate-workspace has `context: fork` (:17), `user-invocable: true` (:19) and is always called with a name (startup.md:20, blueprint-call.md:42, invoke-contract.md:56). File existence cannot establish intent and lets a missing dispatch file evade `handoff-schema.ts:43`.
- (both) Minimal admin-activate-workspace diff: A1 add `argument-kind: positional` at :19; A2 delete both `!` blocks at :22 and :25; A3 change :79 to "Validate $ARGUMENTS and resolve the target...". Net-negative diff, no shell added. Deleting the blocks alone cannot bypass the unconditional handoff-schema rule, so the registry/hook change is required for the local diff to work.
- (both) Handoff skills: one inject-context call on bare `$ARGUMENTS`, the script emits the handoff text it already reads at `inject-context.ts:68`. Removes `${ARGUMENTS#/}` from generated shell, closes #6.
- Disagreements: none after B's F2 correction replaced A's original "user-invocable AND existing file" discriminator.

## Taken
Operator 2026-09-15: accepted the consulted design and handed it to a fixer directly ("No, don't file the issue because I've given it to the fixer directly").
- Static `argument-kind` contract, applied at every layer from one parse. Reason: it adds one necessary fact and removes the wrong machinery instead of guarding it. Foreclosed: runtime inference from capability flags or file existence, `|| true`, extra shell lines.
