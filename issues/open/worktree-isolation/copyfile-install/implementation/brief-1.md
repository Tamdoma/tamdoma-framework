# Sub-brief 1 (rev A): bunfig + fixture-install helper + flag the two production install sites (plan U1)

## 1. Goal

Repo `bunfig.toml` records the copyfile backend (plan D1); create the shared fresh-root install helper every converted test will use (plan D2/D3), prove it with a selftest (plan D7), and flag `--backend=copyfile` at the two production install sites the converted callers reach (revised D4 — the committed `bunfig.toml` pin is dead config on bun 1.4.2).

## 2. Acceptance criteria

1. `bunfig.toml` contains `[install]` with `backend = "copyfile"` above the existing `[test]` table, preload line untouched. This line is inert on bun 1.4.2 (no such config key) — keep it verbatim per locked design 1a and do NOT claim it changes installs.
2. `rm -rf node_modules && bun install --frozen-lockfile --backend=copyfile` in the worktree root → `find node_modules -type f -links +1 | head -5` prints nothing except optionally `node_modules/bun/bin/{bun,bunx}.exe` (bun's own internal self-links, nlink>1 by design — exclude `node_modules/bun/` from the count). A flagless `bun install` on btrfs hardlinks — do not run it to "verify" anything.
3. `.claude/skills/_shared/libraries/fixture-install/index.mjs` exports `createFixtureRoot(sourceDir, { installs = ['.'] } = {})` returning `{ root, fixtureDir, dispose }` per section 4.
4. `bun test --isolate ./.claude/hooks/tests/fixture-install.test.ts` passes and its own temp roots are gone afterward.
5. `migrate-to-baseline.js` `installerFor` bun branch (~line 735) passes `['install', '--backend=copyfile']`; `write-profile.ts` `Bun.spawnSync` (~line 648) passes `["install", "--backend=copyfile"]`. No committed `bunfig.toml` is added anywhere under `test/` or `origin-*/` — that mechanism does nothing on bun 1.4.2.
6. `node .claude/skills/dev-build-astro/test/version-migration/run.js` exits 0 (its engine temp-copy installs now run copyfile via the `installerFor` flag).

## 3. Read-first list

- `bunfig.toml` (root).
- `.claude/skills/_shared/libraries/schema-plan/index.js` — plain-JS shared-library precedent.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` + `assertOutsideGitRepo` precedent.
- `.claude/hooks/tests/harness/temp-project-root.ts` — mkdtemp/dispose precedent.
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` — `installerFor` ~line 734, `installAndBuild` ~750.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` ~line 648.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `bunfig.toml` — add `[install]\nbackend = "copyfile"` above `[test]` (AC1).
- New `.claude/skills/_shared/libraries/fixture-install/index.mjs` — single export:

```js
export function createFixtureRoot(sourceDir, { installs = ['.'] } = {})
// returns { root, fixtureDir, dispose }
```

  - `root = fs.mkdtempSync(path.join(os.tmpdir(), path.basename(sourceDir) + '-'))`. Walk ancestors of `root` and throw if any `.git` exists.
  - `fixtureDir = path.join(root, path.basename(sourceDir))`; `fs.cpSync(sourceDir, fixtureDir, { recursive: true, filter })` dropping any relative-path segment in `{node_modules, .git, .astro, .wrangler, dist, test-results, playwright-report, .e2e-evidence}` or basename equal to `{dist-declared, .text-contrast-report.json, provenance.json}`.
  - Per `installs` dir `d`: write `bunfig.toml` at `path.join(fixtureDir, d)` containing exactly `[install]\nauto = "disable"\n`, then `spawnSync('bun', ['install', '--backend=copyfile', ...(fs.existsSync(path.join(dir,'bun.lock')) ? ['--frozen-lockfile'] : [])], { cwd: dir, encoding: 'utf8' })`. `bun.lockb` counts too.
  - Nonzero status: throw `Error` containing command argv, cwd, stderr tail (~2KB).
  - `dispose()`: `fs.rmSync(root, { recursive: true, force: true })`, idempotent.
- New `.claude/hooks/tests/fixture-install.test.ts` — `bun:test`. Tiny source dir under `os.tmpdir()` (`package.json` pinning `typescript@5.9.3` + sentinel file). Assert: `fixtureDir` exists outside repo; `bunfig.toml` written; sentinel copied; `node_modules/typescript/package.json` exists; a variant copying a real `bun.lock` (e.g. `.claude/hooks/tests/fixtures/csp-spine/site/bun.lock` contents) installs green via the frozen path; an unresolvable package name throws with command+cwd in the message; `dispose()` removes `root` and a second call does not throw. Clean all temp dirs the test itself makes.
- `migrate-to-baseline.js`: `{ cmd: 'bun', args: ['install'] }` → `args: ['install', '--backend=copyfile']` (both occurrences are one line — there is only the bun branch at ~735).
- `write-profile.ts`: `Bun.spawnSync([process.execPath, "install"], ...)` → `["install", "--backend=copyfile"]` (keep `process.execPath`).

This unit owns: `bunfig.toml`, `index.mjs`, `fixture-install.test.ts`, `migrate-to-baseline.js` (one arg), `write-profile.ts` (one arg). No fixture `bunfig.toml` files. Shared test resource: none. Prerequisite for: all later units.

## 5. Do-not, reasons and exceptions

- Do not convert any caller (`run.js`, spec, or hook test files) — later units own them.
- Do not add `--backend` to `run-upgrade.ts`, `admin-*`, `dev-cf-workers-deploy`, `run-batch-lane-trace`, or `run-excluded-worker-proof` — outside the 3a caller list; their paths are recorded as a leaf limitation. Exception: none.
- Do not add `.d.ts`, `package.json`, or README to the new library folder. Exception: a red typecheck/consumer that names them.
- Do not write `auto = "disable"` outside helper-created roots.
- Do not claim the root `bunfig.toml` line affects installs — it is verbatim design text, inert on bun 1.4.2; say so in the report.
- A conflicting requirement returns as a mismatch with evidence; the exception is a revised brief from A. Restating: exclusions hold unless A revises this brief.

## 6. Ordered steps

1. Write `index.mjs` + `fixture-install.test.ts` (AC3, AC4).
2. Edit root `bunfig.toml` (AC1); flagged reinstall + nlink count (AC2).
3. Flag `migrate-to-baseline.js` and `write-profile.ts` (AC5).
4. Run `node .claude/skills/dev-build-astro/test/version-migration/run.js` (AC6).
5. Changed-test command (section 7).
6. Deliberate-break proof (do not commit): point one `createFixtureRoot` call in the selftest at a fixed path inside the worktree so it installs in-tree, observe `find .claude -name node_modules` catching it, revert. Record in report.
7. One commit: `test(copyfile-install): fresh-root install helper and copyfile backend flags`.

Advisory size: ~5 files, under 45 turns.

## 7. Commands

```sh
export AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also `bun test --isolate ./.claude/hooks/tests/fixture-install.test.ts` and the version-migration run.js; paste results.

## 8. Done-when, evidence and report

AC1-6 green with pasted outputs; commit ID returned; deliberate-break observation recorded.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Trailer rule: `fixture-install.test.ts` is new (no trailer). `migrate-to-baseline.js` and `write-profile.ts` live under `scripts/` — not test-matched. No `Test-Change:` trailer expected; if you do modify an existing file under a `test`/`tests`/`fixture`/`e2e` segment or `*.test.*`/`*.spec.*`, add one per file.
