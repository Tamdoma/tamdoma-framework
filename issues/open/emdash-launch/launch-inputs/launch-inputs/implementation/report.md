# Implementation report: launch-inputs

Serial-solo run (plan has two disjoint file groups in one unit each; every wave holds one unit). Slot A.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `buildEmdashProject` exported, gains `envOverrides` merged into the child spawn env; `runEmdashBringUp` passes `{ SITE: emdash.site_url }`; returns `{ stderr }`; `EMDASH_BUILD_FAILED` halt carries `require_is_not_defined` in context.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — prep handoff + `deps.runPrep` + prep `launch.json` write, `parseConversionReceipt`, `assertImportPackageExists`, and `listHeadFiles` now run before `openGate`; `commitExactFiles` stays post-proof. `parseConversionReceipt` extracted private; `assertImportPackageExists` imported from `./import`.
- `.claude/skills/dev-build-emdash/scripts/import.ts` — `CodedError` and `assertImportPackageExists` exported; `runSiteImport` calls the shared check.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — order updated to `runPrep` before `openGate`; three new pre-gate cases; `failPrep` dep override.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `EmdashSpawnCall.env` recorded; new case asserts `env.SITE` on `run build`.
- `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` — new: real kit build with injected SITE + deliberate-break run + `createRequire` contract check on `site-url.cjs`.

## Test-Change notes

- `launch-sequence.test.ts` missing-package case reads `error.code` off the thrown value rather than `captureCoded`'s `instanceof`, because `IMPORT_FAILED` arrives from `import.ts`'s own `CodedError` class, not launch-core's (each script defines its own; verified).
- `emdash-build-site.test.ts` asserts `require is not defined` rather than `SITE_URL_MISSING` (see plan.md Implementation notes): vite's config fallback inlines relative `.cjs` as ESM, so `build-origin.cjs`'s `require` crashes before `site-url.cjs` throws. A `createRequire` check proves `site-url.cjs`'s `SITE_URL_MISSING` contract still fires under real CJS.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name launch-sequence -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | 1f42430d5 | green, 33 pass — criteria 3+4. `check launch-sequence: 0 implementation/check-launch-sequence-1792288563504-1254237.log` |
| `akrogon run-check --name site-env -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "site url"` | 1f42430d5 | green — criterion 1 SITE override. `check site-env: 0 implementation/check-site-env-1792288566247-1257049.log` |
| `akrogon run-check --name kit-build -- bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | 1f42430d5 | green — criterion 2, ~14s wall. `check kit-build: 0 implementation/check-kit-build-1792288912421-1526884.log` |
| `bun run skills:typecheck` | 1f42430d5 | exit 0 |
| `akrogon verify` | 1f42430d5 | `verify cheap: 0 implementation/check-cheap-1792288963224-1544509.log`, `verify leaf 1f42430d5: green` |

Proofs map: criterion 1 = `site-env` test (`env.SITE` on the `run build` spawn under a wrong inherited SITE) + the same `EMDASH_BUILD_FAILED` halt exercised by `kit-build`'s red leg. Criterion 2 = `kit-build` green leg + deliberate-break leg + `SITE_URL_MISSING` contract check. Criterion 3 = `pre-gate` cases (all three failure modes) inside `launch-sequence`. Criterion 4 = main `runLaunch orders stubs` ordering + unchanged `launch.json` key set inside `launch-sequence`.

## Refresh

- Base `b0e66cb65484284141f937d25f3049ae276601b4`, head `1f42430d5660d1aefcf1ca419d5e10d33cfe6cbb`. `git fetch` + rebase: branch already up to date; no conflict.

## Limitations

- The design's `SITE_URL_MISSING` expectation for the deliberate break is corrected in plan.md Implementation notes: the missing-SITE failure surfaces as `require is not defined` under vite's `.cjs` config fallback; the `SITE_URL_MISSING` contract itself is proven by the `createRequire` check inside the same test.
- No merge_checks rerun — none named by the brief.

## Blockers

None.
