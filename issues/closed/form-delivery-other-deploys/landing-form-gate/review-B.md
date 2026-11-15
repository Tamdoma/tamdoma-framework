# Review B: landing-form-gate

Date: 2026-11-13. Phase: `check.review` (initial, independent review).

Base and target `main`: `a39da5a759a39c4ed182fa89e2e91ae989cf55b5`.
Reviewed head: `2625c2cbdfa22f45764f182c46aa4c8076aa40ae`.

Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Read the brief, design, plan, implementation report, readiness, reference index and affected area entry points. Reviewed all eight changed files against the four done-criteria. No peer review was read or requested. No code was changed or committed.

| Criterion | Review result |
|---|---|
| 1 | The deleted workspace predicate was the only workspace restriction. Landing config paths now reach the existing gate on all three static create routes. `runBringUp` checks before Wrangler, source/remote proof and durable config writes. `runReviewDeploy` checks immediately after reading the config, before remote resolution and writes. Confirmed `runGoLive` retains the DNS preview first and checks before `turnReviewModeOff` and DNS deletion. Passing reports return normally into the unchanged next steps. |
| 2 | Bring-up's join and EmDash branches return before the gate. Review-deploy retains both dry-run and static-runtime conditions. Go-live's join branch and unconfirmed/dry-run return precede the static-runtime gate. Website behavior uses the same unchanged gate and ordering. |
| 3 | `workspaceIsWebsite` and all three uses are removed. The deploy skill and its three phase pages describe the expanded scope and preserve their ordering claims. |
| 4 | Landing frontmatter inserts build-verify between forms-declaration and render-verify. Skill, checkpoint, scope, route and all three input paths match the website blueprint. The forms path matches its producer's output declaration. Phase Index and the two affected handoff rows agree, with new ID `PCC-LAND-034`. The existing shipped-phase schema sweep includes this phase, which has a route and is outside its authorized-skip list. |

Opened the affected deploy documentation and the unchanged `dev-build-astro` build-verify and forms-declaration contracts. The `build-verify` route resolves to `phases/build-verify` followed by `phases/post-build-gate`. Its compile preconditions and no-embed limit match the locked design. Checked the landing pre-deploy and deployment sections and the `assetsDirectoryFor` calculation against the plan's recorded `landing-pages/dist` / `landing-pages` consumer configuration. No changed `AREA.md`, lesson removal or affected index pointer requires further action. The new contract row's validator path exists.

## Verification evidence

Reused implementation evidence on the exact reviewed head. Read cited logs through `akrogon log` and checked completion against `issues/timings.jsonl` and `issues/verify-runs.jsonl`. No checks were rerun because the head is unchanged and current evidence covers the criteria.

All paths below are relative to this leaf's `implementation/` directory.

| Command / receipt | Evidence |
|---|---|
| `akrogon run-check --name gate -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate"` | `check gate: 0 check-gate-1794604882379-809778.log`, 25 pass, 0 fail. Includes landing failures and skips, website behavior, EmDash skips and real-check seam cases for all three routes. |
| Plan's `akrogon run-check --name c3 -- sh -c ...` absence check | `check c3: 0 check-c3-1794604884966-818736.log`; empty output and completed exit 0 in timings. Diff inspection independently confirms the removals. The report abbreviates this command, but the plan retains its executable form. |
| `akrogon run-check --name phase-split -- bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` | `check phase-split: 0 check-phase-split-1794604876753-809780.log`, 7 pass, 0 fail, including the new phase-order case. |
| `akrogon run-check --name handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check handoff-schema: 0 check-handoff-schema-1794604889007-818738.log`, 298 pass, 0 fail, including the shipped-phase canonical handoff sweep. |
| `akrogon verify` | Receipt `7d7171d1-52bc-4548-8902-f13a45166954` binds head `2625c2cbdfa22f45764f182c46aa4c8076aa40ae`, tree `a8108c6050379a1de28517c9dda2826ad845be5a`, setup 0 and cheap 0. `check cheap: 0 check-cheap-1794604925802-824057.log` includes successful `contracts:verify`, typechecks and the configured cheap suite. |

The final proof runs started after the latest commit at 21:21:13 UTC. Neither test file nor the test runner configuration changed after the planned test commit. No planned test was skipped, disabled or newly filtered. The gate describe filter is the command planned for criteria 1 and 2.

Read the pre-change landing failure evidence in `check-plan-criteria-red-1794604431320-582229.log` and the full-describe baseline summary in `check-plan-gate-baseline-1794604645570-683932.log` (22 pass, three landing cases fail). Read `check-plan-blueprint-red-1794604434785-583870.log`, where the new phase is absent. Recorded ordering breaks show remote access and stale-record deletion becoming observable before the halt. These are deliberate-break evidence, not unresolved check failures.

`grants: []` and `env_names: []`. No paid or live operation was launched in this review. The leaf's listed checks and timings contain local proofs and verification, with no unexplained covered activity or grant count to reconcile.

## Test-Change trailers

`main..HEAD` contains these two trailers, both in `6592d5beb238fdf28b8e9f5de78d4c2f4adc9f09`. Both changed existing files match `src/test-files.ts`; the other three commits change no matched test file.

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — flipped the two landing skip cases into FORM_DELIVERY_FAILED halt cases (review_deploy remote-read/config-write ordering, go_live dnsPreview-then-verify ordering with a stale record making deletedIds a live observable), added the bring_up landing halt case, added landing dry-run/unconfirmed skip cases, and seeded a stale A record in the website go_live halt case; the three halt cases are red until workspaceIsWebsite is deleted

Accepted against brief criteria 1 and 2 and design's explicit instruction to flip the obsolete landing skip expectations. The stale A record strengthens the existing no-deletion assertion without changing its expected outcome. The removed success-action assertions belonged to the replaced skip cases; the replacement tests assert the newly required halt, and real-check success cases remain.

> Test-Change: .claude/hooks/tests/blueprint-phase-split.test.ts — added case (g) asserting advertising-landing-page orders forms-declaration < build-verify < render-verify with the website build-verify inputs and matching Phase Index/contract rows; red until the blueprint gains the phase

Accepted against brief criterion 4 and plan D2/D4. This adds a case and deletes no prior assertion or fixture. Its phase names, route, input keys and contract references are literal dispatch contracts. Current green evidence follows the final test contents.

## Operator actions

None. No reusable Nit remains to record as a lesson.
