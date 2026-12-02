# test-isolation rebuttal: slot C

Date: 2026-12-02. Bun 1.4.5, git 2.56.1. Probes ran in the session scratch folder outside the checkout, with synthetic files and no window. No framework test was run.

## D1 · Q1: re-exec or refusal

Position: changed. I now pick the re-exec (A, B), on one condition: the child gets `--no-orphans`.

Why: my two objections did not survive the probes.

- R1 (re-exec works in 8 lines): a preload that reads `/proc/self/cmdline`, finds `test`, and re-runs with `--isolate` turned a leaking two-file run green, kept a `-t "b sees"` argument with a space intact, and returned the child's exit code 1 for a failing file.
- R2 (orphans): without `--no-orphans`, killing the parent with SIGTERM or SIGKILL left the child running to the end in both cases. With `--no-orphans` the child died in both cases. So B's flag is required, not optional. It answers the run-check timeout line.
- R3 (nested callers, read from source): none is affected by either option. `parallel-selftest-exit.test.ts` and `fixture-dispose.test.ts` start their children with `cwd: scratch`, which has no root bunfig and so no preload. `fixture-dispose.test.ts` also passes `--isolate`. `scratch-root-inventory.test.ts` starts one single-file child at the repo root. `rerun-named-failures.ts` runs `bun run <script>`, and every script already passes `--isolate` or `--parallel`. `spec-root-exit-probe.test.ts` is a target file, not a caller.

Strongest fact against my own refusal: it is a new blocking check, and it costs the first file's run time plus one seat turn each time. The re-exec delivers signpost 3a's first half as written (every multi-file run is isolated) and blocks nothing. The two are about the same size, so the refusal has no code advantage left.

Limits I still hold against B's version: keep it small. `argv.indexOf('test')` already handles leading bun flags, and `status ?? 1` is enough for a signal exit. Without `/proc` the preload skips and the run behaves as today.

What would change my mind back: a case where the doubled process breaks a real run, such as the 2026-10-08 stall showing up more often under the re-exec, or a need to isolate on a host without `/proc`.

## D2 · Q3: caller fix or preload drain

Position: changed in part. I drop `using` and pick B's preload drain without its `createRequire('bun:test')` fallback.

That is three lines: the preload creates the set and drains it in its existing `afterAll`, and the library adds each root's `dispose` to the set when the set exists. No caller is edited. The exit handler stays for node and Playwright callers, with its comment corrected.

Call-site list (every bun-test file that imports the library, read 2026-12-02). 15 files hold 22 creates. `registry-path-normalization.test.ts` and `skill-registry.test.ts` define their own local function with the same name and are not callers.

- F1, inside a cleanup scope (create followed directly by `try`, or module-top create with `afterAll` on the next lines): `local-dev-replace`, `helper-loading`, `committed-site-env-migration` (2), `committed-site-env`, `local-dev` (3), `local-dev-deadline` (3 through `slowFixture`), `cache-response`, `cache-provider`, `csp-spine`, `fixture-install` (`afterEach` list), `emdash-build-site` first test, `worker-response` module-top root (it has its own catch) and its `reserved names` test.
- F2, outside a cleanup scope:
  1. `emdash-build-site.test.ts` second test: `green` then `red`, both before `try`.
  2. `worker-response.test.ts` `bootWithStaticBuild`: the root is never disposed. Three tests call it, so three roots leak on every green run (B's fact, confirmed).
  3. `media-range.test.ts`: module-top create, then top-level awaits (worker builds, `bootAssetsOracle`), then `afterAll(cleanup)`. A throw in those awaits leaks the root.
  4. `upload-review-rejection.test.ts`: same shape as 3.
- F3, cannot be fixed at any caller: an async test that times out. `finally` and `using` do not run.

So the caller list is short (4 sites in 4 files) but it is not complete cover, and it was already wrong once: #987 traced callers and missed item 2.

Strongest fact against the caller fix (my old side): a preload `afterAll` ran after a module-top throw that follows a top-level await, and after a test timeout (new probe, isolated run, three files, one marker per file). That covers F2 items 3 and 4 and F3, which no caller form covers. One mechanism removes all four leak shapes. The caller fix repairs four instances and leaves the fifth to the next report.

Strongest fact against B's full version: the fallback puts runner detection into a library that node and Playwright also import. It only serves bun runs without the preload, which are runs from a subfolder or a scratch cwd. Those already lack the spec sandbox, and the `fixture-dispose.test.ts` children there test their own disposal. Drop the fallback.

On the open lines: by the letter the set is a shared cleanup mechanism. By the reason recorded for the 3a correction (three fixture helpers exist, no report needs a fourth) it is not a new helper, since no test calls it and no caller changes. A rules on that. Without the fallback the library has one extra line and no second behaviour.

What would change my mind: A reads the set as the primitive 3a forbids. Then fix the four F2 sites with plain `try` or an adjacent `afterAll`, and record F3 as accepted residue.

## D3 · Q2 scope of the ceiling

Position: kept. One assignment, one path (the real path of `os.tmpdir()`), no per-site edits.

B's four extra files are more cover for the same line, not more work. `run-with-checkout-guard.test.ts`, `run-with-root-state-guard.test.ts` and `repo-paths.test.ts` make plain temp folders under `os.tmpdir()`, and `posttool-skill.test.ts` uses a non-git root. None of the four uses `Bun.spawnSync`. They start children through `node:child_process` with `{ ...process.env }`, so the preload value reaches the git call. I accept B's count of 7 cases in 6 files as the cover list for the leaf's observation.

Strongest fact against B's extra handling: with a symlinked temp folder, the ceiling worked with the plain path alone and with the real path alone (probe). So two paths are not needed. Nothing in the repo sets `GIT_CEILING_DIRECTORIES` (grep, no match), so the append guards a state that does not exist.

What would change my mind: a seat or check environment that already sets `GIT_CEILING_DIRECTORIES`. Then append.
