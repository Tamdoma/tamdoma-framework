# Slot B review

Phase `check.review`, 2026-11-21. Verdict `fix`.

- Base `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`
- Reviewed head `0e8eaf7d582fda3dcce00412a57139d890a4731d`

## Fix

**F1. Run the removed-key case in an isolated checkout.** The planned `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` rewrites the tracked parent `SKILL.md` for two subprocesses (`.claude/hooks/tests/inject-context.test.ts:446-458`). The same case runs under the parallel `hooks:selftest` command (`package.json:8`). A worker render from the same checkout reads that file independently (`.claude/skills/_shared/scripts/context-build.ts:179-182,254-256`). The checkout guard snapshots before and after the test command, so a successful restore can hide the intervening write from the guard.

In a disposable copy of the reviewed tree, I ran the planned suite unmodified and triggered the real `dev-extract-batch` page-one command on the suite's write, using the committed writer-proof extract handoff. Before and after the suite, the page included `## Contracts`. During the write window, the same command exited 0 and omitted it. The suite passed all 47 tests and restored the file. This breaks criterion 1 for an independent render from the same checkout while the proof runs. Isolate the negative case's front-matter edit from the checkout shared by renderers and keep both worker assertions. Evidence: `implementation/check-kit-contracts-review-concurrent-render-1795240300612-2294732.log`.

## Verification

- The parent declaration matches Buffalo `61909e327`, and the referenced kit file is byte-identical. The existing renderer uses the declaration for routes and both workers. No documented behavior changed. The reference index, skill and workflow area docs, skill-shape contract and creating-skills guide already describe kit delivery.
- Criterion 1 planned command `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` ran 46 pass / 1 fail before the declaration and 47 pass / 0 fail with it. The named test failed on the missing section before the declaration. Logs `implementation/check-kit-contracts-criterion1-red-1795240061553-2234034.log` and `implementation/check-kit-contracts-criterion1-1795240093284-2237718.log`.
- Criterion 2 planned command `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts` ran 5 pass / 0 fail with 3165 assertions. The walk renders live route and binding cases and both batch workers. Log `implementation/check-kit-contracts-criterion2-1795240095137-2238687.log`.
- The criterion runs in the report used the committed test and the final parent file content before the parent change was committed. No later test, runner, helper or fixture change appears in the diff. The committed-head `akrogon verify` recorded green for the sole configured check, `cheap`. Receipt run `040bd095-aeb5-450e-890e-a4d9c1ba0b37` matches the reviewed head and tree. Log `implementation/check-cheap-1795240121069-2239185.log` and matching exit 0 in `issues/timings.jsonl`.
- No granted, paid or live operations appear in the leaf logs or timings. The review used the committed handoff as local renderer input.

## Test-Change trailers

- `653b15e757a551e926c6fb0aafc9a30f0762ef86` — `Test-Change: .claude/hooks/tests/inject-context.test.ts added one case rendering dev-extract-batch and dev-assemble-batch asserting the parent ## Contracts section carries kit/contracts.md text when kit.contracts is declared and is absent with the key removed; no existing expectation changed, citing plan.md decisions D2 D3`. The path matches the `tests` segment in `src/test-files.ts`. D2 and brief criterion 1 support the new case. D3 concerns the separate paging walk. The diff adds the stated case and preserves existing assertions. F1 concerns how the added case stages its negative input.
- `0e8eaf7d582fda3dcce00412a57139d890a4731d` — no trailer required. The commit changes only the parent skill's front matter.

## Slot B repair, 2026-11-21

**F1 repaired (both reviews).** Commit `d7197bd4de55797bd177a6a96e3399720d08c2a2` adds one assertion to reproduce the shared-file mutation during the negative arm. On the reviewed implementation plus that assertion, the planned CLI suite in a disposable checkout ran 46 pass / 1 fail with `negative renders changed the shared parent skill`. Kept result `check kit-contracts-repair-f1-red: 1`, `implementation/check-kit-contracts-repair-f1-red-1795240449591-2367374.log`.

Commit `da3b75392a50c8e7348afebba9216a08b23f5c7c` uses the private injector-copy setup already used by the missing-file case. The copied parent is the only file patched. Both negative CLI renders and the shared-file assertion run before the temporary copy is cleaned up. The positive assertions still exercise the live parent. The fix preserves the original expectations and runner command.

- Criterion 1 and F1 regression on the repaired head: `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts`, 47 pass / 0 fail / 193 assertions. Kept result `check kit-contracts-repair-criterion1: 0`, `implementation/check-kit-contracts-repair-criterion1-1795240523219-2451657.log`.
- Parallel smoke check: `bun test --isolate --parallel=2 ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/context-page-cli.test.ts`, 49 pass / 0 fail. The F1 assertion above detects the mutation without depending on when the sibling is scheduled. Kept result `check kit-contracts-repair-parallel: 0`, `implementation/check-kit-contracts-repair-parallel-1795240523191-2451658.log`.
- Criterion 2 retains the prior green paging walk. The repair touches only the injector test file, which the paging walk does not import.
- `akrogon verify` was green on the committed repair head. Receipt run `21914e9a-be66-4871-83ce-d975c0c27102`, kept check log `implementation/check-cheap-1795240574057-2474049.log`.
