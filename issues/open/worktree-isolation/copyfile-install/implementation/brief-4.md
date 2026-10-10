# Sub-brief 4: run.js fixture drivers conversion (plan U4)

## 1. Goal

Convert the six Node-executed fixture drivers to run their fixture from a per-run fresh root via the shared helper (plan D5): `mpa-navigation`, `hero-small-h1`, `action-activation`, `lead-trigger`, `version-migration` under `.claude/skills/dev-build-astro/test/`, and `motion-probe` under `.claude/skills/test-audit-design-impeccable/test/`.

## 2. Acceptance criteria

1. Each command exits 0: `bun run test:mpa-navigation`, `bun run test:lead-trigger`, `bun run test:version-migration`, `bun run test:e2e:hero-small-h1`, `bun run test:e2e:action-activation`, `bun run test:motion-probe`.
2. After all runs: `find .claude/skills/dev-build-astro/test .claude/skills/test-audit-design-impeccable/test -name node_modules` prints nothing and `git status --porcelain` on those dirs is empty.
3. Every skip-if-node_modules / dangling-symlink unlink block in the six files is deleted; the fresh root is disposed on success AND on failure (a failed gate still removes the temp root — `process.exit(1)` paths must not skip disposal; use try/finally or the existing `fail()`/flag flow).
4. Paths that must keep resolving inside the repo still do: `mpa-navigation` `skillDir`/`scriptsDir` (verify-*.js gates live in the skill), `lead-trigger` `generatorPath` (`scripts/generate-status-pages.mjs`), `version-migration` `skillDir`/`engine` (`scripts/migrate-to-baseline.js`), `motion-probe` `probeScript` (`kit/scripts/lib/motion-probe.mjs`) and `fixtureDir` (`test/variant-review-fixtures/probe`, a sibling of the copied dir).
5. `version-migration`: the previous unit flagged `migrate-to-baseline.js` `installerFor` as `['install', '--backend=copyfile']`; the run's green output is the proof.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — `here`/`skillDir`/`scriptsDir` (~9-10), install block ~141-153, negative-phase temp copies ~250-300 (symlink `here/node_modules` — keep: `here` becomes the fresh root, so the symlink points inside it).
- `.claude/skills/dev-build-astro/test/hero-small-h1/run.js` and `action-activation/run.js` — `siteDir = path.join(here,'site')`, `installDeps` ~32-44. Root `package.json` has `@playwright/test` (no lock); `site/package.json` has `bun.lock`.
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` — `generatorPath` (~8), `installDeps(dir, name)` ~92-104, PROJECTS `projects/{distinct-ga4,owned-none,shared-gtm}` each with `bun.lock`.
- `.claude/skills/dev-build-astro/test/version-migration/run.js` — `skillDir`/`engine` (~11-12), `projectPath = path.join(here, fixture.name)` (~166); no install of its own.
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` — `fixtureDir`/`probeScript` (~11-12), `SCRATCH` (~15, already tmpdir — keep), install ~49-59.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — helper (landed by previous unit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Helper: `createFixtureRoot(sourceDir, { installs = ['.'] } = {}) → { root, fixtureDir, dispose }`. Copies minus generated artifacts (`node_modules`, `.git`, `.astro`, `.wrangler`, `dist`, `test-results`, `playwright-report`, `.e2e-evidence`, `dist-declared`, `.text-contrast-report.json`, `provenance.json`), writes `[install] auto="disable"` bunfig + `bun install --backend=copyfile` (+`--frozen-lockfile` when `bun.lock` copied) per installs dir, `dispose()` idempotent.

Per file (`sourceDir` = committed dir containing `run.js`; import `createFixtureRoot` from `../../../../_shared/libraries/fixture-install/index.mjs` — dev-build-astro test dirs are `test/<name>/run.js` so `sourceDir`'s parents are `test/`, `dev-build-astro/`, `skills/`, `.claude/` … verify the exact depth per file; motion-probe lives under `test-audit-design-impeccable/test/motion-probe/` so same `../../../../_shared/` depth):

- Common pattern: `const sourceDir = path.dirname(fileURLToPath(import.meta.url)); const fx = createFixtureRoot(sourceDir, { installs }); const here = path.join(fx.root, path.basename(sourceDir));` then `main()` wrapped so `fx.dispose()` runs on every exit path (convert early `process.exit(1)` after install failure into the existing flag/`fail()` flow, or wrap `main` in try/finally — choose the smaller diff per file).
- `mpa-navigation`: `installs: ['.']` (bun.lock → frozen). `skillDir = path.resolve(sourceDir, '..', '..')` — must stay repo-relative (verify-* gates and e2e specs live there). Wait: `e2e/` specs ship INSIDE the fixture dir — they copy fine; only `scripts/` (sibling of `test/`) needs `sourceDir`. Recompute: `skillDir`/`scriptsDir` from `sourceDir`, everything else from `here`.
- `hero-small-h1`, `action-activation`: `installs: ['.', 'site']` — root package.json (playwright dep, no lock → plain install) AND `site/` (bun.lock → frozen). No repo-relative paths besides the copy.
- `lead-trigger`: `installs: ['.', 'projects/distinct-ga4', 'projects/owned-none', 'projects/shared-gtm']` (all locked). `generatorPath` from `sourceDir`. Delete `installDeps` entirely.
- `version-migration`: `installs: ['.']` (stub package.json, no lock → trivial plain install; the real installs are the engine's inside its own temp copy). `skillDir`/`engine` from `sourceDir`; `projectPath`/`here` from the fresh root.
- `motion-probe`: `installs: ['.']` (bun.lock → frozen). `fixtureDir` = `path.resolve(sourceDir, '..', 'variant-review-fixtures', 'probe')` and `probeScript` = `path.resolve(sourceDir, '..', '..', 'kit', 'scripts', 'lib', 'motion-probe.mjs')` — both repo-relative (sibling fixture dir is NOT in the copy). `SCRATCH` unchanged.

This unit owns exactly those six `run.js` files. Prerequisite: U1 helper + `installerFor` flag on HEAD (verify `index.mjs` exists and `grep -n 'backend=copyfile' .claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` hits; else return mismatch).

## 5. Do-not, reasons and exceptions

- Do not touch the Playwright specs, hook tests, `migrate-to-baseline.js`, or the helper — other units/files own them.
- Do not change gate arguments, assertions, or `run(...)` invocations — only where the fixture root resolves and that installs always run.
- Do not delete each fixture's `.gitignore` `node_modules/` line; harmless.
- `version-migration` run.js must NOT pass a fresh root to the engine via extra flags; the engine already makes its own temp copy — `run.js` only changes where `here` resolves.
- Do not swallow install failure: the helper throws with command/cwd/stderr — let it propagate or funnel through `fail()`; never print-and-continue.
- A conflicting requirement returns as a mismatch with evidence; the exception is a revised brief from A. Restating: exclusions hold unless A revises this brief.

## 6. Ordered steps

1. Verify helper + `installerFor` flag exist on HEAD; else mismatch.
2. Convert the six files (smallest-diff rebind per section 4).
3. Run each command in AC1 sequentially; paste each tail (exit status first).
4. Run AC2 cleanliness commands; paste output.
5. Run the changed-test command (section 7); paste output.
6. Commit: `test(copyfile-install): run.js fixtures install into per-run fresh roots`, with `Test-Change:` trailers for all six files.

Advisory size: 6 files, under 55 turns (six multi-minute runs dominate; some invoke Playwright).

## 7. Commands

```sh
export AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

AC1-5 green with pasted outputs; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailers (one per modified file):
`Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/dev-build-astro/test/hero-small-h1/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/dev-build-astro/test/version-migration/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js copyfile-install plan U4: fixture installs into per-run fresh root`
