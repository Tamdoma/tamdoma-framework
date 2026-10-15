# Final-shape check: form-uploads / review-composition

You are slot B or C, named in the one-line prompt. Read this brief, /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/review-composition-merged.md, and the "Taken" sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/deploy-shape.md, storage-abuse.md and declaration.md. Live code at /home/ivan/Work/infra/tamdoma/framework main is permitted. Do not edit any repository file. Write only your return file.

## Operator correction, verbatim

Asked why uploads matter in review: "But why would the client even upload anything there? They only upload to lens." Then answered "1a | 2a" to:
- 1a: no uploads during review. Review stays exactly as today for every site, and uploads work from go-live. A file picked during review shows an error and the form still sends without it.
- 2a: setup copies the upload files into the site repo and every deploy checks they still match the framework originals.

## Proposed final shape

Q1, 1a:
- Review renders today's Lens config for every site, upload or not: `main` is the Lens wrapper, ASSETS binding, `run_worker_first: true`, no R2 and no `ratelimits` bindings. The review renderer builds from the plain static shape, so an upload site's review config is byte-identical to a plain site's. `assertReviewConfig` and the wrapper install and check are unchanged. No composed review entry exists.
- Every other phase renders the production upload config for an upload site: prep, bring-up, review-off, go-live and the domain-attach rewrite. That config has the upload entry as `main`, the ASSETS binding, the exact upload and download path array, the R2 binding and the `ratelimits` bindings.
- During review an upload request reaches Lens, which fetches it from ASSETS and gets an error status. The browser script shows its error and the form still submits without files, as storage-abuse Taken already requires on 429.
- Go-live with review on commits the production upload config and kit files at review-off, waits for the fresh build, runs the existing widget-absent probe, then runs one upload probe (POST a small allowed file, GET it back with the expected headers) against that build before the first DNS mutation. After domain attach, the existing production-issued link test stays.
- Amendments to earlier Takens: deploy-shape "keep entry, binding and paths through prep, bring-up, review, review-off, go-live and rebuild" drops "review", and the "one composed review entry dispatches upload paths first" pitfall is retired. storage-abuse Q3 "the review host takes test submissions only ... if a real lead used it, the operator saves that lead's files" is replaced by: the review host has no uploads, so no review links exist.

Q2, 2a:
- With no review entry, the kit set is two files at the project root beside the wrapper: one upload Worker file (handler for the exact paths, else `env.ASSETS.fetch`) and one limits file it imports. The operator was told three files; the shared-handler split existed only for the review entry.
- Prep copies them for upload sites. One owned-file inventory drives copy, byte check and the exact-file commit lists (review deploy, review-off). A new halt `UPLOAD_KIT_MISMATCH` checks the committed HEAD bytes against the framework originals at bring-up, review-off and go-live, so an uncommitted or edited file halts before a build.
- The limits file lives once in the framework. The build routine reads it to emit the browser script, and deploy copies it into the kit set. Deploy installs nothing browser-facing.
- Plain sites render byte-identical configs and commit lists in every phase.

## Task

Check this shape as an implementer. Return only disagreements or gaps with evidence (tier, source, date): anything that breaks, a phase or check that still assumes uploads in review, whether the review-off build is reachable for an upload probe before DNS changes (and on which host), what status the review host returns for a POST to an upload path, and whether two files instead of three loses anything. If you have none, write exactly "No disagreement."

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/review-composition-final-check-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/review-composition-final-check-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
