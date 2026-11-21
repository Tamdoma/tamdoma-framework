# Plan: capture-review-reuse

Serial-solo run: the leaf owns one cohesive change — the capture reuse port
plus its three test surfaces — so A implements it directly, no workers.

## Read-first paths

- Buffalo `f772a0b07` hunks, read only: `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/_shared/libraries/finished-site-review/site-capture.ts .claude/skills/test-verify/scripts/run-site-capture.ts .claude/skills/test-verify/subroutines/verify/finished-site-review.md` (only the six #793 md hunks; the `dev-assemble-batch` derivation and the "phase admits" redirect hunks are repair-loop-closure scope already on main)
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (`captureFinishedSite` line ~665; `captureSlug`; `resolveStaticFile` call; `writeJsonAtomic` manifest schema)
- `.claude/skills/_shared/libraries/route-verdicts/index.cjs` + `index.d.cts` (consumed helper; `key()` accessor shipped by first-paint-reuse)
- `.claude/skills/_shared/libraries/static-http.mjs` (`resolveStaticFile`; imports `integrations/lens/mockup-types.ts` line 21, C4 member)
- `.claude/skills/_shared/libraries/page-measure.mjs` (imports `browser-owner/index.mjs` line 26, C4 member; `launchIsolatedBrowser` returns `binaryPath`, the browser identity for settings)
- `.claude/skills/test-verify/scripts/run-site-capture.ts` (only `captureFinishedSite` caller in product; `CAPTURED` line)
- `.claude/skills/test-verify/test/site-capture.test.ts` (CLI stdout expectation; new reuse cases live here)
- `.claude/skills/test-verify/test/file-format-capture.test.ts` (in-process `captureFinishedSite` caller)
- `.claude/hooks/tests/finished-site-review.test.ts` (stub-capture block line ~742; recordings stay tied to their inputs)
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` (real-capture CLI reader of the manifest; reads only `routes[].url_path`/`captures[]` — additive fields are safe)
- `issues/open/route-pass-reuse/first-paint-reuse/plan.md` and `contrast-reuse/plan.md` (sibling ports: dependsOn member list, reaper precedent, mirror-test pattern)

## Decisions

- **D1** `site-capture.ts` ports Buffalo's reuse mechanics adapted to C2/C4. New `opts.dependsOn: string[]` (required). `openRouteVerdicts<StoredCapture>` with `checker: "site-capture"`, `dependsOn: [fileURLToPath(import.meta.url), require.resolve("../page-measure.mjs"), require.resolve("../static-http.mjs"), require.resolve("../browser-owner/index.mjs"), require.resolve("../browser-owner/reaper.mjs"), <repo>/integrations/lens/mockup-types.ts, ...opts.dependsOn]` (reaper + mockup-types per C4 and first-paint/contrast precedent; `require.resolve` verified to resolve `.mjs` under Bun). `settings: { widths: SITE_REVIEW_WIDTHS, measureCards, browser: opts.browser === null ? "stub" : opts.browser.binaryPath }` — browser identity per C4; the stub flag is subsumed. `createRequire(import.meta.url)` added.
- **D2** Route addressing keys by the served file: `htmlRel(urlPath) = relpath(distRoot, resolveStaticFile(distRoot, urlPath))` — `/404` and `/404.html` both bind `404.html` (main's census lists only `/404.html`; a census listing both aliases is out of scope, recorded only).
- **D3** `priorPass` ported verbatim: `site-review.json` beside the stored capture dir must carry a `capture_id` in the stored `capture_ids[]`, must list the route `result: "pass"` with array `judgments`, and must name no finding on the route (`producer` never inspected — operator findings count). Stored PNG and JSON bytes are re-hashed and must match; a missing or tampered file refuses reuse. Carried files are `copyFile`d into the new `outDir`; the route's manifest entry gains `reused: true` and `prior_review: { route, result: "pass", judgments }`.
- **D4** `capture_id` = sha256 over `build_id`, every route's route-verdicts `key()` (C2 correction: `<htmlRel>=<key>` per route in census order) and every capture's `png:png_sha256:json_sha256`. Manifest schema gains `capture_id: { type: "string", minLength: 64 }` in `required`. Stored `capture_ids` keeps the reviewed id plus the new id (`carried.captureId`), so a review lost mid-round never strands the route (criterion 6).
- **D5** `save()` keeps only routes reused-or-passed this run: `verdicts.pass(htmlRel, { capture_ids, dir: outDir, captures })` for every manifest route after computing `capture_id`. `verdicts.reused(htmlRel)` is called before `priorPass`, so a rejected entry is not retained for the next run unless re-passed this run.
- **D6** `run-site-capture.ts`: `designInputs` = declared `component_library_path`, `page_mockups_path`, `composition_maps_path`, `design_system_path`, `writer_content_path` resolved via `resolveRepoPathField`, plus `subroutines/verify/finished-site-review.md` (the checklist; a changed rule re-judges every route). Passed as `dependsOn`. stdout becomes `CAPTURED <path> <n> ran=<n> reused=<n>`.
- **D7** `finished-site-review.md` ports only the six #793 hunks: manifest shape line, `reused: true` definition paragraph, Step 2 "judge `reused: false` only / carry `prior_review` as is", `capture_id` in `site-review.json`, the `routes`/`capture_id` binding sentence, and `reused=<n>` on `coverage_basis`. The Buffalo `dev-assemble-batch` and write/compose-redirect hunks are NOT ported — main already carries their landed forms (repair-loop-closure scope).
- **D8** Tests: `site-capture.test.ts` gains the reuse cases (criteria 1–6) plus updated stdout expectation; `file-format-capture.test.ts` gains `dependsOn: []` on its call; `finished-site-review.test.ts`'s stub block asserts `capture_id` (64-hex) and `reused === false` per route on the fresh-capture output. Recorded cases untouched (B: recordings stay tied to their inputs; the reviewer's carry behavior is a model-facing input proven only by the `site-review-rerecord` leaf under grant N1 — stated here as staying unproven).
- **D9** Criterion 3 mirror: the CLI plus every `dependsOn` member is copied into a tmp repo-relative tree (`<tmp>/.claude/skills/...`, `<tmp>/integrations/lens/mockup-types.ts`, `<tmp>/node_modules` symlinked to the repo's) and run by real `spawnSync` (contrast-reuse D5 pattern), so editing a mirrored checker file reruns every route end-to-end. `CLAUDE_PROJECT_DIR` is unset for the mirror run (repo-paths env/cwd checkout guard).
- **D10** `browser: "stub"` in settings (D1): stub captures never launch a browser, so the binary path is not observable there; the constant string keys stub captures apart from real ones, matching Buffalo's `stub` flag's role.

## Interfaces

- `captureFinishedSite({ distRoot, projectPath, outDir, browser, dependsOn, measureCards? })` — new required `dependsOn`; callers: `run-site-capture.ts` (design inputs + checklist), `file-format-capture.test.ts` (`[]`).
- `CaptureManifest` gains `capture_id: string`; `routes[]` becomes `ManifestRoute` = `{url_path, captures, reused: false} | {url_path, captures, reused: true, prior_review: {route, result: "pass", judgments: string[]}}`. `RouteCapture` unchanged; stored entries additionally carry `json_sha256` (stripped from the manifest shape).
- Store: `<project>/node_modules/.cache/route-verdicts/v1/site-capture.json`, data `{ capture_ids: string[], dir: string, captures: (RouteCapture & {json_sha256})[] }`. Read only by the helper.
- `site-review.json` (written by the reviewing model per the md, not by code) gains `capture_id`; `priorPass` reads `capture_id`, `routes[].route/result/judgments`, `findings[].route` only — other fields never inspected.
- Every reader of `capture-manifest.json` / `site-review.json` on main (design's open question, answered): `run-site-capture.ts` (stdout count), `site-capture.test.ts`, `storefront-evidence.test.ts` (routes/captures only — safe), `finished-site-review.test.ts` (recorded manifest `routes[].captures` only — safe; stub block gets new assertions), `finished-site-review.md` (the reviewing model — updated by D7), `priorPass` (new). No schema-validated reader exists for the finished-site `site-review.json` (`site-review.schema.json` is the satellite shape, unrelated).

## Checklist (waves)

### Wave 1 — test commit (before product code)

- `.claude/skills/test-verify/test/site-capture.test.ts` — updated stdout expectation (`ran=6 reused=0`); new reuse tests (criteria 1–6, D3/D4/D9 mirror) (D8)
- `.claude/skills/test-verify/test/file-format-capture.test.ts` — `dependsOn: []` (D8)
- `.claude/hooks/tests/finished-site-review.test.ts` — stub-capture `capture_id`/`reused` assertions (D8)

### Wave 2 — product code

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — reuse port (D1–D5, D10)
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — `dependsOn` + `ran=/reused=` (D6)
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — six hunks (D7)

## Criterion proofs

1. **Clean review + unchanged rebuild → 0 captured, every route `reused: true` with `prior_review`** — new test: run `captureFinishedSite` (stub) into `<tmp>/sr/capture`, write a clean `site-review.json` at `<tmp>/sr/site-review.json` (`capture_id` = manifest's), rebuild `dist/.build-origin.json` with a new `build_id`/`built_at` (same bytes), capture again into the same dir → every manifest route `reused: true`, `prior_review` = `{route, result: "pass", judgments}` verbatim; copied PNG/JSON bytes equal the first run's. Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`. Size: seconds. Rerun trigger: capture library or helper change.
2. **HTML-only change → only that page `reused: false`** — same fixture: edit `services/drain-clearing/index.html` bytes, bump `build_id`, recapture → that route `reused: false`, others `reused: true`. Same command.
3. **Non-HTML dist / checker code / settings / design input / checklist → every route** — (a) append bytes to a shared CSS in dist → all `reused: false`; (b) mutate a handoff-supplied `dependsOn` file → all `reused: false` (covers design inputs and `finished-site-review.md`, both land in the same `opts.dependsOn` list; the CLI appends the md — static assertion in the test that `run-site-capture.ts` names every design-input key plus the md inside its `dependsOn` construction); (c) mirror (D9): cold `ran=5`, warm `ran=0`, then edits to mirrored `site-capture.ts`, mirrored `mockup-types.ts` and mirrored `finished-site-review.md` each → `ran=5 reused=0`. Checker-code and checklist clauses proven end-to-end; settings are `{widths, measureCards, browser}` constants in code (proven by helper tests per brief note D; the browser identity changes only with the launched binary, a `browser-owner` decision — traced, no separate case). Command: `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`.
4. **Not clean → no reuse** — same fixture: (a) review `result: "fail"` on a route → that route `reused: false`; (b) review carries an operator finding on a route → `reused: false`; (c) route absent from `routes[]` → `reused: false`; (d) tamper one stored PNG byte between runs → `reused: false`. Tampered/JSON side shares the `intact` check. Same command.
5. **C2: `dependsOn` change with byte-identical captures → different `capture_id`, no earlier review binds** — run 1 + clean review; edit a `dependsOn` member file (checklist input), rebuild same bytes, run 2 → stub captures are byte-identical but `manifest2.capture_id !== manifest1.capture_id` and every route `reused: false` (no `prior_review`). Same command.
6. **Carried route keeps reviewed + new capture ids (dead reviewer)** — run 1 + clean review → run 2 reuses all routes; write NO `site-review.json` for run 2 (reviewer died); rebuild, run 3 → every route still `reused: true` with run 1's `prior_review` (the stored `capture_ids` carried run 2's id). Also assert run 2's store entry kept both ids by the run-3 reuse succeeding. Same command.
7. **File-format, census, width and capture-output behavior unchanged apart from new fields** — `bun run test:meta-content-coverage` (runs the whole `test-verify/test/` dir: existing site-capture cases updated only at the stdout line, determinism, DIST_ROOT negatives, storefront evidence, file-format) plus `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` (recordings replay untouched; stub block gains the new-field assertions). Size: minutes (meta-content-coverage ~51 s, fsr replay ~seconds). Rerun trigger: any leaf file change.

