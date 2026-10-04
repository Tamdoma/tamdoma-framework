# Brief: test-cleanup-site-build

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the site build and deploy group. Folders: `.claude/skills/dev-build-astro/**`, every `.claude/skills/dev-cf-*/**` folder, `dev-build-redirects`, `dev-index-urls`, `dev-lens-connector`, `dev-assemble-batch`, `dev-extract-batch`, `dev-create-pitch` and `design-bootstrap-image-slots` under `.claude/skills/`. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.
