# Fix brief R9: F5 — recorder/trace failure-mode boundary proofs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r9

## 1. Goal

Repair the remaining review-B F5 unit for the live recorder/trace drivers: runnable failure-mode proofs showing named evidence at the holder and owned scratch removed — via stub `claude`, never a real session.

## 2. Numbered acceptance criteria

1. New test file `.claude/hooks/tests/driver-failure-mode.test.ts` (new file — do not touch `scratch-writer-isolation.test.ts` or `scratch-writer-cleanup.test.ts`):
   a. **`record-mockup-bundle.ts` + `record-mockup-video.ts`**: stub `claude` on PATH to exit 1; run the real script; assert owned mkdtemp scratch + `.temp/mockup-*` symlink under `CONSUMER` are removed after exit, flock released (a second run proceeds), and any partial recording stays inside `RECORDINGS_ROOT` (not the consumer). If a script's failure path needs claude to write something first, shape the stub accordingly.
   b. **`run-batch-lane-trace.ts` failure path**: caller-named `--scratch-root <holder>` + stub `claude` → script fails, holder keeps the debug tree or receipt-bound state (assert what it actually retains and that it is inside the holder), and NO `batch-lane-trace-*` default root appears in the private TMPDIR. The owned-root refusal case already exists in cleanup tests — do not duplicate.
   c. **`run-effort-guard-live.ts` failure path**: stub `claude` exit 1 for every run → receipts recorded with nonzero exit, `.spec` exports + `runs.json` land under the receipts dir, owned scratch consumers pruned, owned root absent at exit. Caller `--scratch-root` variant: consumers survive verbatim (caller-named holder).
   d. Every case: `git status --porcelain --ignored` unchanged.
2. If a failure path cannot be reached without a real session, report it as mismatch with file+line evidence — do not fake it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — round-3 repair "Handed to A" F5 paragraph
- `.claude/workflow/scripts/record-mockup-bundle.ts`, `record-mockup-video.ts` — `claimConsumerScratch`, `main`, claude spawn
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `claimConsumerScratch` exit/signal cleanup, `heldMutexes`
- `.claude/workflow/scripts/run-batch-lane-trace.ts` — owned-root exit handler, `pruneConsumerToReceipt`, claude spawn site (`runClaude`/session launcher)
- `.claude/workflow/scripts/run-effort-guard-live.ts` — `resolvePaths`, `ownsScratch`, `.spec` export + prune, receipts write
- `.claude/hooks/tests/effort-guard-export.test.ts` — B's real-runner stub-claude harness (reuse its stub shape!)
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — real-flock pair proof pattern
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — spawn/TMPDIR harness

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/driver-failure-mode.test.ts` — new file with the cases.
- A driver script — ONLY if the stub reveals a real defect (scratch retained, evidence outside holder, flock left held). Fix it and cite the finding.

Prerequisites: none. Shared resource: none. Owned paths: above.

## 5. Do-not, reasons, exceptions

- No `bun -e` mocks of the code under test — spawn the real scripts with a stub `claude` (B's `effort-guard-export.test.ts` stub is the precedent).
- `RECORDINGS_ROOT` is a committed fixture path — do not leave stub-written recordings there; cases must not dirty the checkout (AC1d).
- Do not weaken the `claimConsumerScratch` contract — assert it.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 new file, ≤40 turns.

1. Read each driver's claude spawn + failure path; reuse the effort-guard stub shape.
2. Write the failure-mode cases per AC1. Watch for: mockup recorders acquire the flock early — stub must not leave it held.
3. Run green; `hooks:parity`; `hooks:typecheck`. Fix only real defects found.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/driver-failure-mode.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Real-boundary failure proofs green for every reachable recorder/trace driver; unreachable ones reported with evidence. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
