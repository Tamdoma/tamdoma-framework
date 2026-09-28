# Brief 10: deletion and test migration

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Delete the writer's API generation path and migrate its tests to recorded bodies (plan D9; AC9).

## 2. Numbered acceptance criteria

- AC10.1 `scripts/llm/` (including `test/fixtures/llm/`) and `scripts/per-site-dispatch.ts` are deleted.
- AC10.2 `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" -- .claude/skills/write-satellite-content` returns no match.
- AC10.3 `git grep -rn "scripts/llm\|per-site-dispatch" -- .claude/skills/write-satellite-content` returns no match, and a repo-wide grep for importers of the deleted paths finds none (any out-of-scope consumer returns a mismatch with evidence instead of an edit).
- AC10.4 `test/content-weaver-contract.test.ts` and `test/review-page-contracts.test.ts` use recorded body files instead of replay imports and pass; the subroutine catalog count test matches the unit 8/9 catalog.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D9 and `design.md` "Subscription correction"
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (replay and dispatch imports) and `test/review-page-contracts.test.ts`
- Unit 8 and 9 reports (final catalog rows for the count test)
- Pattern to copy: recorded-body fixtures already under `write-satellite-content/test/fixtures/` (extend that dir, do not invent a new layout).

## 4. Change list and needed interfaces

- Delete: `scripts/llm/`, `test/fixtures/llm/`, `scripts/per-site-dispatch.ts`.
- Migrate the two test files to recorded bodies; update the catalog count assertion to the true catalogued count.
- New recorded body fixtures only as needed to keep the migrated assertions meaningful (same pages, same checks, generation source replaced).

## 5. Do-not, reasons and exceptions

- Do not weaken migrated assertions; replace the generation source, not the checks. Exception: none.
- Do not edit files outside `write-satellite-content` except to report an out-of-scope importer as a mismatch. Exception: none.
- Do not touch the new scripts, schemas, or skill manifests; units 1-9 own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: assertion strength, scope boundary, and unit ownership stay intact unless B revises this brief.

## 6. Ordered steps

1. Repo-grep importers of the deleted paths; on out-of-scope hits return a mismatch.
2. Migrate the two tests to recorded bodies; run them green.
3. Delete the paths; run both section 2 greps empty, the skill tests, and the section 7 command.

Advisory size: about 4 files and under 14 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC10.1-AC10.4 hold with pasted empty-grep and green-test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
