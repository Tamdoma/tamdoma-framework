# U3 verdicts: browser-core + integrations

Base: `23fe386316be7f45e4d79e3eb171c936653a109c`. Environment: bun 1.x, node 22+, `/usr/bin/chromium` present, playwright 1.63.0 installed.

## Baseline runs (evidence)

| Command | Exit | Result |
|---|---|---|
| `bun run integrations:verify` | 0 | `integrations: ok` |
| `bun test ./integrations/tests/` (old script) | 0 | 269 pass / 0 fail, 12 files |
| `bun test ./integrations/` (widened, D6 proof) | 0 | 275 pass / 0 fail, 13 files — includes all 6 `sshExec` tests |
| `bun run test:integrations` (after wiring) | 0 | 275 pass / 0 fail, 13 files |
| `(cd .claude/browser-core && npm test)` default TMPDIR | 1 | 181 pass / 6 fail — all `EINVAL` on Unix socket paths >107 chars; akrogon `TMPDIR=/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a` makes `mkdtempSync(tmpdir())` sockets exceed the kernel limit |
| `TMPDIR=/tmp npm test` (same tree) | 0 | 187 pass / 0 fail / 2 skipped (fixture-dependent, expected) |
| `bun run test:ahrefs-client` | 0 | 28 pass / 0 fail, 2 files |
| `bun run test:redirect-continuity` | 0 | tsc clean + `Redirect continuity fixtures: 26 passed, 0 failed` |
| `bun run test:e2e:satellite-live-replay` (no env) | 127 | `SATELLITE_REPLAY_EVIDENCE_DIR: SATELLITE_REPLAY_EVIDENCE_DIR is required` — claim verified, not a chain step |
| `bun run test:e2e:satellite-update-replay` (no env) | 127 | same shape, `SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required` |

Full logs: `/tmp/u3/*.log` (working copies; key transcripts inlined below).

## Step verdicts (owned scripts and chain steps)

| Step | Verdict | Guarantee | Evidence / old→new mapping |
|---|---|---|---|
| `integrations:verify` | keep | The integration contract doc's enforcement surface: canonical docs exist, per-integration README/credential env names/command files/setup_doc/secret-env, `_runner.ts` import boundary, no integration code under `.claude/` | exit 0. Fail-fast runner — flagged for U4 (below); check semantics all stay |
| `test:integrations` | keep (wiring changed per D6) | All unit/contract tests under `integrations/` run in the chain | `./integrations/tests/` → `./integrations/`: 12→13 files, 269→275 tests, `sshExec` describe block now executes. Old→new: same runner, wider glob; `bun test` only picks up `*.test.*` inside the dir tree |
| `integration` (`integrations/_runner.ts`) | keep | Canonical dispatch: write-acknowledgement, credential enforcement, session exchange — all proven by `runner.test.ts` | exit 0 via the 12-file suite |
| `browser-core:test` | keep | Whole unit+integration lane | 189 tests: 187 pass, 2 skipped (fixture-dependent). Requires `TMPDIR` short enough for <107-char socket paths — default akrogon TMPDIR exceeds it (environment limitation, recorded) |
| `browser-core:test-render` | keep | Integration lane subset | same run as above (`tests/integration/**/*.test.mjs` = the 7 integration files) |
| `test:e2e:satellite-live-replay` | open | Reader side of the live-replay env contract (`run-satellite-live-replay.ts` writes `SATELLITE_REPLAY_EVIDENCE_DIR` + `SATELLITE_REPLAY_SITES_JSON`) | Verified: hard-fails 127 without env; not a chain step. Keeps running in the replay lane; gate placement belongs to verify-aliases, not this leaf |
| `test:e2e:satellite-update-replay` | open | Same shape: `SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR` + `SATELLITE_UPDATE_REPLAY_PAGE_JSON` | Verified 127 without env |
| `test:ahrefs-client` (chain step) | keep, no split | Runs `_shared` ahrefs-client tests + `test-audit-journey-strategy` ahrefs-pull-runner tests | exit 0, 28 pass / 2 files. Both halves already pass together; `_shared` half judged by U1, foreign half untouched per D7. No wiring change |
| `test:redirect-continuity` (chain step) | keep | tsc strict over redirect-contract/propose/review/emit + inventory/verify scripts, then 26 fixture checks | exit 0, 26 passed |

### Boundary rows (plan listed; implementation note reassigns as foreign)

`test:motion-coverage`, `test:index-urls-runner`, `test:ahrefs-env-runner`, `test:script-execution-gate`, `test:mockup-prefix` — **not owned**: plan implementation note (2026-10-03) reclassifies them single-group site-build/content-design (dev-build-astro / dev-create-pitch / dev-index-urls / test-audit-*). No verdict recorded by this leaf; no edits.

