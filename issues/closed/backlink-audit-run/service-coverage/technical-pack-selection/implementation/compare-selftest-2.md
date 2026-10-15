# Comparison record: selftest (second pass, post-rebase head)

- command: `akrogon run-check --name 'selftest' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:selftest'"'"''`
- cwd: `/home/ivan/.akrogon/worktrees/framework/technical-pack-selection`
- scope: whole hooks test suite (single-file retry scope: `.claude/hooks/tests/scratch-writer-isolation.test.ts` writer case `cast-satellite-status-report`)
- material conditions: TMPDIR private per run-check; host load avg ~50-100 with several concurrent leaf test:changed runs
- leaf head at run: `3c8fb160d` (rebased onto `48367c333`)
- first-run log: `implementation/check-selftest-1791921571827-325945.log`

Failing units on first run:

| runner | file | test name | leaf run | without-change run |
|--------|------|-----------|----------|--------------------|
| bun test (hooks:selftest) | `.claude/hooks/tests/scratch-writer-isolation.test.ts` (writer case `cast-satellite-status-report/test/run-fixtures.ts`) | `routes scratch through os.tmpdir()` | FAIL — 84.1s under host load | retry PASS 34.2s (filtered single-writer scope, same head `3c8fb160d`) → `inconsistent` |

- leaf-diff cause: none — `git diff 48367c333..HEAD` touches technical-seo/backlink docs+scripts, the pack-selection test, workflow ownership/paths/deps JSON and the recording; `cast-satellite-status-report` and `os.tmpdir` scratch routing are untouched.
- retry command: `TMPDIR=/tmp bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'cast-satellite-status-report'` → exit 0, 1 pass.
- classification: `inconsistent` — retry green on the same code; no base run. Same unit was `inconsistent` on the pre-rebase head (compare-selftest-1.md).
