# Review A: fixture-network (check.review)

Base: `c537b316dc603a61bf259a506c3009df3b5bb916`
Reviewed head: `15c336672` ("fixture-network: checked-in fixture network with real producers into real consumers")
Diff: 474 files, +25068/-213 (bulk is the checked-in fixture tree and 80 byte-identical slug-pool renames).

`debate: no` in state.yaml, so no positions/rebuttal artifacts exist (expected). `learnings/LESSONS.md` not used as input.

## Verification evidence (rerun by A at head)

- `bun run hooks:parity` — 17 pass, 0 fail (exit 0)
- `bun run contracts:verify` — `contracts: ok` (exit 0)
- `bun run test:satellite-fixture-network` — exit 0; 17/17 steps; `determinism files_compared=334 mismatches=[]`; `CONTRACT_TEST PASS sites=4 pages=88`; `BOUNDARY_TEST PASS skill_boundary=green needs_checked=23`; `NEGATIVE_SUITE PASS` (all seven, each naming step + reason)
- `bun run test:satellite-network-blueprint` — exit 0
- `bun run test:audit-satellite-network` — exit 0
- `bun run hooks:typecheck` — exit 0
- `bun run test:satellite-vocabulary-enums` — `ENUM_CHECK PASS files=17 enums=67`

All `checks` commands (`parity`, `contracts`) pass at head. No advisory checks configured. `bun run framework:verify` not rerun end-to-end; the report documents the only red segment is the pre-existing `lint` baseline (8 errors proven at base), and every other core item above was verified green here.

Fixture data was verified independently of the runner: all 88 manifest pages have `generation.body_sha256` and `anchor_judgments_body_sha256` equal to sha256 of the page body; all 88 sitemap `url_path` values resolve to `dist/<route>/index.html` including 37 depth-2 `question_detail` pages on site-4; all link-plan slugs exist in their sitemaps; pools conform to `QuestionPool` 2.0.0, `NameTopics` 1.0.0, and the 12-archetype route-key set; config is plumbing/Tucson+Albuquerque with all four site types.

## Findings

### Fix

**F1 — contract test under-enforces the D7 manifest contract.** `phases/contract-test.ts` `ManifestPage` types only `slug`, `kind`, `generation.body_sha256`, `anchor_judgments_body_sha256`, and `assertSiteContract` checks `site_id`, `url_path` equality, the raw-HTML body rule, and the two hashes. It never validates the rest of the recorded contract the design fixes as required: `generation.source/session_id/tool_use_id`, `links[]`, `anchor_judgments[]`, `placed_dilutor_urls[]`, `manifest._schema_version`. Reproducible defect: deleting `links` or `anchor_judgments` (or `session_id`) from every page in a recorded manifest still passes `CONTRACT_TEST`. Done-criterion evidence: plan A8 / brief 8 — "a contract test validates every recorded page and manifest" against the D7 contract; the design's contract block lists those fields as required. Related, same function: coverage is one-directional — it iterates `sitemap.pages`, so a recorded page file or manifest entry absent from the sitemap is never validated.

**F2 — `SiteType`/`PageKind` still re-declared in the two arch scripts.** `generate-sitemap.ts:12-27` declares local `type SiteType`/`type PageKind` unions; `generate-persona.ts:29,33` keeps `export const SITE_TYPES` + `type SiteType`. `satellite-vocabulary.ts` owns both (D3, design "Vocabulary owners": satellite-only definitions go in one lib file). Plan D3 states "Schemas and both arch scripts import the owners; nothing re-declares an enum." The producer's archetype check imports `BRAND_ARCHETYPES` but neither script imports `SiteType`/`PageKind` from the owner. A6 requires "each duplicated definition has one owner, and producers, consumers and schemas use it." These are literal union re-declarations that drift is only caught for at schema-check time, not between the two scripts and the owner (script-vs-owner drift is invisible to the enum checker, which only compares schema→owner).

**F3 — `process.md` still describes the old `persona.id` boundary.** `.claude/skills/arch-differentiate-satellite-anatomy/process.md:20` documents the PRNG seed as `sha256(persona.id + "|" + ...)`. The code and the updated SKILL.md both use `persona_id`; the leaf's whole boundary change (D4) makes `persona.id` nonexistent. The doc page describing the changed behavior was left stale. Done-criterion evidence: plan "Agent and human docs" — the sitemap skill text `persona.id` → `persona_id`; SKILL.md was fixed but its sibling process doc was not.

### Nits

