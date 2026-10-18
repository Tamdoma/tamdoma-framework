# Design: preflight-transition

## Binding decisions, verbatim

### Adoption path
Verbatim from [adoption-path](../../../../chart/emdash-live-adoption/forks/adoption-path.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/emdash-live-adoption/slots/forks-merged.md), [forks-rebuttal-B](../../../../chart/emdash-live-adoption/slots/forks-rebuttal-B.md) R1-R3.

- Q1: a live site adopts EmDash through a separate candidate: its own standard workspace root and deploy config, its own Worker, D1, R2, KV and trigger identities, no copied trigger ids. The old static Worker keeps serving through conversion and acceptance. Old build writers are quiesced before candidate source can reach a branch they build, using launch-recovery's quiescence contract. The final-origin build runs before ownership moves, and ownership moves by the smallest proven operation. Rollback restores each hostname's owner to the recorded old Worker and version and blocks queued builds from undoing it. (A,B)
- Lock amendments, narrow: emdash-cms runtime-shape's pre-go-live rule (`forks/runtime-shape.md:89`) and deploy-runtime's existing-Worker and one-Worker rules (`forks/deploy-runtime.md:27-29`) allow temporary old static plus candidate coexistence with a bounded retirement. One final EmDash Worker, one import and the upload refusal stay. (B)
- Q2: a dedicated adoption blueprint that calls the existing routes, entered through checked blueprint entry. admin-select-extensions keeps its terminal refusal. (B; A moved from mini-blueprint)
- Q3: the candidate root becomes the operational root and fleet identity, kept through the rollback window. The original root is the static recovery source. (B)
- Q4: the post-cutover domain verifier marker check stays unchanged. Candidate acceptance removes the live edit-and-revert. Replacing the marker check is the operator's call. (A; B raised no disagreement)
- Q5: adoption success reads hostname-to-service ownership, distinguishable expected content, canonical and sitemap, and no auth redirect, with public polling through forward and reverse moves. No literal zero-downtime claim. (B)
- Q6: a recorded rollback deadline and owner. Client edits wait until cutover verification passes. Static rollback never claims later CMS content. No dual write. (B)
- Local leaf preflight-transition: preflight stops writing runtime and review mode. Prep's EmDash branch sets runtime and turns an existing review block's mode off in its one schema-validated write. Preflight and a failed conversion leave deploy.yaml byte-identical. The fit finding for recorded uploads stops advising removal of the bucket. (A,B; R1, R2)
- Held: adoption-candidate (blocked by emdash-launch fresh-bringup, launch-recovery, d1-location) and adoption-cutover (blocked by adoption-candidate), proofs P1-P4 need a grant on a disposable zone and Workers. (A,B R3)

Rejected: reopen admin-select-extensions after the attach point (a second progression rule for every extension, A,B). Mini-blueprint learning extension phases (drift from the manifest, B). In-place launch (takes the live domain down, A,B,C earlier). Config rollback for every launch failure in the local leaf (B R1).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: `runLaunchPreflight` on a fixture project, the conversion route's failing step on the same fixture, and real prep (`runPrep`) with review on, off and absent. No outside call.
- The early-write expectations in `dev-build-emdash/test/launch-preflight.test.ts:225-279` (AC3) change with a `Test-Change:` trailer citing #232 and this brief.
- Deliberate breaks: restore the preflight write (criteria 1 and 2 red), drop the review override in prep (criterion 3 red).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` `runLaunchPreflight` write and its evidence construction (`:243-256`), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` prep's EmDash config construction (review override), `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` the `WORKER_UPLOADS` fix text, `launch-preflight.test.ts`, the prep test covering the EmDash branch, `dev-build-emdash/subroutines/launch/*.md` lines that say preflight writes the runtime.

Literal interfaces: `ProjectDeployConfig.review`, `worker.runtime`, the prep handoff `runtime` input (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:599`), `projectDeploySchema`.

States and their consumers: none new. deploy.yaml readers see the same final state after prep.

Exclusions: launch order before the gate (emdash-launch launch-inputs, same file, coordinate only), the adoption blueprint, candidate and cutover (held leaves).

Dependencies: none.

Open for the plan: whether the review override reads the handoff runtime or the EmDash branch flag already in prep.
