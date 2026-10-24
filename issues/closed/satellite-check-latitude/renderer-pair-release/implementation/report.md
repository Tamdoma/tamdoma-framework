# Implementation report: renderer-pair-release

## Commits

- `70721158a` test(renderer-pair-release): pin the new-version pair-halt and freeze proofs (plan.synthesis, committed before product code)
- `c1ea057b` fix(renderer-pair-release): drop the declared-pair halt in frozen 1.11.1 (amended twice, message only, for `Test-Change:` trailer format; tree identical to `e4092a1c`, receipt `4606f894` reused)

Base: `9586d012` (`origin/main`, AKROGON_BASE). Head: `c1ea057b`. Refresh before work: branch already up to date on `9586d012`, no rebase move.

## Changed files

- `scripts/tokens-css.ts` — removed `assertSemanticCarrierPair`, `contrastRatio`, `luminance` and the header comment promising `SEMANTIC_CONTRAST` (D2).
- `templates/styles.ts` — dropped the `assertSemanticCarrierPair` call/import and its doc line (D2).
- `scripts/render-sites.ts` — `RENDERER_VERSION` `1.11.0` → `1.11.1` (D3).
- `modules.json` — `renderer_version` `1.11.0` → `1.11.1` so the frozen copy satisfies `loadVariantModuleTable` (D3).
- `renderers/1.11.1/**` — new frozen bundle, modules table, profiles/fonts closure, assets, `closure.json`, `runtimes.json` produced by `scripts/freeze-renderer.ts` (criteria 3, 4).
- `test/fixtures/renderer-expectations/1.11.1.json` — recorded by `record-expectations.ts --record` inside the freeze (criterion 4).
- `SKILL.md`, `kit/quickref.md` — halt lists scope `SEMANTIC_CONTRAST` to frozen versions ≤ 1.11.0 (D8).
- `test/design-render.test.ts` — frozen-version assertion re-pinned to `1.11.1` per test-pinning fork (D9), `Test-Change:` trailer on `e4092a1c`.

## Commands run

- `flock … bun install --frozen-lockfile --backend=copyfile` — worktree dependency setup (run 0).
- `akrogon run-check --name renderer-pair-release-tests -- bun test ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` — plan-time: 3 pass / 7 fail, every 1.11.1 case red on the missing bundle (recorded in plan.md). `check renderer-pair-release-tests: 1 …/check-renderer-pair-release-tests-1792837027050-1853032.log`
- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — `froze renderer 1.11.1` (57 closure files, bun 1.4.4), `recorded expectations for 1.11.1`. Wall time: ~9 minutes (fixture build + bundle + record).
- `akrogon run-check --name renderer-pair-release-criteria -- bun test ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` — 10 pass / 0 fail on `e4092a1c` (same tree as `c1ea057b`). `check renderer-pair-release-criteria: 0 …/check-renderer-pair-release-criteria-1792837106789-1965503.log`. Wall time: seconds.
- `akrogon run-check --name render-satellite-suite -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — 1121 pass / 10 fail on `e4092a1c` (same tree as `c1ea057b`); nine fails are `RENDERER_RUNTIME_UNTESTED`, one is the chrome-parity assertion (mis-attributed at the time; see `check.fix` below). `check render-satellite-suite: 1 …/check-render-satellite-suite-1792837217094-1979267.log`. Wall time: 100s.

## check.fix

- `akrogon run-check --name repair-parity -- bun test -t "chrome on the designed homepage" ./.claude/skills/dev-render-satellite/test/design-render-e2e.test.ts` — 1 pass on repair head. `check repair-parity: 0 …/check-repair-parity-1792838432219-2810239.log`
- `akrogon run-check --name base-suite` on `9586d0127` (detached worktree): 1121 pass / 0 fail — `check base-suite: 0 …/check-base-suite-1792838047437-2498751.log`
- `akrogon run-check --name base-dummy-suite` on `9586d0127` plus a neutral 10-test file at the new file's sort position: 1122 pass / 9 fail — the same nine `RENDERER_RUNTIME_UNTESTED` tests as the leaf suite, proving file-set-dependent `--parallel=4` partition fragility, not leaf-caused. `check base-dummy-suite: 1 …/check-base-dummy-suite-1792838793226-3087398.log`
- `akrogon run-check --name recheck-photogate` on base worktree, unfiltered file: the 1.9.1 pin test fails identically standalone on base. `check recheck-photogate: 1 …/check-recheck-photogate-1792838161678-2712172.log`
- `akrogon run-check --name renderer-expectations -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts` — all PASS on `e4092a1c` (same tree as `c1ea057b`) incl. `expectations 1.11.1 reproduce on Bun 1.4.4`, `current source reproduces frozen 1.11.1`, both scenarios. `check renderer-expectations: 0 …/check-renderer-expectations-1792837278044-2087392.log`. Wall time: minutes. Side effect: it stamped `runtimes.json` of older frozen dirs with Bun 1.4.4 — reverted to keep criterion 4's byte-identity guarantee; recorded reproduction proof stays in the log.
- `akrogon verify` — `verify cheap: 0` (log `implementation/check-cheap-1792837322292-2099331.log`), `verify leaf e4092a1c: green`.

## Done-criteria proof

1. Low pair renders on the new version — `bun test -t` on `renderer-pair-release.test.ts` (whole file, `renderer-pair-release-criteria`, head `c1ea057b`): `render.js 1.11.1` exits 0, dist pages + CSS emitted, `--fg-light-base-muted: #e8e8e8` present; same site on `1.11.0` exits 1 with `SEMANTIC_CONTRAST`.
2. Bad input halts as in 1.11.0 — same run: `#fff` → `TOKEN_SEMANTIC_MISSING`, `text.missing` → `TOKEN_VERIFY_FAILED` on both bundles; source `resolveHex` throws `TokenHalt TOKEN_REF_UNRESOLVED`.
3. Module table — `loadVariantModuleTable("1.11.1")` resolves (same test file), plus `current source reproduces frozen 1.11.1` in the expectations sweep.
4. Freeze + byte identity — `renderers/1.11.1` sealed (`closure.json` hashes match, `runtimes.json` lists 1.4.4), `renderer-expectations/1.11.1.json` records all four sites, all earlier `renderers/<v>/` files match committed git blobs; every version's expectations reproduce on Bun 1.4.4 in the sweep log.

## Known limitations

- Nine e2e reds under `test:render-satellite` are `RENDERER_RUNTIME_UNTESTED` on Bun 1.4.4 vs older frozen `runtimes.json`. They are a pre-existing `--parallel=4` partition-fragility: the bare base suite is green (`check base-suite`), while base plus any one added test file at this sort position produces the identical nine reds (`check base-dummy-suite`, and the same test fails standalone on base — `check recheck-photogate`). They are not caused by this leaf's diff but are deterministic for its file set; they surface inside `merge_checks` (`framework:verify` → `framework:verify:core`), not the `checks` gate that ran here. The partition fragility itself is out of scope (pre-existing latent bug); the merge seat may want a seed issue.
- B's F1 review attribution was corrected: the tenth original red was the chrome-parity test comparing the designed branch at 1.11.0 with a default-resolved 1.11.1 plain branch. Repair pins the plain branch to the upgrade's `to_version` in `design-render-e2e.test.ts` (reproducer `check repair-parity` green).
- `runtimes.json` stamps the sweep wrote for older versions were reverted: criterion 4 pins earlier directories byte-identical.
