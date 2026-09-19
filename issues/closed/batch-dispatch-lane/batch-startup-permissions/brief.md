# Brief: batch-startup-permissions

## What
`write-batch`, `arch-template-build-batch` and `design-compose-batch` declare `allowed-tools: [Read, Write, Bash]`, matching the generated pooled slot skills, so their startup `!` line runs without a permission prompt when invoked directly. The body instruction forbidding reads outside `work.items` and any Bash use during execution stays. Direct and pooled startup are verified on the real harness and recorded in the implementation report.

## Why
The startup line runs `bun … inject-context.ts`; without Bash in `allowed-tools` the fork never starts (seed 27). The pooled slots already declare Bash and work.

## Done-criteria
1. Line 9 of the three SKILL.md files reads `allowed-tools: [Read, Write, Bash]`; `meta-batch-slot-*` unchanged.
2. `bun run contracts:verify`, `bun run hooks:parity` and the skill-shape scan pass with no new repo-wide rule about startup lines.
3. The implementation report records the Claude Code version, one direct invocation of `write-batch` with a valid handoff starting without a permission prompt, one pooled slot invocation doing the same, and the pre-change direct invocation showing the prompt.
