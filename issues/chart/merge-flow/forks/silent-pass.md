# Silent pass

## Question
Q1 Checks that report pass when they could not run (e.g. test-audit-satellite-network/test/run-fixtures.ts:3044-3045 passes when no Chrome is found): how many gate merge, and do they fail, or report skipped in a way verify counts as red?

Q2 real-cloudflare.test.ts skips unless CF_SMOKE_TEST=1 and then checks only env presence: keep it in merge coverage, or remove it as an explicit decision?

### Carries
- slots/flake-C.md "Questions the fork does not ask".
- Off route: retries, quarantine without cause.

## Findings
Operator 2026-10-11 (partial, verbatim): "1 and 2 - The point is we always have to prepare everything so the tests are correct. We need to prepare these things during the charting session. I think that should be a part of Acrogon, but its already a part of it. We just maybe need to strengthen it. So maybe seeding it to Acrogon is worth it."
- Read as: Q1 a missing prerequisite fails the test, and every prerequisite a test needs (browser, recordings, link permission, provider keys) is prepared during charting, not discovered by a seat. Q2 not yet settled: prepare real Cloudflare inputs, or remove the test.
Notes: slots/silent-pass-A.md, -B.md, -C.md, merged slots/silent-pass-merged.md, rebuttals slots/gate-rebuttal-B.md, -C.md.
- Pick (A,B,C): a required proof fails when its prerequisite is missing, naming it. Gate reads exit codes only, bun exits 0 with skips (C probe).
- Inventory (B,C, C confirmed B's additions): run-fixtures.ts:3043-3046, manifest-enforcement.test.ts:433-451, csp-spine.test.ts:383-427 (dormant), lens-closure-proof.test.ts:725-740, variant-count-proofs.test.ts:31-66, real-cloudflare.test.ts:3-9.
- B rebuttal F2: no blanket zero-skip rule. Playwright specs skipped under Bun with a required Node runner (actions.spec.ts:11, package.json:27,166) are routing, not silent passes.
- Q2 (B): real-cloudflare.test.ts proves only env presence. B: remove it from routine merge coverage explicitly.

## Taken
Operator 2026-10-11: Q1 free text (Findings, verbatim) plus `1a | 2a |` on the follow-up.
- Q1: a required proof fails when its prerequisite is missing, naming it and how to provide it. Fix run-fixtures.ts:3043-3046, manifest-enforcement.test.ts:433-451, csp-spine.test.ts:383-427, lens-closure-proof.test.ts:725-740, variant-count-proofs.test.ts:31-66 in one leaf. Prerequisites are prepared during charting, not found by a seat. Routing skips with a required separate runner stay. No blanket zero-skip rule. Foreclosed: a skipped status the gate parses.
- Q2 1a: real-cloudflare.test.ts leaves merge coverage, with the reason recorded (it never calls Cloudflare). A real provider proof is its own chart. Foreclosed: preparing Cloudflare inputs here.
- Follow-up 2a: the prepare-during-charting idea goes to the operator's akrogon chart as a note in red-base-wait/slots/from-chart-framework.md, not a public GitHub issue.
