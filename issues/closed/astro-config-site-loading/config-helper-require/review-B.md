# Review B — config-helper-require

Date: 2026-10-27
Phase: check.review (initial, blind)
Verdict: fix
Base: aac40283dedd0dc1d965e7de6b30d4ea018ca723
Reviewed head: c9833dd4091907ea7822f48e76df7cf93b1bad0a

Inputs: brief.md, design.md, implementation/plan.md, implementation/report.md, the complete base-to-head diff, affected builder documentation, and retained proof logs. The plan is saved under implementation/, rather than at the leaf root. No peer review was read. No product or test files were changed.

## Fixes

### F1 — Migration reports success while leaving recognized ESM helper imports intact

Location: .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js:572 (recognition at lines 216–229).

Source and reproduction: brief criterion 5's existing ESM-import site, with ordinary trailing comments on its helper imports. I cloned the existing origin-migrated fixture through createFixtureRoot, changed its two helper bindings to these valid ESM lines, and ran the real migration CLI with --apply:

```js
import finalizeSitemapOutput from './sitemap-finalizer.cjs'; // keep sibling helper
import resolveSiteUrl from './site-url.cjs'; // keep sibling helper
```

Preflight recognizes both imports as the supported ESM form. The rewrite requires the entire line to end after the semicolon, so it removes neither import, inserts an empty createRequire block, and reports helperLoading.applied=true. Baseline build, candidate build, comparison, and apply all succeed. Read-back then fails all three relevant checks: SITEMAP_FINALIZER_STALE, SITE_URL_PAIR_STALE, and HELPER_LOADING_STALE. The resulting config still contains both ESM imports.

Consequence today: a site can complete the advertised automatic upgrade and remain blocked by the architecture/deploy checks, retaining the error-masking loading form this leaf must eliminate. This fails criteria 5 and 7. The same recognition/rewrite mismatch also includes semicolon-free and multiline default imports.

Required repair: make recognition and replacement use the same recognized bindings/ranges, and add a reproduction test for the successful-but-still-stale transaction. Do not report applied unless the recognized ESM helper bindings were actually rewritten.

Evidence:
`check review-commented-esm-migration: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-review-commented-esm-migration-1793106111780-2408809.log`

The probe's nonzero exit is its assertion that the applied result passes checkHelperLoading. The migration itself exits 0. Temporary project and report directories were removed in finally.

### F2 — Build proofs do not exercise the kit configs builders receive

Locations: .claude/skills/dev-build-astro/test/mpa-navigation/run.js:22,176 and .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts:11,25.

Source: criteria 1 and 2 explicitly name sites built from the static and EmDash kit templates. The static runner clones its own mpa-navigation directory. The EmDash test clones test/emdash-kit/site. Both configs were independently edited in the test commit. Neither build proof reads or materializes the corresponding kit config template. The static fixture also lacks the template's page-map helper binding.

Consequence today: reverting a kit template's helper loading leaves these build tests unchanged. Their green results prove the fixture edits, without testing the config source that new sites and write-profile consume. There is no test of the required template-to-build boundary. This also contradicts the design's explicit instruction that tests read kit templates and helpers.

The cited static red log is not a red reproduction of the masking bug: its first lines already report successful SITE_URL_MISSING and sentinel assertions. It fails later at architecture verification. Therefore it does not establish the specified static fail-before/pass-after behavior.

Required proof repair: use the existing runners/helpers to materialize the actual kit config loading in the build fixtures, including all template helper bindings. Record the actual template-based unset-SITE, SITE-set and sentinel results, and show the static bug red with the old helper loading. This is missing coverage/recording using existing machinery, not a request for a new runner.

Evidence:
- `check review-proof-wiring: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-review-proof-wiring-1793106020595-2407271.log`
- `check review-runtime-read: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-review-runtime-read-1793106010447-2407068.log`
- Read back implementation/check-red-mpa-redbuild-1793098123258-1809019.log: unset-SITE and sentinel phases pass before the unrelated architecture failure.

### F3 — The planned conversion-suite failures lack a complete disposition

Location: implementation/report.md, “Inconsistent (retry notes)”; implementation/plan.md, “Verification” and “Done Means”.

Source: the plan explicitly requires `bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/`. Both retained full-directory runs remain red. The latest log contains 556 pass / 38 fail across 55 files. The retained narrowed head run contains 80 pass / 6 fail across 12 files.

