# Map A: mirrored-seeds-617-630

Framework HEAD bd0c54cfd7 (2026-11-13). Written before reading any other slot's map.

## Findings

- F1 #622 is delivered on main. `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t "pin the current rubric"` passes at HEAD (1 pass). The recordings were re-bound by label-lines commits a904c2db53, c7eed6702e, edbc3b57f5; leaf `issues/closed/label-lines` is closed. Close #622 naming label-lines and edbc3b57f5.
- F2 #628 is delivered on main. `satellite-network-v2.md` phase `per-site-domain-purchase` has `route: default` since e4bc7d8e2c (2026-11-13, "dispatch the network purchase route"), and the domain-lane leaf purchase-command (`issues/closed/domain-lane/purchase-command`) made `dev-cf-domain-purchase/scripts/purchase-domains.ts` buy every approved pending new-mode domain in one locked run, rechecking each name right before its POST. The dropped error code is fixed too: `settleOutcome` puts `error_code` (for example `billing_auth_failed`) into the `CF_REGISTRATION_REJECTED` halt context. Not proven and not provable by the framework: whether back-to-back charges avoid the bank's flag. Close #628 naming purchase-command and e4bc7d8e2c.
- F3 #619 is red on framework main, not only in consumers: `bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` gives 16 pass, 1 fail at HEAD; the framework tracks 20,240 files under `issues/`. The test's `git grep` has no pathspec. It is outside `framework:verify:cheap`, so leaves merge past it.
- F4 #627 also fails in the framework checkout whenever the tree is dirty (the door's main checkout is dirty now with chart files). `satellite-live-replay-cases.test.ts` "print-plan builds the recorded research inputs" spawns the driver with `cwd: repoRoot`; `satellite-replay-consumer.ts` throws `DirtyWorktreeError` on any `git status --porcelain` output. The test runs in `hooks:selftest`, part of `framework:verify:core`.
- F5 #625 reproduces by code: `lighthouse-floor.test.ts` matches `/lighthouse=(\S+)/` while `verify-lighthouse-floor.js` prints the whole path. Not reproduced here (no space in this checkout path).
- F6 #630 reproduces by code: `deploy-core.test.ts` `pathWithoutWrangler` computes `dirs` and never uses it, returning only `/usr/bin`, node's dir and extras. Passes on this machine because bun is `/usr/bin/bun`.
- F7 #618 reproduces by code: `release-strip.fixtures.ts` reads the live `.github/workflows/release-branch.yml` from `WORKTREE_ROOT`, a file every release drops (`RELEASE_DROPS` in `release-build.ts`). `transition-single.fixtures.ts` and `transition-five.fixtures.ts` create `factory-transition-*` clones with `mkdtempSync` and remove them only on their last line, no `finally`.
- F8 #629 reproduces by code: `bun-pin-drop.fixtures.ts` and `project-wrangler.fixtures.ts` clone the live tree as the framework repo and publish a release from it; in a consumer that tree has `.spec/` and `.claude/installed-release`, which `run-factory-update.ts` `reservedPaths` refuses.
- F9 Shared cause of #618, #619, #625, #627, #629, #630 (and #626, owned by open leaf check-review/parity-test-fold): framework self-tests assume the framework source checkout (live tree is the framework repo, clean tree, no space in the path, bun in `/usr/bin`), and consumers run the whole suite because `write-satellite-content/SKILL.md` section Verification runs `bun run framework:verify`. Other skills (`dev-build-astro/SKILL.md`, `design-create-mockup/SKILL.md`) say to run it "from the framework repository". The consumer-side cost is operator triage of LOG_RESIDUE (`skill-completion.ts`), not a product defect.
- F10 #621 measured: `tsc` with the `skills:typecheck` flags over every tracked `.claude/skills/**/*.ts` outside `fixtures/` (1,092 files) reports 777 errors in 146 files (225 in dev-cf-workers-deploy, 80 write-satellite-content, 62 _shared, 61 dev-build-astro, 60 dev-render-satellite). `tsconfig.skills.json` is unusable as is: `tsc -p tsconfig.skills.json` exits on `TS2688 Cannot find type definition file for '@types'`. The report's sources carry lesson history `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`, so a leaf that stops the mechanism needs a retirement criterion naming it.
- F11 #617 reproduces by code: `batch-size-fit.ts` `siblingHeroes` throws `SIBLING_HERO_MISSING` when a route-parent sibling page has no `hero` section. The only consumer of `sibling_heroes` is `write-batch/SKILL.md` ("its page repeats no passage of any sibling's hero `text`" plus a `## Rewritten units` log). Ecommerce wireframes name the lead section `product-detail`; flat product routes give ~140 siblings each.
- F12 #623 reproduces by code: `site-package-render.ts` `packageMenuHtml` appends one fixed inline `<script>` (Escape closes the menu, focus leaving closes it) after `<details class="site-menu">` on every page. #503's chart did not judge it.
- F13 #624 reproduces by code: `predeploy-dilutor-swap.ts` `main` records the withdrawal (`withdrawn_dilutors`) before `loadSwapContext` splits `neverDeployed` from `deployedSites`, plans ideas only for `ctx.neverDeployed`, and lists deployed sites as `not_covered`. `audit-core.ts` halts `DILUTOR_LIVENESS_UNVERIFIED` on any `challenge` row (detected by `cf-mitigated` only). The runbook names publish cadence as the only deployed swap path.
- F14 #620 is an operator rule change, not a defect, across arch-create-ia (kit, url-design, mapping), the architecture audit pack, technical SEO templates, writer route templates, compositions, dev-build-astro patterns, proof scripts and about 670 fixture files; `batch-size-fit.ts` `routeParent` also changes meaning when services sit at the root (all services share parent `/`, which today returns null siblings for the root itself but would group every top-level page as siblings of each other: `/a/` has parent `/`).

