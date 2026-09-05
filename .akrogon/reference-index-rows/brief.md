# Brief: reference-index-rows

## What

Re-apply the `.claude/docs/reference-index.md` repair that was lost when the `worktree-design-tokens-path` branch was rebuilt into the single commit `2b1ff7a6` `feat(design-tokens-path): finalize changes`, which touches ten files and none of them the reference index.

Three added test files under `.claude/hooks/tests/` carry no index rows, and the Purpose text at `reference-index.md:91` and `:92` still describes the pre-change verifier and gate behaviour.

## Why

The repair was written, reviewed, and certified green earlier in the same cycle (certificate V-12, `rows: []`), then dropped by the branch rebuild. The drift is now on `main`, not confined to a branch: the three test files exist at `.claude/hooks/tests/` with zero matching rows in the index, and the two stale Purpose entries are live at `main`.

The reference index is the grounding index that `issues/config.yaml` declares under `grounding.index`, and the verifier's final duty audits it on every item. Leaving known drift in place makes that audit report inherited noise on unrelated future items.

## Done-criteria

1. `.claude/hooks/tests/test-satellite-token-output-contract.ts` carries a row in `.claude/docs/reference-index.md` in the column shape of the `.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts` sibling precedent.
2. `.claude/hooks/tests/test-satellite-token-location-gate.ts` carries a row in the same column shape.
3. `.claude/hooks/tests/test-satellite-token-edge-registration.ts` carries a row in the same column shape.
4. The Purpose text of the `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` row names the canonical-path identity check that now precedes schema validation.
5. The Purpose text of the `.claude/skills/design-create-design-system/verification-gates.json` row names the `${output_path}/05-design-system/tokens.yaml` canonical anchor.
6. Each of the three test paths carries exactly one row in `.claude/docs/reference-index.md`, proved by a check that exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`. `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` still returns an empty `rows` array, as a no-regression check only: it returns `rows: []` in the unfixed state too, so it cannot prove this criterion.
7. `git --no-pager diff --name-only` against the merge base lists `.claude/docs/reference-index.md` and no other path.
