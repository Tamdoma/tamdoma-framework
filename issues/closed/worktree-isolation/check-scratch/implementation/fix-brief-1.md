# Fix brief R1: F2 — batch-lane-trace + effort-guard live drivers lifecycle

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r1

## 1. Goal

Repair review-B F2 for the two live drivers: default-mkdtemp scratch that produces nothing must not leak, and kept evidence must be exportable without the consumer tree surviving.

## 2. Numbered acceptance criteria

1. `run-batch-lane-trace.ts`: when the run root is the default mkdtemp (no `--out-dir`/`--scratch-root`), the resolved path is printed at start and the root is removed when the run exits before writing a receipt (dirty-tree refusal, any throw). When it produces a receipt, the root stays as the named evidence and is printed. Caller-named roots are never removed.
2. `run-effort-guard-live.ts`: after each run's receipt, export `<scratch>/.spec` to `<dir of runs.json>/consumers/<run>/.spec`, rewrite `receipt.consumer` to that exported path before `runs.json` is written; after all runs, when `scratchRoot` is the default mkdtemp remove it entirely (consumers, reconcile state). When `--scratch-root` is caller-given, keep consumers verbatim (caller-named holder). `check-effort-guard-live.ts` follows `receipt.consumer` — unchanged.
3. Every exit path (success, thrown error, dirty-tree refusal) is covered by try/finally or `process.on('exit')` for the default roots.
4. Regression proof at the real CLI boundary: (a) dirty-tree refusal leaves no `batch-lane-trace-*` root; (b) `resolvePaths`-level or CLI-level proof that default scratch is exported+removed while `--scratch-root` survives. Add cases to `.claude/hooks/tests/scratch-writer-cleanup.test.ts` or `.claude/workflow/scripts/dispatch-costs-route.test.ts` — whichever fits the existing harness; spawn the real scripts, never mock them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` §F2
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (`main`, `assertCleanTree`, `runRoot`/`runDir`, receipt write, `argValue`)
- `.claude/workflow/scripts/run-effort-guard-live.ts` (`resolvePaths`, `runClaude`, `buildScratch`, receipts write)
- `.claude/workflow/scripts/check-effort-guard-live.ts` (what it reads under `receipt.consumer` — `.spec/orchestrator` files only)
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` (B's cleanup-proof harness pattern)
- `.claude/workflow/scripts/dispatch-costs-route.test.ts` (spawn/env seam pattern)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/workflow/scripts/run-batch-lane-trace.ts` — restructure `main`: resolve `runRoot`, detect `owned = args had neither flag`, print `run root: <path>` when owned; wrap the run in try/finally that removes `runRoot` when owned and no `trace-receipt.json` was produced inside it.
- `.claude/workflow/scripts/run-effort-guard-live.ts` — `resolvePaths` also returns `ownsScratch: boolean` (`--scratch-root` absent); after each `runClaude` receipt copy `<scratch>/.spec` → `<dirname(receiptsPath)>/consumers/<run.run>/.spec` and set `receipt.consumer` to the copy; in a `finally`/`process.on('exit')`, when `ownsScratch` remove `scratchRoot` after receipts are written (receipts under it already went to `runs.json` path — when `--receipts` absent the receipts file itself is inside `scratchRoot`, so write `runs.json` THEN remove the rest, or move the receipts default to `dirname(scratchRoot)` — pick: keep `runs.json` path as computed, write it, then remove `scratchRoot` but re-write nothing; simplest is: when owned, compute receipts at `<scratchRoot>/runs.json`, write it, copy it to `<dirname>/runs.json`? NO — receipts must persist. Choose: `receiptsPath` default stays `<scratchRoot>/runs.json`; when owned, after writing `runs.json` move it to `path.join(os.tmpdir(), 'effort-guard-receipts-<stamp>')`? That loses the path. CORRECT choice: keep `runs.json` where it is; when owned, delete everything under `scratchRoot` except `runs.json` and `consumers/` (the exports) — i.e., keep the root but remove the copied `.claude`/package trees per run. Export to `<scratchRoot>/consumers/<run>/.spec`, then delete each `<scratchRoot>/<run>` consumer dir after its export. Root stays as the named evidence dir.)
- The new proof test cases (file per §2 AC4).

Prerequisites: none. Shared resource: none. Owned paths: the 3 above.

## 5. Do-not, reasons, exceptions

- Do not change the receipt JSON shape beyond `receipt.consumer` repointing — `check-effort-guard-live` is byte-sensitive.
- Do not touch `check-batch-lane-trace.ts` or `check-effort-guard-live.ts` — checkers stay; the runner exports what they read.
- No `--scratch-root` removal: caller-named dirs are contract holders.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 2 files + tests, ≤35 turns.

1. `run-batch-lane-trace.ts` owned-root lifecycle. AC1.
2. `run-effort-guard-live.ts` export+repoint+prune. AC2-3.
3. Boundary proofs per AC4; verify failing before fix where feasible (refusal case: run the CLI with a private index — see B's run-1 evidence in `implementation/review-B-evidence/`).
4. `bun test ./.claude/workflow/scripts/dispatch-costs-route.test.ts` and the cleanup test file green; `hooks:parity`; `hooks:typecheck`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/workflow/scripts/dispatch-costs-route.test.ts
bun test ./.claude/hooks/tests/scratch-writer-cleanup.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Both lifecycle cases proven (before/after output), owned paths only, `Test-Change:` trailer on changed `.test.ts`. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