Model-choice note: the reviewer's carry of `prior_review` and writing `capture_id` (D7 md) is a model-facing instruction whose choice stays unproven until `site-review-rerecord` re-records the two finished-site-review recordings under grant N1 (standing-design model-choice line; design interpretation). No case, count or text match asserts it here; the reviewing seat reads the md diff.

## Condition checks (decisions vs done-criteria)

- **D5 `reused()` before `priorPass`** — condition: a route whose key matches but whose review is absent/failed/tampered must not be carried. Criterion 4 cases a–d each force one `priorPass` refusal; each asserts `reused: false`. Deliberate-break form: dropping the `findings` scan would pass a finding-bearing review — case b catches it.
- **D4 `capture_id` hashes keys (C2)** — condition: identical bytes under changed inputs must mint a new id and orphan prior reviews. Criterion 5's case is the direct proof: without key hashing the stub's byte-identical captures would reproduce `manifest1.capture_id` and bind the stale review.
- **D4 carried `capture_ids` = [reviewed, new]** — condition: a run whose review never lands must still bind the earlier clean review. Criterion 6's dead-reviewer case catches a `capture_ids: [new]`-only write.
- **D3 re-hash on reuse** — condition: stored file bytes may be tampered between runs. Criterion 4d flips one PNG byte; the `intact` re-hash is the only guard (no size/mtime shortcut exists to break).
- **D1 dependsOn completeness** — condition: every capture input reruns every route. Mirror edits prove `site-capture.ts`, `mockup-types.ts` and the checklist md end-to-end; `page-measure.mjs`, `static-http.mjs`, `browser-owner/*` and `reaper.mjs` share the identical `dependsOnHash` mechanism (helper-tested); the static assertion guards the member list. `opts.dependsOn` (design inputs) proven by criterion 3b.
- **D6 `ran`/`reused` stdout** — condition: counts must reflect manifest truth. Mirror runs assert `ran=0`/`ran=5` against the real CLI output; the updated first test asserts `ran=6 reused=0` cold.
- **Settings `browser` field** — condition: a stub run must not reuse a real-browser pass and vice versa. `browser` differs (`"stub"` vs `binaryPath`) in `JSON.stringify(settings)` — traced, same hash line as `measureCards`; a real-browser vs stub store collision cannot be exercised without a paid browser run and is helper-proven by the settings-hash mechanism.
- **priorPass reads review beside STORED dir** — condition: run 3 must not require run 2's review. Criterion 6 omits run-2 `site-review.json` entirely; a wrong read (`dirname(outDir)` of the current run, or requiring both reviews) still succeeds — but the criterion-6 trace is exact: `priorPass` reads `dirname(stored.dir)`, and `stored.dir` is overwritten to the current `outDir` only via `pass()`/`save()`. Because run 2 and run 3 share `outDir` in the test, a regression that dropped the reviewed id would fail run 3. Traced: no other path can satisfy `capture_id ∈ capture_ids`.

