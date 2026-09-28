# Plan: noindex-deploy (synthesis, debate off)

Direct synthesis from brief + locked design (debate: no). No brief/design conflict found. Design 1a rules: detection reads built output only, no declared-list cross-check.

Credentials: none named by the design. No env check required.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (:90-110 imports, :330-360 `projectConfigFromPrep`, :446-470 `assertArtifactAuthority`, :740-880 sitemap verify, :1108-1160 `runPrep`, :1525-1565 bring-up evidence)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`PrepEvidence`, `SitemapVerification`, `ProjectDeployConfig`)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` (prep variant, `sitemapVerification` def)
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`artifact_authority`)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (:586-720 fixtures, `installLiveBringUpStubs`, sitemap tests :2167+, source-assertion test :2356)
- `learnings/LESSONS.md`: 2026-09-18-real-subprocess-spawn-capture, 2026-09-18-as-unknown-cast-test-fixtures, 2026-09-26-doc-gate-misses-second-changed-claim, 2026-09-13-bun-test-path-needs-dot-slash

## Decisions

- D1: one exported async function `detectAllNoindexDist(distDir, phase)` in `deploy-core.ts` returns `{ allNoindex: boolean; pageCount: number }`. It is the only noindex decision source; prep and bring-up both call it, no other noindex logic anywhere.
- D2: dist resolves as `path.join(projectRoot, outputDir)` (join, never resolve, so absolute-looking values stay contained). Prep uses `handoff.inputs.project_root` + `handoff.inputs.output_dir`; bring-up uses `handoff.inputs.project_root` + `config.worker.output_dir`. Missing dir returns `{ allNoindex: false, pageCount: 0 }` with no halt, so fixtures without a dist keep today's behavior.
- D3: enumerate `*.html` recursively, case-insensitive extension (a missed page would wrongly report all-noindex). Zero HTML files returns false. Non-HTML files ignored.
- D4: a page counts as noindex when `node-html-parser` (already imported) finds any `meta` with lowercase `name === "robots"` whose `content` split on `/[,\s]+/` contains a case-insensitive `noindex` token. File read errors halt `INVALID_CONFIG` in the caller-passed phase with the path in context; never silently pick a branch.
- D5: prep evaluates D1 before artifact authority. All-noindex skips only the finalizer-pair check; the package-script `astro build` proof still runs. Split `assertArtifactAuthority` into finalizer-pair + build-script asserts so the caller composes them (no flag param).
- D6: on prep skip, stamped `worker.artifact_authority` omits `finalizer_contract_version` (no claim for a skipped proof). Schema/type make the field optional; `project-deploy.schema.json` bumps `3.0.0` to `4.0.0`; update `contracts.ts`, `projectConfigFromPrep`, fixtures, tests, and kit seed docs in the same change.
- D7: prep evidence gains optional `sitemap_skip: { reason: "all_noindex", page_count: integer >= 1 }`, present only on skip. Prep variant `_schema_version` bumps `2.0.0` to `3.0.0` (prep variant only); update `PrepEvidence` type, `runPrep` writer, and version-asserting tests.
- D8: bring-up at :1530 becomes `dryRun ? dry_run skip : (await detectAllNoindexDist(dist, "validation/sitemap-host")).allNoindex ? { skipped: true, reason: "all_noindex" } : await verifyDeployedSitemap(...)`. Keep the `verifyDeployedSitemap(config.worker.workers_dev_url, config.worker.canonical_host, "validation/sitemap-host")` call text verbatim (source-assertion test :2356). `dry_run` keeps precedence and performs no dist read. No bring-up schema/type change (`reason` is already `string`).
- D9: tests in `deploy-core.test.ts` (criterion 4 + 3): detector unit cases (multi-page all-noindex incl. nested dirs, case variants, `nofollow` combos, multiple robots metas, one missing meta, one indexable among many, empty dir, missing dir, non-HTML ignored); prep all-noindex fixture with a stale finalizer pair (proves the skip) asserting pass + `sitemap_skip` count + absent `finalizer_contract_version` + both schemas validate; prep negative with indexable dist + stale/missing pair asserting `INVALID_CONFIG` with finalizer diagnostic; non-dry-run bring-up via `installLiveBringUpStubs` with all-noindex dist and 404 sitemap roots (proves remote check skipped) asserting `{ skipped: true, reason: "all_noindex" }` and zero sitemap fetch requests; bring-up negative with indexable dist + double-404 roots asserting `SITEMAP_MISSING`; mixed dist (one indexable) failing prep on a stale pair and failing bring-up with `SITEMAP_MISSING` (criterion 3); empty dist failing prep on a stale pair (never counts as all-noindex). New fixtures must not use `as unknown` casts against contract types.
- D10: doc updates: `SKILL.md` invariant, `subroutines/prep/emit-deploy-config.md` step 1, `kit/quickref.md` artifact-authority/sitemap/version claims (see checklist). Grep each file for every claim describing the changed surface before editing.
- D11: verification is `bun run test:cf-workers-deploy` plus the configured checks (`bun run hooks:parity && bun run contracts:verify`); the report records each command and exit code.
- L1 (open limitation): prep skip needs the local build artifact present before prep (prep does not build). An all-noindex site prepped without a local dist still halts `SITEMAP_FINALIZER_STALE`. Bring-up always has a local dist (wrangler deploy needs it). Record the build-before-prep requirement in the prep subroutine doc.
- Dependencies: none. No ordering needed.

## Needed interfaces

- `parse` from `node-html-parser` (already a deploy-core import) for robots-meta detection.
- `readdir` from `fs/promises` (add to the existing import) for the recursive HTML walk.
- Existing `checkSitemapFinalizer`, `verifyDeployedSitemap`, `installLiveBringUpStubs`, `writeJsonAtomic`/`writeYamlAtomic` schema-validating writers.

## Checklist (ordered file/criterion)

1. `scripts/libraries/contracts.ts`: optional `finalizer_contract_version`, `ProjectDeployConfig._schema_version` to `4.0.0`, `PrepEvidence.sitemap_skip` + version to `3.0.0` (criterion 2).
2. `data/project-deploy.schema.json`: drop `finalizer_contract_version` from required, bump const to `4.0.0` (criterion 2).
3. `data/deploy-log.schema.json`: add optional `sitemap_skip` to the prep variant only, bump that variant const to `3.0.0` (criterion 2).
4. `scripts/deploy-core.ts`: add `detectAllNoindexDist` + `readdir` import; split `assertArtifactAuthority`; wire prep skip + unstamped authority + evidence; wire bring-up ternary at :1530 (criteria 1, 2, 3).
5. `SKILL.md`: qualify the prep artifact-authority invariant (:234) and the bring-up sitemap invariant (:241) with the all-noindex exception (criterion 2).
6. `subroutines/prep/emit-deploy-config.md`: qualify step 1 with the all-noindex skip and the build-before-prep requirement (criterion 2, L1).
7. `kit/quickref.md`: update the bring-up sitemap claim (:6), the `3.0.0` seed version (:29, :32) to `4.0.0`, and the artifact-authority claim (:105) (criterion 2).
8. `test/deploy-core.test.ts`: D9 cases; update `3.0.0`/`2.0.0` version assertions touched by D6/D7 (criteria 3, 4).
9. Run `bun run test:cf-workers-deploy`, record command + exit code (criterion 5).
10. Run `bun run hooks:parity && bun run contracts:verify`, record commands + exit codes (criterion 6).

Human docs: none affected. Agent docs affected are checklist items 5-7, one line each above.

## Concrete verification

- `bun run test:cf-workers-deploy` passes; new all-noindex prep test passes with a stale finalizer pair; new non-dry-run bring-up test records `{ skipped: true, reason: "all_noindex" }` with zero sitemap fetch requests.
- Negative probes: indexable dist + stale pair fails prep `INVALID_CONFIG`; indexable/mixed dist + double-404 roots fails bring-up `SITEMAP_MISSING`; empty dist never skips.
- `bun run hooks:parity && bun run contracts:verify` passes.
