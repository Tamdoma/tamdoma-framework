# Review A: verify-aliases

Base `23fe38631`, reviewed head `26e104566`. Debate was `no` — no positions/rebuttals expected or read. Blind review against `plan.md` (incl. 2026-10-03 implementation notes), `design.md`, `implementation/report.md`, and the worktree diff.

## Diff inspected

4 files, +207/−23: `package.json` (three `framework:verify*` scripts), `.claude/workflow/scripts/contracts-verify.ts` (traversal), `.claude/hooks/tests/verify-aliases.test.ts` (new), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (retargeted).

## Verification evidence

- A's report pastes green runs: new test file 28 pass with the guard suite, `hooks:parity` 17, `contracts:verify` ok, `hooks:selftest` 2064. Evidence is fresh (post-final-commit), no rerun needed — code unchanged since.
- My own live checks this pass:
  - `bun run` swallows the first `--` and passes the second verbatim to the script (`bun -e` argv probe: `["bun","run","x"]`), so the new `-- -- bun run --sequential ...` wrapper preserves the guard contract.
  - `bun run --sequential --no-exit-on-error` names each failing step and exits non-zero (fixture run during planning; test 3 now proves it in-tree).
  - AREA.md pointers: `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` name `contracts-verify.ts` and the tests dir — all exist; no pointer went stale.
  - Doc grep: every `framework:verify` mention in `.claude/docs/*.md` and `browser-packs/README.md` describes the public entry point only; none documents the old `&&` chain. U4's "no doc edits" claim verified.
  - `issues/config.yaml` still names `merge_checks: verify: bun run framework:verify` — the public name is preserved, contract intact.

## Criterion-by-criterion

1. Composition/union: test 1 pins `fast` verbatim; test 2 compares `effectiveSteps(framework:verify)` to `fast ∪ base core` with composition aliases collapsed to members — semantics correct (base `hooks:verify:core` is a pure `bun run` alias; its members survive). Independently recomputed the core list: 69 names, all exist, `hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring` correctly inlined where `hooks:verify:core` sat, rest of base order preserved.
2. Reporting shape: test 3 spawns real `bun run` over a fixture with `exit 1` steps; asserts both names + non-zero exit. Real proof.
3. Traversal: test 4 asserts flag-list members reachable and `.claude/` leaf paths collected. Correctly fail-first on base (no export; old regex captured `--sequential`).
4. Guard: test 5 pins the wrapper string; the destructive-fixture test in `run-with-root-state-guard.test.ts` was updated to the new shape and still proves sentinel-change failure through the real `bun run` entry point.
5. `contracts:verify` + `hooks:parity` green in report; I re-verified `contracts: ok` after each cherry-pick during landing.

## Findings

No Fix. No Nit.

Notes considered and dismissed: `--no-exit-on-error` exits with the last failure's code, not an aggregation — acceptable, brief only requires non-zero plus naming; sequential `skills:typecheck fingerprint:typecheck lint` replaces the former `--parallel` trio — the plan records this trade, and design 1a takes the reporting shape over the parallelism; `reachableScriptNames` visits non-script tokens like `>` harmlessly (absent from `scripts`); `manifestAt('worktree')` duck-type vs `SpawnSyncReturns` — compiles under bun test, and tests are outside `tsconfig.hooks.json` anyway.

Verdict: `ready`.
