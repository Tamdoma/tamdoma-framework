# Review A — inline-effort-unpin

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53` (AKROGON_BASE).
Reviewed head: `c637c9ca53bc4fada863c9316223b282b7e4f08a` (three wave commits U1-U3).
Phase: check.review, slot A, debate: no (no positions/rebuttal artifacts, expected).

## Diff scope

13 files: `contracts-verify.ts`, 2 test files, 8 script-lane SKILL.md, 2 `_shared/libraries` SKILL.md. No `issues/` paths in the diff. No AREA.md files touched.

## Verification evidence (rerun at head c637c9ca5)

- `bun run contracts:verify` → `contracts: ok`, exit 0 (only pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` subroutines).
- `bun test --isolate contracts-verify.test.ts skill-effort-pins.test.ts` → 51 pass, 0 fail.
- `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, context-loading, mojibake, image-prop-wiring all pass).
- AC1: `grep -c '^effort:'` = 0 for all 8 skills plus the 2 `_shared` library files; all 78 `context: fork` SKILL.md still carry `effort:`; sampled diffs delete only the `effort:` line (`model`, `lane: script` byte-identical).
- AC4: the 4 removed names appear in `contracts-verify.ts` only at :260-264 (`SCRIPT_LANE_SKILLS`); `EFFORT_ORACLE` / `OPERATOR_2026_09_23` clean.
- Frontmatter walker is recursive and skips only `_template` (:273-281), so the two `_shared` deletions were required to keep `contracts:verify` green under the locked universal D2 rule — confirmed consistent with the plan's implementation note.
- T32/T43 still exercise forked behavior via the `contextArg`-empty default of `'fork'`; T45 (inline+effort → finding) and T46 (inline model-only → exit 0) cover the new cases. All four AC3 cases proven.
- `impeccable-design-contract` (`_shared/libraries`): `effort: low` sits at :11 in a second `---` block; `extractFrontmatter` reads only the first block — dead text, correctly left untouched.

## Doc check

- `skill-shape-contract.md` `lane` paragraph (:75-82): script-lane = orchestrator runs it, no `Skill` call, no worker, omits `context`. Consistent with unpinned inline skills.
- `orchestrator/parallel.md:305`: pinned model+effort tied to `context: fork`. Consistent.
- No doc or table outside the edited files states an effort for the 8 skills (D6 verified by grep over docs/ and .claude/workflow/).

## Findings

None. No Fix, no Nit. The `_shared` scope refinement is documented, verifier-forced, and keeps D2 universal per the locked Q2 decision; not a defect.

## Verdict

`ready` — AC1-AC5 all independently verified at head c637c9ca5.

## Merge evidence (slot A)

- First rebase: `67f9c6f64` → `origin/main 8a8219d82`; range-diff `67f9c6f64..c637c9ca5` vs `8a8219d82..af13f7fb1` = 3/3 identical commits.
- First push rejected non-fast-forward (sibling leaf `effort-failure-heal` landed first). Fetched, rebased onto `origin/main 4dab3aa77`; resolved head `ed0e4fd15`.
- Checks rerun at `ed0e4fd15` with refreshed `AKROGON_BASE=4dab3aa776c555fee9207799dda991e6037e53fb`: hooks:parity 17/0, contracts:verify ok (pre-existing outputs_written warnings only), test ok, test_changed ok, selftest 1857 pass / 0 fail.
- Push: `4dab3aa77..ed0e4fd15 HEAD -> main`; `git merge-base --is-ancestor` confirms landed on `origin/main`.
