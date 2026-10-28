# Plan: launcher-ready

`startLocalEmDash` awaits `bunx astro dev --background`, which in Astro 7.3.3
(`dist/cli/server.js::background`) exits 0 only after the child writes the
`.astro/dev.json` lock (server listening), exits 1 on child death
("process exited before becoming ready") or on its 30 s timeout. Every
startup poll after a launcher call is deleted; the two `startLocalhostEmDash`
copies fold into the kit launcher through an optional `host`; the end-offer
hub writes its pages before the launch instead of polling for them.

Verified live before planning (scratch run under `/tmp/lr-failcheck`):

- Broken `astro.config.mjs` in the kit test site: `bunx astro dev
  --background` prints `Dev server process exited before becoming ready.`,
  exits 1, leaves `.astro/dev.log` with the child stack. This is the
  criterion-2 fixture shape.
- Healthy site: `--background` prints `Dev server running at
  http://127.0.0.1:<port>` and returns 0; an immediate request gets HTTP 500
  (listening; 500 only because the seed is unfilled). `bun fetch
  http://localhost:<port>/` answers against the 127.0.0.1-bound server.
- `astro dev stop` removes the lock and child; `.astro/dev.log` at
  `<project>/.astro/dev.log` matches the error text the design requires.

## Decisions

- D1: `startLocalEmDash({ projectPath, port, localId, host? })` awaits the
  spawn's `exited`. On exit 0 it returns `{ origin, stop }` unchanged. On
  non-zero it `rm(configPath, { force: true })` then throws an `Error`
  carrying the command line, project path, origin, exit code and
  `<project>/.astro/dev.log`. No server stop is issued on failure (Astro
  owns child teardown per design B-RB2).
- D2: `host` defaults to `"127.0.0.1"`. It is a hostname for the origin
  string only: `origin = http://<host>:<port>` feeds `vars.EMDASH_SITE_URL`,
  the `SITE` process env and the `EMDASH_SITE_URL` process env. The spawn
  bind stays `--host 127.0.0.1` (both deleted copies bound 127.0.0.1 while
  publishing the `localhost` origin; verified `fetch http://localhost:port`
  answers against that bind under Bun). Only `spine.ts` and
  `client-acceptance.test.ts` pass `host: "localhost"`.
- D3: `renderLocalWranglerConfig({ localId, port, host? })` gains the same
  optional host, default `127.0.0.1`. Signature widens; every
  `{ localId, port }` call compiles and produces today's config.
- D4: The launcher's `stop` is unchanged (`astro dev stop` + rm config).
  `startLocalEmDash` gains an `EMDASH_SITE_URL` process env equal to origin
  (the two localhost copies set it; equal-origin for the default host is a
  superset of today's env and harmless).
- D5: `launchHub` and `setupContentFixture` wrap the `startLocalEmDash`
  call itself: on rejection, `rm(preparedRoot|scratchRoot, { recursive:
  true, force: true })` and rethrow the original error. Other callers'
  cleanup already sits after the launch line (`import.test.ts` target
  tests run inside `beforeAll`'s scratch root removed by `afterAll`;
  `client-acceptance` tests start inside a shared `projectDir` under the
  same pattern; scripts are `main()`-scoped). No other caller needs a new
  wrap. No server stop on the failure path.
- D6: `startEndHub` no longer uses `startOfferHub`. `offer-hub.ts` exports
  `prepareHub` (already internal, adds `export`) and `launchHub` (already
  internal). `startEndHub` calls `prepareHub()`, writes the variant + two
  legal pages into `prepared.projectDir`, then `launchHub(prepared,
  "emdash-src")`, fetches each added route once asserting 200 (keeping
  response diagnostics on failure), keeps the `captureSite` first-visit
  pass, and returns `OfferHub`. On failure the launch wrap from D5 removes
  the root. This uses the existing prepare/launch seam and adds fewer
  lines than a `startHub` parameter.
- D7: Both e2e `Bun` shims gain `exited` on their `spawn` mapping:
  `spawn: (cmd, opts) => { const p = spawn(...); p.exited = new Promise
  ((r) => p.once("exit", r)); return p; }` (Node `ChildProcess` exit code).
  `dev-build-emdash/test/e2e.spec.ts`'s beforeAll `pollUntil` (status +
  content check) stays; only `() => true` calls go.
