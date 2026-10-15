# Upload scope

## Question
Q1: Which sites get uploads now: EmDash sites, offers joined onto a hub Worker (`dev-cf-workers-deploy/SKILL.md` Join Mode), and what happens when an upload site converts from static to EmDash (refused before conversion, or preserved)?

### Carries
- EmDash kit worker has one variant (issues/closed/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md:8).
- [deploy shape](deploy-shape.md) Taken 2026-10-15: the capability lives in the static site Worker. EmDash renders its own `main` and MEDIA bucket (`emdash-profile.ts:93-119`), which the upload entry must not overwrite (B).
- [storage and abuse](storage-abuse.md) Taken 2026-10-15: one bucket per site with a 30-day lifecycle rule and rate limit keys that include the host. A hub-joined offer would share the hub's bucket, rule and Worker request budget.
- [declaration](declaration.md) Taken 2026-10-15: prep halts when `runtime: emdash` meets an upload declaration, and when a recorded `worker.uploads` matches no declaration. The bucket name stays fixed once recorded.
- [review composition](review-composition.md) Taken 2026-10-15: the upload kit is two files copied to the project root and byte-checked (`UPLOAD_KIT_MISMATCH`), upload fields go into the static renderers only, and plain sites stay byte-identical.

## Findings
Exchange 2026-10-15 at 28d1f011c: [brief](../slots/emdash-scope-brief.md), [A](../slots/emdash-scope-A.md), [B](../slots/emdash-scope-B.md), [C](../slots/emdash-scope-C.md), [merged with rebuttals](../slots/emdash-scope-merged.md).
- Stopsol, the only site asking for uploads, is static, single-workspace and not a hub member (`/home/ivan/Work/personal/Stopsol/website/wrangler.jsonc`, its `deploy.yaml` has no `runtime` key) (A). No EmDash or joined-offer upload need appears in the intake (A,B,C).
- EmDash owns `main: ./src/worker.ts` and one `MEDIA` bucket (`dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:35,93-119`) and has no Formspark forms path (`dev-build-emdash/scripts/add-offer.ts:90,958`) (A,B,C).
- Join creates no Worker and renders no config (`deploy-core.ts:1659-1694,1750-1821`). An offer-declared upload would post to a path the hub may not serve and submit without drawings, silently (C).
- Conversion: `launch-preflight` flips `worker.runtime` to emdash and turns review off before deploy prep (`dev-build-emdash/scripts/launch-core.ts:215-220,562`), and EmDash bring-up overwrites `wrangler.jsonc` (`deploy-core.ts:2469-2486`) (A,C). Prep rebuilds `worker` from inputs plus preserved regions (`:353-417`), so `worker.uploads` must be a preserved region (C). `worker` has `additionalProperties: false` (`data/project-deploy.schema.json:77`) (A).
- emdash-live-adoption cuts a live static site over to a separate EmDash candidate Worker, another path that would drop upload routes (A, its CHART.md Destination).
- No runtime or capability halt code exists (`halt-codes.ts:3-68`). One new code for every refusal (B,C, A after C RB2).
- Held disagreements: refusing plain offers on an upload hub (B) vs allowing them with the kit check in join (A,C), and a conversion-start check in this chart (B) vs the deploy halt plus a line in the EmDash charts' fit checks (A,C).

## Operator reply, partial
2026-10-15, to the round in Findings: "1a | 2 - I don't understand. Dumb it down for me. | 3 - I don't understand. | My question is can we still keep the same way of uploading content? For example, if the website becomes an as an Mdash website, it's still built on Cloudflare. Or do we want to implement uploading to M-dash directly? How much more work is it gonna be? Be realistic. So the point is if it's a static website, then normal Cloudflare uploading that we are doing now. If it's an M-dash website, then it should be uploaded to the media library inside of M-Dash or whatever equivalent exists there."

