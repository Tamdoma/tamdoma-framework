# Implementation report: emdash-conversion

Base: `3ba38d7d8c563f033026a14cf6dba91110c9dcc7`. Committed head: `63199cb94`. Lane clean.
Mode: delegated (16 lane commits: U1-U11 incl. U6r/U8r remainders + 4 seat-A commits).

## Changed files and reasons (per unit)

- U1 `a000edec9`: skill scaffold — `SKILL.md` (convert/import/targeted routes), `subroutines/`, `kit/quickref.md`, `verification-gates.json` (16 gates, no architecture/composition/mockup), registration (package scripts, `skill-dependencies.yaml` via generate:deps, effort-pins unpinned list, llm-context row, `SCRIPT_LANE_SKILLS`), deploy-core one-line export + overlap test.
- U2 `91f01da3b`: pure libs (`redirect-split`, `block-mapping`, `labels`, `markdown-roundtrip` placeholder, `normalize`, `compare`) + `test/unit/` (55 pass).
- U3 `b57c21a40` + A `0b81257be`: static fixture + landing fixture + `test/helpers/`; A replaced placeholder JPGs with real JPEG bytes.
- U4 `f20cb987c`: `write-profile.ts`, `build-seed.ts`, `lib/markdown-roundtrip.ts` (emdash/client, exact `emdash: 1.0.1` devDep + drift test), negatives per failure code.
- U5 `35854fe87` (via U5r): `dist-dir.js` + 11 gate `--dist-dir` edits, `verify-script-execution.js --base-url`, `verify-sitemap.js --runtime emdash` (2 codes), `run-gates.ts`, `gate-script-execution.ts`, `test/gates/`.
- U6 `b5450d0e5`: `fill-local.ts`, `crawl-compare.ts` (+ `verify-emdash-compare.ts` per IN1).
- U10 `573a45de0`: shared `comp-*` components in fixture + landing, real-build `dist/`, `build-seed` maps to pre-existing components (`BLOCK_RENDERER_MISSING`), `redirect-sources.json` output.
- U8 `d1ce20d93`: `lib/contrast.ts` (`LOGO_CONTRAST_LOW`), `test/e2e.spec.ts`, O3 kit middleware fix (`/_emdash` skips public headers).
- U6r `9d94b6485`: crawl exit semantics (TEXT then MISMATCH then 0), read-only crawl via `redirect-sources.json`, exact dist-static file form, 3 dev-only normalizer rules with must-not-hide cases. Left 50 parity issues with evidence in `implementation/u6r-evidence/`.
- U7 `28cf58e7d` (via U7r): `export.ts` (real export + `conversion-receipt.json`), `import.ts` (frozen `runSiteImport` + CLI), real local-to-local tests, negatives. A `a24bad33e` added `redirect-sources.json` to `written_paths`.
- U8r `2f1bca336`: 10 kit label keys en/hr, build-seed label routing, Croatian kind values, full-Croatian e2e assertions.
- U11 `23d833e90` (via U11r, resumed this pass): render parity — both chains zero issues. Kit: `adapters.ts` media src, layout `MobileNav`/footer-nav, `compressHTML`. Scripts: write-profile static-route `seo` rewrite + baked build-origin canonicals, build-seed `.emdash/seo-plan.json`, fill-local seo PUT, crawl `/404` 404 status, export static-family written paths. Fixture gaps closed (markdown strip, gtm/analytics stubs, 404 bindings, indexability intent).
- U9 `e6586147b` (this pass): `spine.ts` (`conversion` + `local-import`, real stages, report even on failure) + `spine.test.ts`. Owner value is slug `emdash-conversion`.
- A `6acdef461`: `context-loading-coverage.md` skill row (scan-generated). A `63199cb94`: script-lane audited-set sentence names `dev-build-emdash`.

## Commands run (A, this pass) with results

- `bun run skills:scan --json` → exit 0, `shape_findings: [], regressions: [], scanner_errors: []`.
- `bun run hooks:typecheck` → exit 0.
- `bun run framework:verify` → exit 2, but failures are pre-existing on base (proven below), in files the lane never touched. `lint` exit 1 (biome findings across hooks infrastructure, none in lane files); `skills:typecheck` exit 2 (2 errors in `dev-cf-workers-deploy/test/access-gate.test.ts` + `emdash-profile.test.ts`, both byte-identical to base).
  - Proof: temporarily reverted the lane's one-line `deploy-core.ts` change and reran `bun run skills:typecheck` → still exit 2 with the same 2 errors; change restored (HEAD `63199cb94` still carries D11).
  - `git diff 3ba38d7d8..HEAD --stat` on both failing areas is empty.
