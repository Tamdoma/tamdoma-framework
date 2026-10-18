# Implementation report: dilutor-liveness

## Base and head

- Base (AKROGON_BASE): `5319be6502399d03d1aa668cfd3b963a0cb1afb2` (origin/main)
- Head: `52ac3b7fb` (check.fix round 3: F2 repaired)
- Refreshes: rebase onto `origin/main` before wave 1 (no move, old base `a050863d7`); after wave commits (no move); check.fix round 1 `a050863d7`→`77cde526f` (prior head `6c99a07f0`→`45eb6c91a`-series); check.fix round 2 `77cde526f`→`5319be650` (prior head `d784358a9`→`d50c1fbca`-series). Prior reviewed base `77cde526f`, prior reviewed head `3adf43332`; handed-off base `5319be650`, handed-off head `d50c1fbca`.
- `akrogon` repo-wide breakage during round 1: `shown-prop-coverage`'s `state.yaml` carried `reported:`/`notes:` keys no released `stateSchema` accepts, ZodError on every command. Stripped them; the note text already lived in that leaf's `notes.md`. `akrogon` healthy after.

## Commits

- `2467dd8fb` test(dilutor-liveness): red tests for real dilutor liveness probes (plan.synthesis)
- `eb1c32943` feat(dilutor-liveness): probe distinct dilutor urls over direct http (worker U1)
- `513ccf069` docs(dilutor-liveness): name direct HTTP and document the real probe contract (worker U2)
- `b35d1c4b6` test(dilutor-liveness): hold fixture server sockets past the probe timeout (A's cited correction, `Test-Change` trailer)
- `f3580bbca` test(dilutor-liveness): reproduce malformed redirect evidence loss (B's repro for review-A F1, `Test-Change` trailer)
- `45eb6c91a` fix(dilutor-liveness): record malformed redirects as dead (B's repair of review-A F1)
- `3adf43332`/`43c1b0277` test(dilutor-liveness): cover the 401 unverified outcome (A's check.fix case for B-F1, `Test-Change` trailer)
- `295f1b327` test(dilutor-liveness): serve fixture audits controlled loopback answers (A's M5 fixture repair, `Test-Change` trailer)
- `d50c1fbca` fix(dilutor-liveness): rebase probed origins under a fixture env seam (A's M5 seam — later rejected as review-B F2 and removed by `52ac3b7fb`)
- `6c326c16e`, `6e26118b6` test(dilutor-liveness): Test-Change citation commits
- `f0dad530c` test(dilutor-liveness): reproduce parallel stub owner exit (B's F3 repro)
- `5e8f5e606` fix(dilutor-liveness): give fixture processes owned loopback servers (B's F3 repair)
- `87cf6fc63` test(dilutor-liveness): control manifest-URL transport inside fixture code (A's F2 correction, `Test-Change` trailers)
- `52ac3b7fb` fix(dilutor-liveness): probe manifest URLs as written; drop the env seam (A's F2 product revert)

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `loadDilutors` + `ArtifactLoadStop` + `DilutorsFile` imports; `DilutorManifest` removed; `checkDilutorLiveness` rewritten async: real manifest read, dedup with `cited_by`, manual-redirect probe (5 hops, visited-set loop detection, `URL.canParse` guard classifying malformed `Location` as `redirect_invalid_location`), `AbortSignal.timeout(20000)`, browser UA, worker pool on `config.dilutor_liveness_concurrency ?? 4`, one retry on timeout/connection/5xx with 50 ms gap, `cf-mitigated` challenge check on every hop, live/challenge/unverified/dead taxonomy, `CheckResultHalt` for `DILUTOR_LIVENESS_UNVERIFIED` (precedence) and `DILUTOR_LIVENESS_FAILED` (incl. zero-URL), loader adapter `ArtifactLoadStop`→`AuditHalt`; dispatch awaits and returns; `dilutors.json` out of `requiredInputPaths` (D6).
- `.claude/skills/test-audit-satellite-network/scripts/check-dilutor-liveness.ts` — header names direct HTTP and the halt codes.
- `.claude/skills/test-audit-satellite-network/SKILL.md`, `subroutines/validation/check-dilutor-liveness.md` — direct HTTP named; probe/retry/halt semantics documented.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — real 0.1.0 `dilutors.json` everywhere, fixture `Bun.serve` outcome matrix (`idleTimeout: 60`), 12 `dilutor liveness *` cases.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — allocator/swap manifest legs, dedup, redirect, malformed-redirect, challenge, 401, env-origin rebase, 403/404, detection-limit and doc assertions.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts` — process-owned loopback `Bun.serve` (assigned port, `unref()`d, closed on exit) + `ensureDilutorLivenessStub()` which idempotently patches the fixture process's `fetch` to reissue non-loopback requests against the stub (same path/query); the audit keeps requesting manifest URLs verbatim.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `trap()` allows loopback only; `execAuditSites` activates the stub.
- `.claude/skills/dev-render-satellite/test/{render-fixture-run,chrome-copy-e2e-run,site-nav-e2e-run,contact-page-e2e.test}.ts` — stub activation; fabricated held site's `{ urls: [] }` replaced with a current-shape manifest.

## Check.fix repairs

- Review A F1 (malformed `Location` crashed the audit): repaired by B in `f3580bbca` + `45eb6c91a` (`redirect_invalid_location`, dead, one attempt).
- Review B F1 (final-401 outcome untested): repaired by A in `43c1b0277` — `/unauthorized` 401 fixture + full halt assertion. Red proven against the deliberate `status === 401` removal (`check fix-a-401-red: 1`).
- Merge M5 (e2e fixtures probe recorded public URLs): repaired by A in `295f1b327` + `d50c1fbca` (env seam), superseded by the F2 correction in `87cf6fc63` + `52ac3b7fb` (fixture-owned fetch patch; production probes manifest URLs verbatim). A config-key variant was rejected first because `satellite-network-config.json` feeds `configHash` and reseeds persona/sitemap draws (produced `route_page_missing`). Whole-network runner's `NETWORK_TRAP` still blocks all non-loopback calls.
- Review B F3 (shared fixed port borrowed across parallel fixture processes): repaired by B in `f0dad530c` + `5e8f5e606` (per-process dynamic port, exit cleanup).
- Review B F2 (production env seam passed an unrequested server as liveness): repaired by A in `87cf6fc63` + `52ac3b7fb`. Transport control moved entirely into the fixture helper's `fetch` patch; the corrected boundary case asserts `url` and `final_url` stay the manifest URL.

## Commands and results

| Command | Result | Log |
|---|---|---|
| `akrogon run-check --name fix-a-override-red -- bun test .../dilutor-liveness.test.ts -t LIVENESS_ORIGIN` (product seam stashed) | 1 fail (DILUTOR_LIVENESS_FAILED, connection_failure — proves red) | `check fix-a-override-red: 1 implementation/check-fix-a-override-red-1792309588455-497630.log` |
| `akrogon run-check --name fix-a-render-suite -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` on `52ac3b7fb` | 168 pass, 0 fail (~30 s) | `check fix-a-render-suite: 0 implementation/check-fix-a-render-suite-1792312155622-3170055.log` |
| `akrogon run-check --name fix-a-fixture-network -- bun .../run-fixture-network.ts` on `52ac3b7fb` | RUN ok; D13 determinism 356 files, 0 mismatches; POOLS/CONTRACT/BOUNDARY/NEGATIVE/RENDERED_PAIRS PASS | `check fix-a-fixture-network: 0 implementation/check-fix-a-fixture-network-1792312163643-3222163.log` |
| `akrogon run-check --name dilutor-liveness-test` on `52ac3b7fb` | 12 pass, 0 fail | `check dilutor-liveness-test: 0 implementation/check-dilutor-liveness-test-1792312165846-3233437.log` |
| `akrogon run-check --name verify -- sh -c 'flock ... bun install ... && akrogon guard own-modules && sh -c bun run framework:verify'` (B's required merge command, verbatim) on `52ac3b7fb` | `verify-stage framework:verify:core wall_time=745.9s exit_code=0` | `check verify: 0 implementation/check-verify-1792313022655-3233723.log` |
| `akrogon verify` on `d50c1fbca` | `verify cheap: 0`, `verify leaf: green` | `implementation/check-cheap-1792309640503-504998.log` |

Merge-run SHAs from B's note for the next merge attempt: rebase target/built_on `10aa51d8823b0d7b5a25b71d376d23b5a5221832` (now `5319be650...` after this pass's refresh), prior rejected top `d784358a98c1c2be31bb1f6a747a218bcf2c47c0`.

## Done-criteria proof

- C1 producer+swap manifests read, dedup, one retry, bounded hops: allocator/swap/dedup unit cases + run-fixtures dedup/loop/hop cases, green on `d50c1fbca`.
- C2 only clean 2xx passes, redirect keeps both URLs: redirect cases in both files, green.
- C3 challenge/401/403/429 → unverified, not dead; header-only detection documented: `cf-mitigated`, 401, 403/429 cases green; detection-limit test green.
- C4 404/5xx/timeout/conn/loop/hop-limit/malformed-location → dead with reasons: run-fixtures + malformed-redirect case green.
- C5 missing/invalid file → loader codes via per-site failure path; per-URL evidence readable post-rename: missing/invalid/mixed cases green.
- C6 direct HTTP named, no browser claim: doc-assertion green.
- M5 (merge): real producer manifests now reach liveness under controlled loopback answers; render suite 168/168, fixture-network run green incl. D13, full `framework:verify` green.

## Known limitations and flags for B

- `test:remote-image`'s `[FAIL] no network attempts` line is an expected negative control inside `proxy-control.js` (asserts the injected build fetch exits 1), not an unresolved red check — B confirmed (E5).
- Challenge detection is `cf-mitigated`-header only; stated in evidence `challenge_detection` and the subroutine doc (preserved limitation R5).
- The `/hang` fixture case costs ~40 s inside the per-site suite.
- `details.requests` counts probe attempts; redirect hops not double-counted.
- Fixture stub patches `fetch` process-wide inside fixture runners; loopback requests pass through, all other requests are answered by the stub. It is fixture-owned code; production has no seam and probes manifest URLs verbatim.
- No env values required; `akrogon status` `Missing:` lines absent.

## Unverified criteria

None.