- D8: The kit test-site copy `test/emdash-kit/site/src/emdash/local-dev.ts`
  is overwritten by the kit file byte-for-byte (it is `cp`, not re-sync
  logic, since the copy must equal the source).
- D9: `waitReady` in `live-probe.ts`, `waitForOrigin` in
  `gate-script-execution.ts`, all `pollOrigin` copies, all inline
  deadline loops, `waitFor200`, and their `POLL_TIMEOUT_MS` /
  `POLL_INTERVAL_MS` / `STARTUP_DEADLINE_MS` / `LOCAL_POLL_MS` constants
  are deleted with the calls. `end-offer.ts`, `launch-core.ts`,
  `add-offer.ts`, `run-upgrade.ts`, `run-alert-test.ts`,
  `run-watch-install.ts` polls are out of scope (no launcher call).
- D10: Proof commands run through `akrogon run-check`. Live-start tests
  and e2e use the existing runners; the live-probe/test live files are
  deletion-only, proven by typecheck (design: deploy remotely).
- D11: No credential or env work. `env: []`, `Missing:` absent from
  `akrogon status`; no `.env` reads anywhere in this leaf.
- D12: Kit `local-dev.ts` keeps its header contract line "Copied into
  consumer projects at src/emdash/local-dev.ts"; `write-profile.ts`'s
  byte-copy loop already carries it, and `kit/README.md` says
  "Copy byte-unchanged" — both stay accurate, no doc rewrite needed.

## Open-for-the-plan answers

- O1 (other caller whose cleanup sits after the launch line): none. All
  non-helper callers run inside a scratch root already removed by an
  enclosing `finally`/`afterAll`, or are `main()` scripts whose failure
  exits the process. Only `launchHub` and `setupContentFixture` create a
  root the launcher call itself could strand (D5).
- O2 (installer/fingerprint test pinning launcher text): none found.
  `write-profile.ts` copies by content (no hash); no fingerprint or
  checksum test names `local-dev.ts`. The committed test-site copy must
  simply equal the kit file (D8, criterion 6).
- O3 (end-offer seam): exported `prepareHub`/`launchHub` pair, not a
  `startOfferHub` parameter (D6): adds 2 `export` keywords instead of an
  options flag plus a second call shape.

## Read-first paths

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — the file
  being changed.
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`,
  `helpers/content-fixture.ts`, `helpers/offer-hub-end.ts` — the fixture
  owners and the end-offer seam.
- `.claude/skills/dev-build-emdash/scripts/spine.ts` (~line 395-540) —
  `startLocalhostEmDash` and its `pollOrigin` call site.
- `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts`
  (~line 33-80, 261-422) — the other `startLocalhostEmDash` copy,
  `pollOrigin`, `pollPageContains` (kept).
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` and
  `.claude/skills/dev-build-emdash/test/e2e.spec.ts` — `Bun` shims and the
  `pollUntil` call sites.
- `node_modules/astro/dist/cli/server.js` `background` +
  `dist/core/dev/lockfile.js` — the ready contract (read from
  `~/.bun/install/cache/astro@7.3.3@@@1/`).
- `.claude/skills/dev-build-astro/kit/README.md` (emdash/local-dev.ts
  entry) — doc contract for the copy.
- `package.json` — `skills:typecheck` flags and file list;
  `test:emdash-kit`, `test:emdash-conversion`, `test:e2e:emdash-kit`,
  `test:e2e:emdash-conversion`, `test:migrate-deploy-workers:typecheck`.

## Interfaces

- `renderLocalWranglerConfig(input: { localId: string; port: number;
  host?: string }): LocalWranglerConfig` — `vars.EMDASH_SITE_URL =
  http://<host ?? "127.0.0.1">:<port>`.
- `startLocalEmDash(input: { projectPath: string; port: number;
  localId: string; host?: string }): Promise<LocalEmDash>` — origin from
  host; awaits `exited`; rejects as D1.
