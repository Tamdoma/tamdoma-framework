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
