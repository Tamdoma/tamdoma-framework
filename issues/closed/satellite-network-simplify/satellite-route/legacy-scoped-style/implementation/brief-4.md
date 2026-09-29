# Brief 4: legacy-scoped-style end-to-end runner

## 1. Goal

Plan D5 (runner half), D6, D7, D8, D9, D10: one script proving the class strategy end to end with the real astro build, real anonymizer pipeline, real per-site audit, real deploy preflight, and both negatives. Covers C3 (runner half), C4, C5, C6.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (equivalently `bun run test:legacy-scoped-style`) exits 0 and prints one PASS line per case below.
2. Class build: zero `data-astro` in any file of the built dist; pipeline summary `ok`.
3. Anonymized class dist: every class token in every CSS selector appears on an element in the same document.
4. One browser-core run: the scoped element's computed `letter-spacing` equals `7px` in both the pre-anonymization copy and the anonymized dist.
5. Real `runPerSite` on a legacy-contract site root holding the anonymized dist returns `overall_status: pass`, including the generator-marker check.
6. Real `assertBuildFresh` with the anonymizer report's `output_dist_hash` returns; after flipping one byte in a dist copy it halts with `STALE_BUILD_DETECTED`.
7. Default-strategy build halts in the pipeline with `data-astro` named in the halt context and no `ok` summary.

## 3. Read-first list

- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` (`runPipelineFromParts`, report/summary shapes)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`makeSite`, `perSiteHandoff`, `writeBaseConfig`, `writeContrastFixture`, env defaults lines 49-50)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`runPerSite`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`assertBuildFresh`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (isolated browser-run pattern: loopback server, `BROWSER_CORE_RUNTIME_DIR` mkdtemp, one headless launch)
- `.claude/browser-core/scripts/browser-core.mjs` (evaluate usage)
- Brief 3's fixture dir and its reported build command
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `run-fixtures.ts` per-site setup plus `build-dist-fixture.ts` temp layout (`.temp/dev-anonymize-dom-tests/<name>/`, `07-build/dist`).

## 4. Change list and needed interfaces

- New file only: `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (runnable with bun from the repo root).
- Pipeline: `runPipelineFromParts(distPath, siteSeed, config, siteId, logPath?)` resolves `{ status: 'ok', summaryPath, reportPath }`, throws `AnonymizerHaltError { errorCode, errorContext, failedPass }`. Config object: `{ structural_similarity_threshold: 0.6, class_hash_length: 8, asset_dir_prefix_format: '_a-<site-hash>', reversibility_map_emit: false, dom_permutation_enabled: false, network_filename_ledger_path: <path>, idempotency_exclusion_extra: [] }`. Report JSON carries `output_dist_hash` and `exclusions_applied`; summary carries `status: 'ok'`.
- Audit: set `process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION ||= '12.0.0'` and `AUDIT_SATELLITE_EXIFTOOL_VERSION ||= '12.0'`. Site root: `07-build/dist/` (anonymized dist; write `robots.txt`, `sitemap.xml`, `logo.jpg` bytes into dist BEFORE the pipeline so hashes line up), `01-persona/persona.json { site_id, archetype, voice_seed }`, `03-ia/sitemap.json { pages: [{ slug: 'index', page_kind: 'home' }] }`, `04-content/link-plan.json` (one page slug `home`, `client_link { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client', position: 'body' }`, `cross_links: []`), `04-content/dilutors.json { urls: [{ url: 'https://dilutor.example/', status: 200, live: true }] }`, `05-design-system/chosen-ds.json { design_system_slug }` + `tokens.yaml` (theme_mode `"light"`, copy the light palette shape from `run-fixtures.ts` `schemeYaml`), `06-images/image-manifest.json { slots: [{ path: '07-build/dist/logo.jpg', exif_stripped: true }] }`, `exiftool-recorded.json [{ SourceFile: <logo path> }]`, `lighthouse-recorded.json { pages: [{ path: 'index', scores: { performance: 100, seo: 100, accessibility: 100, best_practices: 100 } }] }`, `contrast-recorded.json { pages: [{ path: 'index', scheme: 'light', records: [{ selector: 'p', excerpt: 'Fixture text', foreground: 'rgb(17, 17, 17)', fontSizePx: 16, fontWeight: 400, opacity: 1, backgrounds: [{ selector: 'body', color: 'rgb(255, 255, 255)', image: 'none', opacity: 1 }] }] }] }`. Config JSON: `{ _schema_version: '0.3.0', network_id, cross_site_content_overlap_threshold: 1, url_slug_jaccard_threshold: 1, dom_structural_similarity_threshold: 1, banned_word_threshold_per_1k_words: 0.5, sentence_length_variance_min: 0.35, sentence_length_variance_max: 0.85, lighthouse_floors: { performance: 85, seo: 90, accessibility: 90, best_practices: 90 }, lighthouse_sample_size_per_site: 8, sitemap_lastmod_band_days_min: 30, sitemap_lastmod_band_days_max: 90, dilutor_liveness_concurrency: 4, network_comparison_min_sites: 2 }`. Ledger `{ phase_log: [] }`. Handoff: `{ $schema: 'handoff-v1', inputs: { mode: 'per-site', site_id, network_id, site_root, network_config_path, ledger_path, lighthouse_recorded_output, contrast_recorded_output, exiftool_recorded_output }, outputs: { log_path } }`. `runPerSite(handoff)` returns `Readiness { overall_status }`.
- Preflight: `assertBuildFresh(siteRoot, recordedHash)` returns the dist hash; throws a halt with `STALE_BUILD_DETECTED` on mismatch. It reads `07-build/anonymizer-summary.json` and `anonymizer-report.json`, so run it against the same site root the pipeline wrote.
- Browser: serve each dist copy over loopback HTTP (on-disk files never modified), one browser-core launch in an isolated runtime dir, evaluate `getComputedStyle` of the scoped element in one tab per copy.
- Case order: class build -> no-`data-astro` walk -> snapshot pre copy -> pipeline -> `ok` -> selector coverage -> browser both copies -> audit -> preflight accept -> stale-byte halt on a copy -> default build -> pipeline halt naming `data-astro`.

## 5. Do-not, reasons and exceptions

- Do not mock the pipeline, audit, preflight, astro build, or browser: the design requires the real chain. Exception: the recorded lighthouse/contrast/exif JSON fixtures listed above, which is the established `run-fixtures.ts` pattern for hermetic binaries.
- Do not edit brief 3's fixture files to make a case pass: if the fixture blocks a criterion, return a mismatch with evidence instead. Exception: a revised brief from B authorizing that change.
- Do not add a pipeline gate or touch any skill source: this unit is the test only. Exception: none.
- Do not skip or warn-and-continue the browser case: `BROWSER_UNAVAILABLE` fails the run with a clear message. Exception: none.
- Do not add dependencies. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: real chain because design; fixture edits go back to B because brief boundary; test-only because scope; browser mandatory because criterion 4; no new deps because root has astro; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. Run `bun install` in the worktree root if `node_modules` is absent. Read brief 3's report for its build command.
2. Write the runner implementing the section 4 case order, with one PASS line per case and non-zero exit naming the failed case (criteria 1-7).
3. Run it to green; on audit-content failures (variance, bans, link payload, schema) first re-read the corresponding check source and adjust the runner-side inputs (recorded fixtures, site-root files) before concluding the fixture is at fault.
4. Run the section 7 command.

Advisory size: 1 file (~400-600 lines), under 14 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold and the section 7 command passes. Paste the full runner output (all PASS lines), the command result, and the temp paths used.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
