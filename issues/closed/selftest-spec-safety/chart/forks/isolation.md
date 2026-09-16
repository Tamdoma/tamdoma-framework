# Isolate fixtures or track test-created files?

## Question
Q1: `validate-handoff-schema.test.ts:3178` writes fixed live handoff paths and `:3201-3206` recursively removes the live handoffs dir; `:4994` removes `repoRoot()/website`. Isolate both under a test-owned temp root (A), or keep live paths and remove only files the test created (B)?

### Carries
- Isolation pattern already in-file: FIXTURE_ROOT/ARTIFACT_ROOT at `:1888-1889` and `:2694-2695`.
- `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests` (package.json:8). Not run in this repo during charting because it deletes live state.

## Findings
- (both) `:3204` empty-parent cleanup does not protect the recursive delete at `:3203`.
- (B) Second destructive site at `:4994`, so a single rmSync patch is insufficient.
- Scenario the leaf must cover: a pre-existing handoff sharing a fixture name, plus unrelated tracked and untracked files under the live dirs, unchanged after a deliberately failing assertion.
- Disagreements: none.

## Taken
Operator 2026-09-15: "Okay, let's go with your recommendations." (recommendation: isolate both sites to a temp root).
- Both sites move to a test-owned temp root. Reason: the pattern exists in the same file and removes the whole class, including the failing-assertion path. Foreclosed: track-and-remove on live paths.
