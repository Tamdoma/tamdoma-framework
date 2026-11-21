# Implementation report: status-page-schema-graph

Serial-solo run (config `implement: subagents`, every wave holds one unit). Base `901d53ef75ce342bac843220f365dde570acefc1`; test head `17887c39b6`; product head `c40a88dd86`. `origin/main` unchanged during the pass; refresh was a no-op ahead-of-base state.

## Changed files

- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — `--schema-facts` flag parsing `inject-schema-facts.ts` output; `routeKey` slash normalization; generated pages at planned routes inline `facts.graph` as the one `application/ld+json` script in the default slot via `set:html={jsonLd}` with the page-assembly `<\\/script` escape; preserved planned targets gain the `application/ld+json` grep → `STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>`. Self-test fixture S added in the test commit. Product commits it touched are the same file (script is its own self-test).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — `emittedRouteKey` routes `fileUrl`'s pathname through `canonicalRouteKey` so `dist/404.html` (`/404`) and plan `/404`/`/404/` key to `/404/` under `trailing_slash: always` + directory format. `fileUrl` unchanged (five other gates read it).
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — Step 2.2 exempt set: `/404` always; `/form-error`, `/thank-you` per owner `site` row, `/<slug>/thank-you` per owner `offer/<slug>` row; named in the log; every other unit-less planned route still halts, including `/thank-you` on an offer-only map.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 8 injector run + `--schema-facts` flag; preserved-target grep gains `application/ld+json` at planned routes; Step 9 + checklist line state finalize authors no graph and status pages inline the injector's.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate bullet reads "per planned route (noindex included) and per indexable unplanned route".
- `.claude/hooks/tests/schema-spine.test.ts` + `fixtures/schema-spine/status-404/` — stage-11 describe + plan/facts fixture (test commit `17887c39b6`).

## Commands run

| Command | Commit | Result | Log |
|---|---|---|---|
| `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` | c40a88dd8 | PASS incl. all 4 fixture-S checks | `implementation/check-impl-selftest-1795232078073-2357909.log` |
| `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | c40a88dd8 | 35 pass, 0 fail | `implementation/check-impl-schema-spine-1795232108469-2359883.log` |
| `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` | c40a88dd8 | exit 0, `[PASS] schema conformance fixtures verified` | `implementation/check-impl-schema-selftest-1795232111009-2361347.log` |
| `bun run hooks:typecheck` | c40a88dd8 | exit 0 | `implementation/check-impl-typecheck-1795232133810-2363505.log` |
| `bunx biome lint` (3 touched files) | c40a88dd8 | exit 0 | `implementation/check-impl-lint-1795232134061-2365573.log` |
| `akrogon verify` | c40a88dd86c9e9efcfe69af01d3e2c2b3bf0a632 | `verify leaf c40a88dd8...: green` | akrogon receipt |
| `git fetch origin` + refresh check | — | branch ahead 2 of unchanged `origin/main` | — |

## Criterion proofs

1. **Step 2.2 exempt set (read-only criterion)**: no script exists for the halt; the reviewing seat reads `compute-batch-assignments.md` Step 2.2's halt bullet against `generate-status-pages.mjs` `targets`/`pagePathOf` and `declare-forms.ts`'s `thank_you_path = /<slug>/thank-you` for offer owners. The text names the exempt set and keeps the halt for every other unit-less planned route including `/thank-you` on an offer-only map. Verified by re-reading both files after the edit.
2. **Generated status pages pass the gate**: `impl-selftest` green — fixture S asserts the planned page carries the graph once, the `</script>` value cannot close the script, the preserved planned page reports `STATUS_PAGE_REPAIR:...:application/ld+json:page-batch`, and the unplanned 404 emits no graph. Spine stage-11 case asserts the built `404.html` `@graph` deep-equals the injected `facts['/404'].graph` and `schemaGate` exits 0 (`impl-schema-spine` log).
3. **Planned noindex `/404` keying**: stage-11 case A passes the configured gate on the generated 404; case B removes `dist/404.html` (with a surviving unplanned index page so dist is not EMPTY_DIST) and fails `SCHEMA_PLANNED_ROUTE_MISSING:/404`. Retained: `a planned noindex route is still checked` and `planned route removed...` still pass in the same run.

## Known limitations

- Criterion 1 stays agent prose with no executed prep run (locked: contracts pick 4 correction 2026-11-20).
- `post-build-gate.md` line 249 carries the older "per indexable route" checklist wording; the brief scoped the edit to the gate bullet, recorded in plan.md D5 for review.
- `verify-schema-conformance.js` unplanned `@graph` packaging stays a SCHEMA_REVIEW finding per existing behavior.

No paid/live operations; no credentials consumed (`env_names: []`).