Consequence today: the report labels the full suite known-red based on a claimed base run of only the 12-file subset. It supplies no kept base log, and this subset cannot establish that all 38 failures from the planned command also fail on the base. Standalone green runs of convert-fit, write-profile and emdash-api do not run the same tests and cases as the planned command. There is no recorded proof-command correction satisfying the plan.synthesis equivalence guard. This is a material verification gap, not a claim that all 38 failures were introduced here.

Required proof repair: supply kept, matching head/base evidence for the outstanding failures, or record a valid proof-command correction with the old/new commands, reason, same-case equivalence and deliberate-break evidence. Preserve the current green criterion proofs.

Evidence read with akrogon log:
- implementation/check-emdash-conversion-1793102118316-1984813.log (first full run, reported 38 failures).
- implementation/check-emdash-conversion-1793103583337-2110776.log (retry: 556 pass / 38 fail, 594 tests, 55 files).
- implementation/check-emdash-flaky-files-1793104126327-2212108.log (narrowed head run: 80 pass / 6 fail, 86 tests, 12 files).
- No retained base-run log is cited by the report. Its claimed /tmp/basecheck subset is not equivalent to the full planned run.

## Verification and scope

- Confirmed the green leaf verify receipt d7b164b3-6859-4ac7-b22a-165d61a09f20 belongs to reviewed head c9833dd4 and records cheap exit 0. Read its retained check-cheap-1793103622149-2197892.log. No code changed during review, so the configured check was not repeated.
- Read the current green helper-loading, site-url, sitemap-finalizer, migration, mpa-navigation, cf-workers-deploy, convert-fit and write-profile logs. They postdate the last changes to their tests and helpers. The conversion-directory exception is F3.
- Independently analyzed both real kit templates and changed each of the static template's four helper bindings to ESM one at a time. Both canonical templates pass, and each individual ESM replacement produces the named helper finding:
  `check review-analyzer-bindings: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-review-analyzer-bindings-1793106169844-2411650.log`
- Review dependency setup used the configured frozen install under the git install lock:
  `check review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-review-setup-1793106077649-2408433.log`
- Existing missing/stale helper, missing/misplaced/comment-only hook and decoy-export cases retain their function and remain in the self-test tables. Helper bytes, SITE resolution and downstream repositories are unchanged.
- Reviewed README, finalization and environment/post-build/version-migration instructions against the live code. They describe the intended createRequire form. The migrator's temporary ESM emissions are normalized only on its candidate copy; F1 is the output failure. No AREA.md or lesson file is changed by the leaf.
- Existing exports and result shapes consumed by deploy-core are preserved. convert-fit resolves the actual template's buildOrigin through the shared helper source list.
- git diff --check passes and the worktree remains clean.
- No operator action or grant is required. No live or paid operation was performed.

## Test-Change trailer judgment

The branch contains 85 Test-Change trailers, all in test commit 4558fcf55219b5fef79c7ab549531fa6e4b9a16a; product commits have none and change no test-path files. Checked the path rule in the installed akrogon source src/test-files.ts.

The existing fixture-binding changes preserve imported names, order and negative-case behavior and are authorized by brief criterion 4 and design's fixture rule. The emdash-build-site expectation change is explicitly required by design: SITE_URL_MISSING replaces the obsolete masked-error expectation. The added static/sentinel and migration assertions cite criteria 1/3 and 5. New fixture trailers name their acceptance scenarios. Those cited outcomes justify the changes; F2 and F3 concern what the proofs establish, not permission to change expectations.

The exact trailers follow.


### 4558fcf55219b5fef79c7ab549531fa6e4b9a16a

