# Plan: legacy-scoped-style (synthesis, debate off)

Direct synthesis from brief + locked design. No conflicts between them found.

## Decisions

- D1: Build-doc line goes in Phase 2 Setup of `whole-skill-default.md`, next to the `astro.config.mjs` template copy. One conditional sentence: when the handoff `scope` is `satellite-network`, write `scopedStyleStrategy: 'class'` into the generated `astro.config.mjs`; all other scopes and the shared template stay unchanged.
- D2: `residualAstroReferences` in `verify-post-anonymization.ts` matches `data-astro` in addition to `_astro/` over the same file set (HTML pages plus svg/css/js). It returns the first match as `{ found, marker, path }` instead of a boolean so the halt context names the marker.
- D3: No new check key. `astro_references_absent` keeps its name; `verifyPostAnonymization` adds an `astro_references_absent` entry to its halt-contexts map carrying `detail` (marker + relative path). Pipeline halts on it exactly as it does today for `_astro/`.
- D4: Fixture is a checked-in minimal Astro project under `dev-anonymize-dom/test/_fixtures/scoped-style/`: one page, one component with a scoped `<style>` rule on a distinctive property. Distinctive property is `letter-spacing: 7px` on a single classed element; value asserted exact (no rounding, no substitution).
- D5: One test entry script `dev-anonymize-dom/test/run-legacy-scoped-style.ts` owns all fixture cases. It shells to the real `astro build` (repo `astro` dev dependency, `^7.3.3`) twice per run: once with a satellite config carrying `scopedStyleStrategy: 'class'`, once with the default strategy. Temp output follows the existing `.temp/dev-anonymize-dom-tests/<name>/` pattern. Package script `test:legacy-scoped-style` runs it and is appended to `framework:verify:core`.
- D6: Computed-style assertion (B) is one browser-core run in an isolated runtime dir (review-variants.mjs pattern: loopback HTTP, one headless launch, one tab per page). The test keeps a copy of the pre-anonymization dist and reads `getComputedStyle` for `letter-spacing` on the scoped element in both copies; both must equal `7px`.
- D7: Class-selector coverage stays a fixture assertion, not a gate: parse CSS selectors from the anonymized dist, collect class tokens, assert each appears on an element in the same document.
- D8: Audit case reuses the `makeSite`-style legacy-contract site-root setup from `test-audit-satellite-network/test/run-fixtures.ts` (01-persona, 03-ia, 04-content, 05-design-system, 06-images, 07-build, recorded lighthouse/exif fixtures), swaps the anonymized fixture dist into `07-build/dist`, runs the real `runPerSite`, and asserts `overall_status: pass` including the generator-marker check.
- D9: Preflight case calls the real `assertBuildFresh` from `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` with the anonymizer report's `output_dist_hash`; then flips one byte in dist and asserts a `STALE_BUILD_DETECTED` halt.
- D10: Negative case builds the same fixture with Astro's default strategy, runs `runPipelineFromParts`, and asserts the halt carries `data-astro` in its context and no `ok` summary is written.
- D11: Runbook gains a "Legacy old-contract rebuild" section after Resume/Force Reset: clean `07-build/`, rerun `per-site-build`, `per-site-dom-anonymize`, `per-site-audit` on this release, deploy only after preflight passes; states #53 stays open for any output not rebuilt and re-audited this way.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Phase 2 Setup)
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`runPerSite`, `checkGeneratorMetadata`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`makeSite`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`assertBuildFresh`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (isolated browser-run pattern)
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `package.json` (scripts, `framework:verify:core`)
- `docs/reference-index.md`, `learnings/LESSONS.md`

## Needed interfaces (all exist, no new ones)

- `runPipelineFromParts(distPath, siteSeed, config, siteId, logPath?)` from `run-pipeline.ts`; report at `07-build/anonymizer-report.json` carries `output_dist_hash`, `exclusions_applied`.
- `verifyPostAnonymization(distPath, options)` throws `AnonymizerHaltError` (`failedPass: validation`, `errorCode: VERIFY_FAILED`) on any false check.
- `runPerSite(handoff)` from `audit-core.ts` returns `Readiness` with `overall_status`.
- `assertBuildFresh(siteRoot, recordedHash)` from preflight; halts `STALE_BUILD_DETECTED` on mismatch.
- `treeHash(distPath, exclusions)` from `dev-anonymize-dom/libraries/tree-hash.ts`.
- `astro build` from the repo `astro` dev dependency; satellite fixture config sets `scopedStyleStrategy: 'class'`.
- browser-core `browser-core.mjs` over loopback HTTP with `BROWSER_CORE_RUNTIME_DIR` isolation.