## Findings, EmDash attachments
Exchange 2026-10-15 at 28d1f011c after the operator's partial reply: [brief](../slots/emdash-scope-media-brief.md), [A](../slots/emdash-scope-media-A.md), [B](../slots/emdash-scope-media-B.md), [C](../slots/emdash-scope-media-C.md), [merged with rebuttals](../slots/emdash-scope-media-merged.md).
- Same Cloudflare approach fits EmDash later: the kit worker already dispatches redirects before the EmDash handler (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-68`), and the EmDash render can add a second private bucket and `ratelimits` beside `MEDIA` for upload sites only (`emdash-profile.ts:93-119`) (A,B,C). About 2 leaves after static ships (A,B,C after C RB1).
- The EmDash media library doesn't fit (A,B,C): upload routes need a logged-in user with `media:upload` and return 401 to visitors (EmDash 1.0.1 `src/api/authorize.ts:36-47`), files are public by key, listed to editors, never expire (`src/cleanup.ts:26-40`), dedupe across clients, and DWG and DXF are not allowed (`src/api/handlers/media-allowlist.ts:19-28`). A visitor route needs a framework plugin or a custom Worker route that writes media (B R2), with ongoing upgrade cost (C).
- Blocker: EmDash sites have no forms in this framework (`dev-build-emdash/scripts/add-offer.ts:90,958`, no form block in `dev-build-astro/kit/emdash/block-map.json`), and EmDash 1.0.1 ships none (A,B,C). A fixed form in the page template may be enough (B R3). Needed for either option.
- Conversion keeping uploads needs its own proof that old links survive (B R1).

## Taken
Operator 2026-10-15, after the plain re-explanation: "1a | 2a | 3a | 4a |". The first-round reply (above) gave 1a and asked about EmDash uploads. The second round's 1a answers that question.

First round Q1, 1a: uploads only on static sites deployed in create mode. EmDash sites, offers whose own forms declare an upload field, and static-to-EmDash conversion of an upload site are refused. Binding:
- One new halt `UPLOAD_SCOPE_UNSUPPORTED`, registered in `dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and the deploy error schema beside `UPLOAD_KIT_MISMATCH`. Its context names the deploy mode, the offer when joining and the recorded bucket when one exists.
- One shared check reads both the forms.yaml upload declaration and a recorded `worker.uploads`, and runs before any write: in prep after the preserved projection is read (static and EmDash branches), in join prep, and at the top of the EmDash bring-up branch for a hand-edited runtime. It halts on `runtime: emdash` with a declaration or a recorded bucket, and on a join whose bound offer's forms declare an upload field.
- `worker.uploads` is a preserved owned region in the prep projection (`deploy-core.ts:353-417`) and a schema entry under `worker` (`data/project-deploy.schema.json:77`), so no prep rerun drops it silently.
- Kit checks and upload renders run only for a recorded `worker.uploads` on the static runtime.
- Tests: static create with an upload declaration and `offer_slug` but no recorded hub succeeds, plain joins and `join_stage: draft` are unchanged, `HUB_CHECK_FAILED` still never falls back to create, EmDash prep with a declaration only and with a recorded bucket only both halt before any write.

Second round Q1, 1a: when an EmDash site later needs attachments, it uses the same private bucket approach, not the EmDash media library. Nothing is built now. Binding for the later work:
- The kit worker dispatches the exact upload paths before the EmDash handler, the way it dispatches redirects (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-68`). The EmDash render adds the second private bucket and `ratelimits` bindings beside `MEDIA` only for upload sites. Same handler, settings, 30-day rule and email links.
- EmDash forms come first, since EmDash sites have no form today. A fixed quote form in the page template may be enough.
- The static upload file is not reshaped now for EmDash reuse.
- Foreclosed: the EmDash media library for visitor files (staff-only upload routes, public files, no expiry, no DWG or DXF), and a separate upload Worker beside EmDash.

Q2, 2a: a plain offer can join a hub that has uploads. Binding:
- When the hub records `worker.uploads`, join prep and join bring-up run the upload kit byte check (working bytes before local steps, committed HEAD bytes before the push) and halt `UPLOAD_KIT_MISMATCH` on a difference.
- An offer whose own forms declare an upload field still halts `UPLOAD_SCOPE_UNSUPPORTED` (Q1).
- Tests: a plain offer joins an upload hub and the hub's committed config keeps the upload entry, paths and bindings, and a changed kit file halts the join.
- Foreclosed: refusing every join onto an upload hub (B's pick).

Q3, 3a: conversion of an upload site is stopped by the deploy check before anything live changes. Binding:
- The Q1 check in EmDash prep and at the top of EmDash bring-up is the stop. `launch-preflight` may already have switched the runtime and turned review off (`dev-build-emdash/scripts/launch-core.ts:215-220`), and the halt text says to undo that locally.
- Notes are added to [emdash-convert-fit fit scope](../../emdash-convert-fit/forks/fit-scope.md) and [emdash-live-adoption adoption path](../../emdash-live-adoption/forks/adoption-path.md): their up-front checks refuse a site with a recorded `worker.uploads`, and any later path that keeps uploads proves old email links still work after conversion.
- Foreclosed: a conversion-start check in this chart (B's pick).

Q4, 4a: file a seed for contact forms on EmDash sites, the first step for EmDash attachments. Filed as https://github.com/Tamdoma/tamdoma-framework/issues/269.
