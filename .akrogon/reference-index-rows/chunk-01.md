# Chunk 01 — Restore satellite token index coverage

## Goal

Restore the three missing satellite-token test rows in `.claude/docs/reference-index.md` and update the two stale Purpose cells for the verifier and gate. Insert the test rows beside the existing `.claude/hooks/tests/` rows in the file's current order and retain the four-column table shape. The verifier Purpose must state that canonical-path identity is checked before schema validation. The gate Purpose must name `${output_path}/05-design-system/tokens.yaml` as the canonical anchor. This is one documentation-only chunk.

## Read first

- `.akrogon/reference-index-rows/{brief.md,design.md}` — locked scope and decisions.
- `.claude/docs/reference-index.md` — row order and table shape.
- `.claude/hooks/tests/{test-satellite-token-output-contract.ts,test-satellite-token-location-gate.ts,test-satellite-token-edge-registration.ts}` — test subjects and related paths.
- `.claude/skills/design-create-design-system/{scripts/verify-satellite-tokens.mjs,verification-gates.json}` — described verifier and gate behavior.
- `issues/.scripts/{audit-reference-index-drift.ts,reference-index-change-classifier.ts}` — drift and row rules.
- `/home/ivan/Work/infra/akrogon/issues/open/packet-template.md` — packet and chunk contract.

## Symbols to change

- `.claude/docs/reference-index.md` rows keyed by the three satellite-token test paths — add one four-column row per test.
- `.claude/docs/reference-index.md` Purpose cells keyed by `verify-satellite-tokens.mjs` and `verification-gates.json` — replace the stale descriptions in place.

## Owned paths

- write: `.claude/docs/reference-index.md` only, for these five row edits
- read: the paths listed under `## Read first`

## Must not change

Do not change runtime code, the three tests, the verifier, the gate configuration, any other index row, or any file outside the owned write path. The chunk's `## Completion` section is filled only when implementation lands.

## Verification

- In `.`: `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows | grep -Fq '"rows": []'`
- In `.`: `for p in .claude/hooks/tests/test-satellite-token-output-contract.ts .claude/hooks/tests/test-satellite-token-location-gate.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts; do grep -Fq "$p" .claude/docs/reference-index.md || exit 1; done`
- In `.`: `grep -Fq 'canonical-path' .claude/docs/reference-index.md && grep -Fq '${output_path}/05-design-system/tokens.yaml' .claude/docs/reference-index.md`
- In `.`: `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/chunk-01.md')" = '.claude/docs/reference-index.md'`

## Acceptance criteria

- A1. `.claude/hooks/tests/test-satellite-token-output-contract.ts` has one index row.
- A2. `.claude/hooks/tests/test-satellite-token-location-gate.ts` has one index row.
- A3. `.claude/hooks/tests/test-satellite-token-edge-registration.ts` has one index row.
- A4. The verifier row describes canonical-path identity validation before schema validation.
- A5. The gate row names `${output_path}/05-design-system/tokens.yaml` as its canonical anchor.
- A6. The worktree audit reports an empty `rows` array.
- A7. The implementation diff against its merge base contains `.claude/docs/reference-index.md` and no other implementation path.

## Ownership

agent-owned

## Spend

spend: item=reference-index-rows, chunk=chunk-01, date=2026-09-05, role=plan-synthesis, seat=framework-implementer-0, harness=Pi, session=01a07110-9301-749f-a9de-9ed2f3e8842f, source=usage.cost.total, model=openai-codex/gpt-5.6-luna, thinking=max, input=278840, cache-write=0, cache-read=876544, output=11303, total=1166687 tokens, USD=$0.08686248, rounds=1, attempts=5, wall-clock-excluding-parked=36m

## Completion
