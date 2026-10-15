# brief-1 — W1-U1 owner machinery (D1-D3, D7)

## 1. Goal

Ship the browser-owner library and wire the two real launch paths it owns, per
plan decisions D1 (env-tag + detached reaper), D2 (shared library + run-owner
propagation from the top-level runner), D3 (page-measure tags its Chromium
spawn) and D7 (reaper hygiene). Done-criteria proven here: brief 1-4 for the
page-measure path and the mechanism the other lanes reuse.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`
   — every case that exercises page-measure, the run owner, or helper internals
   passes; the playwright-lane and adoption cases may still be red (their units
   are wave 2) but must fail only on wave-2 surfaces.
2. `.claude/skills/_shared/libraries/browser-owner/index.mjs` exports
   `ensureRunOwner()`, `ensureBrowserOwner()`, `browserEnvTags(runtimeDir?)`,
   `launchOptionsEnv()`, `launchTestBrowser(chromium, options)`.
3. `.claude/skills/_shared/libraries/browser-owner/reaper.mjs` runs as
   `<node|bun> reaper.mjs <watchPid> <watchStarttime> <envName> <envValue>`,
   spawned `detached`+`unref` by both ensure helpers, one reaper per (envName,
   envValue) pair per process.
4. `page-measure.mjs` `launchIsolatedBrowser` calls `ensureBrowserOwner()` and
   `launchBrowser` adds `...browserEnvTags(runtimeDir)` to the Chromium spawn env.
5. `run-test-changed.ts` calls `ensureRunOwner()` inside `runCli` before its two
   lane `spawnSync` sites (:431/:440); no behavior change when nothing selects.
6. Reaper: 250 ms poll on `process.kill(pid,0)` plus `/proc/<pid>/stat` field 22
   starttime equality; on owner death it sweeps `/proc/*/environ` for
   `<envName>=<envValue>`, SIGKILLs every match except its own pid, sleeps
   500 ms, sweeps once more, then removes each killed process's
   `TAMDOMA_BROWSER_DIR` when set else its `--user-data-dir=` cmdline value,
   only when the path sits under `os.tmpdir()`.
7. `index.d.ts` ships beside `index.mjs`; `run-test-changed.ts` still
   typechecks (`tsc` clean for that file — see commands).

## 3. Read-first list

- `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` — the
  committed planned tests; read it first, it is the contract.
- `.claude/skills/_shared/libraries/page-measure.mjs` — launch :309-386,
  isolated :389-414, close :416-422.
- `.claude/workflow/scripts/run-test-changed.ts` — `runCli` :356+, spawns :431/:440.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy for env/process plumbing: `page-measure.mjs` `bc()`/`launchBrowser`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/_shared/libraries/browser-owner/index.mjs`,
`index.d.ts`, `reaper.mjs`; `.claude/skills/_shared/libraries/page-measure.mjs`;
`.claude/workflow/scripts/run-test-changed.ts`. Nothing else.

Env contract (exact names):
- `TAMDOMA_RUN_ID` — set on `process.env` by `ensureRunOwner()` only, inherited.
- `TAMDOMA_BROWSER_OWNER` — set on `process.env` by `ensureBrowserOwner()`,
  inherited by every child the owner later spawns.
- `TAMDOMA_BROWSER_RUN` — browser-spawn env only (from `TAMDOMA_RUN_ID`),
  never written to `process.env`.
- `TAMDOMA_BROWSER_DIR` — browser-spawn env only, the runtime dir the reaper
  removes after the kill.
- `TAMDOMA_BROWSER_HELPER` — absolute override path other lanes use to import
  this helper from fixture copies; index.mjs does not consume it.

Semantics:
- `ensureRunOwner()`: if `process.env.TAMDOMA_RUN_ID` unset, set it to
  `${process.pid}.${crypto.randomUUID()}`; then ensure a reaper watches
  `<pid from key>.<starttime>` under env `TAMDOMA_BROWSER_RUN`/key — when the key
  was inherited, only respawn a watcher if this process has not (module-level
  Set). No-op when the key is already set and already watched here.
- `ensureBrowserOwner()`: same shape on `TAMDOMA_BROWSER_OWNER`, always keyed
  to this process's own pid when unset, watcher env `TAMDOMA_BROWSER_OWNER`.
- `browserEnvTags(runtimeDir?)`: calls `ensureBrowserOwner()`; returns
  `{TAMDOMA_BROWSER_OWNER, TAMDOMA_BROWSER_RUN?, TAMDOMA_BROWSER_DIR?}` where
  RUN appears iff `TAMDOMA_RUN_ID` is set and DIR iff runtimeDir given.
- `launchOptionsEnv()`: same delta for Playwright `use.launchOptions.env`.
- `launchTestBrowser(chromium, options)`: `ensureBrowserOwner()` then
  `chromium.launch({...options, env: {...process.env, ...(options?.env ?? {}), ...browserEnvTags()}})`.
- Reaper argv: `<watchPid> <watchStarttime> <envName> <envValue>`; reads
  `/proc/<watchPid>/stat` field 22 at boot to pin liveness to the same boot
  instance (a recycled pid must not satisfy liveness).

`run-test-changed.ts` import path from `.claude/workflow/scripts/` is
`../../skills/_shared/libraries/browser-owner/index.mjs`. Keep `runCli`
import-safe: `ensureRunOwner()` may run on any `runCli` call; the module's CLI
guard stays as-is.

## 5. Do-not, reasons and exceptions

- Do not touch `browser-owner.test.ts` or any other test file — planned tests
  are A's; a planned test that is wrong or red once your code is correct is a
  mismatch returned with the failing output.
- Do not edit `closeBrowser`, the launch retry/error contract, or any
  review-variants scratch-output path — flaky-test-fixes owns them; your
  page-measure diff is env lines plus the ensure call only.
- Do not add `TAMDOMA_BROWSER_*` to `process.env` — only `TAMDOMA_RUN_ID` and
  `TAMDOMA_BROWSER_OWNER` live there; browser-only tags go in the child env or
  a lane's `spawn env`, never ambient, or the run reaper would kill live lanes.
- Do not kill the lane: the reaper matches `TAMDOMA_BROWSER_*` tags only and
  never walks the process tree; a lane that spawns no browser dies never.
- Do not use `pkill`/`pgrep`/pattern kills anywhere; stop only pids you spawned.
- Do not add dependencies; node/bun stdlib only (`node:fs`, `node:os`,
  `node:child_process`, `node:crypto`).
- Restated: scope violations return as a mismatch with evidence, exceptions
  only via a revised brief from A.

## 6. Ordered steps

1. Write `reaper.mjs` (D7) and `index.mjs` + `index.d.ts` (D2). ~3 files, ~14 turns.
2. Patch `page-measure.mjs`: `ensureBrowserOwner()` in `launchIsolatedBrowser`,
   `...browserEnvTags(runtimeDir)` on the spawn env in `launchBrowser`. ~4 turns.
3. Patch `run-test-changed.ts`: import + `ensureRunOwner()` inside `runCli`
   before the lane spawns. ~4 turns.
4. Run the targeted command in section 7; repair your code (never the test)
   until the owned cases pass; the playwright-lane and adoption cases may stay
   red only on wave-2 surfaces.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, before anything else)
- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`
- `bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts`
  (regression on the normal-close path)
- `cd .claude/workflow && tsc --noEmit --strict --target ES2022 --module ESNext
  --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun
  scripts/run-test-changed.ts` — or the repo's existing hooks:typecheck if
  shorter; paste the command you ran.

## 8. Done-when, evidence and report

All acceptance criteria in section 2 hold with pasted command output; every
page-measure and run-owner case in the planned test is green; known-red wave-2
cases are named explicitly; the commit is on this worktree's HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
