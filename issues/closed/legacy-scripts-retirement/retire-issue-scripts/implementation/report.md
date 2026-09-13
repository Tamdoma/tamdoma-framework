# Implementation report: retire-issue-scripts

## What landed

D1–D8 executed. The `issues/` deletions landed on `origin/main` via the sync commit `9b287a558`; the leaf branch was rebased onto it, so the branch diff is code-only (commit `2abbc9d7f`). `issues/.scripts/` (all tracked files + untracked `node_modules/`), `issues/config.legacy.yaml`, the three workflow scripts, `fixtures/tamdoma-merge-issue/`, and `merge-docs-scripts.test.ts` deleted. `checksums.json` lost only the test's entry. `package.json` lost the six scripts and four `framework:verify:core` steps. `.gitattributes` lost line 2. Three doc files rewritten per D6 (AREA.md also dropped the fixture-dir line 25, which described deleted machinery).

## Verification evidence

- `ls issues/.scripts issues/config.legacy.yaml` → No such file or directory (criterion 1).
- Residue grep → only `issues/continuity/` paths and ignored `.pi-command-logs/` (criterion 2, per D7).
- `bun run hooks:selftest` → 1316 pass / 0 fail, 90 files (criterion 4).
- `AKROGON_BASE=c5ecc121… bun run hooks:parity && bun run contracts:verify` → 13 pass, `contracts: ok` (criterion: changed-tests).
- `package.json` parses; no `docs:*`/`quality:*`/`pull-init`/`issues/.scripts` strings remain (criterion 5).
- Doc grep for `issues/.scripts|lifecycle.ts|pull-init|classify-merge|tamdoma-merge-issue` across the three files → empty (criterion 6).

## Criterion 3 status: suite red on pre-existing failures only

`bun run framework:verify:core` exits 1. Every failure reproduced identically on clean base `c5ecc121c` (verified via `git stash` + rerun):

- `hooks:verify-libraries` / `scan-context-loading.ts`: `write-content/SKILL.md -> finalize/sync-manifest` uncovered — fails on base.
- `test:integrations`: `lens-closure-proof.test.ts` "Lens resolve closure boundary" — fails on base.
- `test:audit-design-impeccable`: `smoke-website-hard-fail-audit`, `smoke-landing-pages-hard-fail-audit` — fail on base.
- `test:satellite-network-paths`: `SATELLITE_CONFIG_SCHEMA_MISMATCH` — fails on base.

Every other step in the `framework:verify:core` chain was run individually post-strip and passed: hooks:typecheck, hooks:typecheck:state-fixtures, hooks:selftest, hooks:parity, hooks:verify-mojibake, test:image-prop-wiring, skills:typecheck, fingerprint:typecheck, contracts:verify, skills:scan, sections:scan, all validators:*, test:motion-coverage, test:mockup-prefix, test:script-execution-gate, secret-env both, ahrefs both, index-urls, content-quality, report-coverage, redirect-continuity, local-business, markdown-field, canonical-section-coherence, composition-rules, section-required-fields, section-content-purity, canonical-data-sources, n1-content-source, analytics-id, gtm-import, analytics-apply, schema-conformance, sitemap-finalizer, site-url, sitemap-shape, nav-closure, nonindexable-archetypes, section-traceability, integrations:verify, factory-update-delta-scan, schema-version-gate, schema-version-bumps, pre-update-risk-scan, fetchmerge-root-artifacts, apply-framework-update-reconcile, satellite-network-blueprint, mockup-refine, lens-connector, cf-workers-deploy, token-contrast.

The strip removed the `lifecycle.ts --self-test` step that was the design's named red cause; the four remaining reds are unrelated pre-existing failures outside this leaf's scope.

## Known limitations

- `issues/continuity/` retains historical `issues/.scripts` mentions (design exclusion, D7).
- Reference-index drift unguarded until akrogon ships its own check (accepted in design).

## Unverified criteria

- Criterion 3 as literally written (exit 0) — blocked by four pre-existing base failures documented above; no failure is attributable to this diff.

## Note for review

- `akrogon sync` failed on a git 2.55 quirk (`:(exclude,literal)` pathspecs naming ignored dirs error out); the sync was performed manually with identical steps: `git add -A -- issues/`, commit "sync issues", rebase, push. `advice.addIgnoredFile=false` was set repo-locally during diagnosis and left in place (harmless).
