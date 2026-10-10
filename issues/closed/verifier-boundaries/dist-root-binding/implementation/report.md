# Implementation report: dist-root-binding

Base: `10aedf84ce91d1162fa8ce99663f217f79c4ccd1` → HEAD `40f112294` (9 commits on the lane).

## Wave commits

| Unit | Commit | Content |
|---|---|---|
| U1 reader | `03006b457` | `dist-dir.js` rewritten: `parseDistRoot`/`assertDistRoot`/`readPublishedBuild`/`DIST_ROOT_CODES`; `dist-dir.test.ts` rewritten (16 cases, all six error codes, two-build foreign) |
| U2 writer | `66d7e12bf` | `pattern-build-origin.cjs` writes `.build-origin.json` + `.build-published.json` (`site`, `base`, `built_root`, `build_id`=tree-hash, `built_at`, `routes`); four byte-identical copies; `crawl-compare.ts` writes same pair for `dist-emdash` via shared `treeHash` |
| U3 fixtures | `e79264f61` | 111 fixture `dist/` record files + project pointers; new `fixtures/dist-root/` negatives (file-not-dir, empty, foreign, project-root-html) |
| U4 positional verifiers | `789fa6d9e` | verify-404, data-granularity, h1-meta-content, markdown-leak, page-map, sitemap migrated to `--dist-root` + shared reader; sitemap keeps `readBuildOrigin` {site,base} checks |
| U5 flag verifiers | `9bdbc8c54` | verify-analytics-id, archetype-intent, consent-lifecycle, nav-closure, schema-conformance migrated; `--dist-dir` branch removed (reader refuses with `DIST_ROOT_LEGACY_FLAG`) |
| U6 mixed readers | `f6efcf897` | `checkFontDeliveryEvidence(projectPath, distRoot, options)`; verify-astro-architecture parses `--dist-root` (live + self-test calls); verify-script-execution `--dist-root` (skipped under `--base-url`); prune-sitemap-noindex `--dist-root`; mpa-navigation `outDir: 'dist-mpa'`, gitignore, `distDir` const |
| U7 handoff readers | `1545042e0` | both `handoff.ts` resolve only `inputs.dist_root` through `assertDistRoot`; `runBuildFallback`/`BuildAttempt`/`deliverable_dir` candidates deleted; css-output-coverage.md:42 + meta-content-coverage.md resolve `dist_root`, no rebuild clause |
| U8 gates/docs | `4b378fd1f` | both `verification-gates.json` on `--dist-root ${dist_root}`; run-gates `--dist-root` passthrough; gate-script-execution forwards it; run.js arg table + decoy `dist/`; SKILL/post-build-gate/build-verify/setup/kit docs declare `dist_root` |
| A repair | `1e094103e` | post-build-gate.md `--dist <dist-dir>` → `--dist <dist-root>` (variant-parity flag) |
| A repair | `40f112294` | removed stale `KNOWN_RUNNER_KEY_DEFECTS` `dist_path` entries (reads are now declared `dist_root`) |

## Done-criteria → evidence

- **1 (record + dist_root only)**: `bun run test:mpa-navigation` — real `astro build` wrote `.build-published.json` + `dist-mpa/.build-origin.json` (`built_root`, sha256 `build_id`, `built_at`, 6 `routes`); all 14 gates read `--dist-root`, all pass. `contracts:verify` ok.
- **2 (six named negatives)**: `dist-dir.test.ts` 16/16 — MISSING input, NOT_FOUND, NOT_DIRECTORY, EMPTY, project-root-with-unrelated-HTML → FOREIGN_BUILD, two populated builds → FOREIGN_BUILD; fixture negatives under `fixtures/dist-root/`.
- **3 (no fallback/rebuild)**: `runBuildFallback`, `deliverable_dir`/`dist_path` candidates, project-join probe deleted; `css-output-coverage.md:42` build-command clause removed. Grep: no `path.join(…, 'dist')` outside self-test scaffolding and excluded mockup tooling.
- **4 (no joined paths, `--dist-dir` refused)**: only remaining `--dist-dir` string is the refusal check in `dist-dir.js`; every verifier exits `DIST_ROOT_LEGACY_FLAG` (verified on verify-404, all five U5 files, verify-sitemap).
- **5 (project_path for source/config)**: `nav-closure`, `schema-conformance`, `analytics-id`, `consent-lifecycle` self-tests green — configs/intents resolve from `project_path`; `composition-coverage`, `motion-coverage`, `mockup-prefix` args untouched.
- **6 (nondefault outDir)**: `test:mpa-navigation` green with `outDir: 'dist-mpa'` and a decoy `dist/index.html` planted post-build; script-execution and font-delivery read `dist-mpa`. `test:font-delivery` (15/15), `test:script-execution-gate` green.

## Commands run (results)

- `bun run test:mpa-navigation` — PASS (~4 min wall, 3 real astro builds inside the runner).
- `bun test ./.claude/skills/dev-build-emdash/test/gates/` — 26 pass.
- `bun run validators:verify-render-coverage-fixtures` / `validators:verify-image-slot-coverage-fixtures` — all PASS.
- `bun run hooks:parity` — 17 pass. `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings). `bun run hooks:typecheck` — clean. `bun run hooks:selftest` — 2162/2162 after the allowlist repair.
- All 13 verifier `--self-test`s green.

## Notes / limitations

- Self-test internal calls still `path.join(fixture, 'dist')` to name fixture roots — allowed (they pass explicit paths, not derivation under a live project).
- `built_root` written verbatim from `fileURLToPath(dir)` — may carry a trailing slash; consumers compare `build_id`, not the string.
- `fixtures/dist-root/empty/` ships a pointer + README; the empty `dist/` must be `mkdir`'d (git can't store empty dirs). True EMPTY coverage lives in `dist-dir.test.ts` tmpdir case.
- `--dist` flag of `verify-variant-parity.ts` unchanged — it already takes an absolute dir (the parent supplies `dist_root`); post-build-gate.md updated to name it.
- js-yaml selftest failures at first run traced to missing root `node_modules` (child resolved js-yaml 5.x from global cache); fixed by `bun install --frozen-lockfile` at the worktree root — environmental, not a code defect.

## Known unverified

None — every done-criterion has a passing proof.