## File verdicts — `integrations/`

| File | Verdict | Guarantee | Evidence / notes |
|---|---|---|---|
| `_internal/ssh.test.ts` | keep | sshExec retry/classification/timeout contract (retryable signatures → transport-error; auth failure no-retry; timeout beats retryable stderr; streaming bypass) | Was unreachable under `./integrations/tests/` glob (D6 confirmed). Now executes under widened script: 6 tests pass |
| `tests/hyperframes.test.ts` | keep | config-only (cli) integration registers without module; runner refuses dispatch | pass |
| `tests/lens.test.ts` | keep | Lens module contract: CSP metadata + README parity, CSP evaluator, doctor/pull/resolve, mint/rotate key secrecy (plaintext-free errors), write guards, upload path-safety + batching | pass. Exact rows pin named contracts (exchange bodies, writeCommands list, CSP table derived from the module — doc↔code drift net) |
| `tests/lens-closure-proof.test.ts` | keep | Closure authorization: latest-round rule, fingerprint recompute pin, evidence symlink escape, PATCH gating, substantive-literal verification | pass. Security/data guarantee |
| `tests/lens-verify-closures.test.ts` | **merge-replace** (1 of 7 scenarios) | Partitioning audit correctness | Old: byte-exact pin of the four `PARTITION_MEANING` sentences — no named byte consumer (README :195 documents partition semantics, not the sentences). New: asserts the four partition keys exist and each meaning string carries its `Resolved in Lens` semantics. Seeded-break transcripts below |
| `tests/portal.test.ts` | keep | Module guards, exchange payload = `{apiKey, requestedScopes}` exactly, key-kind typing, doctor probes, product-name hygiene (no `tamdoma`/`kadmeon` outside the host line — framework-unawareness guarantee of app-api-contract) | pass |
| `tests/portal-pull.test.ts` | keep | Read-path contract: exchange order, bearer token, verbatim bodies, error envelope codes, input validation before request | pass |
| `tests/portal-push.test.ts` | keep | Every push command refuses dispatch without `--agent-acknowledged-write true`; route/body/201 contracts; error propagation | pass. Money/write-safety guarantee |
| `tests/runner.test.ts` | keep | Config schema validation, profile resolution order, write-ack, artifact-dir scoping, credential tolerance, exchange lifecycle, registry cross-checks | pass |
| `tests/seo-spider.test.ts` | keep | Module shape, doctor check ordering + SSH-transport error routing, project/pull/resolve crawl behavior, artifact roots, full-tier exports | pass |
| `tests/seo-spider-shared.test.ts` | keep | Slug normalization, ssh param env mapping, manifest writers, export-tier contract | pass |
| `tests/seo-spider-subroutines.test.ts` | keep | Blueprint↔subroutine wiring and ingest↔triage category coverage parity (runtime-computed, not hardcoded) | pass. Note: several rows pin contract sentences verbatim — judged keep because the pinned text *is* the declared doc contract between ingest output and triage classification (a fixed reference), not style prose. If a future leaf wants these de-brittled, split per D8 |
| `tests/slug-escape.test.ts` | keep | `verify.ts` import-boundary regex: exact-slug match only, lookalikes rejected | pass. Guards the guard |
| `tests/fixtures/seo-spider/*.csv` (7 files) | keep | Fixture inputs consumed by `seo-spider.test.ts` `fixtureRoot` | Referenced at seo-spider.test.ts:16; suite passes |

## File verdicts — `.claude/browser-core/tests/`

