# Report: lighthouse-floor-delivery

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df` (`AKROGON_BASE`).
Committed head: `280903a5d2df9e37563f268956934ecf1615d3b2`.
Mode: delegated, `implement: subagents`; plan wave 1 ran all three units in one
wave (disjoint paths, no shared resource).

## Branch

- `e93890167d` test(lighthouse-floor-delivery): compression negotiation and run-policy criterion tests (planning commit, Test-Change trailers)
- `713b3faffe` feat(lighthouse-floor-delivery): negotiate br/gzip in serveStatic for compressible text (U1 worker `ecb05ab66a` cherry-picked)
- `bad01ec432` feat(lighthouse-floor): best-of-three run policy with LIGHTHOUSE_ENVIRONMENT verdict (U2 worker `e39adf1bf9` cherry-picked)
- `280903a5d2` docs(dev-build-astro): document LIGHTHOUSE_ENVIRONMENT verdict in post-build-gate (U3 worker `8b1252fee2` cherry-picked)

Refresh before units: already on `origin/main` tip; no rebase needed.
Refresh after last unit: still on tip; branch unchanged.

## Changed files and reasons

- `.claude/skills/_shared/libraries/static-http.mjs` — `COMPRESSIBLE_EXTENSIONS` (nine text extensions), `COMPRESS_MIN_BYTES = 50`, `accepts()` token+q parsing, br(q5)/gzip/identity negotiation on the final post-transform 200 body, `vary: accept-encoding` on eligible responses, explicit `content-length` on 200, header comment stating the negotiation (D1–D5, D12).
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` — `MAX_PAGE_RUNS`/`ENVIRONMENT_BENCHMARK_MAX` constants and exports; `routeLine` gains `score`/`benchmarkIndex`/`load1`; new `decidePageRun` (scoreMissing → pass → environment → rerun → floor, floor reporting the best run); `main()` reruns per decision, `environment` prints `LIGHTHOUSE_ENVIRONMENT:<route>` and exits 1 without remaining pages (D6–D8).
- `.claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs` — provenance comment: recaptured fixtures are served compressed (D10).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — `lighthouse-floor` bullet, report-template line and Failure Recovery row name `LIGHTHOUSE_ENVIRONMENT` as a measurement result with the one-rerun-then-operator remedy (D9, criterion 3).
- `.claude/skills/_shared/libraries/static-http.test.ts`, `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — planning-pass test additions (commit `e93890167d`).

## Worker returns

- U1 (Gandalf): commit `ecb05ab66a`, `check u1-static-http: 0`; 11/11 pass. Noted `vary` only on eligible responses, matching the plan.
- U2 (Merry): commit `e39adf1bf9`, `check u2-policy: 0`; 7 pass / 3 filtered (real launches left to A per brief).
- U3 (Sam): commit `8b1252fee2`, `check u3-doc: 0`; `LIGHTHOUSE_ENVIRONMENT` at three locations.

## Proof results (all on head `280903a5d2` unless noted)

| Criterion | Command | Result | Wall time |
|---|---|---|---|
| 1 | `akrogon run-check --name pick-u1-tests -- bun test --isolate ./.claude/skills/_shared/libraries/static-http.test.ts` | `check pick-u1-tests: 0`, 11/11 | seconds |
| 2 | `akrogon run-check --name criterion2-full-suite -- bun run test:lighthouse-floor` | `check criterion2-full-suite: 0`, 10/10 incl. both real Lighthouse launches (9.6s + 32.0s each, launch budget test pass) | 42s |
| 2 (policy subset on pick) | `akrogon run-check --name pick-u2-tests -- bun test --isolate -t "policy|verdict|fixture|selection|registry" ...` | `check pick-u2-tests: 0`, 7 pass | seconds |
| 3 | `akrogon run-check --name pick-u3-doc -- grep -cn "LIGHTHOUSE_ENVIRONMENT" ...post-build-gate.md` | `check pick-u3-doc: 0`, 3 hits | seconds |
| consumers | `akrogon run-check --name consumers-libraries -- bun test --isolate static-http + page-measure{,-lifecycle,-full-id} + satellite-site-capture` | `check consumers-libraries: 0`, 59/59 | 131s |
| consumers | `akrogon run-check --name consumers-verify-render -- bun test --isolate file-format-capture site-capture package-menu menu-photo-release` | `check consumers-verify-render: 0`, 23/23 | 2s |
| consumers | `akrogon run-check --name consumers-probes -- bun test --isolate --timeout=150000 playback-probe motion-probe-visibility` | `check consumers-probes: 0`, 7/7 | 65s |
| checks | `akrogon verify` (head `280903a5d2`) | `verify leaf 280903a5d2df9e37563f268956934ecf1615d3b2: green` | minutes |

Logs: `implementation/check-*.log` and `capture-*` pairs under this folder.

## Known limitations

- `load1` reads `os.loadavg()[0]`, which returns `[0,0,0]` on non-Linux hosts; the field prints `0` and stays present (plan D6).
- `main()`'s `environment` and `floor` exit paths are proven at `decidePageRun` level and by `main`'s unconditional per-run print + constant exit paths; no live gate run emits them on fixture pages (the two real launches are pass and runner-failure, per the standing launch budget).
- `.xml`/`.txt` keep `content-type: application/octet-stream` while compressing (plan D1); consumer suites reading bytes through `fetch` decode transparently.
- No doc needed beyond `post-build-gate.md`; no env vars, grants or operator actions.

## Unverified criteria

None.

## check.repair — 2026-10-29, slot B

Head: `23cf90357b11132519ad975934cb5e59250163c8`. Repaired review A's F1 in one docs-only commit: the Lighthouse checklist now prohibits PASS on `LIGHTHOUSE_ENVIRONMENT`, requires one quiet-machine rerun, and sends a second environment result to the operator. No product or test inputs changed.

Criterion 3's planned text inspection was repeated successfully (`check b-repair-doc-proof: 0 implementation/check-b-repair-doc-proof-1793277137967-1910721.log`); criteria 1 and 2 retain their unchanged-input green proofs above. `akrogon verify` is green on the repaired head, receipt `9f9e81ec-f29e-4bc4-8bdd-e9e1a62d8d30`, with `check cheap: 0 implementation/check-cheap-1793277204335-1933912.log`. Before/after evidence and the retained Nit are in `review-B.md`. No handoff or operator action remains.

## Merge red — 2026-10-29, slot B

Attempt: `ca689cde-01e5-4d58-b949-1560c9c648a7`. The command rebased the six unchanged leaf patches from prior head `23cf90357b11132519ad975934cb5e59250163c8` onto `ce138ba63478e5b7c7b2ef732d08e257042187dc`, producing rejected head `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`. B computed range-diff and found all six equivalent. No B merge repair was made.

`akrogon verify --attempt ca689cde-01e5-4d58-b949-1560c9c648a7` failed twice on that unchanged rejected head. The configured command was `bun run framework:verify`. Both failures were in `test:variant-parity`:

- Run `4fc63628-4ba2-4dbf-9ed7-7eaa51b7d607`, `implementation/check-verify-1793277684425-2128243.log`: fixture `fail-fallback-never-runs` unexpectedly also failed native `tail/reveal`, opacity end expected 1, got 0.083225.
- Retry `75b60030-1bcc-407a-9bc1-344f140d9144`, `implementation/check-verify-1793278033761-2344550.log`: fixture `scroll-reveal` failed native `hero/bar-fill`, opacity end expected 1, got 0.25.

The required `akrogon verify --attempt ca689cde-01e5-4d58-b949-1560c9c648a7 --known-red` comparison (run `aa8ce797-f483-4a7d-bfc3-867d325d63af`) failed its allowance: it reused completed green base run `f40cff05-2e56-44af-b773-623b84dbecd3` at `ce138ba63478e5b7c7b2ef732d08e257042187dc`, where both named cases passed. B read all relevant head/base logs and found complete runners. No base-red issue was filed.

Handed to A as F2 in `review-B.md`. Narrow reproduction: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`, through run-check, preserving the rejected-head red and subsequent repaired-head green evidence. This script uses its own server and is untouched by the leaf, so the suspected animation timing cause is not established as a leaf regression. No push occurred. Requested phase: `check.fix`.

