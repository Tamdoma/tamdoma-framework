# Brief: selftest-no-copies

## What
Hooks tests stop copying and git-indexing the whole `.claude` tree. Each fixture holds only the files its subject reads, or links to the checkout read-only.

- `fixtures/size-fit/size-fit-copy.ts:21` copies `.claude` before adding two fixture skills.
- `driver-failure-mode.test.ts:96,184` copy `.claude` and `:116` git-adds it.
- `recorder-proof-isolation.test.ts:15,54` copy `.claude`.
- `batch-size-fit.test.ts:222-239` copies it twice (E load F2 says to test only mkdtemp/rmSync).

Paths are under `.claude/hooks/tests/`. E load F2 counted 11 whole-tree copies and 9 `git add .claude` indexings per selftest run. Most of the cost is kernel time.

## Why
False red #1 today: a size-fit `git init` timed out under load (page-speed-ranking, 16:16). `hooks:selftest` used 70 s of sys CPU out of 306 CPU-s on an idle host.

## Done-criteria
1. No hooks test copies or git-indexes the whole `.claude` tree.
2. Running the owned test files leaves the checkout's `git status --porcelain` unchanged, including after a fixture write.
3. Size-fit, slot-render-fit and driver failure-mode tests still turn red on their breaks: paging, oversize refusal, child failure propagation, cleanup and evidence retention. Show one deliberate break per behavior, then revert it.
   - Driver failure modes keep one real driver run each.
   - Recorder proof isolation spawns no other test file.
4. If `batch-size-fit.test.ts:222-239` is deleted, the report names the test that still catches a leaked temp root, or states that the coverage is dropped and why it was worthless.
5. The files this leaf owns take less time together in a selftest timings run than the 27.3 s baseline, with before and after recorded.
