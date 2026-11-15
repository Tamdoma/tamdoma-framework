# Review B: join-form-gate

2026-11-13, initial check.review. Verdict: **ready**.

Base: `033322bc19f1e2f4e68bd29264e6d33299acca15`.
Reviewed head: `174b429a70a03f85283914268a3e1edf97ec2e12`.
Worktree was clean. Reviewed all six changed files against brief, design, plan, implementation report and readiness evidence. No peer review read or peer contacted.

## Findings

No Fixes, Nits or operator actions.

## Criteria and contracts

| Criterion | Review evidence |
|---|---|
| C1 | T1 exercises the runPrep boundary, checks candidate SHA and policy status, both finding owners, persisted passing gate, and absent prep evidence/done marker. T2 covers optional-route exact ownership, exact-before-prefix, longest prefix, folder fallback, ties and hub. The runtime caller normalizes finding pages before ownership lookup. |
| C2 | T4 supplies findings while removing a protected live route and observes UNCHANGED_OUTPUT_FAILED. Both unchanged-output halts precede the form halt. UNCHANGED_OUTPUT_NOT_COMPARED remains EmDash-only, where the verifier is skipped. |
| C3 | T5/T6 inspect offer-b/index.html during verification, distinguishing candidate from live, then observe the captured directory absent after failure/success. The verifier runs inside the existing try/finally before both trees are discarded. |
| C4 | T7 reads persisted form_delivery and validates evidence with and without the field. The schema property is optional under 3.0.0. Unchanged bring-up/go-live readers consume candidate_sha, prep_at and emitted_optional_routes only, and their existing fixtures omit form_delivery. |
| C5 | T8/T9 prove dry-run and EmDash skips. T8 enters runJoinPrep directly with a passing hub context, testing the actual dry-run guard without the unrelated dry-run hub-discovery behavior. It remains the same planned test case and runner invocation. T10 proves receipt precedence. Existing receipt-not-ready and create form-gate cases pass. The excluded product functions are unchanged. |
| C6 | Read the live blueprint Phase 6-prep join actions and deploy SKILL.md Join Mode. They describe the candidate form check and FORM_DELIVERY_FAILED ownership detail. The skill states the static/non-dry-run scope. |

Started from the changed join-prep behavior and followed docs/reference-index.md to .claude/skills/AREA.md and the deploy skill. No AREA.md or index pointer changed. No lesson removal occurred. reserve-offer.ts rejects duplicate declared routes at its writer, supporting the planned first-entry tie rule.

## Verification audit

Reused current evidence rather than repeating completed checks. Read these kept logs with `akrogon log`; paths below are relative to this leaf's `implementation/` directory.

- `check-A-new-join-form-tests-1794605466090-1046010.log`: exit 0, 17 pass, 0 fail, including all nine new cases. Command is the report's planned `bun test .../deploy-core.test.ts -t "FORM_DELIVERY_FAILED with owning|formFindingOwner resolves|UNCHANGED_OUTPUT_FAILED instead|hands the live candidate|discards the candidate dist|records form_delivery|never invokes the form-delivery|receipt halts fire"`.
- `check-u1-existing-join-tests-1794605349890-1020612.log`: exit 0, 41 pass, 0 fail, including existing receipt halts and the three subprocess real-check cases. Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep|form delivery gate"`.
- `check-A-T11-doc-claim-1794605473043-1169026.log`: exit 0, confirmed in issues/timings.jsonl and by reading both live doc sections.
- `check-cheap-1794605516921-1174758.log`: configured verification passed on the exact reviewed head. Verify run `c3fe02a0-9ee1-4b11-8980-8e3b3d8cf173` records this base/head, status 0 and `verify leaf 174b429a70a03f85283914268a3e1edf97ec2e12: green`.

Read natural-red T1/T2 logs and deliberate-break logs `check-TV-violation-all-1794604813007-725158.log` and `check-TV-violation-T5T6-1794604830850-744363.log`. They demonstrate halt ordering, skip guards, evidence-field and candidate-directory failures. The current final cases ran green after their latest edits. The earlier worker typecheck syntax failure was fixed before its green run and final configured typechecking.

Compared the final refresh (`a39da5a759..033322bc19`): deploy code/tests, shared form-delivery/browser helpers, lockfile and relevant compiler configuration did not change. Package script changes concern humanizer retirement and do not change the planned proof commands or cheap verification command. The leaf itself changes no runner configuration, removes no test, and disables no planned case. `git diff --check` is clean.

No proof-command replacement requires an equivalence correction. The real joined-candidate Chromium check is intentionally not repeated under design Correction 1; readiness carries the prior shared-check proof, while this leaf tests its join wiring through the injected dependency.

## Test-Change trailers

Only one trailer exists in `033322bc19..HEAD`, on `33bf55b0107f8c3397763c9eed36096276aa7abf`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — join-form-gate brief criteria 1-5: new join-prep cases for the form-delivery halt, gate precedence, dist discard, form_delivery evidence, dry-run/emdash skips and receipt ordering; injected through the runPrep(dependencies) seam; formFindingOwner imported lazily so a missing export does not mask the other cases

Accepted: the file matches src/test-files.ts's test-directory and .test. path rules. The cited brief criteria directly require these cases. The diff adds cases/helpers and imports, changing no existing expectation, fixture or recorded output. The injected shared verifier does not mock runPrep/runJoinPrep, the units under test.

## Grants and counts

readiness.yaml has empty grants and retained lists. Audited implementation logs against this leaf's timing entries: local tests, typechecking, doc checks, setup and cheap verification only. No paid/live launch, unexplained count, or abandoned capture pair requires recovery. No covered operation launched during this review.
