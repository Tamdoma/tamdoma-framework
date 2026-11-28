# Leaf review B: fresh-domain-retry / transient-5xx-retry

Disagreements only. Paths are under `.claude/skills/dev-cf-pages-deploy/`. Checked against main on 2026-11-28.

## D1. brief.md criterion 5 names a test, and its key part has no baseline

- Fact: the proof line says "the literals stay held by dev-cf-pages-deploy's existing skill-contract test, run green by the seat". The shapes.md implementer audit refuses a criterion naming a test.
- Fact: that test is `test/deploy-core.test.ts` "skill contract preserves deploy-mode implementation fields". The readiness.yaml baseline ran `liveness.test.ts`, `url-smoke.test.ts` and `redeploy-reconcile.test.ts` only. The same file also drives both checks through `runPerSiteDeploy` (liveness exhaustion with 5 attempts, the 307 smoke cases), so the leaf must keep it green.
- Consequence: the audit refuses the criterion, and a pre-existing key part rests on no proof.
- Rewrite: criterion 5 states only that SKILL.md still contains the two literals, read by the reviewing seat. Add `test/deploy-core.test.ts` to the baseline command and rerun it.

## D2. brief.md criterion 4 "naming that URL once" has two readings

- Fact: `checkUrlSmoke` passes the failure list to `halt` twice, in the message and in the `{ failures }` detail (`subroutines/validation/url-smoke/index.ts`). A URL already appears twice in one halt today.
- Consequence: a test counting occurrences in the halt can fail on a correct build.
- Rewrite: "the failure list holds one entry for that URL, with status 500". Same wording in What ("names every failure once").

## D3. brief.md What binds the body cancel, and no criterion holds it

- Fact: What says a retried 5xx "cancels its body". Criteria 1 and 2 do not mention it. standing-design.md allows a test only as the proof of a criterion.
- Consequence: the implementer may not test it, and a build that skips the cancel passes all five criteria.
- Rewrite: add to criterion 1 that each retried response reads `bodyUsed` true, or state in design.md that the reviewing seat reads this line.

## Not a disagreement, one fact for the two "Open for the plan" lines in design.md

- The 503 test stays green as written. The offline fake answers the configured status on every request (`test/offline-cloudflare/index.ts`, the liveness answer), and `test/_helpers/network-fixture.ts` sets 2 attempts and 0 backoff. Both attempts get 503, then `LIVENESS_HTTP_ERROR` fires and the pending holder stays.
- I found no other existing test that serves a lasting 5xx or a throwing smoke request. The halting smoke tests in `test/deploy-core.test.ts` and `test/redeploy-reconcile.test.ts` use a 307 or a missing canonical, which are permanent failures. No edit outside the owned test files is needed. I did not run the suites.

## Everything else

No disagreement: ISSUE.md, readiness.yaml apart from D1, state.yaml.draft, criteria 1 to 3, the owned surfaces and the caller list.