## Groups and forks

### G1 consumer-verify (#618, #619, #625, #627, #629, #630)

One issue, six parallel leaves or fewer; no dependency between them.

- Q1 Should consumer phases keep running the framework's own suite? 1a: fix each test so it passes in the framework checkout and in a consumer, and keep `write-satellite-content` Verification as is. 1b: fix each test and change `write-satellite-content` Verification to run `framework:verify` only in the framework repository, like dev-build-astro (a change to what blocks: operator's, needs-sheet row; the tests are fixed either way). 1c: drop framework self-tests from releases. A leans 1a now plus 1b as a pending needs row: the tests also fail in the framework itself (F3, F4), so fixing them is needed either way, and removing a phase check is the operator's.
- Q2 #618 workflow-step check: the property ("the publish workflow runs the shared builder") belongs to a file only the framework repo has. 2a: the check reads the workflow from the framework's own git history when present and is not run otherwise? (an early return the coding rules forbid unless it is an explicit, named precondition). 2b: move the check into the release builder's own test that builds a fixture repo containing a copy of the workflow. 2c: delete Criterion 2, naming what still catches a workflow that stops calling the builder (nothing today: the workflow runs only on GitHub). Needs inspection of what Criterion 2 checks.
- Q3 #629 fixtures: build the framework-side repo from the live tree minus `reservedPaths` (import the updater's own list, one record) vs from `git archive HEAD -- .claude ...`.
- Q4 #627: build the replay consumer from a committed ref (`HEAD`) instead of the working tree in the test, vs give the driver a flag. Check whether the driver's dirty refusal protects a real run (it does: a replay of an uncommitted tree records evidence for code that does not exist), so the test should pass a clean source, not weaken the driver.
- Q5 #619: pathspec `':!issues'` vs `git ls-files` over `.claude` only.
- Pitfalls: the leaked `/tmp/factory-transition-*` clones (#618) fill tmpfs and break unrelated tests: `try/finally` cleanup is part of the #618 leaf. A fix that skips the test in consumers hides real regressions; each fix must keep the test's property checked where it applies.

### G2 skills-typecheck (#621)

- Q1 Coverage shape. 1a: one script type-checks every tracked `.claude/skills/**/*.ts` (a glob, not a list) minus a committed list of the 146 files failing today, which may only shrink (new files are checked by default). 1b: fix all 777 errors in one leaf, then glob. 1c: keep the list and add a check that every new skill script is listed. Any option changes what blocks (new files start blocking): operator's, needs-sheet row.
- Pitfall: a glob that includes `fixtures/` or `.js` files; tsconfig.skills.json is broken (F10) so it cannot be reused as is.

### G3 ecommerce-rewrite (#617)

- Q1 What should rewrite send as a sibling's lead text? 1a: the sibling's first content section after the breadcrumb (named by the wireframe's lead section, `hero` or `product-detail` or `listing-intro`) truncated to its first passage. 1b: skip siblings without `hero` (the reporter's patch) and let write-review-copy catch repeats. 1c: drop `sibling_heroes` entirely and move the repeat check to the review pass. Size: flat routes give ~140 siblings; 1a needs a cap or the batch overflows (`context-over-limit`).
- Pitfall: the sibling repeat check exists because of #187 (service copy repeating blocks); removing it needs a named catcher.

### G4 menu-script (#623)

- Q1 Keep or remove the inline script? 1a: remove it; native `<details>` keeps the menu working; Escape-close and focus-leave-close are lost (accessibility cost to name). 1b: move the behavior into the site's own CSS/JS bundle file with per-site names. 1c: vary the literal per site (hiding a fingerprint by noise, more parts).
- Fix-forward: live networks get it on their next renderer bump (6a).

### G5 live-dilutor-swap (#624)

- Q1 What should happen when a live network's rebuild meets a challenged dilutor? 1a: a renderer-only rebuild of a live site does not re-run content liveness (content unchanged; liveness belongs to content phases). 1b: a narrow deployed-site swap: the swap command opens the site's republish cycle entry with the same `dilutor_refresh` idea. 1c: the swap command refuses on deployed networks before writing the withdrawal (the reporter's alternative), plus an operator-verified outcome for `challenge`.
- Pitfall: the withdrawal-before-split write order leaves a withdrawal with no idea (F13); any option fixes the order.

### G6 url-rule (#620)

Large operator rule change; its own chart. Forks the report lists: one depth count, where `/services/` and category hubs go, prefixes of locations and service areas, national and ecommerce flattening, satellite scope, top-level slug collisions. Under 2a (smallest version that delivers the reported outcome), the first leaf is the one rule written once and read by IA, audit pack and templates.

## External operations

None of G1 to G6 calls a paid or live outside service in the leaf. G1's proofs are local test runs (a consumer scratch copy for #618/#629, a path with a space for #625, a PATH without `/usr/bin/bun` for #630). G5 1b touches the deployed-site republish route only through files (no deploy call in the leaf).

## Proposed split (charts, in order)

1. consumer-verify (#618, #619, #625, #627, #629, #630): red on framework main first (signpost 1a tie-break one).
2. menu-script (#623): live footprint on 172 sites across clients.
3. live-dilutor-swap (#624): a live network's rebuild is blocked.
4. ecommerce-rewrite (#617).
5. skills-typecheck (#621): needs an operator row.
6. url-rule (#620): largest.

Close now: #622, #628.
