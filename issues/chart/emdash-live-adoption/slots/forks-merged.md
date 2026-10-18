# Merged fork map: emdash-live-adoption (autopilot)

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md), both at 77cde526f. Tags name the slots whose map holds the line.

## System view
- `worker.name` and the one deploy config stand for both the Worker serving the domain and the Worker launch builds, so every launch step aims at the live Worker (A,B F3).
- Wrong inflow: preflight flips `runtime: emdash` and `review.mode: off` (L:232-239) before conversion, which runs in the next phase. A failed conversion leaves a static site classified as EmDash (A,B F1).
- Inherited identities: prep keeps `builds` ids, launch rewrites trigger vars, deletes the preview trigger and pushes the production branch (D:490, D:2699-2723, D:2824-2859). A renamed copy of the live config still drives the old pipeline (B F2, F5).
- Missing outflow: no detach, move or ownership rollback of a custom domain. DNS restore covers some halt codes only (D:1398-1411, 3676-3680) (A,B).
- Wrong sensor: domain readiness follows redirects and accepts final 200 and placeholder-backed DNS (D:1352-1364, domain-readiness.ts:346-436), so old static content or an Access login can pass as success (B Q5).
- Missing balancing loop: old static triggers can rebuild and re-bind the domain after cutover. No pause exists, only delete, and delete does not prove queued builds stop (A,B).

## Q1 candidate (fork adoption-path)
- Separate candidate with its own standard workspace root and deploy config, its own Worker, D1, R2, KV and trigger identities, no copied trigger ids (A,B D1, A1). Old static stays serving through conversion and acceptance (A,B).
- Old build writers are quiesced before candidate source can reach any branch they build, reusing launch-recovery's quiescence contract (B A2). A placed this later, B is right that launch pushes before trigger audit.
- Final-origin build before ownership moves. Ownership change is the smallest proven operation: PUT reassign if the provider allows it, never detach-then-attach labelled zero downtime (A,B A4).
- Rollback restores each hostname's owner to the recorded old Worker and version, proves old content, and blocks queued builds from undoing it. DNS restore is not rollback (A,B A5).
- Lock amendments, narrow (B A6): runtime-shape pre-go-live rule (`emdash-cms/forks/runtime-shape.md:89`) and deploy-runtime existing-Worker and one-Worker rules (`deploy-runtime.md:27-29`) allow temporary old static plus candidate coexistence with bounded retirement. One final EmDash Worker stays. Upload refusal is not amended (A,B).

## Q2 attach
- Reopen admin-select-extensions: rejected (A,B).
- A leaned mini-blueprint. B: mini-blueprint can already name any skill and route (`admin-design-mini-blueprint/SKILL.md:64,125-137`), so the claimed limit is false, and a generic extension expansion would drift from the manifest. A agrees with B's O2: a dedicated adoption blueprint that calls existing routes, entered through checked blueprint entry (B).

## New forks (B)
- Q3 operational identity: the candidate root becomes the operational root, kept through the rollback window. The original root stays the static recovery source. No multi-deploy schema (B). A agrees.
- Q4 domain verifier marker publish after cutover (V:625-661): keep the existing check. Candidate acceptance removes the edit-and-revert on the live site (consequence 3). The post-cutover marker is the standard go-live check for every EmDash site, and retiring or replacing it is the operator's call (A).
- Q5 success sensor: hostname-to-service readback, distinguishable expected content, correct canonical and sitemap, no auth redirect, public polling through forward and reverse moves with the interval recorded. No literal zero-downtime claim (B). A agrees.
- Q6 rollback window: a recorded deadline and owner. Client edits wait until cutover verification passes. Static rollback never claims later CMS content. No dual write (B). A agrees.

## Local work transferable now
- preflight-transition (A,B L1): preflight no longer writes runtime or review mode. Launch prep performs the whole EmDash transition after conversion. Failed conversion leaves deploy.yaml byte-identical. Existing `test/launch-preflight.test.ts:225-279` expectation changes.
- Plus B L2: the fit finding stops advising removal of the recorded upload bucket (`dev-build-emdash/scripts/lib/convert-fit.ts:627-630`), which contradicts the form-uploads lock. Grouped into the same leaf (A,B).
- No dependency on held launch leaves. Same file as launch-inputs (launch-core.ts), coordination only.

## Held
- adoption-candidate (L3) and adoption-cutover (L4 with retirement), blocked by emdash-launch fresh-bringup and launch-recovery, proofs P1-P4 need a grant on a disposable zone and Workers (B).
