# Merged map: batch-dispatch-lane

Destination (both): a generated batch handoff dispatches through the Skill lane, supplies every read path its workers need, writes a log the lane accepts, and leaves no pending-read entry that cannot clear.

## Forks

### F1 Log naming (seed 24)
- (both) Generator-owned log basename: date-prefixed, lowercase-hyphenated, containing the handoff id, validated against the lane before any handoff is written; exit 1 naming the offending path. Handoff ids stay as the caller passes them.
- (B) A date prefix alone is insufficient: the lane at `validate-spec-path.ts:171` permits only `[a-z0-9-]` after the date, and the script's own usage example (line 12) contains uppercase and underscores. Normalize and reject normalization collisions across rounds and batches.
- (A) Widening the lane is off route; it moves the rule into every reader.
- (B, P4) Plain-Markdown batch logs evade the DONE collision check at `pretool-skill.ts:70-73`; the naming contract must not reuse a completed run's log.

### F2 Explicit read paths per work item (seed 26)
- (both) Prep owns the read inputs; the generator preserves them and validates them before dispatch.
- (B) The generator already preserves arbitrary unit fields (`make-batch-handoffs.sh:82-86`); the loss is upstream in `write-content/subroutines/prep/init-manifest.md:55-103`, which omits the spec source path from rows. Bind row `spec_path` to the unit subroutine's `unit_spec_path` (`units/legal-page.md:18`).
- (B) The other two batch families also demand `spec_path` and `path` in turn 1 (`arch-template-build-batch` and `design-compose-batch` SKILL.md:38-44) while their prep contracts (`compute-template-batches.md:88-104`, `page-planner.md:138-156`) emit no read inputs, and `path` is often a future output name, not a readable input. Fixing writing alone leaves the class alive.
- (A) Do not force a spec file on families that have none; the field set per family comes from what its injected subroutines read.
- Open question for the operator: fix the three families in this chart, or writing only.

### F3 Startup-line permissions (seed 27)
- (both) The three direct batch skills declare `allowed-tools: [Read, Write]` while their startup line runs `bun`; parents that dispatch fine declare Bash.
- (B) The pooled slot entry `meta-batch-slot-1/SKILL.md:7` already declares `[Read, Write, Bash]` and `make-batch-slots.sh:19` generates it so; the pooled launch is not affected. Seed 27 is about direct invocation of the worker skills. `allowed-tools` is permission preapproval for the injected startup command, not a runtime sandbox (Claude Code docs, skills permission checks on injected commands, read 2026-09-18).
- (A) Keep direct invocation working by adding Bash to the three declarations and add a shape test: any SKILL.md with a `!` startup line declares Bash. The worker's no-Bash execution instruction stays prose.
- Open question for the operator: keep direct invocation (add Bash) or make pooled slots the only dispatch surface (delete the direct startup lines).

### F4 Pending log entries (seed 25)
- (B, P1) Case 1 is already handled at HEAD: `skill-completion.ts:67-80,503-518` clears pending entries when the worker returns with no log, and `hook-state-tracking.ts:471-514` reconciles dead entries. Not a leaf.
- (both) Case 2 is live: `posttool-read.ts:42-57` rejects every bounded read of a frontmatter-less file, locked by `posttool-read.test.ts:117-127`. Batch logs are plain Markdown by contract (`write-batch/SKILL.md:63-73`).
- (A) Option: batch logs carry frontmatter like every other log, so the existing rule applies. (B) Option: accept a bounded read that covers the whole plain file, keep frontmatter coverage for structured logs; a frontmatter-only fix misses historical plain logs.
- (both) No blind reset, TTL, or drop command.
- (B) A suppressed repeat Read (harness answered "file unchanged") gives the hook nothing to observe; measure before designing an acknowledgment. (A) Off route for this chart.

## Pitfalls
- (B) `tests/batch-scripts.test.ts:50-78,113-145` validates handoff shape with placeholder prefixes and `.temp` logs; it does not exercise the lane. New tests need realistic lane validation and a missing-source failure before any handoff is published.
- (A) The manifest contract is shared by six prep subroutines; a field required for all breaks four.

## Off route
- Seed 29 (fields absent on main). Harness repeat-Read suppression. Concurrency, slot pool, SubagentStop ownership, log-format migration. Output-path-guards owns Bash classification and report paths; shared lane function is coordination, not a dependency.
