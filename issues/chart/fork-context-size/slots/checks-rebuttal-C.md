# Checks rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Read checks-merged.md only. M1 to M13: agree.

## S1 Live check compare: hold, page lines only

- The page lines already prove the delivered text equals the build each page was cut from. A rebuild after the run can only add one new fact: a source changed after launch. That is not a delivery fault.
- B's outcome for that case is "delivery unverified, rerun". A rerun costs a full worker run for a delivery that was correct. Unit briefs, the handoff and blueprint state live in `.spec` and change during normal runs, so this would fire on healthy runs.
- A rebuild also needs the slot or plain choice (`inject-context.ts:240-261`) and the route and state as they were at launch. More parts, no extra fault caught.

## S2 Proofs owed: I change to A's position

- Near-280K arrival and page-command permissions can be proven now with a scratch probe, the way p9 was. A failure in either changes the delivery design, so they belong before handoff, not inside a leaf.
- Slot release needs the built failure path, so it stays a leaf done-criterion with the hook test and the M12 live run.
- I withdraw "all three fold into acceptance".

## S3 Permission proof launch: agree with A

- Verified. `lib/session-trace.ts:114` and `run-effort-guard-live.ts:165` pass `--dangerously-skip-permissions`. So do the test launchers (`check-batch-lane-trace.test.ts:121`, `check-slot-scratch-run.test.ts:38`).
- A run with that flag proves nothing about permissions. The permission run must launch without it, in the permission mode the framework's settings give a consumer. My A1 did not say this.

## S4 Extra cases: agree with B, once each

- The unit tests feed the check prompt shapes we assume. Nobody has recorded what a first prompt looks like with `disableSkillShellExecution` on, or whether a fork starts at all. Same for a `bashOutputMaxChars` below 28,000.
- One run of each on the near-limit fixture records the real shape and proves the reason word. Two cheap runs.

## S5 Runner: agree with A for the fixture cases only

- The pattern exists: `run-effort-guard-live.ts` with `check-effort-guard-live.ts`, and the same pair for batch-lane and satellite replay.
- A script fits the cases real work never reaches: near limit, over limit, page failure, oversize handoff, and the two S4 cases. Those are the ones to rerun after a Claude Code release.
- The real-project runs (heavy route, heavy slot, fresh project) need no script. The live check runs on every real run and catches a host change there.
- The permission run cannot use `lib/session-trace.ts` as it is (S3).

## S6 Near-limit rule: hold the value, restate it without a new number

- A test cannot check "near" without a rule, so B's "no number" leaves 3a untestable.
- M9 defines fit by page count. Use the same unit: a route is near the limit when it needs the tenth page. That is 9 × 28,000 = 252,000, the same value I gave, now derived from the two constants that already exist.
- It must be a warning that prints route and page count, not a failure. A failure at page 10 would make the real limit 9 pages. The request's carry says "near-limit warning". 3a's "fails ... near it" should be corrected to match.

## S7 Automatic run: agree with A, and withdraw it as a fork

- Adding `hooks:verify` to a workflow is framework-wide and not this chart's work. Record it as its own issue under Off route.
- Inside this chart the automatic check is the live check. It runs on every fork with no one starting it. That meets "a check that catches a regression" for delivery. The static gate stays a by-hand check, and the chart should say so in those words.

## Most important

S1 is the only split that changes the design. Keep the check to the page lines. A rebuild adds a rerun on healthy runs and catches no delivery fault the page hashes miss.