## Red-at-planning evidence

- `check capture-reuse-red: 1` — `bun test --isolate ./.claude/skills/test-verify/test/site-capture-reuse.test.ts`: all 7 new cases fail for the intended reason — `route.reused` is `undefined` (criteria 1, 2, 4, 5), the CLI prints no `ran=`/`reused=` counts (criterion 3 mirror), and `site-capture.ts` has no `dependsOn` array (wiring case) (log `implementation/check-capture-reuse-red-1795229228103-1001835.log`).
- `check site-capture-red: 1` — `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`: 14/15 pass; the stub-capture test fails only on the missing ` ran=6 reused=0` suffix (log `implementation/check-site-capture-red-1795229230517-1003333.log`).
- `check fsr-stub-red: 1` — `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`: 25/26 pass; the stub-capture case fails on `manifest.capture_id` undefined (log `implementation/check-fsr-stub-red-1795229232999-1004169.log`).
- `check file-format-red: 0` — `bun test --isolate ./.claude/skills/test-verify/test/file-format-capture.test.ts`: green; `opts.dependsOn` is ignored today, so the added argument cannot turn red — it goes red only if the update were forgotten after the product makes the field required (log `implementation/check-file-format-red-1795229235128-1005334.log`).

Tests committed before product code: `fbfa9dc08` (new reuse file), `26a0b8ed9` (three edited test files with `Test-Change` trailers).

