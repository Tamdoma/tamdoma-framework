# Review A: test-run-isolation (initial, blind)

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`. Reviewed head: `f95cdf5818` (tree identical to verified `7c9bb7657b` plus one empty trailer-only commit).

## Verification evidence

- `akrogon verify` green receipt on `7c9bb7657b`: `check-setup-1796220806047-738658.log` (0), `check-cheap-1796220844097-738658.log` (0). The later commit `f95cdf5818` is empty (trailer-only), same tree — no fresh run needed.
- Criterion proofs on the reviewed tree (post-rebase, post-correction), all exit 0: `check-crit1-final-1796220696005-700362.log`, `check-crit2-final2-1796220711406-700477.log`, `check-crit3-final2-1796220711578-701600.log`, `check-crit4-final2-1796220715561-701719.log` (7/7 probes).
- The crit4 green-run count is non-vacuous: the child worker-response run executes 14 real tests (independent plain run reproduced 14/14 pass, 4.6 s wall, zero `site-*` roots in the pinned TMPDIR).
- crit1 red-first evidence after the correction: `check-crit1-red-after-correction-1796215462943-2508452.log` — red on the unfixed preload for the right reason (`set-by-y` crossing file boundaries), green after the re-exec landed.

## Diff reviewed against plan/design/brief

- Preload (D1/D2): re-exec block first, exact-`test` first-positional guard, skip list `--isolate/--no-isolate/--test-worker/--parallel/--parallel=*`, `argsAfterTest` slice correct (the subcommand is the first `test` element because everything before it is dashes), `spawnSync` with inherited stdio/env, exit `child.status ?? 1`, silent no-op without `/proc`. GIT_CEILING overwrite, realpath. Matches the locked decisions byte-for-intent.
- `indexOf('test')` vs the design's final-shape trap: correct here — the script-arg trap (`bun --preload p script.ts test`) is excluded because the first positional is the preload path, never `test`, and criterion 2e proves both shapes with exact-once markers.
- Site fixes S1–S6: every probe anchor verified present exactly once in the fixed files and every injection lands inside the protective region the fix added (traced each: worker-response module-top and bootWithStaticBuild, emdash-build-site nested try, media-range/upload-review bootModule hoists, slowFixture create-edit-return try). Test bodies, expectations and boot logic byte-identical; restructure-only diffs.
- `teardown-timeout.test.ts` constraint kept: worker-response `afterAll` keeps `60_000`. `fixture-dispose.test.ts` untouched. `using` nowhere. No library change beyond the D4 comment.
- D4 comment: states node/plain-`bun` scope and never-`bun test`, agrees with `fixture-dispose.test.ts` lines 1–12.
- Test-Change trailers present on every test-file commit; the phase citation guard passed.
- Proof freshness: every criterion proof re-ran after the implement-end rebase and after the test correction; no green run predates its inputs.
- No model-choice gates or proxies anywhere in the diff; the proofs assert process state, exit codes, output presence and filesystem counts — mechanical.

## Docs

No documented behavior changed: `.claude/hooks/AREA.md`'s preload line ("installs the spec sandbox … bun test must run from the repo root") stays true as written; no doc instructs isolation-flag habits, so nothing is stale. The behavior change is internal to that statement, as the plan judged.

## Lessons

No LESSONS.md line removed — correct, the design retires none (subfolder runs skip the preload, `Bun.spawnSync` git children do not inherit the ceiling, timeout residue stays).

## Findings

No Fixes.

### Nits

- N1 — `--no-orphans` kills detached children at parent death mid-run, broader than the design's run-end framing. Evidence: probe (`$TMPDIR/noorphans-probe`, bun 1.4.5): a detached grandchild of a lane is alive before the lane's SIGKILL and dead 1.5 s after, while the test file is still executing; under plain `--isolate` it survives. Consequence today: browser-owner's three SIGKILL/SIGTERM-lane cases can never pass in a plain ad-hoc `bun test` run of that file (each burns its 120 s timeout; `check-obs3-detached-multifile-1796215927916-2532281.log`), though they pass in the scripted `--isolate` shape and inside cheap verify. Deferred because the leaf's locked decisions accept detached-child death by design ("a test whose child must outlive the run is itself a leak") and no repair exists inside the descendant tree; the report records the mismatch for review. Promotion evidence: a real workflow whose mid-run detached child must survive its parent and cannot adopt the scripted `--isolate` shape.
- N2 — runtime flags before `test` are silently dropped by the re-run (`bun --smol test`, `bun --bun test` re-run without the flag; `bun --cwd x test` never re-execs at all because the flag value becomes the first positional). D10 locks this ("none can exist meaningfully"), and the trap is rarer than the ordering bugs the leaf fixes. Promotion evidence: a seat or script actually invoking `bun test` with a leading runtime flag in this repo.
- N3 — probe-anchor-driven style contortions: the column-0 catch brace in `slowFixture` and the misindented nested double-try in emdash-build-site exist only because the copy-patch probes anchor on byte-exact strings. Functional and probe-verified, but the coupling means a future style cleanup silently changes what the probe injects (the probe does fail loudly on anchor drift — mitigation already present). Promotion evidence: an actual misleading injection or a needed refactor blocked by the anchor shape.
- N4 — pre-existing leak outside scope: a `Bun.build` failure inside `bootWorker` after its mkdtemp leaks the half-created workerDir in media-range/upload-review worker boots (noted by the U3 worker; exists on base too, not in the design's site list). Promotion evidence: an observed leaked `media-range-worker-*`/`upload-review-worker-*` dir in practice.

## Verdict

nits