- **N1** `run-fixture-network.ts` `trap()` replaces `http.get`/`https.get` but the restore closure only restores `request`; the `get` overrides leak (more restrictive, not less, and child subprocess isolation makes it unreachable in practice).
- **N2** D13 compare set deviates from the plan both ways: includes `providers.json`, `07-build/dist/`, `anonymizer-report.json` (plan compares persona, sitemap, pools, image manifest+assets) and excludes `anonymizer-summary.json` written by the same step. Superset coverage, so no risk of missed drift; inconsistent scoping is cosmetic.
- **N3** `config.package.size: 5` with 4 declared sites is forced by the `size` enum `[5,10,15]` (schema descriptions tie `sites.length` to `package.size` via foundation-init, which the fixture never runs; no runtime reader consumes `size`). Report L2 already records it.
- **N4** Dead code in runner: unused `CLIENT_URL`, dead `ajvMod`/`addFormatsMod` wiring, unreachable `continue` in negative-suite, `run2_status` always `'ok'`, `network-human-gate.writes` names `CTL/hook-state.json` but the actual path is `.spec/orchestrator/.hook-state.json`.
- **N5** `pageKindEntries`/`pageKindMap` silently skip sitemap pages lacking `url_path` (surfaced indirectly by `checkLinkPayload` for planned slugs); `pageRoute` throws a plain `Error`. Report L4 records these leniencies; a `missing url_path` halt would be tighter but is not a plan requirement.
- **N6** Recorded dist pages reference `/assets/pages/<slug>/hero.webp` with no `assets/` dir emitted, and the hero `<img>` sits between `</head>` and `<body>` — recorded-data cosmetics only.

## Verified OK (spot list)

- Real producers execute unstubbed: `buildProviders`, `generatePersona`, `generateSitemap`, `runBootstrap`, `runPipelineFromParts` (anonymizer), `runPerSite`/`runNetworkComparison` (audit-core), `runPerNetwork` (status), `resolve-gate`, `writeSiteDomain`, deploy preflight. Step list matches D2 with the two documented deviations (recorded research replayed as inputs; status split into preapproval + and-drip); domain purchase sits between gate and deploy preflight.
- All seven D14 negatives assert thrown failure naming step + reason; the body-mutation negative recomputes `body_sha256` and keeps the stale anchor hash, failing `CONTRACT_ANCHOR_HASH` naming the page.
- `persona_id` boundary: `generate-sitemap` imports the producer `Persona`, `loadPersona` validates `persona_id` + `brand_archetype` against `BRAND_ARCHETYPES` (`INVALID_PERSONA` names field/path/value); all 10 persona fixtures reshaped.
- Audit keys by route: `pageKindEntries`/`checkLinkPayload`/`pageKindMap`/`answerAuthorTypes` all use `pageRoute()`/`distRoute()`; `resolveSiteId` enforces `config.sites` membership; `checkLinkPayload` halts `CLIENT_LINK_PAYLOAD_MISSING` naming `site:slug` when a planned slug has no sitemap entry.
- `per-site-dispatch.ts` writes `url_path`, passes `anchor_judgments`/`anchor_judgments_body_sha256` through verbatim, manifest `site_id` = `handoff.site_id`.
- `page-frontmatter.schema.json` 2.0.0 requires `url_path`; `voice-seed.schema.json` rewritten to the producer `VoiceSeed` shape; `archetype-route-keys.json` deleted with zero references; 80 slug-pool renames to the 12 owner keys.
- Enum check: closed-world owner table, fails `ENUM_DRIFT` naming file/enum/values, `--schema-dir` override proves the negative, wired into `framework:verify:core` alongside the fixture script.
- README states the D17 swap rule once; step table matches `buildSteps()`.
- `boundary-test.ts` covers both criterion-6/7 tests: unmodified real `generatePersona` output → `generateSitemap`, and `requiredPoolCounts(input, assignPersonaCell(inputs))` pool-free with matching counts.

## Verdict

`fix` — F1/F2/F3 each cite a done criterion or reproducible defect. Everything else verified green.

---

## Re-check after check.fix r1 (slot A)

Repaired head: `07084708f` ("fixture-network check.fix r1: full D7 contract checks, vocabulary owner imports, doc line"). Inspected only the repair diff `15c336672..07084708f` (8 files, +153/-50).

Verification rerun at repaired head, all exit 0: `hooks:parity`, `contracts:verify`, `test:satellite-fixture-network` (17/17, determinism 334 files 0 mismatches, CONTRACT_TEST PASS sites=4 pages=88, BOUNDARY_TEST PASS, NEGATIVE_SUITE PASS all seven), `test:satellite-vocabulary-enums` (ENUM_CHECK PASS files=17 enums=67), `test:satellite-network-blueprint`, `test:audit-satellite-network`, `hooks:typecheck`.

Earlier findings, confirmed:

