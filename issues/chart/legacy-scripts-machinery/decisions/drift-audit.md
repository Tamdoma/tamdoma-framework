# Does the reference-index drift audit survive as an akrogon check, or get dropped?

## Question
`audit-reference-index-drift.ts` checks that `docs/reference-index.md` rows still cover the paths a change touched. It ran at old merge-finalize time. Drop it, or move its two source files into `.claude/workflow/scripts`, rewrite the config read, and declare it under `checks:` in `issues/config.yaml` so akrogon runs it at merge time.

### Carries
- `docs/reference-index.md` is akrogon's `grounding.index`.
- Operator lock 2026-09-12: everything moves to akrogon, nothing old stays.

## Findings
- (both) Real runs exit 1 on config parse; only the fixture self-test passes. Akrogon has no drift check of its own.
- (B) `issues/config.yaml` `checks:` is a free-form name-to-command map, so a re-homed script can be wired in with one line and no akrogon change.
- (A) Nothing calls it since the cutover; a re-homed script keeps legacy code alive under a new path.
- (A) `merge-docs-scripts.test.ts` drift-audit tests (roughly lines 35-67) move with it if kept, delete otherwise.

## Resolution
Operator 2026-09-13: "2a - akrogon needs to build its own, though". The legacy audit is deleted. Accepted risk in this repo: the reference index is unguarded until akrogon ships its own drift check. That check is an akrogon-repo item, outside this chart and this repo. Foreclosed: re-homing the legacy script as an akrogon check.
