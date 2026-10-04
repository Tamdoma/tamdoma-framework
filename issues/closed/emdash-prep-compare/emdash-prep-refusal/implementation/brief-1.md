# Worker brief U1: emdash join prep refusal (single unit, wave 1)

## 1. Goal

Join prep (`runJoinPrep`, `deploy-core.ts` ~1600-1668) refuses on a hub whose project config has `worker.runtime: "emdash"` when any protected route was not compared. Protected = `joinRoutesFor(...).required` minus the joining offer's own `entry.routes` (exactly `entry.routes`, not `optional_routes`), all normalized with `normalizeRoute`. A protected route is "compared" only when its normalized key exists in both `live.routes` and `candidate.routes` and both captures hold a successful (2xx) `documentStatus`. The refusal halts with new code `UNCHANGED_OUTPUT_NOT_COMPARED` listing every uncompared route; `unchanged-output.json` is still written recording `pass: false`; no `workers-prep.json` and no done marker are written. Static joins are unchanged. Decisions D1-D10 in plan.md.

## 2. Numbered acceptance criteria

1. (C1) A test runs `runPrep` on an emdash-runtime join fixture whose protected running routes are absent from both dist captures. Prep rejects `{ code: "UNCHANGED_OUTPUT_NOT_COMPARED" }` and the halt context names each uncompared route. Written `unchanged-output.json` has `pass: false`. No `workers-prep.json`, and `prep.log` has no DONE marker. This test must be observed FAILING on the unmodified code (prep passes today) — record that failing output, it is the fail-first proof. Also assert `validateWithSchema(deployErrorSchema, written workers-deploy-error.json) === true` in this test (covers C6's schema-validation half; on unfixed code the test fails at the reject anyway).
2. (C2) Same fixture with `offer-a` pages injected into both dists (so `/offer-a` captures 200 both sides) and liveness route `/emdash-hub` absent both sides: halt lists `/emdash-hub` only, not `/offer-a`, not `/`.
3. (C3) Emdash fixture where candidate `src-site` is byte-identical to live plus injected `/offer-a` page both sides, and the joining offer's routes are absent from the candidate dist: prep resolves successfully (gate `pass: true`), no refusal.
4. (C4) The existing join-prep tests `"join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate"`, `"join prep records an unbuilt liveness route as notBuilt"`, and `"join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped"` pass unedited on static fixtures.
5. (C5) Emdash fixture with `release/v1.0/index.html` present in BOTH dists and `"/release/v1.0"` declared as a protected route: the local dist server answers 404 (dotted last segment → `serveDistDir` only checks the direct path), so the capture records the route with `documentStatus: 404`. Prep halts listing `/release/v1.0`. In the same test assert `documentStatus` is 404 on that route's `RouteCapture` (a second `captureSite` on the live fixture's dist is acceptable, or assert via the gate's refusal list alone if a direct capture is cheap).
6. (C6) `UNCHANGED_OUTPUT_NOT_COMPARED` in `HALT_CODES` and in `deploy-error.schema.json` `error_code` enum and `kit/quickref.md`; existing test `"deploy error schema halt enum matches runtime halt codes"` then proves all three agree (it must pass after the change; it fails before, which is expected and counts as part of the fail-first evidence).

Every test is a real fixture run: real `buildAtCommit`, real `captureSite` headless Chromium, real `runPrep` against `installJoinFetch`-stubbed Cloudflare/GitHub fetch. No live hub. Use the existing 300000ms timeouts.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runJoinPrep` ~1600-1668 (gate write at ~1642, halt at ~1644), `joinRoutesFor` ~1443, `gateResultSchema` ~1368, `writeFailure` ~215.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `RouteCapture` type ~48, `captureRoute` ~445-532 (navigation loop ~470; first-width `nav` variable already exists via `const nav = await page.goto(...)` and `nav.text()` is read), `captureSite`, `serveDistDir` (dotted-segment 404 behavior ~95-124).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES`; `DeployHalt.context` values are scalar only (`string | number | boolean | null`): pass `uncompared_routes` as a comma-joined string.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `joinProjectConfig(overrides)` ~5720 already supports `runtime: "emdash"`; `materializeJoinRepo` ~5787; `writeJoinFixture` ~5833; `installJoinFetch` ~5908; existing join-prep tests ~6183-6296 to extend/copy; enum test ~4938.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The fixture `01-clean-added-offer`: live dist `{/, /about}`, candidate adds `/offer-b`; `writeJoinOffers` declares offer-a routes `["/offer-a"]` and joining offer-b routes `["/offer-b"]`.

## 4. Change list and needed interfaces

Owned paths (all in `.claude/skills/dev-cf-workers-deploy/`): `scripts/libraries/unchanged-output.ts`, `scripts/deploy-core.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `kit/quickref.md`, `test/deploy-core.test.ts`. No shared test resource. No prerequisite chunks; this is the only unit.

Changes:

- `RouteCapture` gains `documentStatus: number | null` (required). In `captureRoute`, set it from the first-width navigation: capture `let documentStatus: number | null = null` before `navigate()`, and inside the width[0] branch assign `documentStatus = nav?.status() ?? null` — note `nav` may be null only if goto resolved without a response; keep it simple, exactly one assignment next to the existing `nav.text()` read. Return it in the `RouteCapture`. Nothing else changes in this file's logic.
- `GateResult` gains `uncompared?: string[]`; `gateResultSchema` in deploy-core.ts gains `uncompared` as `{ type: "array", items: { type: "string" } }` (schema has no `additionalProperties`, so this is optional-only).
- `runJoinPrep`: hoist `live` and `candidate` (or otherwise keep them reachable) out of the try so the refusal check after the try can read them; currently `live`/`candidate` are declared inside the try. After `compareSites`, compute:

  ```ts
  const protectedRoutes = new Set(
    joinRoutesFor(config, offers, offerSlug, handoff.inputs.project_config_path).required
      .map(normalizeRoute)
      .filter((route) => !offer.routes.map(normalizeRoute).includes(route))
  );
  const uncompared = [...protectedRoutes].filter((route) => {
    const l = live.routes[route];
    const c = candidate.routes[route];
    const ok = (r?: { documentStatus: number | null }): boolean => r !== undefined && r.documentStatus !== null && r.documentStatus >= 200 && r.documentStatus < 300;
    return !(ok(l) && ok(c));
  }).sort();
  ```

  Then write the artifact once: on refusal `writeJsonAtomic(gateResultPath, { ...gate, pass: false, uncompared }, gateResultSchema)` else the existing `writeJsonAtomic(gateResultPath, gate, gateResultSchema)`. Then `if (!gate.pass)` existing `UNCHANGED_OUTPUT_FAILED` branch as today, then the new refusal: `if (config.worker.runtime === "emdash" && uncompared.length > 0) halt("UNCHANGED_OUTPUT_NOT_COMPARED", `...`, "validation/unchanged-output", { gate_result_path: gateResultPath, uncompared_routes: uncompared.join(",") })`. Order matters: gate artifact write must precede both halts; the `UNCHANGED_OUTPUT_FAILED` check must precede the new check (a real diff stays FAILED). Computing `uncompared` unconditionally is fine; the write of `uncompared` into the artifact happens only on the refusal path (static artifact stays byte-shaped as before).
  Message should name the routes, e.g. `"candidate build leaves running-offer routes uncompared on the emdash runtime: " + uncompared.join(", ")`.
- `halt-codes.ts`: add `"UNCHANGED_OUTPUT_NOT_COMPARED"` after `"UNCHANGED_OUTPUT_FAILED"`.
- `deploy-error.schema.json`: add `"UNCHANGED_OUTPUT_NOT_COMPARED"` after `"UNCHANGED_OUTPUT_FAILED"` in the `error_code` enum.
- `kit/quickref.md`: add `- \`UNCHANGED_OUTPUT_NOT_COMPARED\`` after the `UNCHANGED_OUTPUT_FAILED` line in the code list.
- `test/deploy-core.test.ts`: extend `materializeJoinRepo` signature minimally to support the needed fixture variants — suggested: `materializeJoinRepo(projectRoot, options?: { liveFiles?: Record<string,string>; candidateFiles?: Record<string,string>; candidateSameAsLive?: boolean })` where `liveFiles`/`candidateFiles` are extra files written into `src-site` before each commit and `candidateSameAsLive` skips the candidate-dist copy so `src-site` is unchanged for the candidate commit. Write the five new tests next to the existing join-prep tests; name them containing "emdash" so `bun test -t` can target them, e.g. `"join prep refuses an emdash hub with uncompared protected routes"`, `"... lists only the uncompared protected route"`, `"... passes when every protected route is compared"`, `"... refuses a protected route the dist server answers 404"`.

## 5. Do-not, reasons and exceptions

- Do not change `compareSites`, `captureSite`, `serveDistDir`, `discoverDistRoutes` or normalization internals — the refusal lives in `runJoinPrep` only; changing them would alter static join behavior (C4).
- Do not subtract `optional_routes` from protected — design says only the joining offer's `entry.routes` are excluded.
- Do not write `uncompared` into `unchanged-output.json` on the pass path — the static artifact shape stays as today.
- Do not gate the refusal on a count threshold or `routesCompared` — per-route identity only.
- Do not add `additionalProperties: false` or required fields to `gateResultSchema` — other writers/readers rely on leniency.
- Do not touch anything under `issues/` in the worktree branch; do not commit `node_modules`; do not edit `.env*`.
- Do not add tests to `dev-build-emdash/test/` — verified none run real emdash join prep.
- A mismatch (a fact in this brief that the code contradicts, or a required interface that does not exist) is returned to A as a mismatch with evidence instead of changing scope; the only exception is a revised brief from A.
- Restating: scope is the six owned paths above plus the new tests; the exceptions listed are the only authorized deviations.

## 6. Ordered steps

Advisory size: ~6 files, ~40 turns.

1. `bun install --frozen-lockfile` in the worker worktree (deps needed for `@playwright/test` and `bun:test`).
2. `test/deploy-core.test.ts`: extend `materializeJoinRepo` per §4 (AC for step: helper still produces identical `liveSha`/`candidateSha` for existing callers; existing callers keep working).
3. Write the C1 test (fail-first). Run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash"` and RECORD the failing output (expected: prep resolves, no halt). Paste that tail into the return report.
4. Write C2, C3, C5 tests. No need to run all yet.
5. Implement `documentStatus` (unchanged-output.ts), refusal block (deploy-core.ts), code/schema/quickref additions.
6. Run the changed-test command (§7). Then run the new tests again expecting green, plus the three C4 tests and the enum test. Paste results.

## 7. Commands

Resolved `test_changed` (AKROGON_BASE `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2`):

```
: "c0e313137ae24f0d2e9428a6b9c2f908719a4dc2" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted changed tests the code needs:

```
bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash"
bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep"
bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "deploy error schema halt enum"
```

## 8. Done-when, evidence and report

All six acceptance criteria proven: C1 test failed before the fix (pasted red output) and passes after; C2/C3/C5 green; C4 tests pass unedited; enum test green. Commit your chunk in the worker worktree (one or two commits as you see fit; tests-first commit then fix commit is acceptable and makes the fail-first ordering reviewable). Because `test/deploy-core.test.ts` matches the test-file rule, each commit touching it ends with trailer:

`Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added emdash join-prep refusal cases U1; no existing expectation changed`

Return the commit ID(s). Fill these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
