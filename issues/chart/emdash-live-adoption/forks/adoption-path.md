# Adoption path

## Question
Q1: Does a live static site adopt EmDash through a separate candidate Worker, accepted and then cut over to the custom domain with the old Worker kept for rollback, amending the emdash-cms one-Worker, before-go-live locks?
Q2: How does a live project attach the emdash-cms extension: reopen admin-select-extensions after its attach point, or a dedicated adoption entry that adds the cms phases?

### Carries
- Locks: [emdash-cms](../../emdash-cms/CHART.md) runtime-shape "one extension after client review and before go-live" and deploy-runtime "one Worker" (B).
- Depends on [emdash-launch](../../emdash-launch/CHART.md) for a working first launch and #236 trigger creation (A,B,C).
- [form-uploads upload scope](../../form-uploads/forks/emdash-scope.md) Taken 2026-10-15: a live site with a recorded `worker.uploads` is refused before cutover, since the EmDash candidate Worker drops the upload paths while old email links still point at them. Deploy halts it with `UPLOAD_SCOPE_UNSUPPORTED`. A later path that keeps uploads proves old links still work after cutover.

## Findings
- runLaunchPreflight changes deploy.yaml before conversion is proven (`launch-core.ts:209-220`), and runEmdashBringUp deploys the unseeded EmDash Worker under the configured Worker name (`deploy-core.ts:2469-2489`). An unseeded Worker answers 500 on `/` (#237), so in-place adoption takes the live domain down (C).
- All slots pick the candidate design (A,B,C). It costs temporary resources and a retirement step (B,C).
- admin-select-extensions refuses after the attach point (`admin-select-extensions/SKILL.md:58-72`). admin-design-mini-blueprint only subsets base phases (`SKILL.md:96-138`), which lack cms-convert, cms-launch, cms-verify and cms-handover (`extensions/emdash-cms/extension.yaml:6-42`) (C).
- Proof before handoff: custom-domain cutover and rollback on a throwaway domain (B).

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R1-R3.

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
