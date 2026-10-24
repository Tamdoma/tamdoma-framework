# Review B: receipt-key-sync

Date: 2026-10-20. Phase: check.review. Verdict: ready.

Base: `da7b10fd55d7bda680e2c254bc726812ae964cf3`.
Reviewed head: `ff06a1a791f505d392d4d25e978418f5702339a6`.

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The refresh follows plan D1–D8: it visits only input-named entries, changes only their key, saves once when changed, and sits inside the all-problems gate before protection-loop early exits. Recorded entries share their objects with the receipt, so the save persists the changes. Creates already carry the configured key. Existing recovery, create-drift and protection behavior remains intact. No schema, consumer, result shape or pair-verification claim changed.

Reviewed the brief, design, plan, implementation report, complete diff, receipt persistence, existing test fixture and consumer contracts. Debate is disabled, so positions/rebuttal artifacts are absent as expected. No AREA.md or lesson removal is in the diff. The worktree was clean.

## Verification

Reused current evidence rather than rerunning unchanged checks. Read the cited logs with `akrogon log`.

| Evidence | Result |
| --- | --- |
| `check key-sync-c1: 1 implementation/check-key-sync-c1-1792449320350-2827523.log` | Base ready rerun fails on stale receipt key. |
| `check key-sync-c2: 1 implementation/check-key-sync-c2-1792449322780-2829389.log` | Base PATCH-400, PATCH-200 and demotion cases fail on stale key. |
| `check key-sync-c4: 1 implementation/check-key-sync-c4-1792449327914-2831432.log` | Base named-entry refresh fails on stale key. |
| `check key-sync-post: 0 implementation/check-key-sync-post-1792449380333-2869913.log` | All 37 provision tests pass, including all eight new cases. |
| `check cheap: 0 implementation/check-cheap-1792449416513-2874397.log` | Required cheap verification is green, recorded by `akrogon verify` on the reviewed head. |

The post-fix command runs the full planned test file without filters, including every criterion-mapped case. It is a superset of the plan's filtered proof commands at the same boundary. No proof-command correction, skipped planned test, disabled runner or changed expectation exists. The test file and its helpers were unchanged after the red proofs and before the green full-file run. The only subsequent commit adds product logic. Package configuration, lockfile and receipt helper are unchanged.

Criterion coverage: ready rerun and stable repeat without POST/PATCH, pending PATCH 400/200 and ready demotion, gate refusal on recorded drift, input refusal, unnamed-entry isolation and field preservation, and absence of both keys from the result. Existing tests cover the other gate problem classes through the same unchanged gate. The boundary invokes the real provision command and real receipt persistence, stubbing only Formspark fetch as authorized by the design. No live external action is required.

Review traces:

- `check review-b-diff: 0 implementation/check-review-b-diff-1792449449910-2893759.log`.
- `check review-b-history: 0 implementation/check-review-b-history-1792449463104-2899957.log`.
- `check review-b-docs: 0 implementation/check-review-b-docs-1792449468997-2902999.log`.

## Test-Change trailers

`5895e2f3f11fb0a455229af71db7b9af7a659237`:

`Test-Change: integrations/tests/formspark-provision.test.ts receipt-key-sync plan: add key-sync criterion cases`

Accepted: the path matches the installed `src/test-files.ts` rule. The cited plan maps the new cases to brief criteria 1–5 and the real stale-key consumer flow. The diff only appends tests, leaving all existing assertions and fixtures intact. The product commit changes no test file and needs no trailer.

## Documentation

Opened the integration README and docs entry point, followed the reference index, and checked both receipt consumers (`prep/forms-provision` and `forms/formspark`). No documented behavior changed: provisioning still records the configured public key and consumers still read the receipt as authoritative. No documentation edit is needed.
