# Design: scenario-settle-read

## Binding decisions, verbatim

From issues/chart/parity-settle-wait/forks/settle-read.md `## Taken`, A's pick under full autopilot (not operator words), 2026-11-09:

- Q1: after the record's actions, poll all observed properties together in one snapshot every 100 ms until every one is within tolerance (existing `within`), or the deadline passes; on expiry the check fails with property, expected, last observed value and elapsed ms. Same for the start read before the actions. Browser errors propagate. Rejected: longer fixed waits (move the threshold, production gate keeps the flake), animation `finished` (misses a transition not yet started, scroll timelines never finish), retries (off route by the 2026-10-11 lock). Signpost: 5a.
- Q2: every record action runs as written and in order, `wait` included; polling begins after replay. Rejected: reinterpreting or dropping waits (changes record meaning).
- Q3: one monotonic deadline per scenario of 5,000 ms plus the sum of the scenario's declared `wait` ms, covering start poll, actions and end poll. The post-load 200 ms sleep before scenarios is removed, since the start poll replaces it. Rejected: per-phase or per-property budgets (multiply failure time), record-supplied deadlines.
- Q4: scenario path only. sectionBoxes and visibility-context sleeps stay; no observed failure, and layout measurement and content visibility need different readiness rules from an expected-value poll (B final check F1). Off route with that reason. Signpost: 2a.
- Q5: one sentence in design-create-components/kit/contracts.md `_motion-record.json Schema` stating that the checker reads start after load and end after the actions, each as the value the target reaches within the checker's deadline, with actions and wait durations replayed as written. Writer behavior and schema unchanged. Reason: standing design, writer and checker share one rule.
- Q6: a new pass fixture whose native end state is set 1,500 ms after the scroll, past its record's 300 ms wait; it fails on the base head (shown in the report) and passes after. Existing negatives keep their identities: fail-end-state, fail-fallback-never-runs, fail-double-init (wrong start), fail-unresolvable-target. No conjunction, deadline or replay-order cases: actions replay is unchanged code, and a multiplied deadline only costs time. Accepted false-pass risk: an implementation that matched properties separately could pass a scenario whose required property vector never exists, and the same checker blocks real builds in post-build-gate.md Gate 3; the single-snapshot rule in Q1 is the guard, with no dedicated case (B final check F2). Rejected: a gated test seam at the browser boundary (couples the test to the number of reads, new test machinery). Cost: a revert to single reads passes the fixture only if the host stalls the read past 1.2 s, so the regression signal is near-certain, not guaranteed. Standing consultant dissent: B (Q6, see the fork's Findings).
- Proof limit: eventual match of the declared state within the deadline, not a final settled animation; an animation crossing the end value and settling elsewhere can pass, the same exposure as today's single read.

Carried lock, issues/chart/merge-flow/forks/flake.md `## Taken` (operator, 2026-10-11): a fixed sleep before a state read becomes a bounded wait on that state, one total deadline, 100 ms polls, elapsed recorded; retries and quarantine without a cause are off route.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the only new test is the late-reveal fixture, the red-first proof of the reported bug class, run by the existing self-test runner (`selfTest` reads every fixture directory, so no runner change). No machinery is built. Existing negative fixtures stay as the guards of real behavior and are not duplicated. No browser end-to-end beyond the existing self-test. Proof commands are own-test (`bun run test:variant-parity`), not `merge_checks`.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`: `runScenario` and the scenario loop in `runParity` (the `page.goto` plus 200 ms sleep before each scenario). The start read becomes a poll to the declared start, the end read a poll to the declared end, both reading every observed property in one snapshot (one `evaluate` call that reads all computed properties synchronously in one browser task; separate awaited per-property reads such as today's `readProp` loop are not allowed) (A,B), using `within` and the scenario's `tolerance`, 100 ms between polls capped by the remaining time, one monotonic deadline (5,000 ms plus the sum of declared `wait` `ms`) started after navigation. The action loop is unchanged and no action is interrupted: actions keep their own Playwright timeouts, and an action's browser error propagates as today. Every poll reads at least once and judges expiry after the read, so when actions overrun the deadline the end poll takes exactly one snapshot and a mismatch fails the scenario with its elapsed ms (A,B). A mismatch at the deadline returns a failure string naming each failing property with expected, last observed and elapsed ms, in the existing `start:`/`end:` wording so existing `report.failures` field names stay `<mode>:scenario:<section>/<id>`.
- A new pass fixture directory under `.claude/skills/dev-build-astro/test/variant-parity-fixtures/` (variant.html, dist/index.html, manifest.json, record.json; no expect.json or `{ "expect": "pass" }`). Both variant and dist must pass layout, selector, reduced-motion and js-off checks; in dist the native end state is applied 1,500 ms after the scroll event in both modes, so the forced-fallback run passes too.
- `.claude/skills/design-create-components/kit/contracts.md` section `_motion-record.json Schema`: the one read-rule sentence.

Consumers of the changed behavior:
- `selfTest` in the same file reads `code` and `report.failures` and matches `expect.json` `field` by substring; failure identities must not change.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` Gate 3 runs the CLI and blocks on non-zero; exit codes and the report path stay.
- No other reader of `parity-report.json` exists (grep 2026-11-09).

Exclusions: `sectionBoxes` and the reduced-motion/js-off visibility contexts keep their 200 ms sleeps (chart Off route). The record writer (`design-create-components/subroutines/build/component-construction.md`) and the record schema fields do not change. No retries, quarantine or waiver flags.

