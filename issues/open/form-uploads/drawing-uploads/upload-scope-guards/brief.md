# Brief: upload-scope-guards

## What
Refuse uploads where the framework does not support them, before anything is written:
- New halt `UPLOAD_SCOPE_UNSUPPORTED`, registered in `dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json` beside `UPLOAD_KIT_MISMATCH`. Its context names the deploy mode, the offer when joining and the recorded bucket when one exists.
- One shared check reads the forms.yaml upload declaration and a recorded `worker.uploads`, and runs before any write: in prep at the point where upload-deploy-record moves the forms.yaml and projection reads, ahead of the `public/_headers` write (B), in join prep, and at the top of the EmDash bring-up branch for a hand-edited runtime. "Any write" means project files and wrangler calls, as upload-deploy-record defines it. (A)
- On the EmDash branch and in join, this check runs first and upload-deploy-record's stale-record halt does not apply. (C)
- It halts on `runtime: emdash` with a declaration or a recorded bucket, and on a join whose bound offer's forms declare an upload field.
- The EmDash halt text says that `launch-preflight` may already have switched the runtime and turned review off (`dev-build-emdash/scripts/launch-core.ts`, the deploy config write) and that the operator undoes that locally.

Consumes from upload-deploy-record (blocked-by): `UPLOAD_KIT_MISMATCH` registration, the recorded `worker.uploads` region and the reordered prep reads.

## Why
Tamdoma/tamdoma-framework#111: uploads exist only on static sites in create mode. EmDash sites have no form yet (Tamdoma/tamdoma-framework#269), offers joining a hub would deploy into the hub's Worker, and converting an upload site to EmDash would silently drop working email links. The check stops these before any live change.

## Done-criteria
1. EmDash prep with a declaration only, and with a recorded bucket only, each halt `UPLOAD_SCOPE_UNSUPPORTED` before any write, with context naming the mode and the bucket when recorded, and the EmDash halt text naming the local undo of the launch-preflight switch. The test handoffs set `dist_root` and the project already has `public/_headers`, which is unchanged after the halt. (B) The recorded-bucket case gets `UPLOAD_SCOPE_UNSUPPORTED`, not the stale-record halt. (C)
2. EmDash bring-up on a hand-edited `runtime: emdash` with a recorded bucket halts at the top of the branch before any allocation or deploy.
3. Join prep for an offer whose own forms declare an upload field halts with context naming the offer.
4. Static create with an upload declaration and `offer_slug` but no recorded hub succeeds. Plain joins and `join_stage: draft` behave as on the base revision. `HUB_CHECK_FAILED` still never falls back to create.
