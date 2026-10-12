# Plan: copyfile-install

Scope: repo `bunfig.toml` `[install] backend = "copyfile"`; one shared fresh-root install helper; convert every test surface that installs packages to install into a per-run root under `os.tmpdir()` and delete it after.

## Decisions

- D1 — Repo `bunfig.toml` gains `[install] backend = "copyfile"` above the existing `[test]` table; preload line untouched. Covers root checkout and worktrees (design install-sharing 1a).
- D2 — Helper is `.claude/skills/_shared/libraries/fixture-install/index.mjs`, one CommonJS-free ES module in plain JS. Node-run `run.js` fixtures cannot import `.ts` (same boundary as `_shared/libraries/schema-plan/index.js`). Bun and Playwright consumers import the same file; no `.d.ts` (all callers are test files outside `tsconfig.hooks.json` scope).
- D3 — Helper API: `createFixtureRoot(sourceDir, { installs = ['.'] } = {}) → { root, fixtureDir, dispose }`.
  - `root = fs.mkdtempSync(path.join(os.tmpdir(), basename(sourceDir) + '-'))`; walk ancestors of `root` and throw if any `.git` exists (git-negative lesson, same guard as dev-build-emdash `copyFixture`).
  - `fixtureDir = path.join(root, path.basename(sourceDir))`; `cpSync` recursive, filter drops any relative-path segment in `{node_modules, .git, .astro, .wrangler, dist, test-results, playwright-report, .e2e-evidence}` or equal to `{dist-declared, .text-contrast-report.json, provenance.json}`.
  - For each dir in `installs` (relative to `fixtureDir`): write `bunfig.toml` containing `[install]\nauto = "disable"` before installing, then `spawnSync('bun', ['install', '--backend=copyfile', ...(bun.lock present ? ['--frozen-lockfile'] : [])], { cwd })`. `bun.lockb` counts as a lockfile if ever present.
  - Nonzero install: throw `Error` naming command, cwd, and stderr tail (design interface rule). Dispose: `rmSync(root, recursive, force)`; idempotent.
- D4 — Committed `bunfig.toml` pins cover installs the helper cannot reach: `bun install` spawned by production code inside an already-temporary copy. Two sites:
  - `.claude/skills/dev-build-emdash/test/fixture/bunfig.toml` and `fixture-simple-banner/bunfig.toml`: `write-profile.ts:648` runs `bun install` inside the copied project (e2e.spec.ts and simple-banner.test.ts both reach it via `copyFixture`). Contents: `[install]\nbackend = "copyfile"` only — no `auto` key, these run real dev servers.
  - `.claude/skills/dev-build-astro/test/version-migration/origin-{astro5,astro6,half-upgraded,missing-scripts,unrecognized-config}/bunfig.toml`: engine `installerFor` (migrate-to-baseline.js:734) picks `bun install` because every origin ships `bun.lock`; the engine's `copyTree` carries the bunfig into its own mkdtemp copy. Same contents: `[install]\nbackend = "copyfile"`.
  - Before adding each file, grep sibling structure tests (`fixture-structure.test.ts`, `run-meta.test.mjs`, mpa gate list) for fixture inventories that would reject a new committed file.