- **F1 resolved.** `assertSiteContract` now validates `_schema_version`, `placed_dilutor_urls` (shape + config `site_id`), `generation.source/session_id/tool_use_id`, `links[]` kind ∈ {client,dilutor} + all fields non-empty, `anchor_judgments[]` verdict ∈ {YES,NO} + all fields, front-matter slug/kind vs sitemap, and bidirectional coverage (manifest pages and recorded `.md` files must exist in the sitemap) plus a dilutor multiset consistency check. Fixture still passes (88 pages).
- **F2 resolved.** `satellite-vocabulary.ts` now exports `SITE_TYPES`/`PAGE_KINDS` const arrays with derived types; `generate-sitemap.ts` imports `PageKind`/`SiteType`; `generate-persona.ts` imports `SITE_TYPES`/`SiteType`; enum check owners updated (`siteType`/`pageKind`/`SUB` entries point at the vocabulary exports). No literal union re-declared in either script.
- **F3 resolved.** `process.md:20` now reads `sha256(persona_id + ...)`. Repo-wide grep finds no other `persona.id` reference in the leaf's changed surface (`entity-intake.md:38` is a different skill's hash input, out of scope).

New-defect scan of the repair diff: none. Test file imports updated; gate `writes` path corrected (N4 partially); new `STEP_FAIL` stderr line improves failure reporting; typecheck clean.

Verdict: `ready`.

---

## Merge pass (slot A)

Rebase: `15c336672/07084708f` onto `origin/main` = `275c67105` (root-files). One conflict: `package.json` `framework:verify:core` — upstream added `test:legacy-scoped-style`, leaf added `test:satellite-fixture-network` + `test:satellite-vocabulary-enums`; resolved keeping all three appended. `validate-handoff-schema.test.ts` auto-merged.

- Rebase target: `275c671057b8a82d4a7f4df2ed6a3e2f278c27d9`
- Prior reviewed head: `07084708f`
- Resolved head: `f890961dd` (+ `dd41ea6bd`)
- Range-diff `c537b316..07084708f` vs `275c67105..f890961dd`: commit 1 differs only in the resolved `framework:verify:core` hunk (all three tails kept); commit 2 identical.

Post-rebase check evidence (AKROGON_BASE=275c67105):

### Red check at rebased head -> check.fix

Rebase target `275c67105`, prior reviewed head `07084708f`, rebased head `f890961dd`.

Configured checks all green (hooks:parity, contracts:verify, test, test_changed, hooks:selftest). However an upstream-added `framework:verify:core` member fails at the integrated head — a semantic rebase conflict the textual merge could not show:

```
FAIL per-site-audit: legacy-scoped-style:home: no sitemap entry
run-legacy-scoped-style failed at case: per-site-audit
```

Diagnosis: `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (added upstream by the root-files/legacy-scoped-style merges, already in `framework:verify:core`) calls `runPerSite` on a site whose recorded sitemap is pre-contract shape: `03-ia/sitemap.json` has `pages: [{ slug: "index", page_kind: "home" }]` — no `url_path`, and slug `index` while its `link-plan.json` plans slug `home`. The leaf's D9 change keys `checkLinkPayload` by sitemap route through `pageRoute()`, so a planned slug with no `url_path` sitemap entry halts `CLIENT_LINK_PAYLOAD_MISSING` naming `legacy-scoped-style:home`. Old code resolved planned `home` -> built `index` via `slugForHtml`; that bare-slug lookup is exactly what D9/A5 removes.

Fix (mirrors the leaf's own audit-fixture update in `test-audit-satellite-network/test/run-fixtures.ts`): in `run-legacy-scoped-style.ts` `writeAuditSite`, change the sitemap page to `{ slug: "home", url_path: "/", page_kind: "home" }`. Verify `bun run test:legacy-scoped-style` exits 0 and `bun run test:satellite-fixture-network` stays green.

### Re-check after check.fix r2 (slot A)

Repaired head: `409eb0264` ("fixture-network check.fix r2: legacy-scoped-style fixture to route-keyed audit contract"). Repair diff `f890961dd..409eb0264` is one hunk: `run-legacy-scoped-style.ts` sitemap fixture page `{slug: "index"}` -> `{slug: "home", url_path: "/", page_kind: "home"}`, matching the leaf's audit-fixture update.

Verification at repaired head: `bun run test:legacy-scoped-style` — all 10 cases pass including per-site-audit; `hooks:parity` 0, `contracts:verify` 0, `test:satellite-fixture-network` 0 (17/17, contract/boundary/negative suites pass), `hooks:typecheck` 0. No defects introduced by the repair.

Verdict: `ready`.

### Merge pass 2 (slot A)

Remote unchanged at `275c67105`; checks reused from `409eb0264` (run minutes prior, code and integration unchanged since). Pushed `409eb0264` -> `origin/main` fast-forward (`275c67105..409eb0264`), confirmed ancestor. `akrogon phase merged` moved the leaf to merged; siblings design-tokens/plan-script/research-pools remain in plan.synthesis, so the issue is not complete and no broadcast ran.
