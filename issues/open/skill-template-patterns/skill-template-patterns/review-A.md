# Review A: skill-template-patterns (check.review, initial)

Base: `72abc1ff8d5b30cdae4d7e102cf7adc85553251a`. Reviewed head: `bba32976599cf98c54086a780ffd102b08ea8492`.

## Scope reviewed

Full diff `72abc1ff8d...bba329765` (3 commits: template edits + LESSONS removal; history Applied append; Applied-hash repin after rebase). Six files touched — the four template/doc surfaces and the two learnings files — matching the design's `Owned:` list exactly. No test files changed; no `Test-Change:` trailer owed.

## Criterion checks

1. **unit_execution sections point at checked live skills; no `deliverable_path` teaching.** Confirmed on the live files: all three copied blocks are gone — `_template/SKILL.md` (commented example), `partitioned-skill-template.md` (frontmatter block), `whole-skill-default.md` (fenced yaml example, stale `subroutine_path: "subroutines/batch/"` removed with it). Each now carries `#`-comment pointer lines naming `arch-create-wireframe` (workspace-context lane), `design-create-mockup` (`[output_path]` lane) and `unit-execution-lanes.test.ts` as the checker. `grep -nE "spec_path_pattern|manifest_path_pattern|batch_assignments_pattern|deliverable_path"` over the four files: empty (independent re-run, exit 1). All five `deliverable_path` sites now read `deliverable_dir` only — including `skill-template.md`'s two sites the pointer-only change list could have missed (plan D4 covered them).
2. **Pointed skills pass the lane check; shapes valid.** `bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts` green at head, both named skills among the allow lines (`check lanes-head: 0`); `bun run skills:scan` `compliant=98 failures=0` (`check scan-head: 0`). Pointer comment lines inside the yaml fence do not trip `singular_residue` (no literal `subroutine:` key) or `leaf_static`. `akrogon verify` receipt: green on `bba329765`.
3. **Lesson stopped.** `LESSIONS.md` line removed and `Applied 2026-11-18 by 7e7c1333e9: ...` appended to the history file, both in the diff (`check learnings-diff: 0`). Retire exit: removal — the mechanism (copied blocked patterns in authoring surfaces) stops on every reachable path the history file names (`partitioned-skill-template.md`, `_template/SKILL.md`) plus the third surface `whole-skill-default.md`; after this diff no authoring surface carries a copied pattern, and the pointers route future drift to the lane test. Acceptable under the lesson-rule removal exit. Applied hash `7e7c1333e9` resolves to the leaf's own rebased commit (`git log` confirms), not a phantom.

## Kept surface check (design D, brief line 2)

`context_loading.targets.subroutines` (`partitioned-skill-template.md:33`), the dispatch boilerplate `subroutines: ["partition/name"]` (`partitioned-skill-template.md:106`), the `parallel_mode: internal` alternative note, `parallelizable` flags, `unit_execution:` field prose mentions (`whole-skill-default.md:111,354`, `_template` header comment) all still present — field mentions, not copied patterns, as the plan states. `parallel.md:345-347` already teaches the correct workspace `unit-specs/` form; no stale sibling doc.

## Docs/AREA check

No `AREA.md` in the diff. No documented behavior changed beyond the authored teaching surface itself; the changed claims (pointer vs copy, `deliverable_dir` only) match `validate-handoff-schema.ts:1078-1079` and `handoff-schema.md:222` ("`deliverable_dir`... required for single-file outputs"). One line: no other documented behavior changed.

## Findings

- **F1 (Fix): none.**
- **F2 (Nit, deferred):** pointer comments say "Copy a live example" — an author could copy more of the live skill's `unit_execution` block than needed (e.g., a foreign `subroutine_path` name). Reproduction would need a generated skill mis-copying; no concrete mis-copy exists today, and the lane test is the stated checker that would flag a wrongly-shaped result. Evidence to promote: a generated skill carrying an inapplicable copied field that the lane test misses.
- **F3 (Nit, deferred):** the two live skills the pointers name differ in `batching.units_per_agent_per_round` and `allowed_prep`, so a workspace-lane author copying `arch-create-wireframe` inherits `prep/plan-units` as allowed prep rather than the generic `prep/compute-batch-assignments` the template previously showed. `allowed_prep` is contract-driven per skill, so this is correct-by-design for each skill; deferred because no consumer exists yet that copies blindly. Evidence to promote: a generated skill blocked by `allowed_prep` it did not declare.

## Verdict

`ready` — all three done-criteria proven by the planned commands plus an independent re-read of the changed sections; no Fix, two deferred Nits.

## Verification evidence cited

- `check grep-absent: 0` — `implementation/check-grep-absent-1795006123143-1549374.log`
- `check grep-pointers: 0` — `implementation/check-grep-pointers-1795006126826-1550086.log`
- `check lanes-head: 0` — `implementation/check-lanes-head-1795006130069-1550561.log`
- `check scan-head: 0` — `implementation/check-scan-head-1795006131718-1550694.log`
- `check learnings-diff: 0` — `implementation/check-learnings-diff-1795006134007-1550958.log`
- `verify leaf bba32976599cf98c54086a780ffd102b08ea8492: green`

## Grants / count audit

No grants on this leaf; no `check-<name>-*.log` beyond the proofs above; no paid or live activity in the artifacts.
