# Review-B: satellite-build (check.review)

Base: `a96cd9eaf48495ec5b1bf7285256752d650adfed` — Reviewed head: `0f722250f77d1fe7b03784363b2598e2f1fc3cb7`
Blind review; peer review not read. No AREA.md in the diff (76 files; only doc-index touch is a new-skill row in context-loading-coverage.md, verified correct). No documented behavior changed without a matching code change; preflight.md branch paragraph verified accurate against the preflight code.

## Verification evidence (reviewer's own commands on the diff)

- C1: zero refs to `dev-anonymize-dom/libraries/tree-hash`; `hashTree` gone from audit scripts; shared `treeHash` imported by deploy/audit/anonymize.
- C2/C11: build-record.ts exports match design verbatim; receipt `output_hash` and record `dist_tree_hash` both assigned from `treeHash(distDir, [])`.
- C4: markdown-it ^15.0.2 in package.json, `html: false` in render-page.ts. C6/C9: no `<script>` in templates (only JSON-LD data block); generator negative passes in suite.
- C7: self-test asserts positive + 6 negatives, green. C13/C14: pin/runtime halts name site+version; missing render.js halts with no source fallback outside `--dev-source`; freeze refuses overwrite (`RENDERER_VERSION_FROZEN`).
- C17: zero `file://`/`pathToFileURL` in audit-core.ts. C18: payload 2.0.0/3.0.0 union, schema `if/then` on versions, live `identityBindingHash` import, `parseLegacyContrastTokens` present.
- C19: renderer `STALE_BUILD_DETECTED` (dist + named inputs incl. site_url) and `MISSING_RECORDED_HASH` present; legacy messages byte-identical claim consistent with diff.
- C20: `isLargeText` is 24 / 18.67 @700+; evaluator cases green incl. added 20px@699 and 18px-finding/24px-pass pair.
- C22/C15/C24: all 12 deploy refusal tests + affected-site + injected-failure + deploy-e2e tests present by name and green per rerun suites.
- Suites rerun by reviewer: `test:audit-satellite-network` 77 PASS (incl. both MISSING_INPUTS cases); shared-lib tests 13 pass; selftest 1876/0 (implement pass, same head plus only reviewed repairs... note: head includes all repairs; selftest ran at this head).
- Tests use real pipeline/audit/preflight; the single "stub" hit is a negative fixture (`// stub` render.js for the missing-version halt), not a mock of the unit under test.
- Report's base-failure claims accepted on evidence: lint error set diffed identical to base; cf-workers failure reproduced on clean base worktree with the file untouched by this diff.

## Findings

### F1 (Fix, cites C14): frozen-bundle import check allows `bun`, design says node: builtins only

`test/record-expectations.ts:178` adds `"bun"` to the allowed import set, while C14/design ("a static check fails when a render.js imports anything but node: builtins") and the file's own header comment (line 7: "render.js imports nothing but node: builtins") say node-only. The shipped `renderers/1.0.0/render.js` contains zero external imports of either kind (verified by grep), so removing `"bun"` from the set keeps every test green and makes the criterion literally true. If a future bundle ever needs `bun:`, that is a design amendment, not a silent allowance.

Fix: delete `"bun"` from the builtins set (one line), rerun `test:renderer-expectations`.

### N1 (Nit): audit C22 fixture does not stage the summary file

The `MISSING_INPUTS renderer build record` case removes the record from a renderer site that never had a summary, while C22 names "carrying an already_anonymized summary and no build record". The deploy-side test covers the exact shape, and the audit outcome is provably identical either way (renderer contract never reads the summary; no fallback). Suggest staging `{status:'already_anonymized'}` in the audit fixture for literal coverage. Reason: criterion-shape fidelity; not a Fix because no behavior differs.

## Accepted without finding

- L3 skipped-comparison writes completed `network-build`: disclosed; single-site networks cannot complete otherwise; design's pass/fail language does not define skipped. Accept.
- L5 `serveStatic` extra `port`/`requests` fields: disclosed; required by the review-variants consumer. Accept.
- L6 sampler replication, L4 remainder (after F1), VARIANT loader functions instead of a `VARIANT_MODULES` const (per-version validation requires it), skill-local expectations path (no repo-root `test/` exists): reviewed, justified.
- C17 integration half unverified (no lighthouse CLI here): environmental, skip-verified exit 0, correctly reported.

## Verdict

`fix` (one criterion-literal defect, F1; one nit, N1).
