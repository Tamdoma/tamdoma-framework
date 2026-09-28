# Brief 5: guard test + worker fixture handoffs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (steps 20-21)

## 1. Goal

Prove the new command forms pass the guard on guarded paths and that the module produces valid handoffs for the three covered workers. Plan D8, D10, acceptance criteria 3 and 8. Briefs 1-4 have landed.

## 2. Numbered acceptance criteria

1. A guard test calls `classifySpecBashMutation` with each new command form on guarded workspace paths and gets `allowed: true`: create with manifest, assignments, handoff and log dirs under guarded paths; repair; sync.
2. Fixture handoffs for write-batch, dev-extract-batch, and design-variant-batch (create, repair, and review-only where the worker declares them) are produced by running the real `batch-lane.ts` CLI on fixture inputs and pass `bun .claude/hooks/scripts/validate-handoff.ts <worker> <handoff>`.
3. dev-extract-batch fixtures satisfy its brief-4 `reads` map (spec files exist on disk at the referenced paths).
4. design-variant-batch fixtures satisfy its `reads` map (`create: [tokens_path, content_files, ia_path]`, `repair: [path, spec_path, tokens_path, content_files, ia_path]`).
5. New tests live with the existing suites and the touched files pass: guard test file plus a fixture test or documented probe script with pasted output.

## 3. Read-first list

- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (trusted-runner rule ~910-922: `bun`/`node` + first arg under `.claude/`)
- `.claude/hooks/tests/write-lane-reachability.test.ts` (guard-call pattern ~600-633)
- `.claude/skills/write-batch/SKILL.md`, `.claude/skills/dev-extract-batch/SKILL.md`, `.claude/skills/design-variant-batch/SKILL.md` (batch.units/repairs/reads maps)
- `.claude/hooks/scripts/validate-handoff.ts` (CLI usage)
- `.claude/hooks/tests/batch-scripts.test.ts` (fixture style to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Add guard cases to `.claude/hooks/tests/write-lane-reachability.test.ts` (or a small new test file beside it if the file's harness resists): build the three command strings exactly as documented, e.g. `bun .claude/skills/_shared/scripts/batch-lane.ts create .spec/workspaces/website/.../manifest.yaml .spec/.../_batch-assignments.yaml .spec/.../handoffs <id> 1 .spec/.../objective.txt .spec/.../logs ... <phase> <skill>` with guarded workspace paths, plus repair and sync forms; assert `classifySpecBashMutation(cmd, 'website', null).allowed === true`. Commands must contain a `.spec/` segment or the classifier skips them (SPEC_PATH_SIGNAL).
- Add one fixture test file (e.g. `.claude/hooks/tests/batch-lane-fixtures.test.ts`): for each of the three workers, write minimal manifest/assignments/repairs/objective fixtures plus the small input files the reads maps require (spec, tokens, content, ia), run the real module CLI via `Bun.spawnSync`, then run the real `validate-handoff.ts` per emitted handoff and assert `VALID`. Cover create for all three, repair for all three (each declares repairs), and review-only for write-batch and dev-extract-batch (both document review units; design-variant-batch has no review lane, so create + repair only).
- `validate-handoff.ts` usage: `bun .claude/hooks/scripts/validate-handoff.ts <skill> <handoff-file>`, prints `VALID` on success.
- This brief's files are covered by `.claude/hooks/checksums.json`; B regenerates checksums after the last hook-tree edit, so just edit normally.

## 5. Do-not, reasons and exceptions

- Do not change guard policy; the test pins the existing trusted-runner behavior. Exception: none.
- Do not touch `batch-lane.ts`, `inject-context.ts`, `check-batch-reads.ts`, or skill docs. A module gap is a mismatch with evidence, not a quiet fix. Exception: a revised brief from B.
- Do not invent a new fixture harness; copy the `batch-scripts.test.ts` style (`.temp/` fixture root, `run` helper, `Bun.spawnSync`). Exception: none.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: guard policy is locked; module files have landed and belong to B now; one fixture style keeps the suite readable.

## 6. Ordered steps

1. Guard cases for criterion 1: add, run, paste output (file: `.claude/hooks/tests/write-lane-reachability.test.ts` or the new file).
2. Fixture test for criteria 2-4: write fixtures, run module + validator per worker, assert VALID; show one red run first if cheap (e.g. validator rejecting a hand-written malformed handoff is already covered elsewhere, so green with pasted VALID lines is enough).
3. Rerun both touched test files for criterion 5.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence for this brief:

```bash
bun test ./.claude/hooks/tests/write-lane-reachability.test.ts ./<new-file-if-any>
```

Do not run the full suite; B runs it. Do not regenerate checksums; B does that last.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted test output and VALID lines, the configured command above passes, and no other file is touched. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
