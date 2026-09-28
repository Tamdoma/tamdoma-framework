# Plan: satellite-build (synthesis, debate: no)

Direct synthesis from brief.md + design.md (state.yaml `debate: "no"`; no positions/rebuttals exist).
No brief/design conflict found; nothing needed design-wins arbitration.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `.claude/skills/dev-anonymize-dom/libraries/tree-hash.ts` (move source)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (payload :488, inputs :560-574, slug :647-652, generator :737-739, contrast :812-920, lighthouse :1041)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` (hashTree :57-61) and `contrast-core.ts` (isLargeText :217-218, unresolved :225-242, carrier admission :348, pairs table)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` (readRecordedOutputHash) and `subroutines/validation/preflight/index.ts` (:41-55)
- `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (:300-331 server source)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (updateNetworkLedger, header), `lib/update-cycle.ts` (affectedSites)
- Sibling designs: `satellite-foundation/plan-script/design.md` (ledger primitive, identity hash, slot plan, fixed domain), `satellite-foundation/design-tokens/design.md` (Token API, pair table), `satellite-foundation/fixture-network/design.md` (page/manifest contract)
- `learnings/LESSONS.md` (fixture server in Worker thread; `./` prefix for bun test paths; no leaf artifacts in worktree issues/ tree)

## Needed interfaces

Live now, import directly: `updateNetworkLedger`, `newLedgerHeader`, `affectedSites`, `generateSatelliteTokens`, `parseContrastTokens`, `checkSatellitePairs`, `SATELLITE_COLOUR_PAIRS`, slot-plan schema + run-bootstrap.mjs, page-frontmatter schema (`url_path`, `schema_payload_path`), `operator_intents` ledger array.
Not yet live: `identityBindingHash` (plan-script owns; see Dependencies).
New here: `treeHash` (shared), `build-record.ts` API, `static-http.mjs`, `variant-assignment.ts`, `render-sites.ts`, `freeze-renderer.ts`, `parseLegacyContrastTokens`, renderer payload schema.

## Decisions

- D1 Shared hash owns everything. Move `tree-hash.ts` to `.claude/skills/_shared/libraries/tree-hash.ts` with behavior kept (relative POSIX paths, byte digests, exclusions param). Delete the old file; deploy, audit payload, dev-anonymize-dom import the shared one. Delete `hashTree`/`walkFiles` from audit-io.ts; make the payload path async instead of adding a sync duplicate.
- D2 Build record API is design.md verbatim (`BUILD_RECORD_SCHEMA_VERSION 1.0.0`, `BuildInputHashes` 10 keys, `writeBuildRecord` atomic returning sha256, `parseBuildRecord` typed halt `BUILD_RECORD_INVALID` naming field, `staleBuildInputs` with `site_url`). `ledgerBuildContract`: 0.3.0 legacy-anonymizer, 0.4.0 renderer, anything else halts.
- D3 Dist hash under the renderer contract uses empty exclusions everywhere (record write, deploy compare). Legacy keeps `exclusions_applied`.
- D4 One branch per reader, no fallback, no `build_contract` field. Renderer readers never touch summary/chosen-ds; legacy readers never touch the record.
- D5 `static-http.mjs` extracted from review-variants.mjs with `(root, transform)` signature per design; review-variants passes its probe transform, audit passes null; 403 outside root, 404 serves `404.html`.
- D6 Renderer is a fork-lane skill `dev-render-satellite`, thin `run` route, one script over all sites (`render-sites.ts` CLI takes networkId + siteIds + upgrade). Production always runs frozen `renderers/<version>/render.js`; `--dev-source` writes no record, ledger entry, or audit.
- D7 Markdown via `markdown-it` with `html: false` (new package.json dep). Footer client-link block is stripped before parsing and emitted as renderer markup; any other raw HTML halts naming the page.
- D8 Variant assignment module is design.md verbatim; `VARIANT_MODULES` is read from `renderers/<RENDERER_VERSION>/modules.json`; old assignments validate against their own version's table. No off switch.
- D9 Q34 checker is an allowlist over the closed CSS grammar (longhands + shorthands + SVG attrs; unknown colour syntax fails; token redefinition outside the generated block fails; `inherit`/`currentColor`/`transparent` only where the mapping names the pair). Built on postcss + postcss-value-parser (already deps), wired into `framework:verify:core`.
- D10 Renderer payload `_schema_version` is `3.0.0` with `build_record_hash` replacing `anonymizer_summary_hash`. Comparison and every consumer accept `2.0.0` and `3.0.0` and validate the version read. Legacy payloads unchanged except #59.
- D11 Renderer audit parsing is `parseContrastTokens` then `checkSatellitePairs`; legacy is new `parseLegacyContrastTokens` (extra `surface` keys ok, roles exact). Two functions, no mode flag. `#50.1`: renderer `_identity_binding_hash` re-derived via plan-script's `identityBindingHash`; legacy hashes never re-derived.
- D12 Deploy renderer branch: contract from `ledgerBuildContract`, baseline is latest completed `site-render` `output_hash`, freshness via `parseBuildRecord` + dist compare + `staleBuildInputs` (names each input incl. `site_url`). Missing receipt halts `MISSING_RECORDED_HASH`.
- D13 Audit serves every page, Lighthouse, and contrast evidence over static-http; zero `file://`/`pathToFileURL` left in audit-core.ts. Core runs use recorded Lighthouse; `--integration` runs real Lighthouse over the server.
- D14 `isLargeText`: 24px normal, 18.67px at weight >= 700.
- D15 Renderer pin: per-site version select (record else `RENDERER_VERSION`), missing dir halts `RENDERER_VERSION_UNAVAILABLE`, untested Bun halts `RENDERER_RUNTIME_UNTESTED`. Upgrade writes `renderer_upgrade` operator intent then rebuilds; review/gate rerun follows from stale hashes.
- D16 Freeze: the version-bump commit runs `freeze-renderer.ts`, writing `render.js` bundle + `modules.json` + assets + `closure.json` + `runtimes.json` (outside closure). Expectations `test/fixtures/renderer-expectations/<version>.json` written once at freeze, never re-recorded; current-source drift without a bump fails.
- D17 Run order per site is production sequence 1-6; after all affected sites, `run-network-comparison.ts` over every dist; `network-build` completed entry only when every audit and the comparison pass, else failed entry + non-zero + phase pending. No-cycle network renders and audits every site.
- D18 Determinism is dist tree hash plus record-minus-`built_at` only.

