# Brief: verify-dedup-guard

## What

Every executable check alias and every Bun test file runs once across `framework:verify:cheap` plus core. `.claude/hooks/tests/verify-aliases.test.ts` fails, naming the alias or file, when one is reached twice, using its existing traversal and file expansion. `.claude/guides/testing.md` gains a merge-owner duty beside its Cheaper-proof rule.

## Why

`test:backlink-promotion-map` runs in cheap and rest-b, and `test:backlink-audit-spine` runs in cheap and again through the hooks:selftest glob. verify-aliases checks once-ness only for named scripts. Lighthouse added 168 s with nobody reading the cost at merge.

## Done-criteria

1. `test:backlink-promotion-map` and `test:backlink-audit-spine` each run once per `framework:verify`, with the copy in cheap kept so the leaf gate keeps them; hooks:selftest stops reaching the spine file through `--path-ignore-patterns` on its own entry (B F2, C).
2. verify-aliases turns red, naming the duplicate, on a planted second reach of an alias across cheap and core and on a planted Bun test file reached by two scripts; its file expansion honours the ignore pattern hooks:selftest uses, it reads package.json and the test directories instead of a hand-copied list, and pins no lane name or member count (C).
3. `.claude/guides/testing.md` states that at each merge the merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries and records any new cost or flip with its log in the merge report.
