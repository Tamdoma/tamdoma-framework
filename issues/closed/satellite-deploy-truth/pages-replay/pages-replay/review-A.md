# Review A — pages-replay

- Base: `dc1c6286a` (AKROGON_BASE)
- Reviewed head: `9c7ba5f19`
- Diff scope: `test/_helpers/wrangler-replay.ts` (new), `wrangler-shim.mjs`, `site-fixture.ts`, `offline-cloudflare/index.ts`, `self-test.test.ts`, `redeploy-reconcile.test.ts`, `wrangler-replay.test.ts` (new), `scripts/deploy-core.ts` (10007 catch).

## Verification evidence

- `check full-suite: 0` — 140 pass / 0 fail / 1 skip across 11 files (implementation/check-full-suite-1792283727770-3182417.log).
- `check sat-update-replay: 0` — 17/17 (check-sat-update-replay-1792283729230-3193980.log).
- `check ts-fix-recheck: 0` — wrangler-replay + self-test 35/35 (check-ts-fix-recheck-1792283948811-3361009.log).
- `akrogon verify` on head `9c7ba5f19`: green (check-cheap-1792284005606-3368396.log).
- `check probe-phantom2: 0` — reviewer reproduction for F1 (check-probe-phantom2-1792284074925-3405529.log).
- `check sat-replay-retry: 1` — retried per the red rule; identical failure (below).

## Findings

### Fix

**F1 — `wrangler_answers`/env overrides apply after the world-mutation decision, so an injected failure leaves the fake world claiming the mutation happened.** `answerWrangler` decides world writes on the recorded exit code (`result.exit_code === 0`) inside each mutating branch (`deploy`, `versions upload`, `versions deploy`), but controls overrides and `WRANGLER_DEPLOY_*` faults rewrite the answer later, inside `finish`. Reproduction (check probe-phantom2, run against the installed offline bin): override `["versions","deploy"]` to `set:{exit_code:1}` → the caller sees `versions deploy code: 1, stderr: injected failure`, then `deployments status --json` returns exit 0 reporting `ver-2` at 100% (`dep-2`). The fake's world contradicts the answer it emitted — the same class of invented-state bug this leaf exists to remove. Source: the leaf's own designed seam (`wrangler_answers` is the criterion-5 injection mechanism) feeding criterion 3/4's reconcile consumer: after the criterion-4 break halts the run, a rerun's `readActiveDeployment` reads the phantom deployment and reconciles the "failed" version instead of redeploying it — a reachable wrong outcome via `run-network.ts` reconcile on that fixture. Consequence today: any test that injects a mutating-call failure then exercises reconcile/status observes a world no real Wrangler produces. Hits criterion 5 (a derived fault must stay consistent with the emitted answer) and 4. Repair direction: derive overrides/env faults on the resolved answer first, then mutate the world only when the final emitted exit code is 0.

### Nits

**N1 — `versions upload` auto-creates an absent worker (`ensureWorker`), an invented success.** No recording covers upload on a nonexistent worker (real answer plausibly 10007) and no production argv exercises that path, so nothing observable breaks today. Promoted by a captured recording of the case (capture is the operator's, under stub-recordings 5a).

**N2 — `deployments status` on an existing worker with zero deployments returns the recorded 10007 absent answer.** Plan D2 conflates "absent worker" and "worker with zero deployments" into `p1-deployments-status-absent`; real Wrangler likely distinguishes them. No current seed can produce the state (seeded workers always carry a deployment when present). Promoted by a captured recording of the zero-deployments case.

### Out-of-scope evidence

`run-satellite-update-replay.ts` fails at stage `first-build` on a session-trace precondition (1 Skill call, no dispatch receipt) — retried once, identical (`check sat-replay-retry: 1`). The failure precedes any wrangler stage; `git diff` shows the leaf touches none of `run-satellite-update-replay.ts`, `satellite-replay-consumer.ts`, or `session-trace.ts`. No cause in the leaf's diff; the leaf's AC8 contract is the fixture suite, green. The harness/environment defect is recorded here for the operator, not charged to this leaf.

## Plan/design conformance

- D1–D9 implemented as planned; the two dated implementation notes (exact-argv-shape dispatch, `${VAR:-default}`) are legitimate recorded constraints.
- Criterion 3 shown red on head before the fix (`check-pages-replay-reconcile: 1` at plan.synthesis) and green after U3 (`check-u3-reconcile: 0`).
- `readActiveDeployment` change is the single planned expression; other status failures propagate (`check-u3-reconcile` denied-override test green).
- Report cites real run-check logs; all `plan.md` proof commands ran; no planned test skipped or filtered.
- `Test-Change:` trailers on 7cb5a489c / fc27d45de / 9c7ba5f19 each cite their source (stub recordings 1a; design D1–D6; recorded argv shape) — judged consistent.

## Docs / AREA.md

No `AREA.md` in the diff's scope. Changed behavior lives in test fakes; `SKILL.md`, `quickref.md` and subroutine docs describe production behavior, which is unchanged except the 10007 acceptance — grep finds no doc claim contradicting it. No documented behavior changed.

## Verdict

`fix` — F1.
