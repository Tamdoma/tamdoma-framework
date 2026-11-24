# Brief: history-free-without-rerun

## What

In `.claude/hooks/tests/verify-history-free.test.ts`, delete the test `test:satellite-content exits 0`, the test `scratch marker writes preserve the installed source marker`, `materializeFramework`, `buildConsumerScratch` and every helper or constant only they use. The remaining schema-gate test (`the schema gate skips with origin/HEAD set, without it, and with a blank AKROGON_BASE`) builds its scratch repo inside the test: one site commit as `origin/main` with `origin/HEAD`, and the installed-release marker, with no copy of the checkout. The gate test drops its `TEST_TIMEOUT` argument and `spawn` drops `SUITE_TIMEOUT_MS`: both 300 s bounds existed for the checkout copy and the nested suite, and the gate runs in under a second, so the default limit applies (C). The file header describes what the file proves now.

Delete the two tests that read git history: `contexts without chrome-copy writers carry only the display-rule delta over the base build` in `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` and `routes and a prose-less batch are byte-for-byte the base build` (with its `describe` when it becomes empty) in `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`, plus imports and helpers only they use. Each file's header drops the item naming its deleted test: item (b) in `chrome-label-context.test.ts` and the second half of item (c) in `writer-contract-context.test.ts` (B).

## Why

#849: `test:satellite-content exits 0` reruns, inside a full checkout copy, the suite `framework:verify:rest-b` already runs. At merge it is the top timing-out test: 157 s median and 266 s p90 against its 300 s limit, in 21 merge runs, while the direct suite takes 28-55 s. The two base-versus-head tests read `git show ${AKROGON_BASE ?? 'HEAD'}:context-build.ts`, a history a consumer repo does not have, and each already carries shims for later changes. Each deletion is one less copy, process or history read per merge verify.

## Done-criteria

1. A merge verify runs `test:satellite-content` once. Proof: `grep -rn "test:satellite-content" .claude --include='*.ts'` lists no spawn of it, and `package.json` names it only in `framework:verify:rest-b` and its own script line.
2. The schema producer gate skips in a consumer repo holding only a site commit and the installed-release marker: `skipped: true`, the reason names the marker, `unbumped_paths` is empty, with `origin/HEAD`, without it, and with a blank `AKROGON_BASE`. Proof: `bun test ./.claude/hooks/tests/verify-history-free.test.ts` passes, and the file copies no checkout tree (no `materializeFramework`, `cpSync` or `git archive` of the worktree remains in it).
3. The satellite suite reads no git history it cannot have in a consumer. Proof, once in the leaf report and not kept: a grep of the paths `test:satellite-content` names for `'show'`, `merge-base`, `AKROGON_BASE` and `origin/` lists only scratch `git init` roots, and one `bun run test:satellite-content` in a scratch consumer (site commit as `origin/main`, the framework tree as a snapshot commit on top, the marker present) exits 0.
4. Structural cost removed: one full checkout copy and one nested `test:satellite-content` run per merge verify. Proof: criterion 1 and 2's grep.
