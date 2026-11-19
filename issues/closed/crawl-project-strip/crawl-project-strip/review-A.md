# Review A: crawl-project-strip

Base `0b8ae046ae8be815e8fdb85345c837b95f0be1b0` (origin/main). Reviewed head `286d6d7fd`. Range: `841a46fa3` (tests) + `c5a7145d7` (shared.ts) + `286d6d7fd` (README). Files: `integrations/seo-spider/shared.ts`, `integrations/seo-spider/README.md`, `integrations/tests/seo-spider.test.ts`.

## Verification evidence

- `akrogon verify` on head `286d6d7fd`: `verify leaf 286d6d7fd...: green` (implement-end receipt, cheap suite).
- `check review-integrations: 0` — `bun test --isolate ./integrations/`: 634 pass / 0 fail across 25 files, all `shared.ts` consumers included.
- Criterion proofs green on head per `implementation/report.md`: c1-final, c2-final (10 cases), c3-final, c4-final, c5-final — spot-checked test bodies against criteria, not just exits.
- No paid/live launches; count audit clean (no `grants[]`, no covered ops).

## Judgment against plan/criteria

- D1/D6: `mkdtemp` private parent under `repoRoot()/.temp/integrations/seo-spider`, single `finally` removal covering success and every throw on both paths — verified in `executeCrawlAndFetch`. Mismatch branch no longer self-cleans; cleanup centralized as planned.
- D2: `stripProjectFiles` recurses `crawl/`, unlinks `*.seospider` + `*.dbseospider` (lowercased names, both suffixes — `.dbseospider` correctly not subsumed by `.seospider`), removes files only. Runs before any `runDir` mutation.
- D3: staged leaf basenames `<runId>`/`.staging-<runId>` preserved (fake compat); provenance comparison still precedes any `runDir` touch; fresh provenance parsed in scratch.
- D4: publish order `mkdir → strip → backup raw→prev-raw (in scratch parent) → runtime.rename(staged→raw) → restore on error → copyFile provenance`. A cross-device (EXDEV) failure can only occur at the backup step or the hooked move; prior `raw/` is intact in both cases. Restore failure rethrows the original move error before rethrow — see N2.
- D5: `RuntimeHooks.rename` added, default `fsp.rename`, used only for the staged→`raw` move; backup/restore stay `fsp`. `fsp.rename` accepts `PathLike`, assignable to `(string, string) => Promise<void>` under the loose integration tsconfig surface (biome clean per verify).
- D7: `classifyFileEntry` drops only `.seospider`; `.crawl`/`.srp` keep `report`; `.dbseospider` was never `report`.
- D8: README paragraph inside "Where Crawl Results Go" states server retention + move-out recovery + unpushed-commit caveat. Claim verified against implementation.
- Criterion coverage: every done-criterion has a test or command that catches its failure; the move-fail case uses the D5 hook as planned (real EXDEV not mountable in tests — recorded plan limitation); mismatch case pins prior `raw/` incl. a project file; scratch residue asserted on success, refusal and mid-transfer failure.
- Docs: one doc describes the changed behavior (`README.md`, updated). `integrations/seo-spider/docs/*` and ingest subroutine carry no pull-output claims — no stale pointer. No `AREA.md` in diff. No lesson lines touched.

## Nits

- **N1 — T6 assert style.** `pull --skip-crawl keeps the prior raw when the staged move into raw fails` uses bare `.rejects.toThrow()`; rejection is pinned to the move only by `expect(injected).toBe(true)`, while a throw elsewhere would still satisfy the bare matcher before `injected` is read (it is asserted last). Deferred: the preserved-`raw/` and scratch asserts bound the failure window, and bun still reports rejection as the first failing gate. Promotion evidence: a real failure mode the test accepts that leaves prior `raw/` intact without the hook firing.
- **N2 — restore failure masks move error and loses the backup.** If `runtime.rename(staged→raw)` throws and the `fsp.rename(backup→raw)` restore also throws, the original move error is masked by the restore error and `finally` removes the scratch parent holding `prev-raw-<runId>` — prior `raw/` bytes deleted. Deferred: requires a same-filesystem rename to fail after the backup rename succeeded (e.g. chmod between calls) — no realistic source traced; rare FS-fault window only. Promotion evidence: a real operator report of a failed pull with `prev-raw-*` lost, or a platform where `.temp` and `seo/` differ in mount so the second rename deterministically fails.

## Verdict

`nits` — two deferred test/defect observations, no Fix: no wrong behavior, broken contract or maintainability defect with a concrete consequence today.
