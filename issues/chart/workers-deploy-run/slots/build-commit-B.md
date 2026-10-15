# Slot B: build commit, reopened Q2

## 1. Pick, reason and cost

**Request the captured commit explicitly using `{ branch, commit_hash }`, then verify the successful build's reported commit against that candidate. Apply this to all five push-then-trigger call sites in this deploy skill.** Keep Q1's remote-tip proof unchanged. Make the commit argument required in the shared `triggerBuild` interface, so a caller cannot accidentally retain branch-only behavior.

Cloudflare documents `commit_hash` as an input to the existing manual-build endpoint. This removes branch movement from source selection rather than trying to reconstruct the selected source afterward. The recommendation remains conditional on a real probe: the existing probe exercised only `{ branch }`, not this request shape.

After the returned build UUID reaches success, inspect that same build's metadata. Empty, absent or unequal commit identity must fail with a typed error before `persistLiveCommit` or downstream success evidence. Record the captured SHA, expected/observed build identity and build UUID. Do not reread local HEAD at the end. Dry runs remain explicitly unproven.

Cost: extend the shared request and build-result boundary, thread existing SHA values through five callers, update their fixtures and evidence as needed, and perform one new live operation probe before handoff. No new deployment service, branch or source-marker format is needed if this API behavior is proven.

The five callers in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` are:

| Caller | Build call | Candidate already available |
|---|---|---|
| Review deploy | 2181 | `commitSha` from `expectedReviewCommit` at 2177 |
| EmDash bring-up | 2539 | `configCommitSha` from the generated config commit at 2504 |
| Static bring-up | 2677 | Captured SHA required by taken Q1; replace the late HEAD read at 2682 |
| Static review-off | 2823 | `source.commitSha`, passed into `proveReviewOffDeployment` at 2815–2819 |
| EmDash go-live | 2970 | `commitSha` from config commit at 2947 |

This is one shared defect in build selection and proof. Fixing only static bring-up leaves the immediately following review and go-live paths able to claim a different commit's successful build. EmDash header parity remains outside this chart; threading the existing commit through the shared build API does not reopen that separate scope. Join paths that do not call this build helper are not added to this change.

## 2. Rejected options

- **Continue branch-only builds and check the remote tip twice.** Neither read proves the checkout used between them, and a branch can move away and back. This does not satisfy the operator's rejection of the race.
- **Wait for an automatic push build instead.** First bring-up pushes before establishing its trigger, and an unchanged push may produce no event. It also requires reliable event/build correlation. More moving parts than the documented commit selector.
- **Add a served commit marker as the first solution.** A served marker can help prove deployment identity, but adds artifact/runtime plumbing across static and EmDash sites. Prefer the existing commit-selection API. Reconsider only if its real probe cannot establish the promised behavior, through another explicit fork rather than a silent fallback.
- **Treat empty metadata as success when the request included a SHA.** Request intent alone is weaker than a checked result. The reopened question exists because assumed API behavior failed in a real run.

## 3. Evidence

Read 2026-10-16.

- **operator / measured probe:** `issues/chart/workers-deploy-run/slots/probe-p1-log.jsonl`, `builds.poll` and `builds.final`: branch-only manual build succeeded with empty `commit_hash`; `site.read` observed the second commit's marker. This proves the old metadata check unusable for that request shape, not that commit-pinned requests fail. `probe-p1.ts:168-190` shows the exact call and observations.
- **better-than-training:** [Cloudflare Builds API guide](https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/) documents manual build requests with branch, commit hash, or both, and describes the hash as the specific commit to build. [Create build API](https://developers.cloudflare.com/api/resources/workers_builds/subresources/triggers/methods/create_build/) exposes that request field. These are the primary sources for the proposed request, not evidence that the new shape has passed a live probe.
- **better-than-training:** `scripts/libraries/cf-rest.ts:31,441-459` currently accepts only trigger/branch, serializes only branch, and normalizes the GET result to status. `deploy-core.ts:760-773` returns only a status string, so the implementation needs to retain or read the terminal build identity rather than pretending the existing poll result includes it.
- **operator:** remote-source-proof Q1 in the supplied brief preserves exact remote-tip proof; reopened Q2 forbids accepting the race. Shared-contracts systemic-structure Taken 4a requires checking the build output before the next step consumes it. Review-deploy-route Taken changes routing/admission, not build source selection.

## 4. Pitfalls and what removes them

- **P1: The API ignores the selector or merely echoes it.** Required probe before handoff, not performed here: use a throwaway repository with commits A and B containing distinguishable build output. Put branch tip at B, request `{ branch, commit_hash: A }`, poll the returned UUID, inspect terminal metadata and actual checkout/build output, and verify the served artifact is A. Avoid a prior A deployment that could give a false positive. This tests source selection against a different branch tip, not just metadata echo. Delete created resources and verify absence. If the selector or readback is unusable, reopen Q2 before implementation handoff.
- **P2: One path still uses branch-only triggering.** Require the SHA in the helper's type and assert the outgoing request for all five callers. A missing/mismatched terminal SHA must prevent their success receipts and the static live-commit write.
- **P3: A successful pinned build is mistaken for a permanent lock on the live site.** Pinning proves this build's source; it does not prevent an independent later deployment. Preserve existing served liveness/widget/CSP checks. Do not claim global deployment serialization or permanent live identity from a build receipt.
- **P4: Dry-run synthetic success becomes commit proof.** Preserve explicit skipped/unproven evidence and do not accept synthetic metadata as a real observation.

## 5. Question not asked

Does “records the site live” require proof that this exact build is still the active deployment at the observation time, in addition to proving its source? The current lock names the build's compiled commit. An active-deployment guarantee is stronger and would need deployment/version correlation; keep that distinction explicit rather than claiming the proposed selector prevents all competing deployments.
