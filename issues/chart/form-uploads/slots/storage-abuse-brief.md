# Fork brief: form-uploads / storage-abuse

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, any `storage-abuse-*` file other than this brief, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (#111 with the working prototype and its abuse controls in F10, operator notes, agent findings)
- Taken in this chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/botpoison-csp.md, deploy-shape.md and declaration.md, section "Taken" in each
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/review-composition.md and emdash-scope.md (Question and Carries only)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, including .claude/skills/dev-cf-workers-deploy (deploy and secrets handling), .claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts, .claude/skills/admin-satellite-network-decommission, .claude/skills/_shared/libraries/formspark/INDEX.md (Botpoison rules) and the accounts registry the deploy skill reads
- Outside sources you find yourself (Cloudflare R2 pricing, lifecycle rules, presigned URLs, Workers rate limiting, Turnstile, Botpoison server-side verification, Formspark file-upload guidance). Give URL and date.

## Current question

Q1: Who can open an uploaded file: anyone with the random link, or only through an expiring or protected link?

Q2: How long do files live, and what happens to stored files and links when a site removes its upload field (prep halts naming the bucket) or the site shuts down?

Q3: Which abuse controls guard the upload endpoint (bot check, rate limit, origin check), and what are the framework-wide limits (file types, size cap, file count) shared by the browser script and the Worker?

### Carries
- Prototype gaps: no challenge on upload, no rate limit, no lifecycle rule.
- deploy-shape Taken: lifecycle rules are set by `wrangler r2 bucket lifecycle`, not wrangler config. Upload requests count toward the Free 100k/day Worker limit.
- declaration Taken: one field per form, framework-wide limits, attachment always optional, recorded bucket name fixed, prep halts when a recorded bucket matches no declaration.
- Links stored from a review-host submission point at workers.dev and stop working if workers.dev is disabled at go-live (`workers_dev_post_go_live`).
- A new secret or outside-account key is a need the operator must create before handoff. Prefer options that need none unless the risk demands one.

### Verbatim operator notes
- 2026-10-01: "Let's chart everything that we need to chart. Use slot B conusltant (exists)."
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
- 2026-10-15 answers: botpoison-csp "1a | 2a |", deploy-shape "1a |", declaration "1a | 2a |".

## Task

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Size the worst case: what an attacker can cost the site owner in storage, requests and money per day under your pick, using Cloudflare's published prices and free limits. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/storage-abuse-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/storage-abuse-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
