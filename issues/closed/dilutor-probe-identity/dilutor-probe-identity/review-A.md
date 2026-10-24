# Review A: dilutor-probe-identity

Base: `905eb1491c7a01939c14ec6bca249b14a524d0f7` — reviewed head: `152ea7a238e5d74030a37004d12947e836ae030e` (commits `a2fffc91d` tests, `152ea7a23` fix).

## Verification evidence

- C1 green on head: `check c1-identity: 0` `implementation/check-c1-identity-1792579550470-735451.log` — probe-source.ts subprocess and `runNamedCheck('check-dilutor-liveness')` header sets equal, UA `Bun/1.4.3`.
- C2 green on head: `check c2-challenge: 0` `implementation/check-c2-challenge-1792579550468-735453.log` — `/gated` Mozilla/-gated host reports `live`, 200, 1 attempt.
- Regression: `check dilutor-regression: 0` `implementation/check-dilutor-regression-1792579553231-736426.log` — 12/12 existing verdict tests pass.
- `akrogon verify` green on `152ea7a2` (`verify cheap: 0` receipt in implementation/).
- Test file commits before product code; no `Test-Change:` trailer needed (new file only; `audit-core.ts` is not a test-file per `src/test-files.ts`).

## Judgment vs plan and criteria

- D1/diff: `DILUTOR_USER_AGENT` and the `headers` option are gone; fetch keeps `redirect: 'manual'` and `signal` only. Redirects, hop limit, timeout, retry, verdicts, evidence rows untouched — matches brief and carried lock.
- Tests sit at the real boundary (real CLI subprocess + real `runNamedCheck` over `Bun.serve`), compare full observed header sets, and keep no hand-copied UA list — matches standing design.
- Doc check: SKILL.md, `subroutines/validation/check-dilutor-liveness.md` and the `check-dilutor-liveness.ts` header say "direct HTTP", still true; no doc names the removed UA. No documented behavior stale.
- Exclusions respected: no title parity, no browser path, no retry/verdict changes.

## Findings

### Nits

- N1: `dilutor-probe-identity.test.ts:14` imports `CheckResultHalt` and `CheckResult`, both unused (biome info-level). Deferred: matches the sibling `dilutor-liveness.test.ts` import style, `lint` reports infos repo-wide and verify is green; promotes to Fix only if lint is tightened to error on unused imports.

### Fixes

None.

## Verdict

nits
