# Brief: log-facts-reader

## What
Skill logs carry their machine facts in the existing log frontmatter. The facts are:
- coverage: `complete`, or residue with named obligations
- per-unit results, where phase-outcomes needs them
- the structured inventory of dynamic outputs
- the actual local-plan references

The requested route comes from the handoff, not the log. The log body is free prose.

One content parser reads these facts from supplied log bytes plus invocation context: the handoff's requested route and dispatched unit ids (B). A disk wrapper calls the same parser for post-write consumers (B). The log-route gate validates the proposed bytes before the write lands, never the disk revision (B). Three places use it: completion (`skill-completion.ts:152` and `log-coverage.ts`), phase sequence (`validate-phase-sequence.ts:321,372`) and the log-route gate. `validate-log-route.ts` drops its form rules (the `## Summary` heading, Coverage-last, and Route-before-Summary at `:81-129,158-168`). It keeps its function checks: the skill resolves, the referenced route and subroutines exist, the outcome is valid, and residue names obligations.

The facts contract is defined once, next to the reader. It reaches workers three ways: through `buildContext` (`context-build.ts:203-238,278-281,337-345`, slot rendering included), through the positional-skill path and through the script-writer paths (`invoke-contract.md:129,133`). Templates stop restating it. In-flight logs in the old body format pass through one explicit conversion boundary.

Outcome: every batch worker and subroutine writes a log the gate accepts, whatever its body headings.

Produces for dependents, through the reader's exported interface:
- unit outcomes and the output inventory, for deliverable-obligations
- unit outcomes, for unit-outcome-evaluator
- worker log facts, for agent-content-extraction
- the shared LogFacts contract in design.md, which keeps every unit's result and outputs independent of whole-log coverage (B)

## Why
- #136: `design-shape-extraction-batch`'s template lacks `## Summary`/`Coverage:`, so every batch halts on the log-route hook.
- #142: `composition-slot-audit`'s log instructions conflict with the hook.
- #130: completion and verification read deliverables from body layout. Six batch skills and the impeccable phase subroutines restate a template that drifted from the hook.
- Scripts must read facts from one structured place, never from prose layout.

## Done-criteria
1. Logs with valid frontmatter facts are accepted by the log-route gate with those facts read correctly, whatever the body. The bodies tested are the exact #136 batch log body (no `## Summary` or `Coverage:` line) and the #142 composition-slot-audit log body. A log with missing or contradictory frontmatter facts is rejected as unresolved, with a repair request naming the missing fact, and is never treated as complete. Proven by the leaf's own tests in `bun run hooks:selftest`.
2. Completion, phase sequence and the log-route gate all read coverage through the one exported reader. No other parser of `Coverage:` or body headings is left in `.claude/hooks/` (`git grep` is empty outside the conversion boundary).
3. The rendered context for a batch slot, a positional skill and a script writer each contains the facts contract text. That text is generated from the same definition the reader validates against. `design-shape-extraction-batch` SKILL.md, `composition-slot-audit.md`, the six batch skills, the impeccable phase subroutines and the skill authoring template no longer restate the log format. Proven by the leaf's own `context-build` test and `bun run contracts:verify`.
4. The log-route gate judges the bytes about to be written (B). A first Write of a log with valid facts is accepted while no file exists on disk. An Edit that changes valid facts into invalid ones (for example coverage residue with no obligations) is rejected although the disk revision is valid. An Edit that repairs an invalid disk log is accepted. Proven by the leaf's own hook tests in `bun run hooks:selftest`, sending real PreToolUse Write and Edit payloads through `index.ts`.
5. A log whose units differ from the handoff's dispatched unit ids (one missing or one extra) is rejected as unresolved and names the ids (B). A residue log still yields every listed unit's result and outputs (B). Each unit's `result` is one of `done`, `failed` or `not_run`, and a review with a negative judgment reads as `done` with its `findings[]` (A,B). Any other result value is rejected as unresolved (A,B).
6. An in-flight log in the old body format, with `Coverage:` last in `## Summary`, crosses the conversion boundary into the same facts. A log in neither format is a named error.
7. One real model run of a batch worker uses the rendered slot context and writes a log that the shared reader accepts with correct coverage and unit facts. The run uses `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the worker child on Sonnet 5.5, the launch mode proven in the 2.1.292 launcher proof (verifier-boundaries chart) (B). The report records the model, date, capture command and the recorded log. This proves the injected contract text is enough for a real writer.
