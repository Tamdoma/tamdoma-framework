# Design: spaced-dilutor-retry

## Binding decisions, verbatim

### Transport failure verdict (issues/chart/dilutor-connection-retry/forks/transport-failure-verdict.md)

Question: After every retry has failed, should a dilutor URL that never completed an HTTP exchange (connection failure or timeout) read `dead` or `unverified`?

A's pick under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: **1a, unverified.**

Reason: signpost 3a. The bad state is "a page nobody saw answer is called dead and the named fix withdraws it forever". Calling it `unverified` makes that state impossible at its source, uses the attest route that already exists, needs no new outcome, check or script, and deletes the need to reword the dead remedy. Signpost 1a allows the re-decision: #881 is new evidence (two live hosts read dead in five builds) that the original leaf did not have. The cost is one human look for a host that is really gone, which is the only way a single vantage point can confirm that anyway.

Rejected: 1b (keeps a verdict the probe never observed and leaves the irreversible remedy one step away; its reworded warning is the unverified route by another name). Split by socket code (DNS failures and refusals are also transient; a code list is a second rule set to maintain).

Standing dissent: B (map, dropped before rebuttal) and A's own map picked 1b; A changed on C's evidence that the withdrawal is irreversible and blocks attestation.

Binding decisions carried into the leaf:
- After the last attempt, `connection_failure` and `timeout` rows read outcome `unverified`; `reason` keeps the kind. `dead` keeps 404, 410, other non-2xx finals except 401/403/429, persistent 5xx and the three redirect defects.
- The halt is `DILUTOR_LIVENESS_UNVERIFIED` through the existing precedence in `checkDilutorLiveness`; an in-TTL attestation covers such a row with no attest-script change.
- `DILUTOR_LIVENESS_REMEDY` needs no new branch; the docs that state the verdict list are corrected in the same leaf so text and code agree.

### Retry spacing and evidence (issues/chart/dilutor-connection-retry/forks/retry-spacing.md)

Questions: how the probe spaces retries; whether the row keeps the socket error; how tests avoid the real spacing and what catches a slip back to 50 ms.

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: **1a, 2a, 3a.**

Reasons: 1a, signpost 5a licenses a bounded retry matched to a transient outside failure kind; curl's 1 s, doubling schedule is the practitioner floor; one rule for every retryable kind is simpler than a timeout exception (rejected 1b: saves time only for a hung host that halts anyway); 1c rejected by every slot because one sample can still land inside a several-second outage; one list replacing two constants removes a constant (signpost 3a). No jitter: one client, and a random schedule breaks "No flaky tests". 2a, the report names the discarded socket error as its missing evidence, and the code is one field on the row. 3a, follows the existing `dilutorTimeoutMs` pattern and catches a slip in the default.

Standing dissent: B (map) wanted equal jitter and two attempts for timeouts.

Binding decisions carried into the leaf:
- `probeDilutorUrl` retries a timeout, connection failure or final 5xx with waits from one exported list, default `[1000, 2000]` ms; attempts = list length + 1; no jitter; 401/403/429, other 4xx, challenges and redirect defects are not retried.
- A connection-failure row records `error_code`: the thrown error's `code`, or its `name` when it has no code.
- `AuditProbeOptions` accepts the wait list beside `dilutorTimeoutMs`; the default list is asserted by test.
- Proof is deterministic at the real check boundary: a loopback server that resets the first two connections then answers 200 reads `live` with 3 attempts (red on current main), and a closed port reads `unverified` after 3 attempts with `error_code` `ECONNREFUSED`. No live host in any test.

### Session signposts that apply (issues/chart/report-owner-sweep/forks/signposts.md, A's picks under full autopilot)

- 3a: fix the earliest point that makes the bad state impossible and delete the chore, check, exemption or helper it makes redundant; add only what removal cannot prevent.
- 5a (signpost 1, carried): a test exists only as a done-criterion's proof; the leaf deletes tests it makes redundant; a limit, timeout or wait raise is never a fix; a bounded retry matched to a transient outside failure kind is not a raise.
- 6a: a deterministic test at the real boundary over fixtures; live outside hosts never sit in a test.
- Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

