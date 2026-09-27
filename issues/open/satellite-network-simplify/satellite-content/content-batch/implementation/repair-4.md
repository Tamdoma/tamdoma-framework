# Repair brief R4: doc accuracy and dead-code cleanup

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root. Fixes review-B F4 and nits N4-N8 plus review-A N3-N6.

## 1. Goal

Correct the swap-hash worker instruction, emit `evidence_path` on repair entries, and remove four dead or redundant code paths plus one rendering divergence, with the literal-manifest test.

## 2. Numbered acceptance criteria

- R4.1 The swap-repair hashing instruction is correct: repair subroutines plus the batch SKILL tell the worker to hash the published swap body as-is (no injection), with a corrected command variant for swaps. Draft-mode hashing text is unchanged.
- R4.2 Repair entries carry `evidence_path` (page repairs: `evidence/<slug>.json`; choice repairs: the choice file path), so the batch SKILL's evidence_path sentence holds for every mode. Tests assert the keys on both kinds.
- R4.3 The dead `try/catch` around `validateAnchorJudgments` in assembly is removed; assembly tests green.
- R4.4 The unreachable `satisfied` block in prep's `resolveSiteIdeas` is removed; prep tests green.
- R4.5 `PERSONA_NAME_POOL_DIR` override in prep is removed after verifying it resolves byte-identical to `networkPoolPaths(...).name_pool_dir` (assert in-test or by inspection with pasted paths; if they differ, return a mismatch instead of removing).
- R4.6 Finalize renders `refusals-explained.md` with `renderRefusals(refusals)` in all cases (drop the empty-case special text); tests assert the helper's output.
- R4.7 A test runs the literal design-manifest one-unit example (site-3/best-botox-clinics shape) through `batch-lane.ts create` and checks path resolution with no doubled prefix.
- R4.8 All existing tests pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `review-B.md` F4 and N4-N8, leaf `review-A.md` N3-N6, leaf `design.md` "Batch manifest" (literal example)
- `scripts/assemble-page.ts` (swap branch, dead catch), `scripts/verify-network.ts` (findings mapping), `scripts/prepare-briefs.ts` (`satisfied` block, `PERSONA_NAME_POOL_DIR`, `networkPoolPaths` import), `scripts/finalize-network.ts` (`EMPTY_REFUSALS_MD`), `.claude/skills/write-satellite-batch/SKILL.md` (hashing command), `subroutines/targeted/repair-*.md` (swap sections)
- Pattern to copy: existing per-fix tests in the touched test files.

## 4. Change list and needed interfaces

- Batch SKILL plus three repair subroutines: swap-hash correction (R4.1).
- `verify-network.ts` plus verify test: `evidence_path` on entries (R4.2). Reads stay `[path, spec_path]`; no reads change.
- `assemble-page.ts`: delete the dead catch (R4.3).
- `prepare-briefs.ts`: delete the dead block (R4.4); conditionally delete the override (R4.5).
- `finalize-network.ts` plus finalize test: helper rendering (R4.6).
- `test/prepare-briefs.test.ts`: literal-manifest test (R4.7).

## 5. Do-not, reasons and exceptions

- Do not change repair dispatch, finding codes, or envelope shapes; R4.2 adds one passthrough key only. Exception: none.
- Do not alter draft-mode hashing or any passing behavior; removals must keep every suite green. Exception: none.
- For R4.5, do not remove on assumption: differing paths return a mismatch with both pasted values. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: narrow cleanups, verified removals, and green suites stay intact unless B revises this brief.

## 6. Ordered steps

1. Implement R4.1 and R4.2 with tests; run the touched suites green.
2. Implement R4.3-R4.6, verifying R4.5 paths first; run the touched suites green.
3. Add R4.7; run the skill dir and the section 7 command.

Advisory size: about 10 small files and under 26 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when R4.1-R4.8 hold with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
