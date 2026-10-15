# Retired files

## Question
Q1: How does framework:update remove retired framework files?
- Markerless repos retire files from shipped release tuples, and repos already stamped get a one-time repair pass, amending the closed decision (B,C).
- Keep the closed decision: first adoption removes nothing retired, and retired files stay until removed by hand.

### Carries
- Lock: [legacy-update-adoption first-adoption](../../legacy-update-adoption/forks/first-adoption.md) line 21 forecloses "trusting main history".
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 17, "First adoption without a marker removes nothing retired."

## Findings
- With no marker, `run-factory-update.ts:368-370` skips paths absent upstream and ownedPaths covers only incoming paths (`:325-340`). readShippedTuples (`:555`) already walks release history (C).
- Consumers already stamped keep the retired files unless repaired (C). Retired enforcement rules keep loading through `enforcement/engine.ts:58` (C).
- Map A's pick, the last merged main commit as the installed tree, breaks the first-adoption lock and is dropped (A spot-check).
- Remove only exact shipped tuples, keep local edits, and include a project-owned file under .claude in the fixture (A,B,C). Tests use isolated consumer fixtures, never this checkout (B).
