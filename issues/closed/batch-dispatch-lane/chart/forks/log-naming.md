# Log naming

## Question
Q1 · Who makes the batch log path valid: the generator script, or the caller through its id-prefix?

### Carries
- Lock: the log lane `logs/<category>/<skill>/<YYYY-MM-DD>-<task>.md` with `[a-z0-9-]` tasks (validate-spec-path.ts:171-172) does not widen.
- Related: forks/pending-log-clear.md.

## Findings
- (both) `make-batch-handoffs.sh:90-94` builds `id="$P-r$R-b$bid"` and `log="$l_rel/$id.md"`; nothing validates the result. `pretool-skill.ts:65-80` checks only a DONE collision.
- (B) A date prefix alone is insufficient: the usage example at line 12 contains uppercase and underscores, which the lane rejects. Normalize to lowercase-hyphen and reject normalization collisions across rounds and batches.
- (B) Plain-Markdown batch logs evade the DONE frontmatter collision check (pretool-skill.ts:70-73); the naming contract must not reuse a completed run's log.
- (B) `tests/batch-scripts.test.ts:50-78,113-145` uses placeholder prefixes and `.temp` logs; it never exercises the lane.
- Research: better-than-training · inspected files above, 2026-09-18 · the script is the only producer of these paths · settled that validation belongs in the script.

## Taken
2026-09-18 operator: `1a`. The generator builds, normalizes and validates the log basename and refuses to emit any handoff otherwise. Foreclosed: caller-owned prefixes, widening the lane.
