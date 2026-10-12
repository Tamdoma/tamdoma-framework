# Return report — sub-brief 4 (plan U4)

Commit: 68330b97fe78abe3fab4f09bb0e09b88620a6e5f

## Changed files and reasons

All six drivers converted to `createFixtureRoot`; `here` resolves inside the per-run fresh root; repo-relative paths bound to `sourceDir`; every skip-if-node_modules / dangling-symlink unlink block deleted; installs now always run via the helper (`bun install --backend=copyfile`, frozen where a bun.lock was copied). Disposal via `process.on('exit', () => fx.dispose())` so the temp root is removed on success, on `process.exit(1)` gate-failure paths, and on uncaught errors.

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — installs ['.']; `skillDir`/`scriptsDir` from `sourceDir` (verify-*.js gates live in the skill). Install block deleted.
- `.claude/skills/dev-build-astro/test/hero-small-h1/run.js` — installs ['test/hero-small-h1','test/hero-small-h1/site']; see D1 deviation. `installDeps` deleted.
- `.claude/skills/dev-build-astro/test/action-activation/run.js` — installs ['.','site']; `installDeps` deleted.
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` — installs ['.','projects/distinct-ga4','projects/owned-none','projects/shared-gtm']; `generatorPath` from `sourceDir`; `installDeps` deleted.
- `.claude/skills/dev-build-astro/test/version-migration/run.js` — installs ['.']; `skillDir`/`engine` from `sourceDir`; `projectPath` from fresh root. No install block existed.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` — see D2 deviation. Install block deleted.

## Tests run

All run sequentially from worktree copyfile-install-u4, tails pasted:

- `bun run test:version-migration` → exit 0. bun.lock probe PASS; origin-astro5 PASS; origin-astro6 PASS; origin-missing-scripts PASS (PREFLIGHT_NO_BUILD_SCRIPT); origin-half-upgraded PASS (MIGRATION_ORIGIN_UNBUILDABLE); origin-unrecognized-config PASS (PREFLIGHT_UNRECOGNIZED_SHAPE); tail: `version-migration: ok`. Engine temp copies under /tmp prove installerFor ['install','--backend=copyfile'] (AC5).
- `bun run test:motion-probe` → exit 0. 4/4 Playwright tests pass; 4 blepsis probe records match observations; tail: `motion-probe: ok — probe records match playwright observations on 4 pages`.
- `bun run test:mpa-navigation` → exit 0. All 15 gates pass (composition-coverage … mockup-prefix); negative phases produced expected HEAD_TAG_MISMATCH, ANALYTICS_ID_PLACEHOLDER, no-analytics pass; tail: `mpa-navigation: ok`.
- `bun run test:lead-trigger` → exit 0. 3 projects + shared-gtm[defer_gtm] generated/built/spec'd green; tail: `lead-trigger: ok`.
- `bun run test:e2e:hero-small-h1` → exit 0. 3/3 tests pass; tail: `hero-small-h1: trace artifacts: …3 trace.zip` (after D1 fix; first attempt failed, evidence below).
- `bun run test:e2e:action-activation` → exit 0. 6/6 tests pass; tail: `action-activation: report …action-activation-report.json`.
- AC2: `find .claude/skills/dev-build-astro/test .claude/skills/test-audit-design-impeccable/test -name node_modules` → empty. `git status --porcelain` on those dirs → only the six `M run.js` (committed); post-commit worktree clean.
- Section 7: `flock … bun install --frozen-lockfile` ok; `bun run hooks:parity && bun run contracts:verify` → exit 0, `contracts: ok` (pre-existing warns in test-audit-backlink-portfolio contracts only).

## Deviations from brief (mismatch evidence)

D1 — `hero-small-h1/site/src/pages/small-h1.astro:2` imports `../../../../../../design-create-compositions/test/hero-check-fixtures/components/SectionHeroSmallH1.astro` (sibling skill, outside the copied dir). Brief recipe failed at first run: `[UNRESOLVED_IMPORT] Could not resolve '../../../../../../design-create-compositions/…' (exit 1)`. Fix: fresh root is the whole `dev-build-astro` skill so six `../` land inside `fx.root`; `fx.root/design-create-compositions` is a symlink to the repo skill. No fixture file edited.

D2 — `motion-probe`: `motion-probe.spec.ts:7` imports `../../kit/scripts/lib/motion-probe.mjs` and `serve.mjs` reads `../variant-review-fixtures/probe`; both are outside `motion-probe/`. Copying only `motion-probe/` breaks both (`../../kit` would resolve to `$TMPDIR/kit`). Fix: fresh root is the whole `test/` dir (fixture at `fx.root/test/motion-probe`, installs ['motion-probe']); `fx.root/kit` is a symlink to the repo kit (kit is outside test/ and imports `_shared/libraries`, so it is not copied). `fixtureDir` therefore resolves into the copy (identical bytes serve.mjs serves), `probeScript` stays repo-relative as specified.

D3 — helper import depth: brief said `../../../../_shared/libraries/fixture-install/index.mjs`; `_shared` sits under `.claude/skills/`, so all six files use `../../../_shared/…`.

D4 — disposal mechanism: brief suggested try/finally or flag flow; `process.on('exit', …)` was chosen in all six — it is the only construct covering the many `process.exit(1)` failure paths without rewrites, and dispose() is synchronous and idempotent. Helper already disposes the root if setup itself throws.

## Known limitations

- D1/D2 symlinks (`fx.root/kit`, `fx.root/design-create-compositions`) point back into the repo; if either target is deleted mid-run the fixture fails. rmSync never follows them (removes the link only).
- motion-probe's fixtureDir now reads the copy, not the committed dir — same bytes by construction, but strictly it tests the copied tree.
- `test:motion-probe` invokes run.js via `bun`, not node (package.json script, pre-existing).

## Unverified criteria

None — AC1–AC5 and section-7 commands all green with outputs pasted above.
