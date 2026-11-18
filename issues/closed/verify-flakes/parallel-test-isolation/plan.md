# Plan: parallel-test-isolation

Pass: plan.synthesis, slot A. Test-only leaf: no product code, no auth, no credentials. `akrogon status` shows `env_names: []` and no `Missing:` lines, so no credential gate applies.

## Decisions

- D1 (design verbatim, O1 taken): In `dilutor-liveness-prepass.test.ts` criterion 5, `expect(dilutorHits).toEqual([])` becomes `expect(hitsFor("/challenge")).toBe(0)`. `/challenge` is the dilutor path `writeDilutors("site-1", ["/challenge"])` writes for that case, and `hitsFor` (defined in the same file) counts by `pathname === route`. A liveness request to `/challenge` under `dev_source` still fails the assert; requests to any other path no longer do.
- D2 (design verbatim, O1 taken): In `verify-form-delivery.test.ts` c3, the receiver counts a request only when `new URL(req.url).pathname === "/probe"`, the probe URL the case builds. A handshake reaching `/probe` still fails the assert; requests to other paths no longer do.
- D3 (design verbatim, O1 taken): `package.json` script `test:satellite-network-plan` becomes `bun test --isolate --timeout=30000 ./.claude/skills/arch-plan-satellite-network/test/`, matching the peer `--timeout=` convention in `framework:verify`. Cases in `network-plan.test.ts` that carry explicit `{ timeout: N }` options (120000–300000) keep them; the flag raises the floor for the cases that had none, including `about identity titles > criterion 1` (the F3 flake, 5449 ms under load vs bun's 5 s default).
- D4 (answers the design's "Open for the plan"): No other case counts all requests on the same servers. In the dilutor file every other `dilutorHits` use is `hitsFor("<path>")`, a pathname filter; criterion 5 was the only all-requests assert. `verify-form-delivery.test.ts` holds one loopback receiver and the c3 case was its only all-request counter. The package.json script and `network-plan.test.ts` are the only surfaces tied to F3's timeout.

## Read-first paths

- `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` — `dilutorHits`, `dilutorServer`, `hitsFor`, criterion 5.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — c3 WebSocket case and its `Bun.serve` receiver.
- `package.json` — `test:satellite-network-plan` script line.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `about identity titles > criterion 1` (~line 3010, no timeout option).
- `issues/chart/verify-flakes/INTAKE.md` F1–F4 — the recorded flake evidence.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — `Test-Change:` trailers must be one line each in the final trailer block.

## Interfaces

None new. `hitsFor` already exists in the dilutor test file; `new URL(req.url).pathname` is already the file's own counting idiom there.

## Units — wave 1 (all three; disjoint owned paths, no shared test resource, no prerequisites)

- U1 owns `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`. Proves criterion 1.
- U2 owns `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`. Proves criterion 2.
- U3 owns `package.json` (one script line). Proves criterion 3.

Shared test resources: none across units (each spins its own `port: 0` loopback server).

Commit shape: one commit touching the three files. `package.json` is not a test path under akrogon's `testFile()`; both `.test.ts` files carry one-line `Test-Change:` trailers in the final trailer block.

## Checklist

1. `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` — criterion 5 asserts `hitsFor("/challenge") === 0` (U1).
2. `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — c3 receiver counts only `pathname === "/probe"` (U2).
3. `package.json` — `test:satellite-network-plan` carries `--timeout=30000` (U3).
4. Docs: no agent or human doc is affected; the change is confined to test asserts and a script flag.

## Verification

### Criterion 1 — dilutor pre-pass, path-scoped counting (U1)

Boundary: test-owned `Bun.serve({port:0})` fetch handler pushing `pathname` onto `dilutorHits`. Before: `expect(dilutorHits).toEqual([])` fails on any request (the flake was `["/", "/"]`). After: `expect(hitsFor("/challenge")).toBe(0)` ignores `/`, still fails on `/challenge`. Product failure caught: a real `dev_source` liveness request to the dilutor path. Condition check (D1): a request to `/challenge` must still fail — case: temporary `/challenge` request injected before the assert (shown red at planning, red excerpt below); a request to `/` must not fail — case: temporary `/` request (green at planning). Both injections removed before the commit.

- Proof: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` green. Size: minutes (fixture build ~1–5 min). Rerun trigger: any change to the pre-pass test file, `renderSites`, or the dilutor liveness stub.

### Criterion 2 — form-delivery WebSocket case, path-scoped counting (U2)

Boundary: test-owned `Bun.serve({port:0})` receiver inside `verify-form-delivery.test.ts`. Before: counter increments on every request (the flake was 2 stray requests). After: counter increments only for `pathname === "/probe"`. Product failure caught: a real WebSocket handshake reaching the probe server. Condition check (D2): a request to `/probe` must still fail — temporary `/probe` fetch injected after `runCli` (shown red at planning); a request to `/` must not fail — temporary `/` fetch (green at planning). Both removed before the commit.

- Proof: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` green. Size: minutes. Rerun trigger: any change to the form-delivery test or `verify-form-delivery.ts`.

### Criterion 3 — network-plan per-test timeout floor (U3)

Boundary: `bun test` runner's per-test budget for `test:satellite-network-plan`. Before: no `--timeout` flag → bun's 5 s default; `about identity titles > criterion 1` timed out at 5449 ms under parallel load (F3). After: `--timeout=30000` → a case slowed by load is no longer cut at 5 s; explicit `{ timeout: N }` overrides on peer cases (120000–300000) stay. Product failure caught: a real hang still fails at 30 s or the case's own option. Condition check (D3): under the old script the same suite must cut a slowed case at 5 s — case: temporary file `timeout-demo.test.ts` containing `test('timeout demo', async () => { await Bun.sleep(7000); })` run as `bun test --isolate <file>` (no flag) shown red at ~5 s at planning; the same file run as `bun test --isolate --timeout=30000 <file>` green. File deleted before the commit.

- Proof: `bun run test:satellite-network-plan` green. Size: minutes (the suite runs serial plan fixture setups; under `framework:verify:rest-b` it runs alongside the whole verify). Rerun trigger: any change to the script or `network-plan.test.ts`.

## Planning observations

Recorded here as A applies the edits, runs the demonstrations and proof commands through `akrogon run-check`, and commits the test change on the leaf branch.

### Install

- `check setup-install: 0` — bun install, 844 packages. Log: `implementation/check-setup-install-1794880498761-2801309.log`.

### Criterion 1 demonstrations and proof

- Stray `/` injection (green as intended): `check c1-stray-green: 0` — criterion 5 passed with a temporary `fetch(${dilutorBase}/)` before the assert. Log: `implementation/check-c1-stray-green-1794880513452-2806227.log`.
- `/challenge` injection (red as intended): `check c1-path-red: 1` — `Expected: 0, Received: 1` at `expect(hitsFor("/challenge")).toBe(0)`. Log: `implementation/check-c1-path-red-1794880520598-2815161.log`. Injection removed before commit.
- Proof: `check c1-proof: 0` — `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`, 332 pass / 0 fail, 35.78 s. Log: `implementation/check-c1-proof-1794880561301-2815843.log`.

### Criterion 2 demonstrations and proof

- Stray `/` injection (green as intended): `check c2-stray-green: 0` — c3 case passed with a temporary `fetch(…/)` after `runCli`. Log: `implementation/check-c2-stray-green-1794880569267-2843870.log`.
- `/probe` injection (red as intended): `check c2-path-red: 1` — expected `{requests: 0, aborted: [url]}`, received `requests: 1`. Log: `implementation/check-c2-path-red-1794880574854-2844233.log`. Injection removed before commit.
- Proof: `check c2-proof: 0` — `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`, 20 pass / 0 fail, 71.95 s. Log: `implementation/check-c2-proof-1794880652936-2844537.log`.

### Criterion 3 demonstrations and proof

- Default budget (red as intended): `check c3-default-red: 1` — temporary `timeout-demo.test.ts` (7 s sleep) `timed out after 5000ms` under `bun test --isolate` with no flag. Log: `implementation/check-c3-default-red-1794880663678-2853422.log`.
- With flag (green as intended): `check c3-flag-green: 0` — same file under `bun test --isolate --timeout=30000` passed at 7001 ms. Log: `implementation/check-c3-flag-green-1794880673721-2855840.log`. File deleted before commit.
- Proof: `check c3-proof: 0` — `bun run test:satellite-network-plan`, 286 pass / 0 fail, 87.52 s, including `about identity titles > criterion 1`. Log: `implementation/check-c3-proof-1794880766703-2857311.log`.

### Commit

- `442a622a1` on `parallel-test-isolation`: the three owned files. Both `.test.ts` paths cited by single-line `Test-Change:` trailers (verified via `%(trailers:key=Test-Change,valueonly,unfold)`); `package.json` is not a test path under akrogon's `testFile()`.
