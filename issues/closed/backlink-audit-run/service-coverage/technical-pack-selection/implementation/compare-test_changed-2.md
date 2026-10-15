# Comparison record: test_changed (second pass, post-rebase head)

- command: `akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''`
- cwd: `/home/ivan/.akrogon/worktrees/framework/technical-pack-selection`
- scope: 107-leaf sequential run; retry scope = the failing unit's package.json command verbatim (two files)
- material conditions: TMPDIR private per run-check; host under concurrent leaf test load
- leaf head at run: `3c8fb160d` (rebased onto `48367c333`)
- first-run log: `implementation/check-test_changed-1791922617237-354966.log` — all other 106 leaf-owned units green including `test:backlink-pack-selection` 16/16

Failing units on first run:

| unit | runner / stage | file / suite | first run | retry | base-run |
|------|----------------|--------------|-----------|-------|----------|
| `test:playback-probe` | bun test --isolate --timeout=150000 | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — `pause persistence observes the page re-entry callback inside the window` | FAIL — `click did not pause the video`, expected true / received false at 40.9s (browser timing; `page-measure.mjs` untouched) | PASS — 5 pass / 0 fail / 31.8s, same command and scope (`check-test_changed-retry3-playback-probe.log`) → `inconsistent` | not needed |

- leaf-diff cause: none — the failing assertion lives in `page-measure`/blepsis playback; `git diff 48367c333..HEAD` touches no file under `test-audit-design-impeccable`, `dev-build-astro` or `_shared/libraries/page-measure.mjs`.
- classification: `inconsistent` — retry green on the same code. Same suite was `inconsistent` on the pre-rebase head (compare-test_changed-1.md) and its base-run at `5870a83d1` also passed.