- `bun run test:emdash-conversion` → 148 pass, 0 fail, 24 files, wall 341s.
- `bun run spine:emdash` → `spine: ok stages=2 report=/tmp/fixture-5lG9kn/spine-report.json`, wall 61s.
- e2e via `node node_modules/playwright/cli.js test .../e2e.spec.ts --trace=on` → 3 passed, wall 49s. (PATH playwright is a mise install and double-registers; node CLI is the working invocation. Evidence dir removed after; lane clean.)
- Kit suite `bun test ./dev-build-astro/test/emdash-kit/` → 111 pass, wall 3s.
- `bun run hooks:parity` → 17 pass; `bun run contracts:verify` → ok (backlink-portfolio warnings pre-existing).
- `bun run hooks:selftest` → 1995 pass, 0 fail, 127 files, wall 105s.
- Changed-test command after each cherry-pick (U11, U9): green both times.

## In-branch environment repairs (no leaf code)

- Spine gate failed first on lane with `SCRIPT_EXECUTION_ADAPTER_FAILED` (browser launch): pin `adapter_path` pointed at the removed u9 worktree and a stale chrome held the shared profile. Killed the stale holder (self-match pkill caveat: pattern matched own shell once, retried clean), repointed pin to the lane `cdp-core.mjs`, spine went green. Same class of repair U9 noted.

## Done-criteria links

- C1: skills:scan + hooks:typecheck green; framework:verify red only on pre-existing base failures (evidence above). Registration: package scripts, deps yaml, pins test, llm-context row, SCRIPT_LANE_SKILLS, coverage row.
- C2: write-profile tests + negatives (`ENV_MISSING`, `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS`, `MIDDLEWARE_EXISTS`) in suite.
- C3: build-seed tests + `checkSeed` + `emdash seed --validate` + per-code negatives in suite.
- C4: fill-local real-run tests + `MANIFEST_COLLECTION_MISSING` negative in suite; entry-ids/page-entry-map asserted.
- C5: crawl-compare real chains exit 0 zero issues both fixtures (U11 evidence); mismatch negatives in suite.
- C6: `run-gates` 16 pass on real crawl (U11); dist-dir gate suites green (U5); sitemap emdash codes tested.
- C7: e2e 3 passed (branding/contrast, Croatian picker/form, sidebar/lists) + `LOGO_CONTRAST_LOW` negative.
- C8: export real-run test + written-paths completeness test in suite.
- C9: import real local-to-local test + 5 negatives in suite (`TARGET_NOT_EMPTY`, `PRINCIPAL_UNMAPPED` via `=none`, `IMPORT_BLOCKED`, `IMPORT_NOT_VERIFIED` validator-only, `ENTRY_ID_MISSING`).
- C10: `bun run spine:emdash` ok stages=2 (61s); non-zero broken-run test names stage; fixture hash identical.
- C11: `bun run test:emdash-conversion` 148 pass.

## Known limitations

- `framework:verify` stays red on base failures (lint + 2 unrelated type errors); leaf cannot green it without out-of-scope edits.
- Fixture `astro build` broken on this stack (astro 7.3.3 + vite `.cjs`-as-ESM under node 26/bun); `dist/` hand-maintained (U11).
- Baked canonicals point at source build origin until re-seed (deliberate, enables parity).
- `/spring-sale` serves 200 live but sits outside `.page-map.json`, so crawl-compare does not diff it.
- `IMPORT_NOT_VERIFIED` validator-only; `PRINCIPAL_UNMAPPED` via real `=none` analyze + validator, not via `runSiteImport` failing.
- `--resolve` vs real TLS origin uncovered (L8 scope); live import behind Access gate proven in `emdash-launch` only.
- Spine `--break-fill-seed-collection` flag exists solely for the C3 proof; scratch/reports persist under `os.tmpdir()` by default.
- e2e must run via `node node_modules/playwright/cli.js`, not PATH `playwright`.

## Unverified criteria

None. C1–C11 all verified per links above (C1 modulo pre-existing base red).

## Repair round 1 (check.fix, 2026-10-01)

Reviewed head: `63199cb94105b78da90cf3886186d74236930943`. Repaired head: `5ca806541c03309f1389f6300d01f8d8d4a5b52f`.
Lane commits (cherry-picked clean, changed tests green after each; all worker worktrees removed):

- `1bdb5cf6e` fix-A (F2 registry fallback, F4 analytics preservation, F9 rerun) — see `fix-A-report.md`.
- `285acba45` fix-B (F5 gate inputs, F6 evidence paths + route-fidelity test) — see `fix-B-report.md`.
- `d0979559c` fix-C (F3 menu structure via cssClasses intent) — see `fix-C-report.md`.
- `5ca806541` fix-D (F7 `removed_paths`, F8 whole-run steps/timing) — see `fix-D-report.md`.
- F1 handled by A directly: deleted ignored `node_modules` test residue that failed the mojibake stage;
  reran `framework:verify` (exit 2): mojibake now PASS, remaining lint exit 1 + skills:typecheck exit 2 are
  proven pre-existing on base in files this leaf never touches (revert-and-rerun proof in implement section).
  Note: the residue regenerates whenever kit tests run (`bun install` in the site dir is pre-existing kit-test
  behavior; the scanner does not skip ignored dirs) — an environmental loop, not a leaf defect. No unrelated
  cleanup per the finding's own constraint.

