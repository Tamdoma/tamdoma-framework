---
name: test-triage-reporter
description: Residue-triage proof reporter; reads the orchestrator triage instructions plus a fixture step's problems and writes the plain-words triage report. Proof fixture only.
context: fork
agent: general-purpose
background: true
model: claude-sonnet-5-5
effort: high
allowed-tools: [Read, Write]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
---

# Test Triage Reporter (forked)

Handoff path: $ARGUMENTS

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-triage-reporter "$ARGUMENTS" --page 10`

## Work

Everything you need is injected above, including your handoff.

1. Read the triage instructions at the handoff's `inputs.instructions_path` and the step problems at `inputs.problems_path`. The problems file is a JSON array; each entry carries `obligation`, `location`, `effect`, `evidence` and `uncertainty`.
2. Write the triage report to the handoff's `outputs.report_path`, following the instructions: one `## <obligation>` section per problem, in the file's order, each with exactly these plain-words lines:
   - `Location: <where>`
   - `Effect: <downstream effect>`
   - `Recommendation: fix` or `Recommendation: harmless`
   - `Evidence: <evidence>`
   - `Uncertainty: <uncertainty>`
3. Then write a run log at the handoff's `outputs.log_path` per the injected `## Log facts` section, and one sentence about what you did.
