# Overlap list: shared-write check across the five lanes (C5)

Method: all 139 core leaf scripts expanded via `leafScriptNames`; all 153 invoked file/dir refs resolved (0 missing); every ref swept for `.temp/`, bare `'.temp'` joins, `.e2e-evidence`, `test-results`, `playwright-report`, `coverage/`, `.wrangler/`, `Bun.write`, literal `writeFile/mkdir/rm` targets, body `--output/--cwd/--out` flags and `>` redirects (zero in any reached body); every hit judged for fixed-vs-scratch, executed-vs-dead, and invoking lane; repo-wide `.temp` safety net for files outside the refs. Leaf head: `3d66c040b` (lane membership unchanged since `764de03fb`).

Verdict: **no fixed path is written by two lanes.** No suite fix needed.

## Heavy-lane fixed writes

- `test:render-satellite`: `.temp/variant-geometry/` (`variant-geometry.test.ts:331` trace); `.temp/render-sites-tests/<case>/` + `upgrade.json` (`run-render-sites.test.ts:24,75-77,285-286`, destructive rm+recreate); `.temp/frozen-tight-list/` (`render-frozen-tight-list.test.ts:26,129-133,184`, destructive + cleanup). Each root referenced by its owning file only, repo-wide.
- `test:variant-review`: `.temp/homepage-variant-process/rendered-variant-review/` + `self-test.log` + per-case `outDir` (`review-variants.mjs:47,381,427`). Only writer of that leaf path.
- `test:cf-workers-deploy`: none fixed (roots are `.temp/dev-cf-workers-deploy-tests/<name>-<pid>-<ts>/`, uniquified per run).
- `test:audit-satellite-network`: `.temp/test-audit-satellite-network/` (`run-fixtures.ts:62`, no `--integration` flag in core); `.claude/skills/_enum-inventory-synthetic/` (`run-fixtures.ts:225-231`, transient create+remove inside one case; single writer; invisible to `skills:scan`, whose `findSkillDirs` requires a `SKILL.md`).

## Rest-lane fixed writes (127 members + nested subs, sequential)

- `.temp/renderer-expectations/`, `.temp/renderer-old-pin/`, `.temp/renderer-removed-module/` (`record-expectations.ts:652-661`, destructive; `test:renderer-expectations`). The render lane imports only its pure aggregation helpers; `main` is `import.meta.main`-guarded.
- `.temp/homepage-variant-process/variant-code-carry/variant-parity-selftest/` (`verify-variant-parity.ts:272`; `test:variant-parity`). Distinct leaf from the variant-review root; shared grandparent sees `mkdir -p` only.
- `dev-build-astro/test/emdash-kit/`: `.e2e-evidence/` (`test:e2e:emdash-kit --output`), `site/node_modules/` (`bun install --cwd`), `site/.emdash/wrangler.local.jsonc` (`local-dev.ts:75-78` via `e2e.spec.ts` fixed `SITE`). No heavy references `emdash-kit/`.
- `dev-build-astro/test/lead-trigger/test-results/<phase>/` + `node_modules/` (`run.js:169-172,204`; `test:lead-trigger`).
- `dev-build-astro/test/mpa-navigation/test-results/` (playwright default output, `run.js:202` cwd-relative) + `node_modules/` (`test:mpa-navigation`).
- `.temp/admin-satellite-network-decommission/` (`run-fixtures.ts:21`).
- `.temp/offer-tracking-selftest/` (`verify-offer-tracking.ts:407`).
- `.temp/arch-define-entity/{tests,identity-tests}/` (destructive rm+mkdir).
- `.temp/arch-differentiate-satellite-anatomy/{empty-slug-pools,canonical-handoff,provider-mutants,missing-slug*,missing-group*,undrawn-group*,adversarial-joint*,uncovered-draw*}/` (destructive).
- `.temp/test-content-quality/<case>/` + generated manifests (`run-fixtures.ts:17-30`).
- `.temp/cast-satellite-status-report/` incl. `cwd-subdir/seo/…` (suite chdirs under its temp root).
- `.temp/cast-draft-changelog-fixtures/`, `.temp/cast-draft-changelog/<uuid>.md` (`run-fixtures.ts:15-16`, `humanizer-wrapper.ts:23`).
- `.temp/dev-cf-domain-purchase/` (`run-fixtures.ts:50`).
- `.temp/fixtures/lens-connector/deliverable`, `…/subroutines.log.md` (`verify-connector-fixtures.ts:55,514`).
- `.temp/token-contrast/`, `.temp/satellite-tokens/` (destructive selfTests; mains `import.meta.main`-guarded; render-lane imports are the pure `generateSatelliteTokens` / caller-pathed `stampTokensFile` only).
- `.temp/satellite-network-blueprint-hash/` (destructive).
- `.temp/fixture-network-phases/<name>/`, `.temp/fixture-network-runs/run-<n>/` (`test:satellite-fixture-network`).
- `.temp/batch-admission/`, `.temp/batch-sentinel/` (handoff JSONs; `inject-context` is stdout-only, verified by reading it).
- `.claude/hooks/tests/context-loading-coverage.md` (`scan-context-loading.ts:50,240`; deterministic rewrite of a tracked file, no diff after runs).
- `test-audit-backlink-portfolio/scripts/__pycache__/` (`.py` import side effect; the seven verifiers have zero write indicators).

## Cross-lane comparison

Every root above has writers in exactly one lane (per-root precise writer greps: `'.temp', '<root>'` / `.temp/<root>` forms). Shared `.temp/` parent and shared `.temp/homepage-variant-process/` grandparent see directory creation only, never a shared file. Closest pair (`rendered-variant-review` vs `variant-code-carry/…`) are distinct leaves under one grandparent. Heavy-imported shared modules write caller-supplied scratch roots only (`runInit`/`runPlan` mkdtemp nets, `reserveOffer` uniquified fixture roots, `siteSeed` pure).

## Examined and excluded (one-line reasons each)

- `mkdtemp`/`tmpdir()`/`<pid>-<ts>`/uuid/`randomUUID` leaves: unique per process or run (all cf/pages/setup deploy fixtures, csp-spine, selftest-aggregation, coverage runners, shutdown-proof, phase-close, lens/integrations temps).
- Fast lane (`hooks:selftest` etc., sequential before core): out of the five-lane comparison, including its fixed `.temp/fixtures/lens-connector/deliverable` mkdir+rm in `validate-handoff-fixtures.test.ts`.
- Never executed in verify: workflow proof/replay/trace runners (invoking scripts unreached, no swept invoker), `spine.ts` (script unreached), `test:emdash-launch` files (script unreached), `declined-import.test.ts` (single-file ref runs only its sibling), `--stdin` branch of `run-validator` (no core invoker passes it).
- Non-writes: `.temp/report.json` (path-resolution fixture strings), `.temp` name filters, `/.temp/outputs/` (virtual handoff path), `seo/…` deliverable strings (never materialized), `.temp-drip-dryrun.txt` rm (no creator; dry-run is the read path), `check-review-summary --self-test` and `verify-rendered-review.test.ts` (pure), `assertReviewConfig` (pure), backlink `.py` verifiers (read-only), `tsc --noEmit` leaves.
- False positives: `temperament`/`template*` substring matches (bulk class).
- Non-executed data: `.md` docs, fixture JSONs, `.gitignore` entries.