Combined-lane battery (A, after all repairs): `test:emdash-conversion` 158 pass, 0 fail, 26 files, wall 435s;
`test:e2e:emdash-conversion` 3 passed (49s, evidence dir removed after); kit suite 113 pass (3s);
`hooks:selftest` 1995 pass (85s); parity 17 pass + contracts ok. One stale agent Chrome holding the shared
browser profile was killed before the battery (same residue class as the implement pass).

Nits (mine + B's) got no separate work per check.fix rules. B's F6 supersedes my N1; F1 evidence answers my N2.
Known new limitations: page-specific scripts intentionally not preserved (F4, layout/common scripts only);
typed-renderer assertion is spec-level, not rendered HTML (F3); `removed_paths` includes renamed-away `dist/*`
and no consumer reads it yet (F7, L8 owns the helper). Unverified criteria: none.

## Operator-directed C1 attempt (round 2, 2026-10-01)

Per the operator note in plan.md: rebased the lane onto origin/main `c5ff8786e` (clean, 22 commits;
new HEAD `604f37080` after the two A commits below). Base for this attempt: `c5ff8786e`.

1. Rebase done, no conflicts.
2. Deleted `.claude/skills/dev-build-astro/test/emdash-kit/site/node_modules` residue and fixed both tests
   that install it (`e2e.spec.ts`, `worker-response.test.ts` now remove the tree in afterAll when they
   installed it; pre-existing installs left alone). Commit `604f37080`. Verified: worker-response 2 pass and
   the tree is absent afterwards; e2e spec lists 15 tests (parse check).
3. `bun run framework:verify`: exit 1, wall 1m46s. Full log: lane-side `/tmp/fw-verify-rebased.log` (not
   committed). Failure: `validators:verify-secret-env-index` — root `.env.example` out of sync, extra names:
   `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`, `EMDASH_TOKEN`,
   `TAMDOMA_EMAIL_SENDER_DOMAIN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`.

Cause attribution (pre-existing, out of scope): the lane touches neither `.env.example` nor
`.claude/skills/_shared/libraries/secret-env/` (empty diff vs `c5ff8786e`). The identical check on a pristine
`c5ff8786e` worktree (same binaries, symlinked node_modules) fails with the identical 5 names. The
`c5ff8786e` commit message claims only typecheck/lint green, not full verify. Earlier round-2 proof also
stands: lane adds zero lint errors (own `noAssignInExpressions` fixed in `e780489b5`) and the 2
skills:typecheck errors are identical on base (fixed upstream by `c5ff8786e` itself).

C1 remains red for a base defect outside this leaf. Per the operator order the pass ends
`akrogon phase emdash-conversion failed` without handoff. Round-2 repair workers (fix-G/H/I briefs ready,
covering F4-remainder/F9-remainder/F10) were stood down before spawning (one spawn cancelled within a minute,
no residue) pending C1 settlement.

## C1 green on current main (round 2 resumed, 2026-10-01)

origin/main moved to `653e3c604` ("Fix 9 red framework:verify steps on main"; 16 files, zero overlap with
leaf files — verified by direct diff after a misleading tool display). Lane rebased clean (23 commits, no
conflicts) to `ee1389226`. `bun run framework:verify`: exit 0, wall 901s (background run, no timeout;
operator's ~888s main baseline confirmed). C1 holds. Round-2 repairs (fix-G/H/I) resume on this HEAD.

## Repair round 2 (check.fix, 2026-10-01)

Reviewed head (recheck 1): `5ca806541c03309f1389f6300d01f8d8d4a5b52f`. Pre-repair head after rebase:
`ee1389226`. Repaired head: `1a46548a17d14bf693b7f26033c12104dbdda680`.
Lane commits (single wave of 3, cherry-picked clean, changed tests green after each; worktrees removed):

- `e3d9ae0fb` fix-G (F4-remainder simple_banner: banner extraction + layout slot + new fixture) — see
  `fix-G-report.md`.
- `523e52fcd` fix-H (F9-remainder seed-wins refresh + live-fetch test) — see `fix-H-report.md`.
- `1a46548a1` fix-I (F10 removal union-minus-existing + rerun test) — see `fix-I-report.md`.
- F1 resolved upstream: `framework:verify` exit 0 on the rebased lane (see C1 section above).

Scoped battery per operator order (no full framework:verify rerun): touched-files tests 25 pass, 0 fail
(write-profile, simple-banner, fill-local, export, step-record unit, removal-persistence), wall 149s;
`skills:typecheck` exit 0; biome error-level lint exit 0 on 61 skill/kit files; parity 17 pass + contracts ok
after each pick. Nits got no separate work. Unverified criteria: none.
