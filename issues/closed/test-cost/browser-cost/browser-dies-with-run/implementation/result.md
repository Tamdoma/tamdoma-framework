# browser-dies-with-run — implementation result

Slot A, phase `implement`, completed 2026-10-14.

## Commits on `browser-dies-with-run` (rebased on `e4a0ce854`)

| Commit | Content |
|---|---|
| `4a0ecf5ab` | W1-U1: `browser-owner/{index.mjs,index.d.mts,reaper.mjs}`, page-measure tagging, `ensureRunOwner()` in run-test-changed.ts |
| `adebbdad5` | fix: re-key inherited `TAMDOMA_BROWSER_OWNER` to the real launcher |
| `dcf21b862` | test: resolve lanes against repo playwright; wait-for-drain on normal close |
| `84f75d3ff` | test: lane respawn hardening, lane selfPid cleanup, reaper dir sweeps |
| `8ff8fe83f` | W2-U1: 10 playwright configs tagged, `test:browser-owner` leaf wired into cheap suite + ownership |
| `d8f5955ee` | fix: CJS configs spawn reaper directly on runner pid; env tags via `process.env` + spread |
| `336876a21` | W2-U2: all 15 direct `chromium.launch` sites through `launchTestBrowser` (incl. CJS `require`) |
| `ab12766bb` | test: playwright lane mirrors product CJS config pattern |
| `4ac0be47a` | fix: regenerated test-changed-paths.json; `test:offer-tracking` marked always |

## Verification

- `bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` → **6/6 pass** (all five done-criteria + adoption scan).
- `bun run framework:verify:cheap` → **exit 0** (includes `test:browser-owner` at 6.91s).
- `bun run skills:typecheck` → 0 errors; `bunx biome lint` on touched files → no lint errors.
- `bun run test:changed-reads` → ok after path-map regen.

## Mechanism shipped (final)

- `ensureRunOwner()` on `process.env.TAMDOMA_RUN_ID` + a detached `reaper.mjs` watching the run tag; called once by run-test-changed.ts.
- `ensureBrowserOwner()` mints `TAMDOMA_BROWSER_OWNER=<pid>.<uuid>` on `process.env`, spawns a reaper watching that key; re-keys when the inherited key names a different pid.
- `launchTestBrowser(chromium, options)` merges `launchOptionsEnv()` into `chromium.launch({env: {...process.env, ...tags}})`; all 15 direct sites routed through it.
- page-measure spawn env carries the same tags + `TAMDOMA_BROWSER_DIR=<runtimeDir>`.
- Playwright configs: `launchOptions.env` **replaces** the browser environ in 1.63 — every config passes `env: {...process.env, ...launchOptionsEnv()}` and sets the tags on `process.env` at load. CJS config dirs (formspark, emdash-kit, dev-build-emdash/test, workflow/scripts/e2e) spawn `reaper.mjs` directly since TLA/`import.meta` cannot load under the require hook; lane reapers watch only the OWNER tag.
- `reaper.mjs <pid> <starttime> <envName> <envValue>`: 250 ms `/proc` liveness poll (starttime-pinned), double sweep 500 ms apart, removes `TAMDOMA_BROWSER_DIR` else `--user-data-dir` under `os.tmpdir()`.

## Deviations from plan

- `index.d.mts` instead of `index.d.ts` (worker's choice; typechecks).
- Four new minimal playwright configs (D4 became per-dir configs; `playwright test` only auto-discovers config in cwd).
- `test:offer-tracking` marked `always` in test-changed-ownership.json — resolves `repoAll`, required by test:changed-reads.

## Unverified boundary

- Under load ~200 the suite needs the lane respawn (test resilience only, not product retry — flaky-test-fixes owns that).
