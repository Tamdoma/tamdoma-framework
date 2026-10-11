# Core speed merged, 2026-10-11

Sources: core-speed-A.md, core-speed-B.md, core-speed-C.md.

## Agreed
- Measure the full core wall before keeping any change. Lane times inflate under concurrency (rest-a 235 s alone, 327 s in lane). (A,B,C)
- test:cf-workers-deploy is almost all deploy-core.test.ts (312.5 of 313.4 s). Running its 3 files with --parallel moves nothing. (B,C) A proposed --parallel=3 and is overruled by measurement.
- Running tests concurrently inside one process is unsafe because they replace globals. (B)
- Cutting capture widths or networkidle, or replacing browser captures with canned records, is a coverage change and is off route. (B,C)
- After cf drops, rest-a is the next pole, then rest-b at 293 s in lane. (B,C)

## Disagreements
- G1 First change. C: assert the two 40 s join-prep rejections with try/catch, not `expect().rejects` (deploy-core.test.ts:6369, :6485). Measured by a one-line swap: 48 s → 5.2 s. cf drops about 70 s. B: time the stages before claiming anything about these two tests (O5 deferred). A: scheduling only, no test edits first.
- G2 rest-a. A: split into lanes balanced by measured member time. C: two halves, rest-a1 and rest-a2, balanced by the alone-run table. B: pull out only test:motion-probe (56.5 s). This moves the wall 13.65 s because cf is the pole.
- G3 Further step. C: if 240 s is not enough, move the 29 gate-wiring tests into their own file (:7299-7313) and run with --parallel. Lane then about 100 s. B: a process-isolated Workers split balanced by logged durations, which costs more and is capped by rest-b.
- G4 Order. A: after the flake leaf, because more lanes add load. B and C did not tie it to the flake leaf.

## Extra findings
- C: test:factory-update is red in a fresh clone that lacks release-history refs ("Release history ended at d4bafe03 before reaching genesis"). A leaf clone needs the same refs.
- C: 46 test files use `.rejects.` Any that await a subprocess or browser inside it may pay the same cost. The selftest hot spots use neither form.
- B Q2: is a first gain of about 14 s enough, or is more needed?
