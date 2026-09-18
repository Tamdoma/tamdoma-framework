# Design: argument-kind-frontmatter

## Binding decisions, verbatim

### skill-lane-argument-kind/forks/argument-kind-contract.md · Taken
Operator 2026-09-15: accepted the consulted design and handed it to a fixer directly ("No, don't file the issue because I've given it to the fixer directly").
- Static `argument-kind` contract, applied at every layer from one parse. Reason: it adds one necessary fact and removes the wrong machinery instead of guarding it. Foreclosed: runtime inference from capability flags or file existence, `|| true`, extra shell lines.

### skill-fork-lifecycle/forks/argument-kind-lock.md · Taken
Operator 2026-09-18: "2 - we need to fix it here. What is a fixer?"
- B: release the argument-kind contract into this handoff as its own leaf under the settled design (argument-kind-contract.md Taken). Reason: the 2026-09-15 hand-off outside akrogon never landed. Foreclosed: waiting on the outside fix; coordination-only. Supersedes disposition.md option A for #6/#10/#11: completion owner moves to this handoff.

### skill-lane-argument-kind/forks/form-substitution.md · Taken
Settled by disposition.md: verification belongs to the fixer, which is now this leaf. Verify on direct command and Skill-tool dispatch with positional, valid, missing and malformed handoff inputs. A helper-script test alone cannot prove host substitution.

Excluded here: slot pool and render mode (slot-pool-dispatch), completion (subagent-stop-completion).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: mechanical sweep verified by registry parse plus the live two-lane matrix; negative cases (missing, malformed, invalid kind) mandatory; no mock of the host substitution. Agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/skill-registry.ts:17,177`; `.claude/skills/_shared/scripts/inject-context.ts:68` and its emitted order; (B) `.claude/hooks/infrastructure/enforcement/normalize.ts:64-74` and `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:33-46`, applying the parsed kind before handoff parsing and before the mandatory-handoff block, with positional-acceptance and missing-handoff-rejection tests; `.claude/hooks/posttool/posttool-skill.ts:480-489`; the 80 SKILL.md files and `.claude/skills/_template/SKILL.md`; tests under `.claude/hooks/tests/`; checksums as the repo requires.

Interfaces: frontmatter key `argument-kind` with values `positional` or `handoff`; `SkillInfo.argumentKind: 'positional' | 'handoff'`; handoff body line (B) ``!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS"` `` (slot skills use the render form owned by slot-pool-dispatch).

Exclusions: no changes to worker contracts, no new capability flags, no fallback on missing handoff.

Dependencies: none. Edits `inject-context.ts` and SKILL.md files that slot-pool-dispatch also touches; the second to land rebases, no ordering required.

Credentials: none.
