# area-selector/brief.md

# Brief: area-selector

## What
Add `bun run test:changed`, which selects area suites by folder ownership. It requires `AKROGON_BASE`, collects changed paths from `git diff --name-only "$AKROGON_BASE"` plus untracked files, and runs every area script whose owned folder holds a changed path. A changed path outside every owned folder runs every area script. Area scripts are the `bun run <name>` steps reached from `framework:verify` that are not reached from `framework:verify:fast`. This consumes the `framework:verify:fast` alias that verify-aliases produces, so this leaf waits on verify-aliases. Ownership comes from the `.claude/skills/<skill>/` folder in each script's command, and a hand-written list covers scripts that name several skills or none. `test:changed` refuses with a non-zero exit, naming the script, when any area script has no owner. Selected scripts run with `bun run --sequential --no-exit-on-error` so every failure shows.

## Why
#115: `test_changed` asserts `AKROGON_BASE` but selects no area suite, so workers only see their own area's breaks at merge.

## Done-criteria
1. A test this leaf adds: a change under `.claude/skills/dev-cf-workers-deploy/` selects only scripts owned by that folder.
2. A test this leaf adds: a change under `.claude/skills/_shared/`, in `package.json` or in `bun.lock` selects every area script.
3. A test this leaf adds: an area script with no owner makes `test:changed` exit non-zero and name it.
4. A test this leaf adds: unset `AKROGON_BASE` exits non-zero. Uncommitted and untracked changes are selected.
5. A test this leaf adds: with two selected scripts failing, output names both and the exit is non-zero.
6. `bun run contracts:verify` and `bun run hooks:parity` pass.


# contact-pairs/brief.md

# Brief: contact-pairs

## What
Add 5 contact field profiles to `CONTACT_FIELD_PROFILES` in `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`, for 8 profiles × 2 layouts = 16 pairs, covering the 15-site package. Each new profile differs from every other by its field set, not only labels. Add a check that fails when the largest package `size` in `satellite-network-config.schema.json` exceeds the contact pair count or the editorial identity count. Return the site-nav e2e fixture network to 10 sites. Package sizes 5, 10, 15 and no-replacement allocation stay.

## Why
#115 row 6: the schema accepts 10- and 15-site packages that the planner always refuses with `CONTACT_PAIRS_EXHAUSTED`, and the red-step fix shrank the test instead of the cap.

## Done-criteria
1. A test this leaf adds plans a 15-site network with the real pair and identity pools and gets 15 distinct contact pairs. The same plan with a pool one smaller than the site count halts `CONTACT_PAIRS_EXHAUSTED`.
2. A test this leaf adds fails when the schema's largest `package.size` exceeds `contactPairs().length` or the `editorial-identities.json` record count, and passes on the shipped data.
3. A test this leaf adds renders a contact page for each new profile and finds its fields.
4. `bun run test:render-satellite` passes with the site-nav e2e network at 10 sites, and `bun run test:satellite-vocabulary-enums` passes.
5. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-content-design/brief.md

# Brief: test-cleanup-content-design

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the content, design and audit group. Folders: every other `.claude/skills/<skill>/**` folder not named by another test-cleanup leaf, except `_shared`, and every `.claude/workspaces/**` path outside `seo/satellite-network`. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-emdash/brief.md

# Brief: test-cleanup-emdash

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the emdash group. Folders: `.claude/skills/dev-build-emdash/**` and `.claude/skills/admin-emdash-fleet/**`. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-hooks/brief.md

# Brief: test-cleanup-hooks

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the hooks group. Folders: `.claude/hooks/**`, including `hooks:verify:core` and every `validators:*` script whose command names `.claude/hooks/`. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-satellite/brief.md

# Brief: test-cleanup-satellite

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the satellite group. Folders: `.claude/workspaces/seo/satellite-network/**`, every `.claude/skills/*satellite*/**` folder, `.claude/skills/write-network-link-plan/**`, `.claude/skills/arch-discover-providers/**` and `.claude/skills/arch-define-entity/**`. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-shared/brief.md

# Brief: test-cleanup-shared

## What
Judge and migrate every tracked test file and every `framework:verify:core` step in the shared group. Folders: `.claude/skills/_shared/**`, `.claude/workflow/**`, `.claude/browser-core/**`, `integrations/**`, and every path no other test-cleanup leaf names. Chain steps that name no path (lint, typecheck, contracts, scans) or name paths in several groups also belong here. For each assertion or scenario, record one verdict: keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof, which lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), or open (missing evidence, keeps running unchanged). Mixed files are split. Exact-output checks keep blocking only for a named contract or consumer, otherwise they check meaning or become advisory. Runners in the group that stop at their own first failure report every failure. The verdict table with evidence and the old-to-new proof mapping go in the implementation report.

## Why
#115: 7 of 9 red areas were tests that broke on intended changes and protected no guarantee. The framework tests outcomes instead of incidental output.

## Done-criteria
1. Every area script owned by this group, as named in `package.json` after the change, exits 0 when run alone.
2. For every check this leaf removes, replaces or makes advisory, a test this leaf adds or keeps fails on a seeded break of the guarded behavior and passes without it.
3. A test this leaf adds shows that each changed runner in the group, given two failing cases, names both and exits non-zero.
4. `bun run contracts:verify` and `bun run hooks:parity` pass.


# test-cleanup-site-build/brief.md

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


# verify-aliases/brief.md

# Brief: verify-aliases

## What
Split the framework gate into two package.json aliases. `framework:verify:fast` runs the shared baseline: `hooks:parity`, `hooks:selftest`, `contracts:verify`, the four typecheck scopes (`hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`), whole-repo Biome (`lint`), `validators:verify-secret-env` and `validators:verify-secret-env-index`. `framework:verify` keeps the root-state guard and runs `framework:verify:fast` plus every other current `framework:verify:core` step with `bun run --sequential --no-exit-on-error`, so one run reports every failing step and still exits non-zero. Duplicate registrations of the same command are removed only after their consumers are checked. `contracts-verify.ts` alias traversal follows every script inside `--sequential` and `--parallel` lists.

## Why
#115: `framework:verify` was one `&&` chain that hid 9 red areas behind the first failure, and leaves had no fast shared gate to run on every pass.

## Done-criteria
1. A test this leaf adds reads `package.json` and proves `framework:verify:fast` composes exactly the baseline set above, and that `framework:verify` reaches `framework:verify:fast` plus every step `framework:verify:core` reached at the leaf base (`$AKROGON_BASE`), with no step lost (union preserved).
2. A test this leaf adds runs the full-run shape over a fixture script set where two steps fail. Output names both failing steps and the command exits non-zero.
3. A test this leaf adds proves `contracts-verify.ts` alias traversal reaches scripts listed after `bun run --sequential --no-exit-on-error` and `bun run --parallel --no-exit-on-error`. It fails on the base version of the traversal.
4. A test this leaf adds proves the root-state guard still wraps `framework:verify` and fails the run when the sentinel changes.
5. `bun run contracts:verify` and `bun run hooks:parity` pass.