| File | Verdict | Guarantee | Evidence / notes |
|---|---|---|---|
| `unit/adapter.test.mjs` | keep | Canonical command map, cdp/render routing, CLI envelopes | pass |
| `unit/back.test.mjs` | keep | normalizeBack input contract | pass |
| `unit/cdp-core-cli.test.mjs` | keep | Override command dispatch to daemon; "no stale Allow approval strings" scenario pins the removed approval-gate behavior | pass (the 2 dispatch scenarios failed only under the >107-char socket-path env issue) |
| `unit/cleanup-registry.test.mjs` | keep | drain semantics: reverse order, latest-writer, failure isolation, idempotency | pass |
| `unit/daemon-ownership.test.mjs` | keep | Ownership classification; refuses to kill foreign/unowned daemons | pass. Safety guarantee |
| `unit/discovery.test.mjs` | keep | Pin-file attach vs relaunch matrix; foreign `CDP_PORT_FILE`/`CDP_HOST` rejection; live-URL precedence | pass |
| `unit/errors.test.mjs` | keep | Error envelope: code, retryable, context, JSON round-trip | pass |
| `unit/geolocation.test.mjs` | keep | Coordinate parsing/rejection | pass |
| `unit/jsconfig.test.mjs` | keep (weak) | Pins `moduleResolution: node` of the typecheck scope | pass. Marginal pin of typecheck coverage; cheap, left unchanged |
| `unit/launch.test.mjs` | keep | Binary search order, locked flag set (never `--enable-automation`), profile dir 0700, failure paths, `--port` refusal | pass |
| `unit/override-commands.test.mjs` | keep | Viewport/UA/device/locale/timezone normalization | pass |
| `unit/port-override.test.mjs` | keep | Port pin write, profile-agreement refusals, unreachable/non-2xx/invalid-version failures, command refusal matrix | pass |
| `unit/prefix.test.mjs` | keep | Prefix resolution + display length contract | pass |
| `unit/press-key.test.mjs` | keep | Modifier fold + key validation | pass |
| `unit/reload.test.mjs` | keep | ignore_cache flag contract | pass |
| `unit/render.discovery.test.mjs` | keep | CHROME_PATH → well-known → PATH precedence; exhaustion error | pass |
| `unit/rendered-review-ops.test.mjs` | keep | emulate-media/script/wheel normalization; target-scoped routing | pass |
| `unit/render.test.mjs` | keep | Render/pdf option normalization, source-kind detection, CLI rejection of proto names | pass |
| `unit/runtime-dir.test.mjs` | keep | `BROWSER_CORE_RUNTIME_DIR` override contract | pass |
| `unit/scroll.test.mjs` | keep | Selector/delta shapes; IIFE builders route through JSON.stringify (injection escaping) | pass. Security |
| `unit/select-option.test.mjs` | keep | value-vs-label exclusivity | pass |
| `unit/stop-command.test.mjs` | keep | Stop success path + documented aggregated failure envelope | pass under TMPDIR=/tmp; 3 scenarios are the EINVAL victims under long TMPDIR (env, not test logic) |
| `unit/upload-file.test.mjs` | keep | Workspace-relative path enforcement; traversal rejection | pass. Security |
| `unit/wait-for-selector.test.mjs` | keep | State validation + timeout clamping | pass |
| `integration/launch.test.mjs` | keep | Real launch → pinned port → list attach; reuse | pass. Skips cleanly without a Chrome-family binary |
| `integration/port-flag.test.mjs` | keep | Real `--port` attach + env override | pass |
| `integration/render.contrast-evidence.test.mjs` | keep | `extractTextStyleEvidence`: scheme emulation before nav, role-color binding, unsupported compositing report | pass. Feeds the token-contrast gate |
| `integration/render.error-isolation.test.mjs` | keep | Launch/post-attach failures rewrap as `RenderFailedError` | pass |
| `integration/render.launch.test.mjs` | keep | Real render smoke + observable NDJSON field contract | pass |
| `integration/render.parity.test.mjs` | **advisory** | CDP vs committed Playwright oracle tolerances | Named signal user: the `06-unify-render-engine` implementer — the harness resolves `issues/*-06-unify-render-engine/implementation/parity-fixtures`, which is not in this checkout; observed skipping ("parity fixtures not present in this checkout"). As a merge-gate check it is vacuous; render-path blocking coverage stays with `render.launch`/`render.error-isolation`/`render.contrast-evidence` (all pass) |
| `integration/render.pipeline.test.mjs` | **advisory** | Render dimension/format contract over parity fixtures | Same fixture dependency and same covering tests; observed skipping |
| `integration/wheel-scroll.test.mjs` | keep | Real headless scroll (scrollY changes) | pass under TMPDIR=/tmp |
| `e2e/satellite-live-replay.spec.mjs` | open | Status codes, internal links, 404 bytes, console errors, `_astro` leak, review-block evidence links — inside the replay run | Needs `SATELLITE_REPLAY_*` env written by `run-satellite-live-replay.ts`; verified the script's env guard (127). Stays in the replay lane |
| `e2e/satellite-update-replay.spec.mjs` | open | Redeployed page serves refreshed text, no console errors | Same, needs `SATELLITE_UPDATE_REPLAY_*` |
| `helpers/render-harness.mjs` | advisory | Fixture resolution/static server/image compare for the two advisory suites | Conditionally imported by exactly those two files; absent fixtures → controlled skip, any other import error fails loudly (proven by `render.pipeline.test.mjs` first test) |
| `unit/.gitkeep`, `integration/.gitkeep` | n/a | Directory placeholders, not test files | — |

## Merge-replace proof: PARTITION_MEANING byte-pin → semantics check