## check.fix — 2026-10-29 (merge red, attempt ca689cde-01e5-4d58-b949-1560c9c648a7)

Rejected run: `akrogon verify --attempt ca689cde-01e5-4d58-b949-1560c9c648a7`
(`bun run framework:verify`), exit 1, on rebased head
`c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4` over base `ce138ba63478e5b7c7b2ef732d08e257042187dc`.
Failing output (from `review-B.md`, logs
`implementation/check-verify-1793277684425-2128243.log` and
`implementation/check-verify-1793278033761-2344550.log`):

> [FAIL] native:scenario:tail/reveal — opacity end: expected 1, got 0.083225
> [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
> (retry) [FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill

Reproducing command: `akrogon run-check --name <label> -- bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`
(the narrowest failing command on run-check; run-check refuses the configured
merge command itself).

Results on the rejected head `c094aa0b3a` (resolved rebased head, unchanged by this pass):

- `check variant-parity-repro: 0` — full self-test PASS, log `implementation/check-variant-parity-repro-1793278222426-2632266.log`.
- `akrogon verify` on `c094aa0b3a`: `verify leaf c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4: green` (fresh `checks` receipt for this head).
- `check variant-parity-rerun: 0` — second consecutive green self-test, log `implementation/check-variant-parity-rerun-1793278315098-2649609.log`.

Judgment: the two merge-time reds hit different fixtures with different opacity
mid-transition observations on back-to-back runs of an unchanged head, while the
same command is green three times including inside a full `framework:verify`
receipt; the unit is timing-sensitive, uses its own private HTTP server and
imports nothing this leaf touched. Green reproducing command → no repair was
needed and no commit was made. Done-criterion proofs keep their earlier green
runs: the only repair since them (`post-build-gate.md` one line, criterion 3
doc) changed no test, proof command or input, and criterion 3 was re-proven by
B's `check b-repair-doc-proof: 0`. Nothing is filed: no demonstrated base red —
B's known-red base run at `ce138ba634` was green for this unit.

No branch refresh moved the head during this pass (`origin/main` tip unchanged
at `ce138ba634`).

## Second merge red — 2026-10-29, slot B

Attempt: `c71d9660-f8c4-4941-84ed-4e0eb908d515`. Applied base/head: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` / `1a77290247a0bad9729718ed8de6a8136fca14af`. B computed range-diff from prior base/head `ce138ba63478e5b7c7b2ef732d08e257042187dc` / `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`: all six patches remain equivalent. B made no code or expectation changes.

`akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515`, configured command `bun run framework:verify`, failed twice on that unchanged head:

- Run `94efa042-7520-4603-9161-53cb19c2e941`, log `implementation/check-verify-1793280448086-3551371.log`: `capture enforces its settle bound while a load handler blocks page tasks` in `deploy-core.test.ts` expected elapsed `< 1800`, received `2441`.
- Retry `07188684-48f8-4aea-b5b2-359ef82a4e9d`, log `implementation/check-verify-1793280741512-3746057.log`: `capture waits for the current document load after a previous document loads during goto` expected hash `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined` because the expected loaded response was absent.

Both runs completed 575 capture/deploy suite tests with one failure each. The tests use private HTTP fixture servers and capture code untouched by this leaf; a leaf regression or shared cause is unproven.

`akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515 --known-red` (comparison `23d4b418-b77b-4878-8b48-dd21defbfa32`) returned exit 1. It reused completed green base run `52286b25-f919-4263-bd09-8af62d07c3e4` at the compared base, where both named tests and all 575 suite tests pass. B read head/base logs and rejected the known-red allowance. No base-red issue was filed.

Handed to A as F3 and F4 in `review-B.md`. Narrow reproducing command, through `akrogon run-check`:

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks|capture waits for the current document load after a previous document loads during goto'
```

No push occurred. Requested phase: `check.fix`.

## check.fix — 2026-10-29 (second merge red, attempt c71d9660-f8c4-4941-84ed-4e0eb908d515)

Rejected run: `akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515`
(`bun run framework:verify`), exit 1 on rebased head
`1a77290247a0bad9729718ed8de6a8136fca14af` over base
`a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`. Failing outputs (from
`review-B.md`, logs `implementation/check-verify-1793280448086-3551371.log` and
`implementation/check-verify-1793280741512-3746057.log`):

> `capture enforces its settle bound while a load handler blocks page tasks` —
> elapsed 2441ms against `< 1800` (deploy-core.test.ts:10173)
> (retry) `capture waits for the current document load after a previous document
> loads during goto` — expected loaded-response hash absent (deploy-core.test.ts:10259)

Reproducing command (narrowest on run-check, from `review-B.md`):

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks|capture waits for the current document load after a previous document loads during goto'
```

Results on the rejected head `1a77290247` (resolved rebased head, unchanged by this pass):

- `check deploy-core-repro: 0` — both named tests pass (618ms, 908ms), log `implementation/check-deploy-core-repro-1793280881561-4023897.log`.
- `akrogon verify` on `1a77290247`: `verify leaf 1a77290247a0bad9729718ed8de6a8136fca14af: green` (fresh `checks` receipt).
- `check deploy-core-rerun: 0` — second consecutive green run (603ms, 985ms), log `implementation/check-deploy-core-rerun-1793280916343-4072355.log`.

Judgment: both merge-time reds are elapsed-time/event-timing observations in
tests using their own `serveHttp` fixture and injected browser — neither file is
in this leaf's diff and neither path imports `static-http.mjs` or the floor
gate; each red ran all 575 suite tests with exactly one flaky failure, a
different test each run, and the same cases are green twice narrowly plus inside
the green leaf receipt. Green reproducing command → no repair and no commit.
Done-criterion proofs keep their earlier green runs: main's `ce138ba634..a6e02d5fc4`
commits touched `site-design`, render-satellite and satellite-network surfaces
only — no proof input of this leaf. Nothing filed: no demonstrated base red
(B's known-red base run at `a6e02d5fc4` was green for these tests).

This is the second consecutive flaky-merge return (variant-parity, then
deploy-core). The pattern — one timing-sensitive test per full run, different
each time, green in isolation — points at host load during the parallel merge
verify, not at this leaf. If a third attempt flakes the same way, that is itself
evidence for the operator that merge verification on this host is load-limited.

## Solo merge verification — 2026-10-29, slot B

Attempt: `87f87dc9-7c90-45d0-96a6-3761ad78018f`. B rebased prior base/head `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` / `1a77290247a0bad9729718ed8de6a8136fca14af` onto `ab759413c1ce4821b999bc0df968bb7680b95665`, resolving one docs conflict by retaining main's first-paint photo-candidate guidance and this leaf's Lighthouse guidance. Resolved head: `654f303d19606ab266839d02b757a54035b5e709`. B recorded the range-diff before checks in `review-B.md`; five patches are equivalent and only the docs patch's adjacent context differs. No product/test expectation change was required. Retired-lesson helper returned `none`.

Full `akrogon verify --attempt 87f87dc9-7c90-45d0-96a6-3761ad78018f` passed on this resolved head: merge receipt `c8512697-9fe2-4790-a7cd-ee6d490c96e9`, `bun run framework:verify` exit 0, log `implementation/check-verify-1793281757620-147066.log`. Both stages and the previously intermittent variant-parity/capture cases passed within this full run. The final `merged --check` gate returned `ok` (`check b-solo-merge-gate: 0 implementation/check-b-solo-merge-gate-1793281788407-368058.log`). No known-red allowance, filtered merge run or weakened expectation was used. Final push/completion remains owned by akrogon.
