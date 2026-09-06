# Chunk 01 — Restore satellite token index coverage

## Goal

Restore the three missing satellite-token test rows in `.claude/docs/reference-index.md` and update the two stale Purpose cells for the verifier and gate. Insert the test rows beside the existing `.claude/hooks/tests/` rows in the file's current order and retain the three-column table shape. The verifier Purpose must state that canonical-path identity is checked before schema validation. The gate Purpose must name `${output_path}/05-design-system/tokens.yaml` as the canonical anchor. This is one documentation-only chunk.

## Read first

- `.akrogon/reference-index-rows/{brief.md,design.md}` — locked scope and decisions.
- `.akrogon/reference-index-rows/verification.md` `## Corrections to creation-locked design lines` — two measured corrections to `design.md` that the locked file itself does not carry; read it with `design.md`, not after.
- `.claude/docs/reference-index.md` — row order and table shape.
- `.claude/hooks/tests/{test-satellite-token-output-contract.ts,test-satellite-token-location-gate.ts,test-satellite-token-edge-registration.ts}` — test subjects and related paths.
- `.claude/skills/design-create-design-system/{scripts/verify-satellite-tokens.mjs,verification-gates.json}` — described verifier and gate behavior.
- `issues/.scripts/{audit-reference-index-drift.ts,reference-index-change-classifier.ts}` — drift and row rules.
- `/home/ivan/Work/infra/akrogon/issues/open/packet-template.md` — packet and chunk contract.

## Symbols to change

- `.claude/docs/reference-index.md` rows keyed by the three satellite-token test paths — add one three-column row per test.
- `.claude/docs/reference-index.md` Purpose cells keyed by `verify-satellite-tokens.mjs` and `verification-gates.json` — replace the stale descriptions in place.

## Owned paths

- write: `.claude/docs/reference-index.md` only, for these five row edits
- read: the paths listed under `## Read first`

## Must not change

Do not change runtime code, the three tests, the verifier, the gate configuration, any other index row, or any file outside the owned write path. The chunk's `## Completion` section is filled only when implementation lands.

## Verification

- In `.`: ``for p in .claude/hooks/tests/test-satellite-token-output-contract.ts .claude/hooks/tests/test-satellite-token-location-gate.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts; do test "$(grep -cF "| \`$p\` |" .claude/docs/reference-index.md)" = 1 || exit 1; done`` — this is the row proof. It exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`.
- In `.`: `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows | grep -Fq '"rows": []'` — no-regression check only, not the row proof. The audit diffs `merge-base(main, HEAD)..HEAD` and `rowForChange` returns null for `modified` entries, so it reports `rows: []` for this branch whether or not the three rows exist.
- In `.`: ``grep -Fq '| `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` | Phase-scoped blocking verifier that checks canonical-path identity before schema validation' .claude/docs/reference-index.md && grep -Fq '| `.claude/skills/design-create-design-system/verification-gates.json` | Registers the `per-site-design-system` satellite token schema gate with `${output_path}/05-design-system/tokens.yaml` as the canonical anchor' .claude/docs/reference-index.md`` — each grep is anchored on its own row key, so neither can be satisfied by another row.
- In `.`: `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'`

## Acceptance criteria

- A1. `.claude/hooks/tests/test-satellite-token-output-contract.ts` has one index row.
- A2. `.claude/hooks/tests/test-satellite-token-location-gate.ts` has one index row.
- A3. `.claude/hooks/tests/test-satellite-token-edge-registration.ts` has one index row.
- A4. The verifier row describes canonical-path identity validation before schema validation.
- A5. The gate row names `${output_path}/05-design-system/tokens.yaml` as its canonical anchor.
- A6. Each of the three satellite-token test paths carries exactly one index row, proved by a check that exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`. The worktree audit's empty `rows` array is a no-regression check only; it cannot discriminate the fixed state from the unfixed one for this item.
- A7. The implementation diff against its merge base contains `.claude/docs/reference-index.md` and no other implementation path.

## Ownership

agent-owned

## Spend

spend: item=reference-index-rows, chunk=chunk-01, date=2026-09-05, role=plan-synthesis, seat=framework-implementer-0, harness=Pi, session=01a07110-9301-749f-a9de-9ed2f3e8842f, source=usage.cost.total, model=openai-codex/gpt-5.6-luna, thinking=max, input=278840, cache-write=0, cache-read=876544, output=11303, total=1166687 tokens, USD=$0.08686248, rounds=1, attempts=5, wall-clock-excluding-parked=36m

## Completion

### Premises to examine, weakest first
- The merge-base audit does not prove row presence: measured; it reports base `587b98de` and `"rows": []` against the fixed index and against `git show 587b98de:.claude/docs/reference-index.md` alike, because the three test files entered the tree before the merge base and `rowForChange` returns null for `modified` entries. Row presence is proved by the exactly-one-row check in `## Verification`, which exits 1 against the base index and 0 against `HEAD`.
### Preserved invariants
- The three-column table shape, current hook-test row order, and all read-only source files remain unchanged; the implementation pathset contains only `.claude/docs/reference-index.md`.
### Alternatives rejected
- Sweeping unrelated reference-index drift: rejected because `design.md` locks this item to three test rows and two Purpose cells.
- Changing the tests, verifier, or gate configuration: rejected because those paths are explicitly read-only for this chunk.
### Decisions made
- Keep the five requested index edits as the implementation. Reason: they match the locked path keys, row shape, current order, and behavior described by the read-only sources.
- Exclude `.akrogon/reference-index-rows/` from the implementation pathset check. Reason: the committed ruling identifies item records as non-implementation paths.
- Commit the QA report at `.akrogon/reference-index-rows/qa/chunk-01.md`. Reason: the chunk contract requires a committed QA report.
### Done
- Added one row for each satellite-token test and updated the verifier and gate Purpose cells in `.claude/docs/reference-index.md`.
### Next
- No further implementation action. The item is ready for merge or independent review.
### Surprises and gotchas
- The five index edits were already present in the branch from the prior implementation attempt, so no duplicate edits were made.
### Verification state
| Work item | Status | Proof |
|---|---|---|
| Satellite token reference-index rows | PASS | `.akrogon/reference-index-rows/qa/chunk-01.md`, `.akrogon/reference-index-rows/judge/round-1/repair.md` |
spend: $0.05677336 (Pi `usage.cost.total`, session `01a07148-bb3a-7532-8e7a-d390bbe7ef6d`, measured after QA report commit)
