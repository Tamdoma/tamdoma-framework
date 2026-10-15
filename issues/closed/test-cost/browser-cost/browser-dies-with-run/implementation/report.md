# check.fix report — browser-dies-with-run

## Verdict findings repaired

- **A-F1** `record-mockup-bundle.ts` spawned `npx playwright test` without `--config` — fixed upstream in `53ffb6ec8` (verified: line 963 passes `--config .claude/workflow/scripts/e2e/playwright.config.ts`). Doc-comment invocations in `mockup-bundle.spec.mjs`, `mockup-video-playback.spec.mjs`, `motion-probe.spec.ts` updated to match.
- **A-F2** adoption scan was a hardcoded 10-dir list — replaced with recursive `playwright.config.ts` discovery: any config under `.claude/` lacking `launchOptionsEnv` is an offender (fixtures included; `/kit/pattern-`, `/browser-owner/` excluded), plus a spawn-pattern check flagging `playwright test` invocations with neither `--config` nor `TAMDOMA_BROWSER_HELPER`.
- **B-F1** playwright-lane attribution accepted any `TAMDOMA_BROWSER_OWNER` key and pushed foreign pids to cleanup — replaced with ancestry attribution: a browser is this lane's iff its ppid chain contains the runner pid AND its cmdline carries `--user-data-dir` under `os.tmpdir()`.
- **B-F2** run-owner test simulated the runner — now spawns the real `run-test-changed.ts` CLI (`bun run-test-changed.ts --repo <fixture> --paths … --ownership …`, `AKROGON_BASE=HEAD`) against a git fixture whose `test:lane` leaf launches a page-measure browser.

## Mechanism fix found during repair

Chromium wipes `/proc/<pid>/environ` ~300 ms after start (verified live: full chrome AND chrome-headless-shell; children too). A post-death environ scan is blind, so `reaper.mjs` now:

1. While the owner lives (250 ms poll), records each tagged process's `TAMDOMA_BROWSER_DIR` (cleanup dir) and its verbatim `--user-data-dir=` token (kill token). These differ: page-measure uses `<runtimeDir>/browser-profile`.
2. On owner death: kills still-tagged pids, then kills every process whose cmdline carries a recorded `--user-data-dir` token (chromium children inherit the arg; survives environ wipes, setsid, reparenting).
3. Second sweep 500 ms later for respawns, then removes recorded dirs under `os.tmpdir()`.

`pgid` kill was evaluated and rejected: tagged non-browser processes (runner, workers) share the run's process group with the test harness — `killpg` would kill the harness itself.

## Verification

- `bun test .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` → **6/6 pass** (16.0 s). Each kill test now sleeps past the wipe window before killing the owner, and asserts via `browserPidsByDir` (cmdline tokens) — not vacuous env-match polls.
- `bun run framework:verify:cheap` → **exit 0** (includes `test:browser-owner`).
- `bun run skills:typecheck` → exit 0. `bunx biome lint` → warnings only (pre-existing class).
- Red-probe caveat: stubbing `killByDirs` stays green because tagged drivers die by tag and their devtools pipes close the browser — the dir-kill is the wipe-gap floor, not the primary path for playwright lanes. Its correctness was verified by mechanism inspection (token survives cmdline rewrite; confirmed against live `/proc/<pid>/cmdline` of wiped browsers).
- Deliberate-break proof: commenting `ensureRunOwner()` in `run-test-changed.ts:426` turns the run-owner test red; restoring returns it green.

## Configured-check results (B-F3), head 572d9031a

All three configured checks ran through `akrogon run-check` with the exact
configured commands (install + `akrogon guard own-modules` + script):

- **test_changed: PASS** — `bun run test:changed` completed green on head
  572d9031a (log: /tmp/fix-checks/test_changed6.log). Two earlier queued
  attempts hit unrelated load flakes that each retried green in isolation:
  `test:e2e:emdash-kit` beforeAll server-boot timeout (retry: 15/15 pass in
  43s), `test:motion-probe` port collision on 127.0.0.1:8177 with a foreign
  run (retry: pass).
- **selftest: PASS** — `bun run hooks:selftest`, 3744 tests / 0 fail on the
  same head surface (log: /tmp/fix-checks/selftest3.log). Later commits touch
  only `.claude/skills/` files outside the selftest path.
- **cheap: PASS** — `akrogon run-check --name cheap` exit 0 on head
  572d9031a; `test:browser-owner` 6/6 inside the verify chain in 16s
  (log: /tmp/fix-checks/cheap8.log).