## Acceptance criteria (from brief, implementation derives tests from these)

- C1 (brief 1): satellite-scope build doc line present; other scopes and shared template unchanged.
- C2 (brief 2): any `data-astro` in HTML/CSS/JS/SVG under dist makes `astro_references_absent` false and halts the pipeline.
- C3 (brief 3): fixture project + `bun run test:legacy-scoped-style` wired into `framework:verify:core`, using real `astro build` and `run-pipeline.ts`.
- C4 (brief 4): class strategy yields zero `data-astro` in any dist file, full class-selector coverage, `letter-spacing: 7px` computed pre and post anonymization, pipeline summary `ok`.
- C5 (brief 5): real per-site audit passes on anonymized dist; preflight accepts recorded hash; one changed byte halts `STALE_BUILD_DETECTED`.
- C6 (brief 6): default-strategy build halts in the anonymizer naming `data-astro`, never `ok`.
- C7 (brief 7): existing dev-anonymize-dom tests pass unchanged.
- C8 (brief 8): runbook clean-rebuild section present with #53-stays-open statement.
- C9 (brief 9): `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Ordered checklist

1. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — add D1 satellite-scope sentence in Phase 2 Setup. Covers C1.
2. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — D2+D3 residual check + halt context. Covers C2, C6.
3. `.claude/skills/dev-anonymize-dom/test/_fixtures/scoped-style/` (new: `package.json`, `astro.config.class.mjs`, `astro.config.default.mjs`, `src/pages/index.astro`, `src/components/ScopedCard.astro`) — D4 fixture. Covers C3.
4. `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (new) — D5 class/default builds, D6 computed-style run, D7 coverage assertion, D8 audit, D9 preflight + stale negative, D10 default-strategy negative. Covers C3–C6.
5. `package.json` — add `test:legacy-scoped-style`, append to `framework:verify:core`. Covers C3.
6. `.claude/workspaces/seo/satellite-network/runbook.md` — D11 rebuild section. Covers C8.
7. Run: `bun run test:legacy-scoped-style`, existing dev-anonymize-dom suite, `bun run hooks:typecheck`, `bun run hooks:verify`. Covers C7, C9.

Agent/human docs affected: the dev-build-astro build procedure line (agent skill doc) and the satellite-network runbook rebuild section (operator doc), one line each above; no other docs change.

## Concrete verification

- `bun run test:legacy-scoped-style` exits 0 and prints per-case PASS lines for: class-build no-`data-astro`, selector coverage, computed `7px` pre/post, pipeline `ok`, audit pass, preflight accept, stale-byte halt, default-strategy halt naming `data-astro`.
- `grep -r data-astro <class-built anonymized dist>` returns nothing (run by the test, not by hand).
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- Existing dev-anonymize-dom tests pass with no fixture edits.

## Open limitation

Audit `dist_tree_hash` and preflight hash remain two different functions at HEAD; unifying them belongs to satellite-build, not this leaf (per design exclusion).

## Dependencies

None. No ordering with other leaves required.

## Notes

- No credentials named by the design (`No auth or secrets`), so no env presence check applies.
- `kit/pattern-astro-config-template.mjs` stays byte-unchanged; the class strategy is written only into generated satellite-scope configs.
- The implement step needs `astro` installed (`bun install`) since the worktree ships without `node_modules`; the test must fail fast with a clear message if the `astro` binary is missing rather than silently skipping.

## Implementation notes (2026-09-26)

- The runner sets `AUDIT_SATELLITE_LIGHTHOUSE_VERSION=12.0.0` and `AUDIT_SATELLITE_EXIFTOOL_VERSION=12.0` process-env defaults, copied from `test-audit-satellite-network/test/run-fixtures.ts:49-50`, since those binaries are absent. Refines D8.
- No new dependencies: fixture builds run through the repo-root `astro` dev dependency after `bun install` in the worktree. No fixture-local package.json or nested install. Refines D4/D5.
- Each worker runs `bun install` once in the worktree root when `node_modules` is absent before any other bun command.

## Repair notes (check.fix r1, 2026-09-26)

- The C2 deliverable includes the two doc lines describing the residual check's scope: the `astro_references_absent` row in `dev-anonymize-dom/subroutines/validation/post-anonymization.md` and the `validation/post-anonymization` row in `dev-anonymize-dom/kit/quickref.md`. Both must name `data-astro` beside `_astro/`. Refines checklist item 2; no criterion weakened.
- The runner must resolve the repo-local astro binary (`node_modules/.bin/astro`) and throw a clear `bun install` message when absent instead of shelling to `bunx astro`, which would auto-install an unpinned astro. Refines D5 fail-fast note; no criterion weakened.
