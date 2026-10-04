# Plan: emdash-prep-refusal

Debate off (`debate: no`). Synthesized from brief.md, design.md and the live worktree at `issues/worktrees/emdash-prep-refusal` (HEAD `c0e313137`, main tip).

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runJoinPrep` ~1600-1668, `joinRoutesFor` ~1443, `gateResultSchema` ~1368, `writeFailure` ~215, `runPrep` wrapper ~1841.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `RouteCapture` ~48, `captureRoute` ~445-532 (navigation at ~470, `nav.text()` for width[0]), `captureSite`, `compareSites` ~600+.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` list, `DeployHalt.context` values are `string | number | boolean | null` only.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `error_code` enum (~line 69), `context` map values restricted to scalars.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `joinProjectConfig` ~5720 (already takes `runtime?: "emdash"`), `materializeJoinRepo` ~5787, `writeJoinFixture` ~5833, `installJoinFetch` ~5908, join-prep tests ~6183-6296, enum-agreement test ~4938, `captureFixtureSite` ~7042.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — halt-code list ending `UNCHANGED_OUTPUT_FAILED` ~line 109.
- `issues/open/emdash-prep-compare/emdash-prep-refusal/{brief,design}.md`
- learnings: `learnings/history/2026-09-18-real-subprocess-spawn-capture.md` — `realSpawn` is captured at module load; join tests spawn real git/bun through `realSpawn`, do not stub `Bun.spawn` for prep tests.

## Decisions