- Test-Change: .claude/hooks/tests/fixtures/csp-spine/site/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/declared-surfaces/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/bare-require/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/current/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/emdash/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/esm-import/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/missing-create-require-import/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/no-create-require/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/helper-loading-fixtures/unused-helper/astro.config.mjs plan.synthesis — seeded configs for the new Check 28 self-test (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js plan.synthesis — red-build phase: unset-SITE astro build asserts SITE_URL_MISSING; sentinel helper throw asserts own message (criteria 1,3)
- Test-Change: .claude/skills/dev-build-astro/test/site-url-fixtures/current/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/site-url-fixtures/esm-import/astro.config.mjs plan.synthesis — ESM-form negative for strict binding checks (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/site-url-fixtures/missing-helper/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/comment-only-call/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/current/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/decoy-exported-config/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/esm-import/astro.config.mjs plan.synthesis — ESM-form negative for strict binding checks (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/misplaced-call/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/missing-helper/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/missing-hook-call/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/stale-helper/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/.gitignore plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/astro.config.mjs plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/bun.lock plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/package.json plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/site-url.cjs plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/sitemap-finalizer.cjs plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/components/Analytics.astro plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/content.config.ts plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/content/blog/hello.md plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/layouts/BaseLayout.astro plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/pages/about.astro plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/pages/contact.astro plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/pages/index.astro plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5-esm/src/styles/app.css plan.synthesis — ESM-helper origin for the helperLoading rewrite (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro5/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-astro6/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/.gitignore plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/astro.config.mjs plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/bun.lock plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/package.json plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/site-url.cjs plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/sitemap-finalizer.cjs plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/components/Analytics.astro plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/content.config.ts plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/content/blog/hello.md plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/layouts/BaseLayout.astro plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/pages/about.astro plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/pages/contact.astro plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/pages/index.astro plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-bare-require/src/styles/app.css plan.synthesis — unrecognized helper-loading origin that must halt PREFLIGHT_UNRECOGNIZED_SHAPE (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-half-upgraded/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/.gitignore plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/astro.config.mjs plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/bun.lock plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/package.json plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/site-url.cjs plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/sitemap-finalizer.cjs plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/components/Analytics.astro plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/content.config.ts plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/content/blog/hello.md plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/layouts/BaseLayout.astro plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/pages/about.astro plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/pages/contact.astro plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/pages/index.astro plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-migrated/src/styles/app.css plan.synthesis — fully-migrated no-op origin (criterion 5)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-missing-scripts/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/origin-unrecognized-config/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/run.js plan.synthesis — helperLoadingApplied assertions, NOOP list, origin-bare-require negative, runApply two-round apply plus pair checks (criterion 5)
- Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-emdash/test/fixture/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-emdash/test/negative/write-profile/ASTRO_CONFIG_EXTRA/files/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-build-emdash/test/negative/write-profile/ASTRO_CONFIG_UNREADABLE/files/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan.synthesis — writeNoindexAstroConfig embedded config binds sitemap-finalizer through createRequire (criterion 4)
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts plan.synthesis — red build expects SITE_URL_MISSING, require_is_not_defined false; sentinel block added (criteria 2,3)
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/artifact-authority-project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-project/astro.config.mjs plan.synthesis — kit-model config binds its imported helpers through one createRequire block, same names and order (criterion 4)


## check.repair — 2026-10-27

Input reviewed head: c9833dd4091907ea7822f48e76df7cf93b1bad0a
Repair base: aac40283dedd0dc1d965e7de6b30d4ea018ca723 (unchanged)
Repaired head: 9c46bbf5f3ed2c77eee93fadee2c26aaeeb5ebc1

### Repaired: A-F1 / B-F1

Both seats found the same recognition/rewrite mismatch. The migrator now removes helper import spans using the same HELPER_IMPORT_RE that preflight uses, then derives generated bindings from the classifier's import records. The second, stricter per-line helper-name regex is removed. Comments and surrounding source remain, optional semicolons are consumed, multiline and indented imports are rewritten, and an existing createRequire binding is reused.

Commits:
- f133e19d1dac6482b2d526a8b931ba5d385777c0: one CLI regression test, committed before the fix. Its Test-Change trailer cites the existing-site source in A-F1/B-F1 and criterion 5.
- 9c46bbf5f3ed2c77eee93fadee2c26aaeeb5ebc1: product repair limited to migrate-to-baseline.js.

The new test clones origin-migrated through createFixtureRoot, reads its actual helper bindings, converts them to commented ESM imports (including indentation, a line break and an omitted semicolon), runs the real --apply CLI, and reads back the architecture verdict and exact helper bindings. No helper-name list is copied. The fixture is disposed in finally on success and failure.

Red before repair, green after repair, identical command:
bun test --timeout=120000 ./.claude/skills/dev-build-astro/test/version-migration/helper-loading.test.mjs

- check repair-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-repair-f1-red-1793106590174-2418270.log
- check repair-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-repair-f1-green-1793106634942-2419568.log

The red run reaches a successful apply but the read-back contains two ESM findings and ok=false. The green run passes all three assertions. Both logs were read back with akrogon log. An earlier invocation omitted the required ./ path prefix and matched no tests. It is not reproduction evidence.

Acceptance by an existing planned proof B did not write:
- node .claude/skills/dev-build-astro/test/version-migration/run.js
- check repair-version-migration: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-repair-version-migration-1793106701840-2420621.log
- Ran on committed repaired head 9c46bbf5f3ed2c77eee93fadee2c26aaeeb5ebc1. All prior cases pass, including the ESM rewrite, two apply rounds with the second no-op, and unchanged-project refusals. Read the retained log.

Only the migrator and its new reproduction test changed. Criterion 5's planned proof was rerun because it exercises the modified engine. The output-loading part of criterion 7 is exercised by that proof and the new read-back assertions. Earlier evidence for criteria 1–4 and 6 has unchanged inputs and is retained, subject to F2/F3 below. No proof command or existing expectation was corrected in this pass, and no test other than the F1 reproduction was written.

### Required checks

akrogon verify completed green on 9c46bbf5f3ed2c77eee93fadee2c26aaeeb5ebc1, receipt fded5ba3-b851-410f-a6b4-fc391aae09b4. The configured cheap command exited 0:
/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-cheap-1793106730306-2424574.log

No merge_checks were run. git diff --check passes and the worktree is clean. No operator action, credential, external grant or downstream edit is needed. No plan or design text was changed.

## Handed to A

- B-F2: criteria 1/2 and their criterion-3 sentinel proof lack template-based cases and the static fail-before recording. The existing mpa-navigation and emdash-build-site runners plus createFixtureRoot can run them. Exception: the check.repair rule assigns a missing criterion case/capture/recording using existing machinery to A. Materialize real kit template/helper loading, record unset-SITE and SITE-set results, and demonstrate old static loading fails with the masked error.
- B-F3: the planned conversion-directory proof needs matching retained head/base evidence for all 38 failures, or a documented proof-command correction under plan.synthesis with same-case equivalence and deliberate-break evidence. Exception: missing proof recordings / needed proof-command correction belong to A. The migrator repair does not touch conversion-suite inputs and does not resolve this evidence gap.

No other Fix remains assigned to B. Request check.fix for A's proof work.


## check.review re-check — 2026-10-27

Verdict: ready
Prior reviewed head: c9833dd4091907ea7822f48e76df7cf93b1bad0a
B's repair handoff: 9c46bbf5f3ed2c77eee93fadee2c26aaeeb5ebc1
Reviewed head: d135e678a9de15846b48057b4367a0eb4286a624
Base remains aac40283dedd0dc1d965e7de6b30d4ea018ca723.

Reviewed only the repair commits f133e19d1, 9c46bbf5f and d135e678a, against the prior findings, current brief/design, unchanged plan and updated implementation report. No branch refresh or conflict resolution is recorded and the base is unchanged, so there is no rebase range-diff to assess. No product change was made during this re-check.

### Earlier findings

- F1 closed. B's committed regression and shared import-matcher repair remain unchanged since their recorded red/green runs and the planned migration proof. The classifier's recognized imports now supply the rewrite's bindings.
- F2 closed. The static build proof runs the byte-identical kit template with all four helper bindings and the needed dependencies/page-map inputs. Confirmed the copied config and page-map helper equal the live kit bytes. Its retained log proves the SITE-set template build, unmasked SITE_URL_MISSING, sentinel, and the same template's old ESM loading failing with require is not defined while swallowing SITE_URL_MISSING. EmDash materializes the actual template's helper-loading block into both built fixtures, so its corresponding green/red/sentinel assertions consume the template. Read the current proof logs and the mpa meta-test result.
- F3 closed by the proof-command correction plus the supplemental comparison and deliberate-break evidence below. The remaining conversion failures are reproducible base failures, not leaf regressions.

No new Fix or unresolved reusable Nit is held in the repair diff.

### Proof-command correction judgment

Accepted the report's change from one shared-process Bun directory run to one Bun process per test file. The launch-sequence test assigns globalThis.fetch and Bun.spawn without restoring them, which can affect later files in the shared process. Process isolation changes the harness state without changing the test files or assertions.

Independently checked the full retained logs:
- Original directory run: 55 visited files, 594 executed tests.
- Isolated head and base runs: the same 54 Bun test files, 54 completed file footers and 594 executed tests on each revision.
- The one excluded path is test/e2e.spec.ts. Its source intentionally registers no Playwright tests under Bun (if (!underBun)); the original log likewise contains no case beneath its file heading. No executed case was omitted.
- The complete head isolated run has seven red files. The retained spine retry executes both original cases and passes, so that result is inconsistent with its first run. The other six files are also red on the base.

The report's isolated base-log filename is correct, but the actual retained file is at the leaf root, not under implementation/. Recovered and read:
/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/check-emdash-conversion-perfile-base-1793112936575-2722545.log

Read alongside:
/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-emdash-conversion-perfile-head-1793112974750-2649804.log
/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-spine-file-head-1793113167312-2799406.log

The isolated aggregate logs keep only output tails. To judge actual causes rather than matching red filenames, I captured the narrow failures in full at head d135e678a and the existing clean base checkout at aac40283d. The two named failures were reproduced with -t selecting the failing case; the four setup-failing files were run without a filter. These are supplemental causal checks, not replacements for the full 594-case runs.

| Files/case | Head and base observation | Causal judgment |
|---|---|---|
| build-seed: happy path builds setup and fill seeds | media.images.length is 2, expectation is 1, at build-seed.test.ts:222 | Same assertion and values. |
| content-fix-flow, content-update-lock, content-update | setupContentFixture invokes write-profile without required --composition-maps and receives USAGE, at helpers/content-fixture.ts:74 | Same unchanged setup failure before the file's cases can run. |
| import | profile exit is 2, expectation is 0, at import.test.ts:114; its setup also omits --composition-maps | Same setup call and failure. |
| route-cli: launch writes launch.json on stubbed success | LIVENESS_HTTP_ERROR, stubbed fixture URL returns 404, at route-cli.test.ts:353 | Same named case, halt and HTTP result. |

Full kept output, read back using akrogon log:
- check recheck-red-head: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-recheck-red-head-1793113466425-3009968.log
- check recheck-red-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-recheck-red-base-1793113466574-3010096.log

These runs resolve the earlier missing causal evidence. The configured checks remain green. akrogon verify --known-red returned exit 0 and reused the current green receipt; that receipt does not certify the optional conversion-suite failures. Their baseline disposition is based on the explicit test-by-test comparison above.

Deliberate-break equivalence guard: in an isolated temporary worktree at reviewed head d135e678a, removed only importedNames' require-binding resolution from convert-fit.ts, then ran the corrected per-file command:
bun test --timeout=120000 ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts

The unchanged six tests all turned red, including current-kit fixture has zero findings, with unreadable kit astro config entry: buildOrigin. The unmodified head's isolated file run passes those six tests. Thus the corrected runner still detects the criterion-6 product regression; no test expectation was altered. The wrapper returned 0 only after asserting the test process returned 1.

- check recheck-equivalence-break: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-config-site-loading/config-helper-require/implementation/check-recheck-equivalence-break-1793113614767-3028920.log

Read this log back. The temporary worktree was removed by the exit trap and its absence was checked. Both the review checkout and the pre-existing base checkout remain clean. No stopped full-directory run is used as passing evidence.

### Current verification and documentation

- Confirmed current green leaf receipt 23ad8084-4df4-469e-ba6a-ecba5685c840 for d135e678a, cheap exit 0. Read implementation/check-cheap-1793113198217-2941188.log. No check inputs changed during review, so there was no need to repeat the configured suite.
- Read implementation/check-mpa-navigation-1793107202057-2452278.log, check-cf-workers-deploy-fix-1793107184808-2451687.log and check-sb-mpa-meta-1793107224403-2454615.log. The corresponding test/helper edits preceded those runs; committing their unchanged contents afterward does not stale the evidence.
- The affected production docs remain consistent with the loading behavior. A's test-only repair changes no documented production behavior, AREA.md or lesson entry.
- git diff --check passes. No operator action or external grant is open.
- No code or test was changed in the review checkout and no commit was made.

### Repair Test-Change trailers

The eight trailers below are in addition to the initial 85 already listed above. Each is justified by its cited source: A-F1/B-F1 requires the failing migration reproduction, and B-F2/criteria 1–3 require actual template loading and the supporting fixture dependencies/files. Existing assertions remain, and no old negative case or planned test is disabled.


f133e19d1dac6482b2d526a8b931ba5d385777c0

- Test-Change: .claude/skills/dev-build-astro/test/version-migration/helper-loading.test.mjs A-F1/B-F1: criterion 5 existing-site ESM helper imports with ordinary comments, indentation and omitted semicolons must migrate into accepted bindings.

d135e678a9de15846b48057b4367a0eb4286a624

- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js check.repair B-F2 — red phase materializes kit-config.mjs (byte copy of the static template), adds template green build, unmasked red/sentinel and old-form masked recording
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/package.json check.repair B-F2 — template deps (svelte, tailwind, sharp) so the template config resolves in the fixture
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/bun.lock check.repair B-F2 — regenerated for the added template deps
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/kit-config.mjs check.repair B-F2 — byte copy of the kit template config the build proof runs
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/page-map-writer.cjs check.repair B-F2 — kit helper the template config binds
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/.page-bindings.json check.repair B-F2 — empty bindings array the template's page-map hook reads
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts check.repair B-F2 — helper-loading block materialized from pattern-emdash-astro-config.mjs