- D5 — Rebind pattern for every converted caller: `const sourceDir = <previous fixture dir>`; `const fx = createFixtureRoot(sourceDir, { installs });` then point the fixture constant at `fx.fixtureDir`. Paths that must keep resolving inside the repo (verifier scripts, skill scripts, recordings read for comparison) stay derived from `sourceDir`, not `fx`.
  - `csp-spine.test.ts`: `SOURCE = path.join(ROOT,'hooks/tests/fixtures/csp-spine')`; `fx` installs `['site']`; `FIXTURES = fx.fixtureDir` so `SITE`, `INPUTS`, `STAGE1`, `STAGE8_CAPTURE` all land in the copy (stage-8 writes its live capture into the copy and compares it there — never dirties git). `afterAll` becomes `fx.dispose()`; `ensureFixtureSiteInstalled` and the SITE_GENERATED cleanup for node_modules are removed.
  - `live-worker-proof.ts`: identical rebind (`FIXTURES = fx.fixtureDir`, installs `['site']`); `SCRATCH`/`EVIDENCE` under `ROOT/.temp` stay (preserved proof artifacts, not node_modules). `cleanSite()`'s `node_modules` rm becomes redundant — keep SITE_GENERATED removal or replace with `fx.dispose()` in the `finally`.
  - `emdash-kit/e2e.spec.ts`: `SOURCE = path.join(HERE,'site')`; installs `['.']` (bun.lock → frozen); all SITE-derived paths rebind to `fx.fixtureDir`. `git status` cleanliness assertion stays keyed on the committed `ENTRY_IDS_PATH`. Keep the committed-tree `.wrangler` rm as a leftover guard; the copy never contains one.
  - `declared-surfaces/e2e.spec.ts`: `SOURCE = HERE` (fixture root is the test dir); installs `['.']` (bun.lock → frozen); `REPO_ROOT` stays `path.resolve(HERE,'../../../../..')` for `MEASURE_SCRIPT`; every `HERE`-derived generated path (`DIST_DECLARED`, `DIST_DECOY`, `REPORT_PATH`, `TOKENS_SEEDED`, `run()` cwd) rebinds to `fx.fixtureDir`. Exclude `e2e.spec.ts` itself from the copy is unnecessary (harmless). `test-results`/`.e2e-evidence` stay on the committed path (Playwright `--output` flag, not fixture content) — verify during implementation and exclude if Playwright defaults land inside `fixtureDir`.
  - `run.js` fixtures: `const sourceDir = path.dirname(fileURLToPath(import.meta.url)); const fx = createFixtureRoot(sourceDir, { installs }); const here = path.join(fx.root, path.basename(sourceDir));` Any path derived as `path.resolve(here, '..', ...)` to reach skill scripts must be re-derived from `sourceDir`: `mpa-navigation` `skillDir`/`scriptsDir`, `lead-trigger` `generatorPath`, `version-migration` `skillDir`/`engine`, `motion-probe` `probeScript` (`kit/scripts/lib/motion-probe.mjs`) and `fixtureDir` (`variant-review-fixtures/probe`, outside the copied dir). `main()` wraps its body so `fx.dispose()` runs on pass and fail (process.exit paths included — replace early `process.exit(1)` after failed install with the existing `fail()`/`failed` flow so disposal always runs).
  - Install lists: `hero-small-h1` and `action-activation` `['.', 'site']` (root package.json has `@playwright/test` with no lock → plain; `site/` has bun.lock → frozen — Playwright resolves only inside the fresh root since tmpdir has no parent node_modules). `lead-trigger` `['.', 'projects/distinct-ga4', 'projects/owned-none', 'projects/shared-gtm']` (all locked). `mpa-navigation` `['.']` (locked). `motion-probe` `['.']` (locked). `version-migration` `['.']` (dep-less stub package.json, no lock → plain; the real package installs are the engine's, covered by D4).
- D6 — The "skip if node_modules exists" pattern and dangling-symlink unlink blocks are deleted everywhere converted. No converted fixture keeps `node_modules` between runs because nothing installs in-tree; the committed `find -name node_modules` check is a verification step, not new code.
- D7 — Helper selftest `.claude/hooks/tests/fixture-install.test.ts` (picked up by `bun run hooks:selftest`): creates a tiny source dir in tmpdir (`package.json` pinning `typescript@5.9.3` plus a sentinel file), calls `createFixtureRoot`, asserts `fixtureDir` outside the repo, `bunfig.toml` written, sentinel copied, `node_modules/typescript` present, then `dispose()` removes `root`. Warm bun cache keeps this seconds-scale (P5/P7 evidence). Deliberate-break proof per standing design: once during implementation, point a throwaway call at a fixed in-repo dir and show the repo `node_modules` absence check fails; do not commit that variant.

## Brief vs design note

Brief parenthetical says hero-small-h1, action-activation and version-migration "have none" (no bun.lock). Live: `site/bun.lock` exists in the first two and every `origin-*` has one. Per the design rule (frozen only when a bun.lock was copied into that install dir) this resolves mechanically: the brief was describing the fixture *root* lockfile. Recorded for review; planning continues per design.

## Read-first

- `bunfig.toml` (root)
- `.claude/skills/_shared/libraries/schema-plan/index.js` — plain-JS shared-library precedent
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` + `assertOutsideGitRepo` precedent
- `.claude/hooks/tests/harness/temp-project-root.ts` — mkdtemp/dispose precedent
- `.claude/hooks/tests/csp-spine.test.ts` (SITE/INPUTS/STAGE constants, ensureFixtureSiteInstalled, afterAll)
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`
- `.claude/skills/dev-build-astro/test/{emdash-kit,declared-surfaces}/e2e.spec.ts`
- `.claude/skills/dev-build-astro/test/{mpa-navigation,hero-small-h1,action-activation,lead-trigger,version-migration}/run.js`
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (`installerFor`, `copyTree`, `COPY_IGNORE`)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (`Bun.spawnSync([process.execPath,'install'])` ~:648)
- `issues/chart/worktree-isolation/forks/proofs.md` (P5/P7 timing + link-count evidence)

## Needed interfaces

- `createFixtureRoot(sourceDir, opts?) → { root, fixtureDir, dispose }` (D3) — the only install entry for tests.
- Committed fixture `bunfig.toml` (`[install] backend = "copyfile"`) read by `bun install` inside engine/write-profile temp copies (D4).

## Checklist

### Wave 1

- U1 — bunfig + helper + committed fixture bunfigs
  - Owns: `bunfig.toml`; `.claude/skills/_shared/libraries/fixture-install/index.mjs` (new); `.claude/hooks/tests/fixture-install.test.ts` (new); `.claude/skills/dev-build-emdash/test/{fixture,fixture-simple-banner}/bunfig.toml` (new); `.claude/skills/dev-build-astro/test/version-migration/origin-{astro5,astro6,half-upgraded,missing-scripts,unrecognized-config}/bunfig.toml` (new).
  - Prereq: none.
  - Verify: helper selftest green; `bun install --frozen-lockfile` in worktree → `find node_modules -type f -links +1` empty.

### Wave 2 (all need U1; disjoint paths, no shared test resource)

- U2 — csp-spine pair
  - Owns: `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`.
  - Verify: `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` green; no `node_modules` under `fixtures/csp-spine` after.

- U3 — Playwright e2e specs
  - Owns: `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts`, `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts`; `.claude/skills/dev-build-emdash/test/e2e.spec.ts` only if a non-bunfig edit proves necessary (its fresh root already exists — expected change is zero lines).
  - Verify: `bun run test:e2e:emdash-kit`, `bun run test:e2e:declared-surfaces`, `bun run test:e2e:emdash-conversion` each green from a fresh root; committed trees clean (`git status` empty for those dirs).

- U4 — run.js fixtures
  - Owns: `.claude/skills/dev-build-astro/test/{mpa-navigation,hero-small-h1,action-activation,lead-trigger,version-migration}/run.js`, `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`.
  - Verify: `bun run test:mpa-navigation`, `test:lead-trigger`, `test:version-migration`, `test:e2e:hero-small-h1`, `test:e2e:action-activation`, `test:motion-probe` each green; no `node_modules` left in any fixture dir.

## Doc checklist

- `.claude/skills/AREA.md` — update one line if it enumerates `_shared/libraries` members.
- `.claude/hooks/AREA.md` — update if it lists test-harness surface.
- `.claude/guides/testing.md` — update if it documents fixture-install conventions; grep for `node_modules`/`bun install` teaching the skip-if-exists pattern.
- `docs/reference-index.md` — no change expected; confirm libraries line still accurate.

## Done-criterion proof map

1. Link count 1 on a default install — `rm -rf node_modules && bun install --frozen-lockfile && find node_modules -type f -links +1 | head -5` → empty output. Catches: bunfig missing/misplaced or backend typo (hardlink install yields nlink>1). Size: minutes. Rerun: any `bunfig.toml` edit.
2. Fresh root per run, absent after — helper selftest assertions + per-fixture green runs; plus `find .claude issues -name node_modules -not -path '*/issues/worktrees/*/node_modules'` empty after each run (root-level `node_modules` for the repo itself stays). Catches: leaked temp roots and in-tree installs. Size: seconds for the find; each fixture run is seconds-to-minutes (Playwright e2e minutes; live-worker-proof is manual/live and not a check). Rerun: helper or caller edit.
3. No skip-if-exists, no committed node_modules — `grep -rn 'existsSync.*node_modules\|lstatSync.*node_modules' .claude` → no hits in converted files; `git status --porcelain` clean for fixture dirs after runs. Catches: surviving skip blocks and residue. Size: seconds. Rerun: caller edit.
4. Added time measured vs warm baseline — record install-phase wall time per converted fixture in the implementation report; csp-spine baseline 64–66 ms (A). A fixture whose fresh-install path is materially slower than baseline is reported to the operator with the 3b lockfile-fingerprint fallback for that fixture only. Size: minutes. Rerun: helper change.

## Verification

- Leaf's own tests: `bun run hooks:selftest` (covers `fixture-install.test.ts` and `csp-spine.test.ts`), `bun run hooks:parity`, `bun run contracts:verify`.
- Fixture commands listed per unit above; run each once against the converted code.
- Merge gate (`bun run framework:verify` via `merge_checks.verify`) runs at merge and covers the e2e suites wholesale; the leaf does not add it as a separate proof beyond the per-fixture runs above.
- Restart boundaries: each unit's fixture commands are independently rerunnable; a failed Playwright spec reruns alone (`--output` path unchanged).

## Implementation notes

- 2026-10-10, mismatch against locked design 1a and done-criterion 1 wording: bun 1.4.2 ignores `[install] backend` in `bunfig.toml` — reproduced on this box (home btrfs): `bunfig backend="copyfile"` + `bun install` → 132 hardlinked files; `backend="bogus-nonsense"` installs identically with no parse error; `--backend=copyfile` flag → 0 hardlinks. The binary's parsed `[install]` key list has no `backend`; there is no env equivalent. Consequences and resolution:
  - D1 keeps the `bunfig.toml` line verbatim (locked text; harmless, documented inert on 1.4.2).
  - Criterion 1's "run with no backend flag" phrasing is unsatisfiable on bun 1.4.2; the criterion is proven by `bun install --frozen-lockfile --backend=copyfile` in the worktree → `find node_modules -type f -links +1` empty. Making flagless installs copyfile repo-wide requires the flag in `issues/config.yaml` `setup`/`checks`, which the design reserves to operator step S1 — recorded as an operator-facing limitation in the report.
  - D4's committed `bunfig.toml` pins are dead config and are replaced by flagging the two production install sites the converted callers reach: `migrate-to-baseline.js` `installerFor` bun branch gains `--backend=copyfile` (engine installs run inside its own temp copy), and `write-profile.ts` `Bun.spawnSync` gains `--backend=copyfile`. No test asserts the install argv. `run-upgrade.ts:816` (`["bun", "install"]` via `spawnOrThrow`) and other production/proof install sites (`admin-*`, `dev-cf-workers-deploy`, `run-batch-lane-trace`, `run-excluded-worker-proof`) are outside the 3a caller list — recorded as limitation, not converted.
- The helper's `--backend=copyfile` flag (D2/D3) is unchanged and is the mechanism that works.

## Open limitation

The engine's `bun install` inside `migrate-to-baseline.js`'s temp copy is converted only through the committed origin `bunfig.toml` (D4); the engine itself keeps `['install']` args unchanged. If an origin ever drops `bun.lock`, `installerFor` switches to npm and the pin becomes inert for that origin — acceptable, since the npm path is already confined to the engine's temp dir.
