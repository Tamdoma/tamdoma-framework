# Sub-brief 3: Playwright e2e specs conversion (plan U3)

## 1. Goal

Convert `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` and `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` to run their fixture sites from a per-run fresh root via the shared helper (plan D5). `.claude/skills/dev-build-emdash/test/e2e.spec.ts` is expected to need zero changes — verify and record, only edit if the check shows otherwise.

## 2. Acceptance criteria

1. `bun run test:e2e:emdash-kit` passes end to end.
2. `bun run test:e2e:declared-surfaces` passes end to end.
3. After both runs: `find .claude/skills/dev-build-astro/test/{emdash-kit,declared-surfaces} -name node_modules` prints nothing and `git status --porcelain` on those dirs is empty.
4. The skip-if-node_modules install blocks in both specs are deleted; installs happen once per run inside the fresh root with `--backend=copyfile --frozen-lockfile` (both fixtures ship `bun.lock`).
5. `dev-build-emdash/test/e2e.spec.ts`: the previous unit flagged `write-profile.ts`'s install as `['install', '--backend=copyfile']` — the spec needs no edit; verify `write-profile.ts` contains the flag on your HEAD. Run `bun run test:e2e:emdash-conversion` to confirm green. If the flag is absent, return a mismatch.
6. `git status --porcelain` on `.claude/skills/dev-build-emdash/test/` is empty after that run.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` — `HERE`/`SITE` constants (~28-29), install block ~180-183, `.wrangler` rm, `installedNodeModules` cleanup ~249-252, `git status` cleanliness check on `ENTRY_IDS_PATH` ~245.
- `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` — `HERE`/`REPO_ROOT`/`MEASURE_SCRIPT` constants (~11-20), install block ~84-86, generated paths `DIST_DECLARED`/`DIST_DECOY`/`REPORT_PATH`/`TOKENS_SEEDED`.
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts` — `copyFixtureLocal` (~110-130), `runBun(FILL_LOCAL/WRITE_PROFILE)` (~164-180), `scratchParent` cleanup (~209).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` ~line 648 — the `bun install` inside the copied project.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — helper (landed by previous unit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Helper: `createFixtureRoot(sourceDir, { installs = ['.'] } = {}) → { root, fixtureDir, dispose }`. Copies the source dir minus generated artifacts (`node_modules`, `.git`, `.astro`, `.wrangler`, `dist`, `test-results`, `playwright-report`, `.e2e-evidence`, `dist-declared`, `.text-contrast-report.json`, `provenance.json`), writes `[install] auto="disable"` bunfig + `bun install --backend=copyfile` (+`--frozen-lockfile` when `bun.lock` copied) per installs dir, `dispose()` removes the root.

- `emdash-kit/e2e.spec.ts`: `const SOURCE = path.join(HERE, 'site')`; in `beforeAll` (replacing the install block): `fx = createFixtureRoot(SOURCE, { installs: ['.'] })`; rebind `SITE` to `fx.fixtureDir` (make `SITE` a `let`, or compute a `siteDir` variable — keep the diff small). All SITE-derived paths follow automatically. `git status` check on `ENTRY_IDS_PATH` keeps pointing at the committed tree (proves the committed fixture untouched). `afterAll`: `fx.dispose()`; delete `installedNodeModules` bookkeeping and the node_modules rm. Keep the committed-tree `.wrangler` rm as a leftover guard. Import: `import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs"` — verify depth (`e2e.spec.ts` is at `.claude/skills/dev-build-astro/test/emdash-kit/`; `_shared` at `.claude/skills/_shared/` → `../../../_shared/libraries/fixture-install/index.mjs`). Correct path is `../../../_shared/libraries/fixture-install/index.mjs` — count from the spec dir, not the import statement above; confirm by resolution.
- `declared-surfaces/e2e.spec.ts`: the fixture root IS the spec's own dir. `const SOURCE = path.dirname(fileURLToPath(import.meta.url))` (today's `HERE`); `fx = createFixtureRoot(SOURCE, { installs: ['.'] })` in `beforeAll`. Rebind the working dir: every `HERE`-derived generated path (`DIST_DECLARED`, `DIST_DECOY`, `TOKENS_SEEDED`, `REPORT_PATH`, `run()` cwd, `provenance.json` reads) resolves inside `fx.fixtureDir`. `REPO_ROOT`/`MEASURE_SCRIPT` stay derived from the committed `HERE` (verify-script paths must keep pointing into the repo). The committed dir holds `e2e.spec.ts`, `seed.ts`, `bun.lock`, `package.json`, `composition-maps/`, `src/` — the copy carries all of them; `e2e.spec.ts` in the copy is harmless. `test-results`/`.e2e-evidence` are Playwright `--output` targets outside the fixture or already excluded — verify during the run that nothing lands back in the committed dir (criterion 3).
- `dev-build-emdash/test/e2e.spec.ts`: expected zero edits (AC5 check only).

This unit owns: the two `e2e.spec.ts` files (plus `dev-build-emdash/test/e2e.spec.ts` only if the AC5 check forces it). Prerequisite: U1 (helper + `write-profile.ts` flag on HEAD). Shared test resource: none — each spec owns a disjoint fixture.

## 5. Do-not, reasons and exceptions

- Do not convert `run.js` fixtures or hook tests — other units own them.
- Do not weaken any assertion; the only changes are where the fixture lives and that the install always runs.
- Do not keep `existsSync(node_modules)` skip logic anywhere — criterion 4.
- Do not edit `write-profile.ts` or `migrate-to-baseline.js`; the committed `bunfig.toml` pins carry the backend. Exception: none.
- Playwright runs are minutes-scale each — run each spec once, wait on exit, paste the tail.
- A conflicting requirement returns as a mismatch with evidence; the exception is a revised brief from A. Restating: exclusions hold unless A revises this brief.

## 6. Ordered steps

1. Confirm helper + committed `bunfig.toml` files exist on HEAD; else return mismatch.
2. Convert `emdash-kit/e2e.spec.ts` (AC1, 3, 4).
3. Convert `declared-surfaces/e2e.spec.ts` (AC2, 3, 4).
4. Verify AC5 on `dev-build-emdash` (bunfig carried into `projectDir` copy; no spec edit).
5. Run `bun run test:e2e:emdash-kit`; paste tail.
6. Run `bun run test:e2e:declared-surfaces`; paste tail.
7. Run `bun run test:e2e:emdash-conversion`; paste tail.
8. Run the AC3/AC6 cleanliness commands; paste output.
9. Run the changed-test command (section 7); paste output.
10. Commit: `test(copyfile-install): e2e specs install fixtures into per-run fresh roots`, with `Test-Change:` trailers.

Advisory size: 2-3 files, under 40 turns (three multi-minute Playwright runs dominate).

## 7. Commands

```sh
export AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

AC1-6 green with pasted outputs; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailers (one per modified test file):
`Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts copyfile-install plan U3: fixture installs into per-run fresh root`
`Test-Change: .claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts copyfile-install plan U3: fixture installs into per-run fresh root`
(plus `dev-build-emdash/test/e2e.spec.ts` only if actually modified)
