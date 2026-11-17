# Resolver-owned canonical `outputs.log_path`

Date: 2026-11-12
Leaf: resolver-log-path

## Case

Handoff `outputs.log_path` values were hand-built by each caller. Doc examples invented folder shapes the spec-path judge refuses (missing category segment, short skill folder instead of the full skill name, undated or placeholder basenames), and the 2026-09-19 lesson recorded the same failure class live: a log Write refused after a successful dispatch because the filename lacked the `YYYY-MM-DD-` prefix.

## Evidence

- `learnings/history/2026-09-19-handoff-log-path-date-prefix.md` — unprefixed log path blocked at the worker's Write despite a live window.
- Doc sweep for this leaf: `.spec/...logs/*.md` examples across orchestrator runbooks and skill docs missed the `logs/<category>/<full-skill-name>/<YYYY-MM-DD>-<id>.md` shape.

## Learning

When a write-lane judge already defines the legal shape, let the producer own the canonical value — per-caller construction drifts into shapes the judge refuses. `skillLogPath` in `.claude/hooks/infrastructure/skill-registry.ts` builds the path from the registry category and the handoff id (`logBasename`, UTC date); the resolver fills `outputs.log_path` on the resolved draft; the dispatch judge refuses any other value before a harmful write. Callers never construct the path.

Applied 2026-11-17 by .claude/hooks/validation/validate-handoff-schema.ts (dispatch judge refuses a non-canonical outputs.log_path) and handoff-resolver.ts (fills the canonical log path)