## Repairs under check.fix round 2

- **Registry at spawn** (`729d2e4da`): chromium wipes `/proc/<pid>/environ`
  ~300 ms after start, so the reaper can miss `TAMDOMA_BROWSER_DIR`.
  `browserEnvTags` appends each runtimeDir to
  `tmpdir()/tamdoma-browser-dirs/<owner>.dirs`; the reaper reads its own
  key's file at kill time and removes those dirs plus playwright
  `chromiumdev_profile-*` udds.
- **Registry read moved to kill time** (`4ad32c073`): reading at reaper
  start precedes the first append.
- **/tmp fallback dirs** (`572d9031a`): page-measure.mjs falls back to `/tmp`
  when `tmpdir()` + `page-measure-` exceeds NAME_MAX, which scoped akrogon
  run roots always do. The reaper's removal guard required the dir under
  its own TMPDIR, so every page-measure dir in `/tmp` was skipped — the
  observed cheap failures (dirs present 45s/120s while live reapers sat
  polling). Removal now accepts dirs under `os.tmpdir()` or `/tmp`.
- **Loaded-host headroom** (`c0e47d45d`, `539d537cb`): test polls removal
  for 120s; reaper's removal loop gets a 60s window.
- **own-modules + alias baseline** (`470ba49fc`, `7eab59429`): verify-aliases
  fastBaseline lists `test:browser-owner`; default-browser-policy allowlists
  the e2e playwright config; mpa-meta run.js honours `TAMDOMA_BROWSER_HELPER`
  for the copied fixture.
- **N3** (`19fe2c843`): spawned lanes and the fixture runner run with
  `withoutOwnerEnv`, so an inherited `TAMDOMA_RUN_ID` cannot keep the
  run-owner proof waiting on a live parent.

## Commits

- `43b02eb35` — kill browser tree via recorded --user-data-dir token; real-runner and ancestry probes
- `19fe2c843` — strip inherited run ownership from spawned lanes (N3)
- `470ba49fc` — cheap-baseline alias list, browser-policy allowlist, runtime-dir wait race
- `7eab59429` — mpa-meta passes TAMDOMA_BROWSER_HELPER to the copied run
- `c0e47d45d` — poll runtime-dir removal with reaper headroom
- `729d2e4da` — register runtime dirs at spawn so the reaper removes them post-wipe
- `4ad32c073` — read the dir registry at kill time, not reaper start
- `539d537cb` — 60s reaper remove window, 120s test poll
- `572d9031a` — page-measure dirs can live in /tmp — do not gate removal on the run TMPDIR

## check.fix round 3 — merge-attempt repair (head 38ef05f8d)

Rejected merge attempt 714ba80c-b814-435b-ba20-3020fe953928 (rebase target
8e93f3da2 = origin/main, resolved head 59df74b62) failed configured verify on
two integration defects; both are repaired on 38ef05f8d.

- **M-F1 (test:changed-reads)**: with main's selector inputs integrated,
  `test:e2e:emdash-kit` resolves repoAll — its coverage already spans shared
  fixture-install reads, emdash kit sources and bunfig.toml. Fix: record the
  leaf as `always` in test-changed-ownership.json and regenerate
  test-changed-paths.json via `test-changed-reads.ts --write`.
  Verify: `bun run test:changed-reads` → `ok`.
- **M-F2 (adoption)**: main's port-parallel formspark lane copies the fixture
  into `/tmp/formspark-par-N-…` dirs where the config's relative `_shared`
  reaper path does not resolve, so both `bunx playwright test` spawns ran
  untagged. Fix: set `TAMDOMA_BROWSER_HELPER` to the repo
  `browser-owner/index.mjs` for the two spawns — the copied config's existing
  helper-override branch then tags the lane's browsers (same pattern as the
  run.js lanes). Verify: formspark concurrency case passes in 1.3 s; adoption
  scan green.

Rejected merge replay: exact configured command
`akrogon run-check --name verify -- sh -c 'flock … bun install … && akrogon
guard own-modules && bun run framework:verify'` run on 38ef05f8d:
**PASS**, exit 0, 385 s. Recorded in issues/timings.jsonl as run
0e1df4b1-a6c1-4e84-a52a-1197d6765740, retained log
implementation/check-verify-1791961176132-1544433.log. Rejected base/rebase
target: 8e93f3da23dfc4a4ff75e731d17156049668ee03; rejected head:
59df74b623dff0c7a172ce76f993dcf8a7927a1a; rerun head: 38ef05f8d.
