# Brief 6: checker + fixtures + generator proof

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Ship `verify-variant-plan.ts`, its fixtures, the `test:variant-plan` script, and prove the real generator path (plan D3, D4, D5, D10; brief C9-C13, C15).

## 2. Numbered acceptance criteria

1. `design-create-mockup/scripts/verify-variant-plan.ts --self-test` exits 0, prints 4 passes + 7 named failures + a `[PASS]` line. Duties: exactly 3 variants; every manifest unit has all 9 keys (`unit_id`, `unit_type`, `path`, `spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path`); every `brief_path`/`spec_path`/other repo-relative path readable; every brief non-empty; every variant non-empty `section_ids`; every `requirement_ids` entry names a declared id; every declared id appears in every variant; `reference_path` null-or-readable. No heading/wording/structure comparison.
2. Named errors, one per fail dir: `fail-count-2`→`VARIANT_PLAN_COUNT`, `fail-missing-brief`→`VARIANT_PLAN_MISSING_BRIEF`, `fail-empty-brief`→`VARIANT_PLAN_EMPTY_BRIEF`, `fail-unit-missing-key`→`VARIANT_PLAN_UNIT_KEY` (drop `ia_path`), `fail-dangling-spec`→`VARIANT_PLAN_DANGLING_PATH`, `fail-undeclared-requirement`→`VARIANT_PLAN_UNKNOWN_REQUIREMENT`, `fail-missing-requirement`→`VARIANT_PLAN_MISSING_REQUIREMENT`.
3. Pass fixtures: `explore-freely` (`client_direction: "explore freely"`, `reference_path` null), `with-direction`, `reskin-bound` (`reference_path` → readable stub), `shared-structure` (hard-requirement sections in all 3 `section_ids`). Each self-contained per plan D4 with stub spec/tokens/content/ia/asset files.
4. `package.json` has `test:variant-plan` running the script `--self-test` over the fixtures dir, appended to `framework:verify:core`; `bun run test:variant-plan` exits 0.
5. Exact command exits 0 and writes 3 one-unit handoffs with `output_path` `<output_dir>/variant-NN-[slug].html`: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/manifest.yaml .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/_batch-assignments.yaml .temp/homepage-variant-process/variant-brief-planner/handoffs fixture__mockups 1 .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`. `check-batch-reads.ts design-variant-batch <items>` passes on each handoff's items.

## 3. Read-first list

- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` as the CLI pattern to copy (`--self-test`, per-case status + prefix, `[PASS]`)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (repo-relative path resolution), `make-batch-handoffs.sh` usage header
- The rewritten `prep/variant-planner.md` in this worktree for exact schemas (read, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- Script: `#!/usr/bin/env bun`, `js-yaml` (already a dependency). Resolve repo root from script dir; accept repo-relative paths bare or leading-`/`; readable = exists + isFile + reads; non-empty = `trim().length > 0`. Self-test table: 4 pass dirs expect exit 0; 7 fail dirs expect exit ≠0 + error-name prefix.
- Fixtures under `design-create-mockup/test/variant-plan-fixtures/<case>/`: `_variant-assignments.yaml`, `manifest.yaml` (`blueprint` repo-relative, `output_dir` leading-`/`, 3 full units), `_batch-assignments.yaml` (`units_per_batch: 1`), `briefs/*.md` (free Markdown, non-empty), stubs (`tokens.yaml`, `content.md`, `ia.yaml`, `assets/logo.svg`, `assets/font.woff2` as tiny text files). Fail dirs copy a pass dir then break exactly one thing.
- `generator/`: `manifest.yaml`, `_batch-assignments.yaml`, `objective.txt` (one line); `output_dir` = `/.claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/mockups` no HTMLs on disk so all 3 units emit; unit referenced paths point at small stubs.
- `package.json`: `"test:variant-plan": "bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test"`; append `&& bun run test:variant-plan` to `framework:verify:core`.

## 5. Do-not, reasons and exceptions

- Do not check headings, wording, or structures in the script: function-only is the locked contract. Exception: none.
- Do not add dependencies: `js-yaml` + node stdlib suffice. Exception: a revised brief from B.
- Do not touch `framework:verify:core` beyond the one append: other entries belong elsewhere. Exception: none.
- Do not widen scope on mismatch: return a mismatch with evidence to B. Exception: a revised brief from B.
- Reasons restated: locked checker contract, no new supply chain, minimal diff; exceptions restated: none, except B's revised brief.

## 6. Ordered steps

1. Derive the pass/fail expectation table from criteria 1-2 before code; write all fixture dirs. (Files: fixtures; criteria 2-3.)
2. Write the script; first `--self-test` run pasted as red (at least one expectation failing). (File: script; criterion 1.)
3. Fix to green; paste full `--self-test` output. (Criteria 1-3.)
4. Wire `package.json`; run `bun run test:variant-plan`, paste. (Criterion 4.)
5. Write `generator/`; run the exact criterion-5 command; run check-batch-reads per handoff; paste all. (Criterion 5.)
6. Run section 7 command; paste. (All criteria.)

Advisory size: about 20 small files, under 24 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red/green/test:variant-plan/generator/check-batch-reads/section-7 evidence. End-to-end artifact: handoffs under `.temp/homepage-variant-process/variant-brief-planner/handoffs/`. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
