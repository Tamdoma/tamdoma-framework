# Brief 4: #55 fixes (reads, prep spec_path, prep order, batch formula)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (steps 4-7)

## 1. Goal

Fix the #55 producer defects: dev-extract-batch declares its reads, its prep supplies `spec_path`, write-content extracts unit specs before writing the manifest, and the batch formula no longer caps batches at the pool size. Plan acceptance criterion 9 (first four items).

## 2. Numbered acceptance criteria

1. `dev-extract-batch/SKILL.md` declares a `batch.reads` map covering its create, review, and repair input keys (it reads `spec_path` and `path` per its Work section: Turn 1 reads every `work.items[].spec_path` and `work.items[].path`).
2. `compute-content-batch-assignments.md` (dev-build-astro prep) supplies `spec_path` on every manifest unit it writes, so brief-1 preflight passes for dev-extract-batch handoffs.
3. `write-content/SKILL.md` runs unit-spec extraction before manifest writing: the `default` and `prep` routes list `prep/extract-unit-specs` before `prep/init-manifest`, and the dispatch prose (section 3 "If prep phase") lists extraction first. The sync command line in the same file uses the new module form `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`.
4. `extract-unit-specs.md` section 8.2 computes batches from units and batch size only: `total_batches = ceil(total_units / units_per_agent_per_round)` with no `min(total_units, parallel_max)` cap and no `parallel_max` input to the formula.
5. `bun run contracts:verify` passes (frontmatter edits stay contract-clean).

## 3. Read-first list

- `.claude/skills/dev-extract-batch/SKILL.md` (batch block ~13-22, Work section Turn 1)
- `.claude/skills/write-batch/SKILL.md` (reads-block pattern to copy: `reads: {create, review, repair}`)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (manifest example ~139+, units section)
- `.claude/skills/write-content/SKILL.md` (routes ~200-202, dispatch prose ~334-340)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (sections 8.2-8.3 ~721-760)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/skills/dev-extract-batch/SKILL.md`: add `reads:` under `batch:` with `create: [spec_path]`, `review: [spec_path, path]`, `repair: [spec_path, path]`, matching what Turn 1 actually reads. Keep `units: {page: ...}` and `repairs:` unchanged.
- Edit `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`: add `spec_path` to the manifest unit contract and example (repo-rooted path to the unit's spec file, same convention as write-content unit specs); one line stating the key is required for batch preflight.
- Edit `.claude/skills/write-content/SKILL.md`: swap the two prep entries in `default:` and `prep:` routes; swap the two bullets under "If prep phase:"; replace `_shared/scripts/sync-manifest.sh [manifest_path]` with the module sync form.
- Edit `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: rewrite the 8.2 formula to `total_batches = ceil(total_units / units_per_agent_per_round)` and contiguous assignment over that count; delete the `parallel_max` input line and the `min()` cap line.
- No code changes; no new tests. Verification is contracts:verify plus grep.

## 5. Do-not, reasons and exceptions

- Do not touch `batch-lane.ts`, `inject-context.ts`, `check-batch-reads.ts`, or any test file. Exception: a revised brief from B.
- Do not rewrite surrounding doc prose; keep each edit to the named lines plus one context line. Exception: none.
- Do not change `parallel.md`, `sync-manifest.md`, `AREA.md`, or the other prep subroutines; brief 6 owns them. Exception: a revised brief from B.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: this brief is docs-only so code and test files stay with their owners; minimal diffs keep review honest; caller docs land together in brief 6.

## 6. Ordered steps

1. `dev-extract-batch/SKILL.md` for criterion 1.
2. `compute-content-batch-assignments.md` for criterion 2.
3. `write-content/SKILL.md` for criterion 3.
4. `extract-unit-specs.md` for criterion 4.
5. Run `bun run contracts:verify` for criterion 5 and grep each edited file for the old text to prove removal.

Advisory size: 4 files, under 10 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence: the same `contracts:verify` run plus `git diff --stat` and removal greps. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted verify output and removal greps. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