## Acceptance criteria (brief C1-C25, condensed)

C1 shared treeHash, same hash at two absolute paths. C2 record API + typed halts + `ledgerBuildContract`. C3 per-route HTML incl. depth-2 + 404, no Astro/router/JS, `url_path` mapping, raw-HTML halt. C4 markdown-it html:false. C5 seeded/fixture assignment, unknown id halt, no off flag. C6 literal carriers, opaque image carriers, zero unresolved. C7 Q34 static test incl. 6 negative fixtures (hex hover, rgb media, off-table focus var, `border: 1px solid red`, token redefinition in media, SVG fill literal), each naming file/selector/property. C8 per-persona 404s differ. C9 generator check + data-astro-cid negative. C10 production sequence + 4 tests (missing schema halt, stale manifest rebuild, asset existence, tokens-only fresh site). C11 `writeBuildRecord` + `site-render` receipt with `output_hash` = dist hash. C12 affectedSites render, failed entry + non-zero, determinism. C13 pin render + missing-version halt + recorded upgrade. C14 per-version expectations incl. old-pin temp-copy test, removed-module render, runtime halt. C15 audit + comparison dispatch, failed `network-build` semantics, injected-failure test. C16 static-http 4 tests (bytes, depth-2, 404, `../` refused). C17 no `file://`, recorded core + real integration script. C18 renderer payload/inputs/parsing/#50.1. C19 deploy renderer branch halts. C20 large-text boundaries (6 cases). C21 #59 legacy fixture end to end, else leaf stops and reports unmet. C22 five negative refusal tests. C23 legacy suites unchanged + mixed-contract e2e. C24 affected-site fixture (site-2 untouched, comparison reads it). C25 the four suites pass.

## Ordered file/criterion checklist