Old check (`lens-verify-closures.test.ts`, "pins every partition meaning string byte-exactly") pinned four human-facing sentences byte-for-byte. No byte-exact consumer exists: `verify-closures.ts` writes them into the audit artifact as explanations; README:195 documents partition *semantics*. Replacement asserts the four keys exist and each value carries its Resolved-in-Lens semantics. Old check removed in the same edit.

Seeded break A — delete `resolvedWithoutSuppliedProof` key from `PARTITION_MEANING` in `integrations/lens/commands/verify-closures.ts`:
```
bun test ./integrations/tests/lens-verify-closures.test.ts → exit 1
(fail) verify-closures reports every partition meaning string with its Resolved-in-Lens semantics
  - Expected  - 1
  + Received  + 0
```

Control B — benign rewording of `resolvedWithSubstantiatedProof` (`'Resolved in Lens — evidence supplied and every assertion verified against the deliverable bytes.'`): new check passes (7 pass / 0 fail) where the old byte-pin would have failed — proves meaning-check, not byte-pin.

Restored run — `git checkout -- verify-closures.ts`, rerun: 7 pass / 0 fail, 31 expects.

## Fail-fast runners

| Runner | Location | Cases | Classification |
|---|---|---|---|
| `integrations/verify.ts` | main loop | see check list below | **fail-fast, confirmed** — every check throws on first violation; later checks never evaluated. Brief's line refs (13/27/41/51/80) match the throw sites, modulo small drift: current file throws at 13 (`ensureExists`), 25 (`assertImportBoundary`), 41 (README guard), 51–53 (env name), 79–80 (`.claude/integrations` guard) plus per-integration `ensureExists` calls at 46/59–61/66/70 |

### `integrations/verify.ts` check list (exact, source order)

1. `integrations/docs/README.md` exists — :35 (throw via `ensureExists` :13)
2. `integrations/docs/app-api-contract.md` exists — :36
3. `integrations/docs/integration-contract.md` exists — :37
4. `integrations/docs/add-integration.md` exists — :38
5. `integrations/README.md` must NOT exist — :40–42
6. `loadRegistry(repoRoot)` — :44 → `_internal/registry.ts` (collects ALL config/module errors into one throw at registry.ts:156, but aborts every later verify.ts check)
7. Per integration (:45–72): `README.md` exists (:46); every profile's `api_key_env` matches `^[A-Z][A-Z0-9_]*$` (:50–54); declared commands ⇒ `index.ts` + `commands/<cmd>.ts` exist (:58–62); declared `cli` ⇒ `setup_doc` exists (:65–67); no module ⇒ `secret-env.md` exists (:69–71)
8. Per integration: `_runner.ts` import boundary — only `integrations/<slug>/index` importable (:74–77, throw :25–29)
9. `.claude/integrations` must not exist (:79–81)

### Other runners classified

- `integrations/_runner.ts` — **n/a (not a check runner)**: single-command dispatcher; first-error abort is correct by design. Callers: the `integration` package script (canonical entrypoint), and `runner.test.ts`/`hyperframes.test.ts`/`slug-escape.test.ts` which exercise it in-process.
- `integrations/lens/commands/verify-closures.ts` — **n/a (not a check runner)**: audit command; already partitions every annotation before reporting (no early abort over the annotation set).
- `integrations/verify.ts` callers: `package.json` `integrations:verify` → `framework:verify:core` chain; docs instruct direct runs (`add-integration.md:15`, `test-guide.md:167`); `slug-escape.test.ts` spawns it per case. No wrapper hides its output.
- browser-core runners: `node --test --test-concurrency=1` (`browser-core:test`, `browser-core:test-render`) — **collect-all**; playwright for the e2e specs — **collect-all**.

## Already collect-all

- `integrations/_internal/registry.ts` `loadRegistry` — accumulates per-slug errors, single throw listing all (registry.ts:156).
- All `bun test` and `node --test` suites — runner-reported per-file results.
- `test:redirect-continuity`'s fixture script — prints every PASS/FAIL then summarizes (26 rows observed).
- `test:ahrefs-client` — `bun test` collect-all.

## Environment note (evidence for the 6-failure run)

Under akrogon's `TMPDIR=/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a`, every test that builds a Unix socket under `mkdtempSync(tmpdir())` exceeds the 107-char `sun_path` limit → `listen EINVAL` (6 fails: wheel-scroll, 2×cdp-core-cli dispatch, 3×stop-command). `TMPDIR=/tmp` → all pass. Environment limitation, not a test defect; recorded rather than repaired (repair = shorter socket/dir naming — out of audit scope).
