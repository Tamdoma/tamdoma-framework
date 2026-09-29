# Implementation report: satellite-build (slot B)

Base: `a96cd9eaf48495ec5b1bf7285256752d650adfed` — Head: `0f722250f77d1fe7b03784363b2598e2f1fc3cb7`
Mode: 5 sequential workers + 1 fix round + B-direct small repairs. Worktree clean at handoff.

## Changed files and reasons (76 files, +25277/-210)

- `_shared/libraries/tree-hash.ts` (+test): moved verbatim from dev-anonymize-dom; old file deleted. All importers (6 anonymize scripts, deploy preflight, audit payload) repointed. C1.
- `_shared/libraries/build-record.ts` + `.schema.json` (+test): design API verbatim, typed `BUILD_RECORD_INVALID` halts, `ledgerBuildContract`. C2/C11.
- `_shared/libraries/static-http.mjs` + `.d.mts` (+test): extracted server; review-variants.mjs adopts it with probe transform. C16.
- `dev-render-satellite/` (new, 84th→85th skill): SKILL.md, run route, render-sites/run-sites/site-render/site-dist/render-page/tokens-css/variant-assignment scripts, templates, `renderers/1.0.0/` frozen bundle (render.js, modules.json, assets, closure.json, runtimes.json), freeze-renderer.ts, check-colour-allowlist.ts, record-expectations.ts, fixtures + tests. Pipeline, variants, carriers, 404, receipts, pin/upgrade, expectations, Q34. C3-C8, C10-C15, C24.
- `test-audit-satellite-network`: contract branch (payload 3.0.0 + `build_record_hash`, renderer inputs, tokens- slug, `parseContrastTokens`+`assertSatellitePairs`, `IDENTITY_BINDING_MISMATCH` #50.1), HTTP evidence (`withDistHttp`, `Bun.spawn` replaces blocking spawnSync), recorded-Lighthouse default + `--integration`, `isLargeText` 24/18.67, `parseLegacyContrastTokens`, `repairLegacyCarrierClasses`, payload schema both-versions, fixtures. C9, C17, C18, C20, C21.
- `dev-cf-pages-deploy`: preflight renderer branch (`assertRendererBuildFresh`, `MISSING_RECORDED_HASH`, named stale inputs), ledger `site-render` baseline, renderer-deploy-contract tests, preflight.md paragraph. C19, C22-deploy.
- Support edits: ledger.schema.json (`renderer_upgrade` intent), slot-planner.ts + satellite-tokens.mjs (cwd-relative data reads for the frozen bundle), verify-token-contrast.ts (`stampTokensFile` export), skill-dependencies.yaml regen, verify-satellite-vocabulary-enums + cross-leaf-enum-inventory (payload enum owner), run-fixture-network (real build record), run-legacy-scoped-style (0.3.0 ledger), skill-effort-pins.test.ts (85 skills, 69 medium), 3 shared test files (lint-error fixes), run-fixtures.ts (2 added boundary assertions), package.json/bun.lock (markdown-it, 3 new scripts in verify:core, typecheck entries).

## Commands run with results

- `bun run test:audit-satellite-network`: 77 PASS, 0 FAIL (incl. new renderer/identity/#59/HTTP cases).
- `bun run test:satellite-fixture-network`: exit 0 (determinism 275 files, all phases).
- `bun run hooks:typecheck`: exit 0. `bun run hooks:selftest`: 1876 pass, 0 fail.
- `bun run test:render-satellite`: 20 pass. `test:renderer-colour`: PASS + 6/6 negatives. `test:renderer-expectations`: 4 PASS (closure, drift, old-pin, removed-module).
- `bun run test:legacy-scoped-style`: 10/10. `test:token-contrast`, `test:satellite-tokens`, ledger suites, blueprint/paths suites: all PASS.
- `bun run hooks:parity`: 17/17. `bun run contracts:verify`: ok (pre-existing backlink warnings only).
- Verify chain minus lint (68 scripts incl. all above): 68 pass, 1 pre-existing fail (`test:cf-workers-deploy` "prep review files…", reproduced on clean base `a96cd9eaf`, file untouched by this diff).
- `bun run lint` error-level set identical to base (7 pre-existing files); our 3 new error files fixed, verified by diff of full error sets.
- `bun run test:audit-satellite-network:integration`: SKIP (no lighthouse CLI), exit 0.
- Full `bun run framework:verify`: red only at pre-existing lint errors (base-verified) — see Limitations.

## Worker returns folded in

W1 foundations green; W2 renderer green after fix round (fake summary + author rewrite removed, harness staging only, later deleted by W4); W3 freeze/pin/Q34 green; W4 audit/contrast green; W5 deploy/dispatch/e2e/docs green. B-direct: skill-effort-pins count, 3 lint-error test fixes, 2 contrast boundary assertions (20px@699, 18px-normal finding + 24px-large pass), all with targeted reruns green.

## Known limitations

- L1: `framework:verify` lint step is red at base (7 files, `useNodejsImportProtocol` et al.); this diff adds zero error-level findings (proven by base diff). C25 reads as "no new errors" per the red-baseline lesson.
- L2: `test:cf-workers-deploy` one failure is pre-existing on base; file untouched here.
- L3: comparison `skipped` (single-site) writes completed `network-build`; only blocked/fail gate. Missing build record refuses via `BUILD_RECORD_INVALID`, not deploy `MISSING_INPUTS`.
- L4: frozen-bundle import check allows `bun:` + `node:` builtins (bun.build target:bun injects `bun:`); design says `node:` only — review to confirm or tighten.
- L5: `serveStatic` returns extra `port`/`requests` beyond the design signature (review-variants needs them).
- L6: renderer e2e replicates audit's lighthouse sampler; drift surfaces as `LIGHTHOUSE_SAMPLE_DRIFT`.

## Unverified criteria

- C17 integration half: real-Lighthouse run needs the lighthouse CLI (absent here); path implemented, skip-verified, never run green. Everything else verified above.

## Repair r1 (check.fix)

Before: `0f722250f77d1fe7b03784363b2598e2f1fc3cb7` — After: `17cfef2aa18dbb8679251114e6fe6f0c501dfb92` (22 files).

- A-F1: raw-HTML halts name the page url_path; code spans stripped. A-F2: variant-assignment rewritten to design-verbatim (seed|fixture|review, siteRoot signatures, frozen-table validation, VARIANT_MODULES); 1.0.0 re-frozen in place with dist-hash equality proof (`e040b655…8d0d` pre/post) and expectations reproducing unre-recorded. A-F3: `migrateVariantAssignment` on upgrade (removed module halts naming site/slot/module); two-version temp-copy test green. A-F4: repair wired into hash-css-classes semantic pass; C21 runs the real pipeline. B-F1: `bun` removed from import allowlist. B-N1/A-N2: fixture stages summary; subroutine docs per-contract (grep-verified, no other stale claims).
- B-direct: fixed flaky deploy-e2e (same-ms `09-deploy.failed.*` rename collision in pre-existing `renameTerminalDeployDir`; counter fallback, prefix assertion preserved) — 6/6 stable runs after.
- Suites: render-satellite 29/0, expectations 4 PASS, colour PASS, audit 77 PASS, legacy-scoped 10/10, anonymize 62/0, deploy-pages 67+1skip, fixture-network PASS, token-contrast PASS, parity 17/17, contracts ok, skills/hooks typecheck clean, selftest 1876/0. Lint error set still identical to base.
- Noted for re-check: carrier-contract gained only the pure repair fn (roles/patterns untouched); `parseVariantAssignment` derives expected site_id from the site-root dirname (+resolver cross-check); pre-existing `renameTerminalDeployDir` fix is the only out-of-brief file.
