# Brief 4: pools tests plus phase assertions plus no-SDK proof

## 1. Goal

Prove the pools build plus preflight against every negative case and wire lasting fixture phase assertions for hashability, name containment, and legacy readability. Implements plan C2, C3, C4, C7, C8, C9 plus the C6 grep proof. Briefs 1 and 2 are landed; test their reality.

## 2. Numbered acceptance criteria

1. `test/build-pools.test.ts` covers all nine C7 cases: citation without source URL, slug pool below need naming kind plus have plus need, pool-free needs on a fresh network with `/nonexistent` pool paths and no persona on disk, duplicate slug, page kind outside vocab, question missing `slug` or `group`, empty observations, two-city network missing one neighborhoods file naming the geo key, split route keys with one route pool missing.
2. The same file covers the C9 trio through `--check` on temp copies: full pass exits 0 with every byte unchanged, one missing file halts `FROZEN_POOLS_INVALID`, one count-failing file halts `FROZEN_POOLS_INVALID`. No session concept exists at unit level; the test asserts exit codes plus zero writes.
3. Red proof: the count, vocab, and duplicate tests each fail when pointed at valid input and pass on their broken fixture. Pasted output shows both sides.
4. Green proof: the full `build-pools.test.ts` plus existing `build-providers.test.ts` pass.
5. New phase `test/fixture-network/phases/pools-test.ts` registered in `phases.ts` asserts C4 (every fixture persona business name contains a frozen plumbing topic word and no word unique to the skill hvac name-pool topics), C3 (flipping one pool byte in a temp copy changes that file sha256), and C8 (hvac plus phoenix-az skill files resolve through `skillPoolPaths`, runner pools resolve under `00-network/pools`). Assertions read live files structurally and bake in no hand-authored value. Standalone run passes.
6. C6 grep proof pasted: no `anthropic`, `@anthropic`, or `ANTHROPIC` import or client use in `build-pools.ts` plus both pools subroutine docs.
7. Section 7 command passes.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` (copy: `runCli` helper, `structuredClone` mutation-in-test, `HaltError` code assertions)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (landed codes, flags, exit codes; test reality)
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json` (valid observation shapes)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts` (copy: `freshCtx`, `runSteps`, `stepsThrough`, standalone `runPhase` shape)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phases.ts` (registration list)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`skillPoolPaths`, `networkPoolPaths`)
- Leaf `plan.md` C2 to C4, C7 to C9 (registered checkout, read only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `test/build-pools.test.ts`: one small valid observations plus config fixture pair under `test/fixtures/` (two geos, two route keys, one local_qa site so QA pools are covered), every negative case by `structuredClone` mutation. Use `main(argv, stdout, stderr)` for CLI-level assertions including exit codes and stderr `HALT: <CODE>: <detail>` lines. Temp dirs via `mkdtempSync` plus `join(tmpdir(), ...)`, byte-unchanged proof by hashing the tree before and after `--check`.
- Fresh-network pool-free case: config with two new cities, bogus `/nonexistent` pool paths, no persona files; assert needs compute and the count check names the right files.
- `test/fixture-network/phases/pools-test.ts`: `runPhase` driving `freshCtx` plus `stepsThrough('per-site-ia')`, then the criterion 5 assertions. Hvac forbidden words come from live `arch-define-entity/data/name-pools/*.json` `topics` arrays minus words present in the frozen name topics. Pass with hand-authored pools today; B re-verifies after the live swap.
- `phases.ts`: append `'pools-test.ts'` to `PHASES`.
- Keep fixture files minimal: prefer mutation-in-test over new files.

## 5. Do-not, reasons and exceptions

- Do not weaken any criterion or assertion to pass. Reason: tests prove the plan; a failing valid case is a script finding, returned as a mismatch with output.
- Do not edit the script, schemas, runner, or SKILL docs to make tests pass. Reason: test unit only; script reality wins unless B rules otherwise.
- Do not bake hand-authored pool values into phase assertions. Reason: brief 5 replaces the recording with live output; structural assertions survive the swap.
- Do not write under `issues/` in the worktree. Reason: lifecycle gates reject it.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: assert plan reality structurally, change only test files, findings come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Write the valid fixture pair plus the nine C7 tests by mutation. (Criterion 1)
2. Write the C9 `--check` trio with tree-hash byte proof. (Criterion 2)
3. Show red: point the count, vocab, and duplicate tests at valid input, paste failures, restore. (Criterion 3)
4. Run both test files green. (Criterion 4)
5. Write `pools-test.ts`, register it, run it standalone green. (Criterion 5)
6. Run the C6 grep, paste the no-match proof, run section 7 command. (Criteria 6, 7)

Advisory size: 4 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/research-pools`:

```bash
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Targeted runs in section 6 (`bun ./...test.ts`, standalone phase runs) are steps alongside this command.

## 8. Done-when, evidence and report

Done when criteria 1 to 7 hold with pasted red plus green outputs plus standalone phase output plus grep proof plus the section 7 result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
