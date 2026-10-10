# Brief: cheap-checks

## What
Add package script `framework:verify:cheap`, run sequentially with every failure shown, over a new Bun runtime assert (first), hooks:parity, contracts:verify, hooks:typecheck, hooks:typecheck:state-fixtures, skills:typecheck, fingerprint:typecheck, lint, test:schema-version-bumps, validators:verify-secret-env and validators:verify-secret-env-index. `framework:verify:fast` becomes cheap then hooks:selftest and nothing else. test:schema-version-bumps leaves framework:verify:rest-a. `lint` becomes `biome lint .claude integrations shared`. schema-producer-gate takes its base from AKROGON_BASE or `--base <ref>` and fails naming both when neither is given. The Bun assert reads its own `Bun.revision` and fails with a named error unless it starts with the hash suffix of node_modules/bun/package.json version, and package.json's pinned Bun equals that installed version without its `+<hash>` suffix.

## Why
6 of 10 reported merge-only defects (lint x4, schema x2) were cheap checks no seat ran (#207, #212). Workers only receive test_changed, so what it runs decides worker-time coverage once the door points test_changed at cheap. The schema gate compared against local main, which gave false demands when main was stale. The root checkout ran an unpinned Bun 1.4.2 because node_modules was absent, and nothing caught it.

## Done-criteria
1. With AKROGON_BASE set, `bun run framework:verify:cheap` exits non-zero on a planted lint error, a planted type error and a planted unbumped schema change, each named in its output, and exits 0 on a clean tree. Without AKROGON_BASE it exits non-zero with the schema gate's named error. (C)
2. With AKROGON_BASE set, `bun run framework:verify:fast` runs exactly cheap then hooks:selftest; test:schema-version-bumps runs once across fast and core. (C)
3. `bun run lint` exits 0 at a checkout holding issue worktrees or .temp copies with nested biome.json, and still fails on a planted lint error under .claude.
4. schema-producer-gate checks committed, indexed, worktree and untracked schema changes against AKROGON_BASE or `--base <ref>`, records the resolved base in its evidence, does not compare an applied stack against itself, and exits non-zero naming AKROGON_BASE and --base when neither is set.
5. The Bun assert passes on the installed pinned runtime (package 1.4.2-canary.20261008.1+620b50f, `Bun.revision` 620b50f6a...) and exits non-zero with a named error for a different revision hash or a pinned version that differs from the installed one.
6. The implementation report records cheap and hooks:selftest wall time from one run each, with no ceiling.
