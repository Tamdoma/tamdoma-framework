# Rebuttal: spaced-path-readers (slot C)

## Q1: still oppose (b) exported parser, pick stays (c) path-only

- Claim (B): (c) "changes the public CLI contract, needs shell/doc audit." Evidence (practitioner, repo greps at ff9c9a8ea, 2026-10-21): that audit is already closed. No `.sh`/`.bash` file under `.claude` mentions batch-lane; no doc beyond the batch-lane header comment names `<count>` (two independent greps, A and C, same result per merged notes); `create.txt` is written by the three record drivers already in Q2 scope and read by nothing else. There is no shell or doc reader left to audit. What would change my mind: one named reader outside the grep surface (a consumer shell loop, a replay that string-compares create stdout, a subroutine instructing a count parse) that breaks under path-only but survives under (b).
- Claim (B): "path-only discards counts." Evidence (practitioner, same greps, 2026-10-21): no reader consumes the count value; it is recoverable from each handoff JSON and the assignments by anyone who later wants it. Discarding data with no consumer is not a cost. What would change my mind: a current consumer of the count, or a stated need that cannot re-derive it from the handoff file the same line names.
- Claim (B, merged Q2): under (b) "a focused parser test covers" the live workflow drivers, implying (c) leaves them weaker (grep plus typecheck only). Evidence (practitioner, `batch-scripts.test.ts` harness, 2026-10-21): under (c) the spaced-scratch create test asserts every stdout line exists on disk, which is the same assertion a parser test makes after parsing; whole-line needs no unit test of its own. The drivers' untested remainder is identical under both options. What would change my mind: a parse (b) must do that a test can pin and that whole-line under (c) can still get wrong.

## Q2: no disagreement

## Q3: still oppose (a) inline duplicate, pick stays (b) one shared parser

- Claim (B): (a) is "smallest, no change to working `readPorcelain`." Evidence (practitioner, `checkout-guard-shared.ts` and `run-with-checkout-guard.ts` at ff9c9a8ea, 2026-10-21): the bug is the duplication itself; two porcelain readers existed and only one got `-z`. Smallest-now recreates that state. The (b) change to `readPorcelain` is extracting its existing loop into the shared module both guards already import, keeping its git args, hashing, and throw in place, with its behavior tests re-run unchanged. What would change my mind: a concrete cost to the shared home, such as an import cycle, a self-contained-copy requirement for `run-with-checkout-guard.ts` that cannot follow an import, or a readPorcelain behavior its tests cannot pin across the extraction.

## Q4: no disagreement

Accept unconditional throw (B). My gate defended the non-git `--check-scratch` no-op as a contract; evidence (practitioner, grep of `package.json` and `.claude`, 2026-10-21) shows `--check-scratch` has no caller outside its own test, so the contract has no holder and the gate only adds a branch plus a git-missing/non-repo conflation. Rewriting that one test is the cheaper true state.
