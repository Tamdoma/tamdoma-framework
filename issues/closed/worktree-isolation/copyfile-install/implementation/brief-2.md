# Sub-brief 2: csp-spine pair conversion (plan U2)

## 1. Goal

Convert `.claude/hooks/tests/csp-spine.test.ts` and `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` to install their fixture site into a per-run fresh root via the shared helper (plan D5), never into the committed fixture tree.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` passes.
2. After the run, `find .claude/hooks/tests/fixtures/csp-spine -name node_modules` prints nothing and `git status --porcelain .claude/hooks/tests/fixtures/csp-spine` is empty (nothing written into the committed fixture, including `recordings/stage-8/capture.json` — the test writes its live capture into the copy and compares there).
3. `ensureFixtureSiteInstalled` and the skip-if-node_modules/dangling-symlink logic are gone; the site is installed once per run into the fresh root with `--backend=copyfile --frozen-lockfile` (the site dir ships `bun.lock`).
4. `live-worker-proof.ts` resolves `SITE`, `INPUTS`, `STAGE8_CAPTURE` inside its own fresh root the same way; `SCRATCH`/`EVIDENCE` stay at `ROOT/.temp/csp-live-proof` (preserved proof artifacts). Its `bun install` at ~line 130 uses `--backend=copyfile --frozen-lockfile` on the fresh root's site dir. It is a manual/live proof: verify it compiles (`bun build --no-bundle` is not needed — `tsc`-adjacent sanity via `bun --bun` import check is enough: `bun -e 'import("./.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts")' --help`-style dry verification is NOT required; a syntax check via `bun build .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --target=bun --outdir=$(mktemp -d)` suffices).

## 3. Read-first list

- `.claude/hooks/tests/csp-spine.test.ts` — full file; note `FIXTURES`/`SITE`/`INPUTS`/`STAGE1`/`STAGE8_CAPTURE` constants (~lines 55-100), `ensureFixtureSiteInstalled` (~255-265), `afterAll` cleanup and `SITE_GENERATED` (~106-121).
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` — constants ~lines 30-55, `cleanSite()`, install at ~130.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — the helper landed by the previous unit. Import it; do not reimplement it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Helper signature (already landed): `createFixtureRoot(sourceDir, { installs = ['.'] } = {}) → { root, fixtureDir, dispose }`. It copies `sourceDir` into a mkdtemp root (excluding `node_modules`, `.git`, `.astro`, `.wrangler`, `dist`, `test-results`, `playwright-report`, `.e2e-evidence`, `dist-declared`, `.text-contrast-report.json`, `provenance.json`), writes `[install] auto = "disable"` bunfig + runs `bun install --backend=copyfile` (+`--frozen-lockfile` when a `bun.lock` was copied) in each `installs` dir, and `dispose()` removes the root idempotently.

- `csp-spine.test.ts`: `SOURCE = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'csp-spine')`; create `const fx = createFixtureRoot(SOURCE, { installs: ['site'] })` in `beforeAll` (or module scope guarded so every test path shares it); `FIXTURES = fx.fixtureDir`. `SITE`, `INPUTS`, `STAGE1`, `STAGE8_CAPTURE` continue deriving from `FIXTURES` unchanged — they now land in the copy. `afterAll` calls `fx.dispose()`; `ensureFixtureSiteInstalled` is deleted; `SITE_GENERATED` rm loop may stay or go (harmless either way — prefer deleting the now-dead code). The helper is imported as `import { createFixtureRoot } from '../../../skills/_shared/libraries/fixture-install/index.mjs'` — verify the relative depth (the test sits at `.claude/hooks/tests/csp-spine.test.ts`; `_shared` sits at `.claude/skills/_shared/`).
- `live-worker-proof.ts`: same rebind — `const SOURCE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'csp-spine'); const fx = createFixtureRoot(SOURCE, { installs: ['site'] }); FIXTURES = fx.fixtureDir`. `cleanSite()`'s `node_modules` line becomes dead — replace cleanup with `fx.dispose()` in the existing `finally`. The explicit `bun install --frozen-lockfile` at ~line 130 is deleted (the helper installs). Import path from `fixtures/csp-spine/scripts/` up to `_shared` is `../../../../../skills/_shared/libraries/fixture-install/index.mjs`.

This unit owns exactly those two files. Prerequisite: U1 helper commit (present on your worktree HEAD — verify `index.mjs` exists before starting; if absent, return a mismatch).

## 5. Do-not, reasons and exceptions

- Do not touch `migrate-to-baseline.js`, other fixtures, or the helper file itself — owned elsewhere. Exception: none.
- Do not change what the test asserts about CSP output, only where the fixture lives.
- Do not remove `STAGE8_CAPTURE` comparison or write the capture back to the committed tree — criterion 2 requires the committed tree stay byte-clean.
- Do not run `live-worker-proof.ts` live (it deploys a real Cloudflare worker and needs credentials you do not have); the syntax/build check in AC4 is the whole proof for it.
- A conflicting requirement returns as a mismatch with evidence; the exception is a revised brief from A. Restating: these exclusions hold unless A revises this brief.

## 6. Ordered steps

1. Confirm `.claude/skills/_shared/libraries/fixture-install/index.mjs` exists in your worktree (U1 landed). If not, return mismatch immediately.
2. Convert `csp-spine.test.ts` (AC1-3).
3. Convert `live-worker-proof.ts` (AC4).
4. Run `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts`; paste output.
5. Run the find/git-status commands (AC2); paste output.
6. Run `bun build .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --target=bun --outdir="$(mktemp -d)"`; paste output.
7. Run the changed-test command (section 7); paste output.
8. Commit: `test(copyfile-install): csp-spine installs into a per-run fresh root`, with `Test-Change:` trailers for both modified test files.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```sh
export AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

AC1-4 green with pasted outputs; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailer: both modified files match the test-file rule; end the commit message with:
`Test-Change: .claude/hooks/tests/csp-spine.test.ts copyfile-install plan U2: fixture installs into per-run fresh root`
`Test-Change: .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts copyfile-install plan U2: fixture installs into per-run fresh root`