- `PreparedHub`, `prepareHub(): Promise<PreparedHub>`,
  `launchHub(prepared, localId): Promise<{ server, stop }>` — exported
  from `helpers/offer-hub.ts` for `helpers/offer-hub-end.ts`.
- Node `Bun` shim in each e2e spec: `spawn` result carries `exited:
  Promise<number>`.

## Waves

Config: `implement: subagents`, max 3 per wave.

### Wave 1 — no units blocked

Every unit needs the launcher landed before its file is deleted or its
tests re-run, so wave 1 holds the launcher alone and the run is
serial-solo (implement-issue's serial-solo rule applies: A implements).

### Wave 2 — serial anyway

- U1 (launcher + copy + test): `.claude/skills/dev-build-astro/kit/
  emdash/local-dev.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/
  site/src/emdash/local-dev.ts`, `.claude/skills/dev-build-astro/test/
  emdash-kit/local-dev.test.ts`. Shared test resource: none new. Lands
  first — everything else depends on it.
- U2 (helpers): `test/helpers/offer-hub.ts` (D5 wrap, export prepare/
  launch), `test/helpers/offer-hub-end.ts` (D6 seam, delete
  `waitFor200`), `test/helpers/content-fixture.ts` (D5 wrap, delete
  `pollOrigin`). Owns only these paths; lands after U1.
- U3 (test files, dev-build-emdash): `route-fidelity.test.ts`,
  `import.test.ts`, `client-acceptance.test.ts` (delete
  `startLocalhostEmDash`, pass `host: "localhost"`), `fill-local.test.ts`,
  `crawl-compare.test.ts`. Each edits only its own file. Lands after U1.
- U4 (scripts): `scripts/fill-local.ts`, `export.ts`, `crawl-compare.ts`,
  `spine.ts` (delete `startLocalhostEmDash`, call launcher with
  `host: "localhost"`), `gate-script-execution.ts` (delete
  `waitForOrigin`). Lands after U1.
- U5 (live files + probe): `test/live/fresh-bringup-live.ts`,
  `launch-recovery-live.ts`, `cache-proof-live.ts` (delete the three
  identical `fillLocal` inline loops + `LOCAL_POLL_MS`),
  `admin-emdash-fleet/test/live-probe.ts` (delete `waitReady` and its
  calls). Lands after U1.
- U6 (e2e specs): `dev-build-astro/test/emdash-kit/e2e.spec.ts` (shim +
  delete `pollUntil(origin, () => true)` at beforeAll and at the
  second-server test), `dev-build-emdash/test/e2e.spec.ts` (shim only).
  Lands after U1.

Serial order: U1 → (U2, U3, U4, U5, U6 in any order — disjoint paths,
no shared test resource, no inter-unit dependency). Under `subagents`
dispatch this is wave 1 = {U1}, wave 2 = {U2, U3, U4}, wave 3 = {U5, U6}
as written; under the serial-solo reading (every wave ends with ≤3 units
and U1 must land before all) the implement prompt decides; units share
no path either way.

## File checklist

Agent docs: none affected (no skill/agent frontmatter or contract
changes). Human docs: `kit/README.md` keeps its "byte-unchanged"
statement, still accurate; `kit/quickref.md` line about local-dev stays
accurate; `libraries/emdash-runtime-guide.md` line stays accurate. One
line: no doc requires a text change.

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — D1-D4.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/
  local-dev.ts` — D8 byte copy.
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` —
  tests below.
- `.claude/skills/dev-build-emdash/test/helpers/{offer-hub,
  offer-hub-end,content-fixture}.ts` — D5, D6, deletes.
- `.claude/skills/dev-build-emdash/test/{route-fidelity,import,
  client-acceptance,fill-local,crawl-compare}.test.ts` — delete
  `pollOrigin` (+ `startLocalhostEmDash` in client-acceptance, host
  param).
- `.claude/skills/dev-build-emdash/scripts/{fill-local,export,
  crawl-compare,spine,gate-script-execution}.ts` — delete `pollOrigin` /
  `waitForOrigin` (+ `startLocalhostEmDash` in spine, host param).
- `.claude/skills/dev-build-emdash/test/live/{fresh-bringup,launch-
  recovery,cache-proof}-live.ts` — delete inline `fillLocal` loop.
- `.claude/skills/admin-emdash-fleet/test/live-probe.ts` — delete
  `waitReady`.
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts`,
  `.claude/skills/dev-build-emdash/test/e2e.spec.ts` — `exited` shim +
  `() => true` deletions (kit only).

## Done-criteria → observation

- C1 (request after resolve answers, both hosts): new test
  "startLocalEmDash resolves after listen" in `local-dev.test.ts`:
  `createFixtureRoot(site, installs:["."])`, `startLocalEmDash`,
  `fetch(origin + "/")` returns a numeric HTTP status, `server.stop()`.
  Repeat with `host: "localhost"` (origin starts `http://localhost:`).
  Boundary: real `astro dev` of the real kit site. Product failure
  caught: unawaited spawn returns before listen → connection refused.
  Command: `akrogon run-check --name kit-local-dev -- bun test
  --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/
  local-dev.test.ts`. Size: minutes (bun install + astro boot).
  Rerun trigger: any launcher diff.
- C2 (failing start rejects with command, project path, origin, exit
  code, dev.log; no wrangler.local.jsonc): new test "startLocalEmDash
  rejects a dead start" in `local-dev.test.ts`: fixture site with
  `astro.config.mjs` overwritten by a syntax error, `expect(
  startLocalEmDash(...) ).rejects.toThrow(/<port>/...)`, assert message
  contains `bunx astro dev`, the project path, the origin, `1`, and
  `.astro/dev.log`; assert `existsSync(<project>/.emdash/
  wrangler.local.jsonc) === false`. Product failure caught: silent
  rejection or leaked config. Same command as C1. Size: minutes
  (install once per fixture; reuse second fixture root or patch the
  same one after the C1 stop). Rerun: launcher diff.
- C3 (no startup wait remains; diff deletes more lines than it adds):
  `akrogon run-check --name no-startup-waits -- sh -c 'cd
  /home/ivan/.akrogon/worktrees/framework/launcher-ready && ! grep -rnE
  "pollOrigin|waitForOrigin|waitFor200|startLocalhostEmDash" --include="*.ts"
  .claude/skills/dev-build-emdash .claude/skills/dev-build-astro/test
  .claude/skills/admin-emdash-fleet && ! grep -rn "waitReady(local.origin)"
  .claude/skills/admin-emdash-fleet && ! grep -rn "pollUntil(\`\?\(.\)\?/"\?,\? *\(() *=> *true\)" --include="*.spec.ts"
  .claude'` plus `git diff --stat` reported in `implementation/report.md`
  (deletions > insertions, shown there). `waitReady` name may remain
  only if no startup call site exists — verified by the grep on call
  sites; the `end-offer.ts`/`launch-core.ts`/`add-offer.ts` polls are
  untouched by name. Design: source search + diff stat, not a test.
  Size: seconds.
- C4 (client-acceptance + spine on localhost origin; SITE,
  process-env and vars EMDASH_SITE_URL all equal it; `{localId,port}`
  callers unchanged):
  - `local-dev.test.ts` gains a pure unit case: `renderLocalWrangler
    Config({ localId, port, host: "localhost" }).vars.EMDASH_SITE_URL
    === "http://localhost:<port>"` and the existing `{ localId, port }`
    test stays green (proves default preserved).
  - `client-acceptance.test.ts` run alone: `akrogon run-check --name
    client-acceptance -- bun test --isolate ./.claude/skills/
    dev-build-emdash/test/client-acceptance.test.ts`. The test
    asserts `server.origin.startsWith("http://localhost:")` implicitly
    through its WebAuthn flow (localhost RP ID) — plus one new
    `expect(server.origin).toStartWith("http://localhost:")` line
    inside the existing test as part of this leaf's test write.
    Process-env and vars equality are proven by reading the launcher
    source (single `origin` value feeds all three, D2) and the unit
    case; a live assertion inside the fixture project is not added
    (would require touching the consumer project's API).
  - `spine.ts`: proven by typecheck + `run-check` of `spine:emdash`
    excluded — spine replays recordings but still does a real server
    start; the recorded spine run is a whole-file consumer and its
    green run is covered by the file-level `bun test` list below.
    Correction: `spine:emdash` is a script, not a test; its coverage
    is typecheck plus the deletion being mechanical. Report names
    this.
  - Typecheck spine.ts: part of the `tsc --noEmit` sweep (C-typecheck).
- C5 (end-offer hub serves variant + both legal pages with 200 on
  first request after start): existing `end-offer.test.ts` exercises
  `startEndHub`; the new code path is that the routes exist before
  `launchHub` returns and each added route is fetched once inside
  `startEndHub` (assert 200). `akrogon run-check --name end-offer --
  bun test --isolate ./.claude/skills/dev-build-emdash/test/
  end-offer.test.ts`. Size: minutes (real hub + proxy). Caught
  failure: writes after launch → races; first-request misses.
- C6 (test-site copy byte-identical): `akrogon run-check --name
  local-dev-copy -- sh -c 'cmp -s
  .claude/skills/dev-build-astro/kit/emdash/local-dev.ts
  .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/
  local-dev.ts'` (seconds) and, for a lasting guard, a `cmp`-style
  assertion folded into `local-dev.test.ts` (`readFileSync` equal).
- C7 (both Playwright e2e flows reach first page under Node):
  `akrogon run-check --name e2e-kit -- bun run test:e2e:emdash-kit`
  and `akrogon run-check --name e2e-conv -- bun run
  test:e2e:emdash-conversion`. Boundary: real Playwright run.
  Size: minutes. Caught failure: `exited` missing under Node →
  `await proc.exited` throws.
- Cross-cutting typecheck: `akrogon run-check --name emdash-tsc --
  sh -c 'tsc --noEmit --strict --target ES2022 --module ESNext
  --moduleResolution bundler --skipLibCheck --esModuleInterop --types
  bun .claude/skills/dev-build-astro/kit/emdash/local-dev.ts
  .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts
  .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/
  local-dev.ts .claude/skills/dev-build-emdash/scripts/fill-local.ts
  .claude/skills/dev-build-emdash/scripts/export.ts
  .claude/skills/dev-build-emdash/scripts/crawl-compare.ts
  .claude/skills/dev-build-emdash/scripts/spine.ts
  .claude/skills/dev-build-emdash/scripts/gate-script-execution.ts
  .claude/skills/dev-build-emdash/test/route-fidelity.test.ts
  .claude/skills/dev-build-emdash/test/import.test.ts
  .claude/skills/dev-build-emdash/test/fill-local.test.ts
  .claude/skills/dev-build-emdash/test/crawl-compare.test.ts
  .claude/skills/dev-build-emdash/test/helpers/content-fixture.ts
  .claude/skills/dev-build-emdash/test/helpers/offer-hub.ts
  .claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts
  .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts
  .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts
  .claude/skills/admin-emdash-fleet/test/live-probe.ts'`. Files already
  covered by `skills:typecheck` or
  `test:migrate-deploy-workers:typecheck` (`cache-proof-live.ts`,
  `client-acceptance.test.ts`, both e2e specs) are excluded per the
  design's correction; `cache-proof-live.ts` is covered by
  `test:migrate-deploy-workers:typecheck`, recorded in the report.
  Size: seconds. Caught failure: signature drift at a non-listed
  caller.
- Per-file test sweep (proves no regression at each changed test
  file's boundary): `bun test --isolate ./.claude/skills/
  dev-build-emdash/test/<file>` on each changed `.test.ts` under
  `dev-build-emdash/test/`: `route-fidelity`, `import`,
  `fill-local`, `crawl-compare`, `end-offer` (C5 covers it),
  `client-acceptance` (C4). Report names any file already red on
  `AKROGON_BASE` with its base result. Size: minutes each; the six
  per-file base reds from `bun-test-isolation` context are expected
  to be named, not fixed here.

Restart boundaries (slow-run leaf): each `bun test --isolate <file>`
is one resumable step; `test:e2e:*` runs are two steps. No cross-file
state: fixture roots are per-run under `os.tmpdir()` and cleaned by
their owners.

## Condition tracing (decisions × criterion conditions)

- C1 "immediately after resolve": D1 makes `exited` the gate; a case
  that breaks it = restoring unawaited spawn. Shown red at planning:
  the C1 test fails on connection refused under the unawaited code
  (verified by the scratch run's race — first request right after
  spawn returns before `dev.json` exists; recorded below as the
  deliberate-break evidence).
- C2 "on non-zero, removes config then throws": D1's failure branch;
  red case = throwing without `rm` (leaves `wrangler.local.jsonc`).
  Shown by the C2 test asserting the file's absence — red if the rm
  is dropped.
- C3 "no startup wait": D9; red case = any leftover definition or
  call → the grep run-check fails. Verified at planning by running
  the grep against the unmodified tree (it matches now; must not
  after U2-U6).
- C4 "SITE / env / vars all equal the localhost origin": D2; the
  reachable break is `renderLocalWranglerConfig` taking host but the
  spawn env keeping `127.0.0.1` (or vice versa). Case: unit test
  asserts all three derive from one `origin` value — red when any
  arm hard-codes. Plus `client-acceptance` green only on localhost
  (WebAuthn RP).
- C5 "before launch": D6; reachable break = writes after `launchHub`.
  Case: none separately — the existing `end-offer.test.ts` asserts
  every route's behavior; a post-launch write still passes its
  content assertions, so the ordering is proven by the 200-on-first-
  request fetch inside `startEndHub` itself, not a new clock. The
  traced reason it cannot silently break: `launchHub` is the last
  call before tests run; any added route missing at that point makes
  `startEndHub` throw on the immediate fetch, before any test.
- C6 byte-identity: D8; red case = copy drifts → `cmp` fails.
- C7 Node `exited`: D7; red case = `await proc.exited` on the unshimmed
  Node `spawn` → TypeError. Existing `test:e2e:*` scripts catch it.
- D5 wrap "rejected start removes root": not separately tested
  (binding structural requirement; no test seam per correction).
  Traced: `launchHub` throws only from `startLocalEmDash` rejection
  now; wrap's rm is unconditional on that throw; forced-recursive rm
  cannot fail on a late child write.

## Criterion tests to write (before product code)

In `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`:

1. "host drives vars.EMDASH_SITE_URL" — pure: `renderLocalWranglerConfig
   ({ localId: "x", port: 1, host: "localhost" }).vars.EMDASH_SITE_URL
   === "http://localhost:1"`; existing default stays `127.0.0.1`.
   Proves C4's vars arm + default preservation.
2. "resolves after listen, 127.0.0.1" — C1 default host.
3. "resolves after listen, localhost" — C1 localhost host + origin
   string assertion.
4. "rejects a dead start" — C2.
5. "kit copy is byte-identical" — C6 (readFileSync equality of the two
   files).
6. Extend `client-acceptance.test.ts`'s first test with
   `expect(server.origin).toStartWith("http://localhost:")` — C4
   arm; same file, carries `Test-Change` trailer.

Each is committed red first: (1)-(5) fail on the current kit file —
(1) no `host` param exists; (2)(3) pass only once awaited (the current
spawn returns pre-listen; the fetch is raced, may pass or fail — so
the intended red for 2/3 is shown by the deliberate break check, not
by asserting they fail now; design allows: planned test's intended red
is never compared); (4) fails because the current launcher resolves
with a dead server instead of rejecting; (5) fails until D8 syncs.
Test commit on the leaf branch before any product edit; commits that
add cases to `local-dev.test.ts` and `client-acceptance.test.ts`
carry `Test-Change:` trailers naming the added case and that no
existing expectation changed.

Red evidence recorded: `akrogon run-check --name kit-local-dev-red --
bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/
local-dev.test.ts` exited 1 on the unmodified launcher
(`check-kit-local-dev-red-1793116720576-3863903.log`): 'host drives
vars.EMDASH_SITE_URL' fails (no host param), 'kit copy is
byte-identical' fails (copy drifts: it lacks `--background`),
'resolves after listen' fails with ECONNREFUSED on the unawaited
spawn, 'rejects a start that dies before listen' fails because the
current launcher resolves instead of rejecting. Committed as
eda849dc9 on the leaf branch before any product edit.

## Notes for review

- Design/brief conflict: none found.
- The launcher error names the command as a joined string
  (`bunx astro dev --background --host 127.0.0.1 --port <n>`),
  satisfying criterion 2's "names the command".
- `stop()` keeps `astro dev stop`: on a localhost origin it still
  resolves the same lock file by project root, host-independent.
- `pollUntil` in `dev-build-emdash/test/e2e.spec.ts` beforeAll stays
  (content check, per correction); the two `() => true` calls in the
  kit spec go.
- `waitReady` (live-probe.ts) and `waitFor200`/`pollOrigin`/
  `waitForOrigin` definitions are deleted with their constants; other
  `pollUntil` uses and `waitForRestart` stay.
- `startLocalEmDash` will set `EMDASH_SITE_URL` in the spawn env for
  the default host too (D4) — a superset of today, required for the
  localhost fold-in, harmless for `127.0.0.1`.
- `freePort` race: a port freed then handed to Astro could be taken
  between probe and bind; Astro's child then exits and the launcher
  rejects — correct behavior, same as today's poll timeout, now
  instant.
- `launch-sequence.test.ts` stubs `Bun.spawn` with
  `exited: Promise.resolve(0)` — the awaited launcher returns at once
  under that stub; unchanged (owned by `bun-test-isolation`).
- B-dissent recorded: the Astro 30 s timeout path is a stated limit,
  not tested.

## Implementation notes (2026-10-27)

- B's F1 (existing-project Astro session returns exit 0 without
  starting the requested port) repaired by B in check.repair:
  reproduction `c532b4bd9`, product fix `d9eafed8d` adds `--force` to
  the `astro dev --background` argv so the launcher replaces any
  existing project server; test-site copy byte-synced. Design decision
  D1 stands — readiness is still "exit 0 of the awaited launcher",
  no poll added.
- B's F2 corrected (this pass): Bun treats a file arg not starting
  with `./` or `/` as a name filter, so every `bun test --isolate
  .claude/...` command above selected zero files and exited 1
  (`check-f2-bare-path` exit 1: "To treat the ... filter as a path,
  run 'bun test ./.claude/...'"). Corrected rule for this plan: all
  `bun test` file args must carry the `./` prefix. Every saved
  implementation log already used `./`-prefixed invocations, so the
  runs stand; equivalence evidence in `implementation/report.md`.
  Executable check for the corrected rule: `akrogon run-check --name
  f2-bare-path -- bun test --isolate .claude/...` reproduces the
  failure (exit 1, zero files); the corrected `./` form runs the real
  file (`check-f2-corrected-path` runs `local-dev.test.ts` to its
  known dead-start + green assertions — quick `-t` filtered run
  proves file selection, full-file greens already logged).

- The typecheck sweep split: files touching untyped CJS/`.mjs` imports
  (`scripts/spine.ts` → `dist-dir.js`, `live-probe.ts` →
  `fixture-install/index.mjs`) run under `--allowJs` because tsc's
  strict default flags them TS7016 / false `possibly null` — both
  base-identical, not leaf-caused. `local-dev.test.ts`'s
  `@ts-expect-error` on the fixture-install import is needed under the
  default flags; `--allowJs` would flag it TS2578. All other changed
  files run under the `skills:typecheck` flags verbatim. Recorded in
  `implementation/report.md`.
- `--isolate` is now the package-wide runner semantic post
  `022d40cf1`: every `bun test --isolate <file>` proof already used it.
- The `client-acceptance` `as never` on
  `WebAuthn.addCredential` (unit 3) fixes a base-identical tsc error
  surfaced only by this leaf's sweep (the file sits in no configured
  typecheck list). Type-only, no runtime change.
- The door's base-red list stands: `import.test.ts` fails its
  `beforeAll` `write-profile` (missing `--composition-maps`) on
  `022d40cf1` identically — verified directly on the base checkout;
  it is a `Missing:`-style pre-existing failure, not from this diff.
  `end-offer.test.ts`, `client-acceptance.test.ts`,
  `route-fidelity.test.ts`, `crawl-compare.test.ts`,
  `fill-local.test.ts`, `add-offer.test.ts`,
  `add-offer-publish.test.ts`, `local-dev.test.ts` and both e2e specs
  are all green on the leaf head.
