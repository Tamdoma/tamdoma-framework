# Fork brief: form-uploads / review-composition

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, any `review-composition-*` file other than this brief, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (#111 with the working prototype, F4 and F5 on deploy and review)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/deploy-shape.md, declaration.md and storage-abuse.md, section "Taken" in each
- This fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/review-composition.md (Question and Carries only)
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/emdash-scope.md (Question and Carries only), /home/ivan/Work/infra/tamdoma/framework/issues/chart/video-range/forks/media-delivery.md (Question and Carries only)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, starting with .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs, .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts (review wrapper install and byte check near 400-460, renderers and assertReviewConfig near 620-700, review-off and go-live proofs near 2750-2860 and 3160-3180), integrations/lens, and the dev-cf-workers-deploy SKILL.md and data schemas
- Outside sources you find yourself (Wrangler bundling of `main` and its imports, Workers Builds from a repo, static assets `run_worker_first`, module composition). Give URL and date.

## Current question

Q1: During client review, how do the upload paths and Lens share the site's one Worker entry: a composed kit entry that handles the upload paths first and calls the unchanged Lens wrapper for everything else, or the Lens wrapper itself forwarding upload paths?

Q2: Which upload files does the consumer repo hold for review and production entries, and how does deploy prove they match the kit, given Workers Builds builds from the repo and the Lens wrapper is copied in and byte-checked?

### Carries
- assertReviewConfig requires run_worker_first true and `main` equal to the verified wrapper path (`deploy-core.ts:666-693`). The wrapper is pinned to the kit bytes (`REVIEW_WRAPPER_MISMATCH`, `:435-449`).
- deploy-shape Taken: upload handler inside the site Worker, upload paths dispatched before Lens in review, production `run_worker_first` lists the exact upload paths only with other requests falling through to ASSETS, plain sites byte-identical, upload-aware branches in review-off and go-live proofs.
- storage-abuse Taken: the review config carries the R2 binding and the `ratelimits` bindings, the download route checks the key date, and the review host takes test submissions only.
- video-range may need the same static-site Worker capability later. Build one capability, not a plugin system.

### Verbatim operator notes
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
- 2026-10-15 answers: botpoison-csp "1a | 2a |", deploy-shape "1a |", declaration "1a | 2a |", storage-abuse "1a | 2a | 3a | 4a |".

## Task

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Name every file that changes and every halt or proof that must learn the upload entry. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/review-composition-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/review-composition-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
