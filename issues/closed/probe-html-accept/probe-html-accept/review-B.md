# Review B: probe-html-accept

Date: 2026-11-18. Phase: check.review. Verdict: **ready**.

Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`.
Reviewed head: `f180fe50331e6f95026f41417e463f5b8e58a9c2`.
The worktree is clean. No code was changed or committed during this review.

## Scope and judgment

Read the brief, design, plan, implementation report, referenced standing design, probe-accept-header chart and liveness-agreement lock. Reviewed all five changed files, both probes' request paths, existing identity assertions, liveness fixture transport and probe CLI tests.

The exported constant contains the exact planned Accept value and no User-Agent. Both probes import it. The audit fetch uses it inside the manual redirect loop, covering every request and retry. Redirect handling, retry count, status mapping and probe output are unchanged. The existing identity assertions are unchanged. Both runtime-default comments were corrected. No excluded XML token, deduplication or bypass was added.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the liveness validation subroutine, and sourcing's `kit/quickref.md` and `subroutines/discovery/search-pools-citations.md`. No documented contract changed: these describe direct HTTP and probe output without specifying request headers. No AREA.md or index was changed. No lesson removal or model-choice gate is in the diff.

## Verification evidence

Read the following kept outputs with `akrogon log`; paths below are relative to this leaf's `implementation/` directory. The implementation commands match the plan. The test files were last changed in `f2ce7984607804730f69387dbf045588b929cf7e`; all current green proofs ran after those changes and the product edit. No planned case or runner was skipped, disabled or filtered in the final proofs.

- C1 and C3: `check c1-identity: 0`, `check-c1-identity-1795032706717-2044053.log`, 4 passed. The real sourcing CLI and real audit check return 200/live under the HTML Accept gate. The redirect case reaches its gated landing URL. The original full-header equality and no-browser-UA assertions pass.
- C2: `check c2-liveness: 0`, `check-c2-liveness-1795032709776-2047579.log`, 13 passed. The always-500 loopback server produces dead/status-500/attempts 2 and the required halt. The fixture helper passes loopback requests through to real fetch, so this case exercises real HTTP.
- Required checks: `akrogon verify` on the reviewed head is recorded green. `check cheap: 0`, `check-cheap-1795032762006-2058957.log`, agrees with the completed exit-0 timing record. No check configuration, dependency or test runner changed in this diff.

Red-before evidence: `check c1-identity: 1`, `check-c1-identity-1795032625234-1980393.log`, shows probe status 500 and audit dead/status-500/attempts 2 on the redirect case before product wiring. `check c2-break: 1`, `check-c2-break-1795032633203-1982274.log`, shows the new negative control rejecting attempts 1 under the discarded retry-limit break. Its filtered deliberate-break run does not replace the final unfiltered C2 run.

Additional regression evidence: `check c3-probe-suite: 0`, `check-c3-probe-suite-1795032710134-2049045.log`, 5 passed, covering title/output, redirects, non-2xx reporting and transport failure.

The initial missing-js-yaml attempt is recorded in `check-c1-identity-1795032619829-1979027.log` and explained in the plan. Dependencies were installed and subsequent criterion proofs completed. `check setup: 0`, `check-setup-1795032720148-2058957.log`, also confirms the configured setup completed for verification. No current red check remains.

No rerun was needed: the reviewed code matches the reported proof inputs and there is no missing evidence or unresolved concern. Proof remains loopback-only, as the design requires. No claim is made about the unnamed #695 host.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches both changed existing test files. `513133c1e0e9aa8fab4de7d18913c5e4077a31ae..HEAD` contains these trailers in `f2ce7984607804730f69387dbf045588b929cf7e`:

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts adds gated-Accept and redirect-hop cases for criterion 1, red at planning (probe reports 500, check halts dead status-500); header comment corrected per design corr D.
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts adds the always-500 dead-after-2-attempts case for criterion 2; red shown under temporary DILUTOR_MAX_ATTEMPTS=1, discarded.
```

Both are supported by the brief criteria, design comment correction and read-back red logs. They add cases and correct a comment without changing or deleting existing assertions. The product commit changes no test file and needs no trailer.

## Grants and findings

All recorded proof operations are local loopback or repository checks. The check log inventory and `issues/timings.jsonl` account for the failed setup attempt, red proofs, green proofs, setup and cheap verification. No covered, paid or outside operation was launched in this review, and no grant count applies.

Fixes: none. Nits: none. Operator actions: none. No reusable Nit needs a lesson record. Submit `ready` and request `merge`; the command owns aggregation with A's blind verdict.