## Open questions

Design's one `Open for the plan:` item — every reader of `capture-manifest.json` and `site-review.json` on main — is answered under Interfaces: all additive fields, no reader breaks; `finished-site-review.md` is updated for the only model reader. Brief/design conflict: none found; D1's `reaper.mjs`/`mockup-types.ts` members and `settings.browser` follow corrections C4/D over Buffalo's verbatim hunk.

## Affected docs

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — the six reuse hunks (product doc, D7).
- No other agent or human doc is affected: `test-verify/SKILL.md` names the subroutine but not the manifest shape; `verification-gates.json` gains no entry (lock item 6 names only first-paint and lighthouse-floor descriptions, outside this leaf).

## Grants / blockers

No paid or live operations. `grants: []`, `env_names: []`, `produces: []` in readiness; `akrogon status` shows no `Missing:` lines; the design names no credentials. Buffalo repo is read-only evidence (signpost 6a). The `site-review-rerecord` leaf (blocked by this one) owns the model-input re-record under grant N1 — not this pass.

## Implementation notes

(none yet)

- 2026-11-21 (check.repair B, F3): include the resolved browser launcher and running CDP version metadata in site-capture settings, and reproduce changed browser identity at an unchanged override path through the real CLI. This implements brief C4 (identity of the launched browser) and done-criterion 3 (settings changes re-capture every route).