- D1: Refusal lives inside `runJoinPrep` only, gated on `join.config.worker.runtime === "emdash"`. `protected = joinRoutesFor(config, offers, offerSlug, configPath).required` minus the joining offer's `entry.routes` (exactly `entry.routes`, not `optional_routes`), all keys `normalizeRoute`d.
- D2: A protected route is compared only when its normalized key exists in both `live.routes` and `candidate.routes` and both captures hold `documentStatus` 2xx. Per-route identity check; never a count. `uncompared` is sorted.
- D3: `RouteCapture` gains required `documentStatus: number | null`. `captureRoute` sets it from `nav?.status() ?? null` on the first-width `page.goto` response only. No other field, no change to `captureSite` or `compareSites`. 404 pages still produce a `RouteCapture` (playwright `commit` returns a response for 404s); the status field is what proves non-success.
- D4: Order inside the try/after-capture flow: build both dists → `captureSite` both → `compareSites` → compute `uncompared` → write `unchanged-output.json` once. On refusal the written artifact is `{...gate, pass: false, uncompared}` then `halt("UNCHANGED_OUTPUT_NOT_COMPARED", ...)`. `GateResult` gains optional `uncompared?: string[]`; `gateResultSchema` gains `uncompared` array-of-strings (schema has no `additionalProperties`, no required change needed beyond adding the property). Halt phase `"validation/unchanged-output"`; context `{ gate_result_path, uncompared_routes: uncompared.join(",") }` — scalars only per `DeployHalt.context`. No `workers-prep.json`, no done marker; `writeFailure` in `runPrep` still writes `workers-deploy-error.json` as today.
- D5: Static join prep is byte-for-byte behavior-identical: refusal block runs only under emdash runtime; `UNCHANGED_OUTPUT_FAILED`, `notBuilt`, `emitted_optional_routes` untouched.
- D6: Tests reuse `materializeJoinRepo`/`writeJoinFixture`/`installJoinFetch` with `runtime: "emdash"`. Extend `materializeJoinRepo` with an options param: extra `src-site` files injected pre-commit on each side (for `offer-a/index.html` and `release/v1.0/index.html`) and a candidate-mirrors-live mode (skip the `01-clean-added-offer` candidate dist so `src-site` stays identical to live). No new fixture directories, no live hub.
- D7: `UNCHANGED_OUTPUT_NOT_COMPARED` added to `HALT_CODES` (after `UNCHANGED_OUTPUT_FAILED`), to `deploy-error.schema.json` `error_code` enum, and to `kit/quickref.md`'s code list. The existing enum-agreement test then proves all three agree; the C1 test additionally validates the written `workers-deploy-error.json` with `deployErrorSchema`.
- D8: Design names "tests under `.claude/skills/dev-build-emdash/test/` that run EmDash join prep expecting a pass" — none exist at this revision. `launch-sequence.test.ts` and `launch-preflight.test.ts` stub `runPrep`; `end-offer.test.ts` stubs `deps.joinDeploy`. Verified by grep. No edits there.
- D9: Known limit carried from design: every EmDash join now halts at prep until a later issue (1c) supplies a comparison runtime. Prerendered routes that land in dist compare as today.
- D10: `capture-asset-bytes` (the design's shared-file concern on `captureRoute`) is already merged; no rebase collision remains.

## Interface additions

- `unchanged-output.ts`: `RouteCapture.documentStatus: number | null`; `GateResult.uncompared?: string[]`.
- `deploy-core.ts`: `gateResultSchema.properties.uncompared`; refusal block in `runJoinPrep` between `writeJsonAtomic(gateResultPath, ...)` merge and the `!gate.pass` check. Live/candidate captures must be visible to the refusal computation — hoist `let live`/`let candidate` (or compute `uncompared` inside the try where they are in scope) rather than widening try scope blindly.

## Waves

### Wave 1 — single unit (all owned paths, shared test file)

`U1` owns: `scripts/libraries/unchanged-output.ts`, `scripts/deploy-core.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`, `kit/quickref.md`, `test/deploy-core.test.ts`. Shared test resource: local git/bun build fixtures only; no live service. Depends on nothing else. One worker because the type change, its single consumer and its tests are one coupled diff, and criterion 1 requires the new test to be shown failing on unfixed code before the fix lands:

1. Write the C1 test (emdash fixture, protected routes absent from both dists → `UNCHANGED_OUTPUT_NOT_COMPARED`, error names each route, `unchanged-output.json` written with `pass: false`, no `workers-prep.json`, no DONE marker in `prep.log`); run it and record the failure against unmodified code.
2. Write C2 (one protected route captured 2xx both sides, another absent → halt lists only the absent route; uses the option-injected `offer-a/index.html`), C3 (every protected route compared, joining offer's routes absent → prep passes; candidate-mirrors-live mode), C5 (`release/v1.0/index.html` in both dists → 404 both sides → halt lists `/release/v1.0`; pin `documentStatus` 404 on the capture), C6 remainder (error record schema-validates; enum agreement already exists).
3. Implement `documentStatus` (D3), the refusal block (D1/D2/D4), the code/schema/quickref additions (D7).
4. Run the full `deploy-core.test.ts` join section plus unchanged-output fixture cases for the C4 regression.

## Acceptance criteria → proof

- C1 (refusal, all-missing): `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep refuses emdash"` — catches absence of the halt and the false `pass: true` write. Size: minutes (real builds). Rerun: on any edit to `runJoinPrep`, `unchanged-output.ts`, or the fixture helpers.
- C2 (partial): `-t` on the partial-refusal test — catches listing a compared route. Size: minutes. Same rerun trigger.
- C3 (all compared, joining routes absent): `-t` on the pass test — catches over-refusal (excluding declared joining routes wrongly). Size: minutes.
- C4 (static unchanged): the existing tests `"join prep records an unbuilt liveness route as notBuilt"` and `"join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped"` must pass unedited, plus `"join prep keeps wrangler.jsonc ... records the candidate"`. Size: minutes each.
- C5 (dotted route 404): `-t` on the release-route test — catches presence-only success. Size: minutes.
- C6 (code + schema): `-t "deploy error schema halt enum"` plus C1's `validateWithSchema(deployErrorSchema, writtenError)` assertion. Size: seconds.
- C7 (checks): `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` and the `test`/`test_changed` equivalents — size: minutes; rerun on any edit. Supporting (not a criterion, catches what `bun test` cannot since it does not typecheck): `bun run test:migrate-deploy-workers:typecheck`.

Slow-run note: each join-prep test materializes a git repo and runs two real `bun install --frozen-lockfile` + `bun run build` cycles inside `buildAtCommit`; the existing 300s per-test timeouts apply and a full `deploy-core.test.ts` run is the restart boundary (no mid-file resume granularity beyond `-t`).

## Docs

One doc line each: `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — add `UNCHANGED_OUTPUT_NOT_COMPARED` to the halt-code list. No other doc lists deploy error codes (`SKILL.md` does not).

## Blockers

None. `akrogon status emdash-prep-refusal` shows no `Missing:` env lines; brief declares no credentials; leaf blocked-by `emdash-offer-join` is already merged (`AKROGON_BASE` = main tip c0e31313 includes it).