1. `.claude/skills/_shared/libraries/tree-hash.ts` (move), delete old path, update deploy + dev-anonymize-dom imports: C1, C23.
2. `.claude/skills/_shared/libraries/build-record.ts` + schema: C2, C11, C12.
3. `.claude/skills/_shared/libraries/static-http.mjs`, review-variants.mjs adopts it: C16.
4. `.claude/skills/dev-render-satellite/` (SKILL.md, run route, render-sites.ts, variant-assignment.ts, templates, run-network-comparison wiring, freeze-renderer.ts, renderers/<v>/, runtimes.json): C3, C4, C5, C6, C8, C10, C11, C12, C13, C14, C15, C24.
5. `package.json` (+ markdown-it dep, Q34 + renderer test scripts): C4, C7, C17.
6. Q34 static checker + negative fixtures, wired in `framework:verify:core`: C7.
7. `test-audit-satellite-network` audit-core.ts (HTTP, contract branch, payload 3.0.0, slug, #50.1, recorded Lighthouse) + audit-io.ts (drop hashTree): C9, C13 (audit rerun), C15, C17, C18, C22, C23.
8. `contrast-core.ts` (isLargeText, parseLegacyContrastTokens) + #59 legacy carrier repair + fixture: C6, C18, C20, C21.
9. `dev-cf-pages-deploy` preflight + ledger.ts (contract branch, site-render baseline, stale inputs): C19, C22, C23.
10. Fixture-network build step + `test/fixtures/renderer-expectations/<v>.json` + e2e (mixed contract, criterion 22 mutations, affected-site): C10, C14, C22, C23, C24, C25.
11. Agent docs: `dev-render-satellite/SKILL.md` (new skill contract) one line; `dev-render-satellite` run-route subroutine (operator run surface) one line; audit/deploy skill docs touched only if their inputs change, one line each if so.
12. Human docs: none affected.

## Verification

- `bun run test:satellite-fixture-network`, `bun run test:audit-satellite-network`, `bun run hooks:typecheck`, `bun run framework:verify` (C25).
- `bun run test:audit-satellite-network:integration` runs real Lighthouse on a fixture site over static-http (C17; needs chrome + lighthouse on PATH).
- New suites: renderer expectations per version incl. drift/old-pin/runtime cases (C14), Q34 allowlist + 6 negatives (C7), static-http 4 cases (C16), large-text boundaries (C20), #59 legacy path (C21), 5 refusals (C22), affected-site + injected-failure (C15, C24).
- Determinism: two runs on same inputs give same dist hash, records equal except `built_at` (C12).

## Open limitation

The renderer makes structural variety but does not prove it; capture, rendered review, repair, and the near-similarity metric stay in satellite-review, so a green build here is not yet a variety verdict.

## Dependencies (ordering only)

plan-script's `identityBindingHash` must land before C18 audit work can verify; everything else builds against live surfaces (`updateNetworkLedger`, `affectedSites`, token API, pair table, page contract, slot-plan schema all present). No other sibling gates execution.

## Credentials

None. Brief Needs: None; design names no variable. No env check to run.

## Implementation notes (2026-09-27)

- D16 bundle mechanism: `freeze-renderer.ts` produces `render.js` with `bun build` single-file from a source entry that imports only production steps 1, 3, 4; the script then writes `modules.json`, copies binary assets, writes `closure.json` (sha256 per file), and writes `runtimes.json` (outside closure) with the running Bun version.
- D11 import: audit imports `identityBindingHash` from `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (verified live on this worktree); no local copy under any circumstance.
- D9 wiring: Q34 checker lives at `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts`, package script `test:renderer-colour`, appended to the `framework:verify:core` chain; renderer expectations test is `test:renderer-expectations` on `test/fixtures/renderer-expectations/` via a runner under the skill.

## Repair notes (check.fix r1, 2026-09-27)

Findings honored: A-F1..F4, B-F1, B-N1, A-N2. Accepted as-is: A-N1, A-N3, A-N5. A-N4 is superseded by B-F1 (design/C14 text is explicit; removal verified green-safe).

- A-F1 refines D7: raw-HTML halts carry the page `url_path`; inline code spans are stripped before scanning, like fences.
- A-F2 restores D8 to design-verbatim: file shape `{_schema_version, site_id, renderer_version, source: seed|fixture|review, slots}`, `variantAssignmentPath(siteRoot)` exported, `parseVariantAssignment(siteRoot)` validating against the frozen `renderers/<file.renderer_version>/modules.json`, `seededAssignment(siteId, seed, rendererVersion)` reading that version's frozen table, `VARIANT_MODULES` exported as the current version's table. Seeded picks for 1.0.0 must stay byte-identical (digest scheme kept); expectations reproducing proves it.
- A-F3 fills a design gap (design defines no assignment step on upgrade): an upgrade migrates the existing assignment — slots validated against the target frozen table, file rewritten with `renderer_version`=target on success, typed halt naming site/slot/module on a removed module. Target≠file version without an upgrade halts.
- A-F4 wires the owned #59 repair into the dev-anonymize-dom pipeline stage that preserves semantic classes; the C21 test runs the real pipeline.
- Unreleased-version regeneration (gap-fill, B-authorized): `renderers/1.0.0` exists only in this unmerged leaf, so the worker deletes and re-freezes it in place after the resolver change instead of pinning the buggy contract forever. The drift/expectations tests must prove dist bytes unchanged; the freeze script's overwrite guard stays for released versions.
