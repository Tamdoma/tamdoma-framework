# Review B — deploy-edge-report

2026-12-04, `check.review`. Verdict: **ready**. No Fixes, Nits, or operator actions.

Base: `87591dd71310911267dfd847daef0a34e339ca2a`.
Reviewed head: `d95c90b973a29261b486297d3ef6136a25efee9e`.
Reviewed the whole 20-file diff, brief, design, plan, implementation report, standing design, affected documentation, callers, and retained proof output. Initial review was independent of slot A's review. No code edits or commits in this pass.

## Behavior and contracts

The probe uses manual redirects and compares the parsed Location with the exact apex root, accepting only 301/308. HTTP reuses liveness's addresses. WWW uses the existing A-only resolver round once, retaining each resolver's detail when unresolved. Each probe shares one timeout signal across its work and address failover, cancels unread bodies, and records request failures instead of rejecting the deploy. Skip precedence and reasons match the plan.

All three liveness success paths write the new field. The activated-deploy recorded guard remains unchanged. The return carrier supplies this run's result to network replies, while hash-identical and recorded finishes carry null. Single-site replies share the same summary function. Shutdown removes the stored field, and pitch remains outside the check.

The optional schema property accepts legacy 1.1.0 logs and the planned strict shape union. The status-report consumer loads this same schema by path. Call-site searches found both makeDeployLog callers updated, the network caller updated for both changed return shapes, and runPerSiteDeploy preserving its old return contract. The offline answer extension preserves the existing hostname controls and the lane adapter preserves HTTP versus HTTPS.

## Verification evidence

Read the following retained logs through `akrogon log` using absolute paths under this leaf's `implementation/` folder. Relative `implementation/...` paths did not resolve from the worktree, so no rerun was needed.

| Criterion | Kept result | Assessment |
|---|---|---|
| 1 | `check crit1-final: 0`, `check-crit1-final-1796348029123-3674987.log`, 100 pass | Covers response verdicts, resolver detail and one round, rejected requests, shared failover signal, body cancellation, and a failing edge still reaching live. |
| 2 | `check crit2-final: 0`, `check-crit2-final-1796348053626-3676039.log`, 140 pass | Covers normal deploy, follow-up, unrecorded reconcile, skip shapes, pitch absence, and shutdown removal. |
| 3 | `check crit3-final: 0`, `check-crit3-final-1796348083471-3680459.log`, 147 pass | Covers failing and passing replies, stale stored-result suppression, reconcile prefixes, and single-site output. |
| 4 | Same deploy-core schema case in crit1-final | Covers legacy acceptance, skipped/passing/failing shapes, and rejection of contradictory shapes. The plan explicitly records folding this command into criterion 1. |

The named test files and cases match the planned commands, with no skipped, filtered, or disabled criterion proof. The final criterion runs follow the last changes to their tests, helpers, fixtures, and product inputs at `2262b8e52a`. The only later change is the unrelated manifest-sweep expectation in `d95c90b973`; it cannot affect those proofs.

Read the retained pre-product red output (`check-red-crit1b-1796346442776-3486209.log`, `check-red-crit2-1796346333867-3458804.log`, `check-red-crit3-1796346372121-3464335.log`). It shows the absent module, missing records and reply lines, and shutdown's unsupported carried field. The stored-result absence guards are correctly recorded as passing before implementation. The edge unit test is unchanged from the final planning test commit `5433da1e83`.

The earlier verify red was leaf-caused: the new manifest added exactly three workspace-root bindings absent from the sweep. The correction preserves the classification checks and adds those exact bindings. `check-sweep-fix-1796348232220-3704488.log` is green after the correction. Its filtered diagnostic is supplemented by the complete configured check on the final head.

Final leaf verify receipt `237c8454-2eb2-4c07-9cdf-7392d9e38fbf` in `issues/verify-runs.jsonl` records head `d95c90b973a29261b486297d3ef6136a25efee9e`, setup 0 and configured cheap command exit 0. Read its retained `check-cheap-1796348257530-3704883.log`. No current red, known-red cover, or blocked check. `git diff --check` is clean and the worktree is clean. Existing evidence is sufficient, so this review ran no tests, live operations, or paid proofs. Readiness has empty grants, inputs, produces, and retained resources.

## Test-Change trailers in base..HEAD

Commit `6707b964371e3a7bcd4ec460f3c577e586ad8fce` carries these five trailers:

- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`: protocol-preserving lane adapter, edge assertions, and new lane/reply/schema cases. Supported by design's explicit adapter correction and criteria 1–4.
- `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`: passing/failing and hash-identical reply cases. Supported by criterion 3.
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts`: additive per-URL answers. Supported by design's explicit test-double correction, preserving hostname controls.
- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`: recorded-false and recorded-true edge cases. Supported by criteria 2–3.
- `.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts`: receipt-rewrite removal case. Supported by criterion 2.

Commit `d95c90b973a29261b486297d3ef6136a25efee9e` carries `.claude/hooks/tests/validate-handoff-schema.test.ts`: add the new subroutine's three artifact-root bindings to the reviewed sweep. Its cited new sibling validation subroutine and actual manifest supply the source. The old expectation demonstrably rejected that manifest. No prior binding is removed or relaxed.

These are all changed existing test paths under the installed `src/test-files.ts` rule. The new edge-check test file needs no existing-file trailer. No product commit subsequently edits a planned test, helper, or fixture. The package runner adds the new file without removing any existing file or changing runner options.

## Documentation and scope

Opened the changed edge-check procedure, SKILL catalog and handoff requirements, quickref, and network procedure, plus unchanged liveness, URL-smoke and post-deploy implementation/documentation surfaces. The new catalog row points to the existing new procedure and its implementation. The docs describe the exact redirect rule, skip shapes, resolver bound, record shapes, and conditional reply. No AREA.md is changed, so no changed-area path census applies. No lesson removal or model-choice gate appears in the diff. No reusable Nit remains to record as a lesson.

## Phase request

Request `merge --slot B --verdict ready`. The command's actual aggregation result determines the next phase.

Actual command result: `recorded` (exit 0). B's ready verdict is recorded; aggregation is waiting for the remaining initial review.
