# Design: prereq-fails

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/silent-pass.md, Taken, operator 2026-10-11, Q1 free text plus `1a | 2a |`:
- Operator, verbatim: "1 and 2 - The point is we always have to prepare everything so the tests are correct. We need to prepare these things during the charting session. I think that should be a part of Acrogon, but its already a part of it. We just maybe need to strengthen it. So maybe seeding it to Acrogon is worth it."
- Q1: a required proof fails when its prerequisite is missing, naming it and how to provide it. Fix run-fixtures.ts:3043-3046, manifest-enforcement.test.ts:433-451, csp-spine.test.ts:383-427, lens-closure-proof.test.ts:725-740, variant-count-proofs.test.ts:31-66 in one leaf. Prerequisites are prepared during charting, not found by a seat. Routing skips with a required separate runner stay. No blanket zero-skip rule. Foreclosed: a skipped status the gate parses.
- Q2 1a: real-cloudflare.test.ts leaves merge coverage, with the reason recorded (it never calls Cloudflare). A real provider proof is its own chart. Foreclosed: preparing Cloudflare inputs here.
Excluded here: the akrogon note (follow-up 2a, done by the door).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Each change is proven by its own test failing with the prerequisite removed (deliberate break) and passing with it present.
- No secret or provider call is needed. Cloudflare inputs are explicitly not prepared.

## Leaf architecture
- Owned: the five listed sites, test:cf-pages-deploy selection in package.json, a reason line beside real-cloudflare.test.ts.
- test:cf-pages-deploy is `bun test ./.claude/skills/dev-cf-pages-deploy/test/` (package.json:50), a directory. Leaving the smoke file out means listing the other test paths explicitly. The file stays where it is so its reason line sits beside it. (C)
- Failure message names: prerequisite, where it is looked up, how to provide it.
- Excluded: a repo-wide skip ban, a skip-status parser, other skips that route to a separate runner.
