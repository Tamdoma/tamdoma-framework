# Merged map: suite-test-isolation

Sources: slots/map-A.md, slots/map-B.md. Tags name the slots whose own map holds the line.

## Observations

- Reported four-dir plain `bun test` reproduces at main cbc1a8d3ba: 13 fail + 3 errors (A), 12 fail + 3 errors (B). All 7 blueprint asserts and the 3 schema ENOENT blocks reproduce (A,B). Extras differ by run: link-plan/artifact-contracts tracked-history scan, browser font gate (A,B); not in the intake.
- Every package script for these four dirs uses `--isolate`; the reported command is ad hoc, not a configured check (A,B). `framework:verify:cheap` does not run them; `framework:verify` does via core/rest-b (B).
- `--isolate` resets env (and per Bun docs globals, modules, preloads, cwd) between files in one process (A probe, B docs https://bun.com/docs/test/parallel).
- `bunfig.toml` `[test] isolate = true` is silently ignored in bun 1.4.4: no config-level default exists (A).
- Producer: `pool-parity.test.ts` sets `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` through `createTempProjectRoot` and `stage()`, resets the root cache, and its `afterAll` only deletes the root: never `project.cleanup()`, never a cache reset (A,B). No chdir anywhere (A,B).
- Schema resolver is already repo-root anchored via `resolveRepoPathField`; the ENOENT comes from the leaked env root, not cwd (A,B; B F10 separates cwd from env in two fresh processes).
- v2-resume after pool-parity: blueprint `satellite-network-v2` unloadable under the leaked root (B F8), not a retired id resolving.
- Pair proofs: `bun test pool-parity v2-resume` 20 pass 1 fail and `bun test pool-parity batch-admission` 18 pass 1 fail 1 error at main (A,B); both go green under `--isolate` (B) and with pool-parity's afterAll changed to `project.cleanup(); resetRepoRootCache()` (A: 21/0 and 29/0). Full four-dir probe with that edit: pending at merge time (A).
- Intake corrections: #578 "chdir" and "CWD-relative" wrong; #577 "retired id resolves" and "blocks configured verification" wrong; no `phase-close-order.test.ts` exists, those two tests are in `v2-close-order.test.ts` (B).

## Options

- Keep `--isolate` as the runner contract; no global Bun setting, wrapper or waiver (A,B).
- Fix only the demonstrated producer: pool-parity restores env through its existing `cleanup()` and resets the root cache (A,B). Cost: other files may leak the same way in a plain run; fixing this one may expose others (B).
- Make plain shared runs a supported contract repo-wide: unbounded (236 helper users), regresses with every new test (A,B). Rejected by both.
- Change the central helper (`createTempProjectRoot` auto-registers afterAll) or root detection: wider blast radius, nested-root restore order, explicit overrides cleared by reset (A raised helper, B O4). Rejected by both on current evidence.
- Anchor the schema to module location or defer load: suppresses one symptom, leaves blueprint lookup at the wrong root, changes the repo/`CLAUDE_PATH` ownership contract (A raised, B O5). Rejected by both.
- B's recommendation O1+O6 is no code at all: correct the diagnosis and rely on `--isolate`. A leans to the two-line producer fix as well (signpost 2a: smallest change that removes the reported failure; 5a: at its source).

## Pitfalls and what removes them

- Restoring env without resetting the cache keeps the stale root (A,B): the fix does both.
- Claiming whole-suite green from the fix (A,B): done-criteria name only the pair runs and the 7+3 reported failures, never the unrelated browser or history-scan fails.
- Test-file edits and checksums (A): check whether `checksums.json` covers skill test files; regenerate if so.
- Isolated nested runs can stall on zombie children (B): not established here; not in scope.

## Where slots differ

- Whether any code changes: B recommends none (O1); A recommends the producer fix. Both agree the fix, if made, is pool-parity only.

## Open questions

- Q1 Runner contract and fix scope (one fork).
- Q2 Whether #578's requested schema anchoring is adopted (both say no).
