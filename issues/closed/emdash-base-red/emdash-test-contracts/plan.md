# Plan: emdash-test-contracts

Repair six stale emdash conversion tests to the current product contracts. No product code changes. Proof is the same six files running red on the base (already recorded below) and green on the committed leaf head.

## Read-first paths

- `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts` — `setupContentFixture`, write-profile call at ~line 66.
- `.claude/skills/dev-build-emdash/test/import.test.ts` — write-profile calls in `beforeAll` (~line 107) and the media-less variant (~line 195).
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — media-plan assertion at ~line 221.
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` — `stubLaunchFetch` at ~line 190 and the launch test at ~line 349.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — required-argument USAGE contract (line 101, exit 2).
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunch` post-import liveness call (line 884) and every step through `gateClose` (lines 895–931).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `checkLiveness` (line 1102): needs HTTP 200 + `text/html`.
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `trackImage` / `offerMediaPlan` (line 307): `MediaImage { source, bytes, sha1, alt, usages }`, sorted by source.
- `.claude/skills/dev-build-emdash/test/fixture/src/data/pages/home.json` — gallery declares gallery-1 + gallery-2, both alt `"Gallery image alt text"`.

## Interfaces relied on (unchanged)

- `write-profile.ts` requires `--composition-maps <dir>`; exit 2 + USAGE without it. Fixture provides `inputs/composition-maps/` (with `custom/` and `templates/`).
- `checkLiveness(baseUrl, routes, phase, opts)` fetches each route with `opts.fetch`, requires status 200 and a `text/html` content-type; `runLaunch` passes `deps.fetch` and `liveness_routes ?? ["/"]`.
- `offerMediaPlan` returns `ctx.media` values sorted by `source`; `MediaImage` fields as above.
- `stubLaunchDeps` injects no `checkLiveness`, so `runLaunch` uses the real one over `stubLaunchFetch` (the launch-to-liveness wiring stays exercised).

## Decisions

- D1 — `content-fixture.ts` `setupContentFixture`: add `"--composition-maps", path.join(projectDir, "inputs", "composition-maps")` to its `run(WRITE_PROFILE, ...)` argv. Covers content-fix-flow, content-update-lock, content-update. Product commit 65c9ec983.
- D2 — `import.test.ts`: add the same flag to both write-profile calls (beforeAll line ~109, media-less variant line ~197). Product commit 65c9ec983.
- D3 — `build-seed.test.ts`: replace `expect(media.images.length).toBe(1)` with literal expectations for the two gallery images sorted by source: `images.length` is 2; `images[0]` has `source` `public/images/gallery-1.jpg`, `alt` `"Gallery image alt text"`, `sha1` a 40-char string, `bytes` a positive number, `usages` non-empty; `images[1]` the same shape for `public/images/gallery-2.jpg`. Literal field expectations, no `offerMediaPlan` or `trackImage` import — independent of the production helper. Product commit 7a10e4153.
- D4 — `route-cli.test.ts`: in `stubLaunchFetch`, add a GET route for `base + "/"` returning 200 with `Content-Type: text/html`, placed before the 404 fallthrough, which is unchanged. Product commit 0af9d2af5.
- D5 — Commit ownership: the corrections land at implement, one commit per file (4 commits: content-fixture.ts, import.test.ts, build-seed.test.ts, route-cli.test.ts), each with a `Test-Change:` trailer naming the file and citing its product commit. plan.synthesis commits no tests because the done-criteria are already proven by existing tests once repaired — the repairs are exactly the test changes, so they fall under implement's wrong-expectation exception (the design's open point "which seat commits" resolves here: implement A).
- D6 — runLaunch steps after liveness need no further stub routes: `persistConfigSyncSmoke` is file I/O, `closeGate`/`deleteGateCredentials` are stubbed deps/record ops, `POST /_emdash/api/setup/admin` already stubs 400 `SETUP_COMPLETE`, `GET /_emdash/admin` already stubs 302→login. The green run confirms.
- D7 — Serial-solo: A makes all four corrections itself. Workers may not edit tests, so wave parallelism does not apply to test-file edits; the exception path is serial by construction.
- D8 — 404-fallthrough proof: the launch test gains a direct assertion that the stub returns 404 for an unstubbed path (e.g. `impl(base + "/not-a-route")` → status 404). It is part of the route-cli correction commit; the `Test-Change` trailer notes the added assertion alongside the `/` route.

## Wave / file checklist (serial-solo, executed by implement A as its own commits)

1. `helpers/content-fixture.ts` — D1 — proves the write-profile call site for C1 (content files).
2. `import.test.ts` — D2 — proves the write-profile call sites for C1 (import file).
3. `build-seed.test.ts` — D3 — proves C2.
4. `route-cli.test.ts` — D4, D8 — proves C3.

Shared test resource: none; all work in the worktree. Ordering: commits are independent, but git serializes them anyway; run the six-file proof once on the final head (plus a quick per-file run after each commit is optional, not required).

## Criteria, observations, and condition checks

### C1 — write-profile calls supply `inputs/composition-maps`; required-argument and conversion-fit checks unchanged (A,B)

