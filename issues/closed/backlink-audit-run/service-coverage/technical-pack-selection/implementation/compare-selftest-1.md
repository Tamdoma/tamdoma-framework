# Comparison record: selftest (first run red, no leaf-diff cause)

- command: `akrogon run-check --name 'selftest' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:selftest'"'"''`
- cwd: `/home/ivan/.akrogon/worktrees/framework/technical-pack-selection`
- scope: whole hooks test suite (single-file retry scope: `.claude/hooks/tests/cast-satellite-status-report/test/run-fixtures.ts`)
- material conditions: TMPDIR=/tmp/akr-1000/6855/b9d4631c; host under heavy concurrent leaf test load
- leaf head at first run: `e321d71d7` (pre `b6a8bfa6c` ownership fix; diff since is workflow JSON only, unrelated)
- first-run log: `/tmp/tps-check-selftest.log` (copy needed into leaf folder: see below)

Failing units on first run:

| runner | file | test name | leaf run | without-change run |
|--------|------|-----------|----------|--------------------|
| bun test (hooks:selftest) | `.claude/hooks/tests/scratch-writer-isolation.test.ts` (writer case `cast-satellite-status-report/test/run-fixtures.ts`) | `routes scratch through os.tmpdir()` | FAIL — 163.9s, exceeds 30s bun test timeout, under concurrent host load | retry PASS in 51.3s (filtered single-writer scope, same leaf head `b6a8bfa6c`) → `inconsistent` |

- leaf-diff cause: none — the leaf diff touches technical-seo/backlink docs+scripts, the pack-selection test, workflow ownership/paths/deps JSON and the new recording; `cast-satellite-status-report` and `os.tmpdir` scratch routing are untouched by `git diff 5870a83d1..HEAD`.
- retry command: `TMPDIR=/tmp bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'cast-satellite-status-report'` → exit 0, 1 pass; log `/tmp/tps-swi-retry.log` (copy: `implementation/check-selftest-retry-swi.log`).
- classification: `inconsistent` — retry green on the same code; no base run. The unit is not one of the leaf's done-criteria.