### Excluded (Off route in the chart, not this leaf)

Shared probe module with `arch-discover-providers/scripts/probe-source.ts`; `keepalive: false` or body cancel (the probe-identity header parity test stays as is); per-host concurrency, cross-site dedup or sharing pre-pass rows into the per-site audit (liveness-prepass Q6 stands: both probes run); 429 retry and Retry-After; jitter; any change to `predeploy-dilutor-swap.ts` or `attest-dilutor.ts`.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the proofs are the repo's own Bun tests at the `runNamedCheck` (or `runPerSite`) boundary with loopback servers; no live host, no paid call, no new machinery (a `node:net` server inside a test is fixture setup, not machinery). Criterion 1 is a bug fix and shows red on the base first. Expectations that assert the old behavior (2 attempts, connection failure or timeout reading dead, "one retry" wording) are false now and are corrected with their reason, not kept beside new cases; an existing case that the new cases fully cover is deleted after naming the case that still catches it. Waits are injected short in tests and never asserted by wall-clock equality; the default list is asserted by value (criterion 4), mirroring "check-dilutor-liveness keeps its real probe default bound". The rule "which kinds retry and which read unverified" has one definition in `audit-core.ts`; the subroutine text restates it and no test compares the two texts.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS` are removed; an exported wait list (default `[1000, 2000]`) takes their place; `AuditProbeOptions` gains the wait list beside `dilutorTimeoutMs`; `probeDilutorUrl` and `probeDilutorUrls` receive it the way they receive the timeout; `fetchDilutorOnce` keeps the caught error's code (or name) on a `connection_failure` attempt; `DilutorEvidenceRow` gains `error_code` on connection-failure rows only; `dilutorOutcome` maps `connection_failure` and `timeout` to `unverified` with `reason` kept as the kind.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` Steps 2 and 3 and Outputs.
- Tests: `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` and the "dilutor liveness ..." cases in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.

States the change alters and their consumers:
- Outcome of exhausted transport failures (`dead` to `unverified`): `checkDilutorLiveness` halt precedence (`unverified` or `challenge` among uncovered rows halts UNVERIFIED first; unchanged code gives the new halt); `dilutorCovered` (an attested `unverified` row is covered; unchanged code covers it); `render-sites.ts` pre-pass in `renderSites` (picks UNVERIFIED when any site's halt is UNVERIFIED and prints `outcome(reason)`; unchanged code); `attest-dilutor.ts` (checks only citation, withdrawal and note; unchanged). No other code reads outcome `dead` or reason `connection_failure` (grep 2026-11-25).
- Attempts per URL (2 to 3) and `details.requests` (sum of attempts): read only by tests.
- Row shape (`error_code`): the only non-test reader of the check's `details` is the `render-sites.ts` `renderSites` pre-pass, a non-strict cast reading `urls` and `not_covered` into `LivenessRow` (`url`, `outcome`, `reason`); no schema validates the rows inside `details`, so the extra key breaks no consumer (C, 2026-11-25).
- `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` cites only `/live`, `/live-2` (200), `/challenge` and `/missing` (404); its 500 fallthrough is never hit and no case closes a port, so no pre-pass test reaches a retryable kind and the pre-pass needs no options parameter (A,C).
- Cases the change makes false: run-fixtures.ts "dilutor liveness connection failure retries once then halts dead", "dilutor liveness timeout retries once then halts dead", "dilutor liveness 404 and persistent 5xx halt dead with reasons" (500 attempts) and dilutor-liveness.test.ts "a host that always answers 500 reads dead after 2 attempts" (C).

Dependencies: none. The docs `runbook.md` (attest_dilutor and predeploy_dilutor_swap), `kit/quickref.md` and `dev-render-satellite/SKILL.md` already state "UNVERIFIED to attest, FAILED to swap" and need no change; the plan confirms each still reads true.
