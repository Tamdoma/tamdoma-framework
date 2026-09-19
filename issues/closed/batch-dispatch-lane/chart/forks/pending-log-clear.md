# Pending log clear

## Question
Q4 · How does a plain-Markdown batch log clear its pending-read entry: by giving batch logs frontmatter, or by accepting a bounded read that covers the whole file?

### Carries
- Lock: no blind reset, TTL or drop command; a pending entry clears only on an observed read.
- Lock: seed 25 case 1 is already handled (skill-completion.ts:67-80, hook-state-tracking.ts:471-514).
- Related: forks/log-naming.md.

## Findings
- (both) `posttool-read.ts:42-57` returns false for every bounded read of a file without frontmatter; `posttool-read.test.ts:117-127` locks that. Batch logs are plain Markdown by contract (`write-batch/SKILL.md:63-73`).
- (A) Frontmatter on batch logs makes them like every other log and restores the DONE collision check as well.
- (B) Full-file bounded coverage also clears historical plain logs; frontmatter alone does not.
- (B, rebuttal R3) Harness repeat-Read suppression ("file unchanged since your last Read", tool skipped) gives the hook nothing to observe (`posttool-read.ts:65-83`). Measure it before excluding; if reproduced, provide an observable read route or narrow the destination with operator agreement. Held in Fog.
- Research: better-than-training · inspected files above, 2026-09-18 · the clear rule is keyed on frontmatter coverage · settled that both options are one-file changes.

## Taken
2026-09-18 operator: `4a`. Batch logs carry frontmatter like every other log; existing clear rule unchanged. Foreclosed: a second full-file coverage rule, reset, TTL, drop command. Open: measure or skip for harness repeat-Read suppression (Fog).
- Measured 2026-09-18 (operator chose `measure`): on this harness, a second Read of a byte-identical file is skipped with "Wasted call — file unchanged since your last Read"; the tool does not run, so PostToolUse never fires. Reproduced on the first attempt with a scratch file. Consequence: a pending entry registered after the agent has already read the final log bytes can never clear through a Read. (A) Mechanism: posttool-read records the content hash of every observed read per path in hook state; when completion registers a pending entry for a log whose current hash equals the last observed read, it registers nothing. No reset, TTL or drop command.
2026-09-18 after measurement: 4a stands, plus the observed-read hash mechanism above so a read that predates registration counts. Fog cleared.