- Observation: the six-file bun run is green; the four setup-blocked files run past `setupContentFixture`/beforeAll into their real cases. The red baseline showed `write-profile failed: USAGE: required: ... --composition-maps` (exit 2), so the run observes the real required-argument boundary.
- Proof command: `bun test --isolate ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts ./.claude/skills/dev-build-emdash/test/content-update.test.ts ./.claude/skills/dev-build-emdash/test/import.test.ts ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts` via `akrogon run-check` from repo root.
- Size: minutes (observed 104s with setup blocked; green is longer — report records the green wall time). Rerun trigger: any change under `test/` or `scripts/` in this leaf; consumers replay via the same command.
- Conditions traced:
  - "supplies the existing inputs/composition-maps dir" → D1/D2 pass `path.join(<project|variant>Dir, "inputs", "composition-maps")`; fixture dir confirmed present. Case: the green run itself — a wrong path would exit non-zero at write-profile (`--composition-maps` points at a real dir or the arg-parse/fit checks fail).
  - "required-argument and conversion-fit checks unchanged" → the leaf edits no file under `scripts/`; nothing can reach the checks. Traced reason: only test files are touched; the baseline red output already demonstrates exit-2 USAGE is still the live contract, and `convert-fit.test.ts`/`write-profile.test.ts` fit cases run in their own files outside this leaf.
- Red shown at planning: baseline run `check-emdash-six-file-red-baseline-1793119004436-921851.log` — all four setup failures name the missing flag.

### C2 — seed-build media-plan accepts both gallery images by source with metadata, independent of the production helper (A,B)

- Observation: `happy path builds setup and fill seeds` passes with `.emdash/media-plan.json` carrying both `public/images/gallery-1.jpg` and `public/images/gallery-2.jpg` with their literal metadata.
- Proof command: same six-file run (build-seed.test.ts within it).
- Size: minutes. Rerun trigger: build-seed.test.ts or fixture content changes.
- Conditions traced:
  - "two gallery images by source with their metadata" → D3 literals; the run observes the emitted plan.
  - "independent of the production media-plan helper" → the test must not import `offerMediaPlan`/`trackImage`; violation only possible via an added import — guarded by review plus the literal-expectation style (any drift in helper internals cannot move these literals). Traced reason: D3 forbids the import; B's review checks it.
- Red shown at planning: baseline run — `Expected: 1, Received: 2` at build-seed.test.ts:222.

### C3 — launch completes through gate closure after a real liveness probe on `/` returns 200 + text/html; unexpected stub paths still 404 (A,B)

- Observation: `route-cli launch writes launch.json on stubbed success` passes, meaning `runLaunch` ran the real `checkLiveness` (no `deps.checkLiveness` injection) against `stubLaunchFetch`, wrote `launch.json`, ran `persistConfigSyncSmoke`, closed the gate, and asserted `gateClose`.
- Proof command: same six-file run (route-cli.test.ts within it).
- Size: seconds–minutes (launch test ran in 21ms stubbed). Rerun trigger: route-cli.test.ts or launch-core.ts liveness wiring changes.
- Conditions traced:
  - "real post-import liveness probe receives 200 + text/html from GET /" → `checkLiveness` is the real implementation over the stubbed fetch; a 404 currently halts `LIVENESS_HTTP_ERROR` (baseline shows it). D4 supplies the route.
  - "completes through gate closure" → D6 trace: no additional stub routes needed; `expect(launch["gateClose"]).toBeDefined()` is already the last assertion.
  - "unexpected stub paths continue to return 404" → the 404 fallthrough stays after the new `/` branch; `/` can never reach it (exact match short-circuits). Case added by D8: direct stub call on an unstubbed path expects 404. Red-at-planning violation edit: changing the fallthrough to return 200 would flip that assertion red; not executed because the corrected stub does not exist yet at plan time — the baseline red (`LIVENESS_HTTP_ERROR ... got 404`) already demonstrates the stub's fallthrough serves 404 to the probe. Recorded: the assertion is part of the D4 commit; its red would be shown by mutating the fallthrough, noted here for B.
- Red shown at planning: baseline run — `DeployHalt: LIVENESS_HTTP_ERROR: expected HTTP 200 ... got 404` at route-cli.test.ts:353.

## Red baseline record

- Run: `akrogon run-check --name 'emdash-six-file-red-baseline' -- bun test --isolate <six files>` → exit 1, log `implementation/check-emdash-six-file-red-baseline-1793119004436-921851.log`.
- Result: 35 pass, 6 fail, 104.34s. Fails: 4 unnamed setup failures (USAGE on write-profile in `setupContentFixture` ×3 and import beforeAll), `happy path builds setup and fill seeds` (media count), `route-cli launch writes launch.json on stubbed success` (liveness 404).
- Note: an earlier same-named attempt failed on missing `node_modules` (js-yaml) before `bun install --frozen-lockfile --backend=copyfile`; log `check-emdash-six-file-red-baseline-1793118893250-912379.log` — not evidence.

## Post-repair classification duty

After the four corrections, run all six files completely on the committed head. Any newly exposed failure is classified by cause in `implementation/report.md`; repairs are limited to stale contracts inside the four owned files. Failures needing edits elsewhere are reported, never suppressed; if one blocks a done-criterion, the pass ends failed under implement-issue rules.

## Docs affected

No agent or human doc is affected; all changes are inside `test/` files.

## Environment / credentials

`akrogon status` lists no `Missing:` names; `env_names` is empty. No credentials needed.
