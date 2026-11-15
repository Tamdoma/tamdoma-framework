# Opening map brief, slot C: purchase-decline-stop

You are slot C, a blind peer for the chart door (slot A, hc t3k) in /home/ivan/Work/infra/tamdoma/framework at HEAD 048383df93. Map this chart independently. Do not read any other slot's map for this chart (map-A.md, map-B.md, map-C.md, map-D.md in this folder) until you have returned. Do not edit any repository file except your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text. Code you cite as evidence is cited as path:line. Do not read .env files (.env.example included) or any Formspark or Cloudflare token value.

## Inputs

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/INTAKE.md (whole file; the reported issue, its scope and the agent findings carried from the earlier map).
- Session signposts (binding direction): /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/forks/signposts.md, sections Taken and Needs. Note 4a: every change to what blocks stays the operator's decision; say whether each option you list is such a change and why.
- Locks from the domain-lane chart that built this command: /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/forks/purchase-command.md, section Taken (Q2 site halts, Q4 resume, C2 failed-workflow halt) and the Cloudflare docs line under Findings ("failed requires user review before retry").
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts (settleOutcome, the RUN_SCOPED_HALTS set and the run loop, the NETWORK_INCOMPLETE aggregate), libraries/domain-purchase-core.ts (HALT_CODES, classifyCloudflareError, cloudflareErrorToHaltCode), subroutines/phases/per-network.md section Halts, subroutines/phases/per-site.md, kit/quickref.md section Resume, test/ in that skill, and the blueprint .claude/workspaces/seo/blueprints/satellite-network-v2.md phase per-site-domain-purchase. Also find who reads the halt and its message (orchestrator, blueprint step, operator report) before you judge what a message must carry.

## Task

Write a proportional territory map for this chart: the material forks (each a question with two or three options), the questions a practitioner who has run card-billed bulk registrations would ask, and the pitfalls over the work's lifetime, saying for each option what it could break or invite later and not only now. Ground every claim in an inspected surface (path:line) or an outside source. For outside behavior (Cloudflare Registrar workflow error codes beyond billing_auth_failed, whether one card is shared across the network's accounts, what issuers do after a decline, what a retry after a decline needs), use the research tiers: a named practitioner first, then primary documentation (Cloudflare API docs, OpenAPI cloudflare/api-schemas), then your own knowledge only with the searches that found nothing stronger, each with source and date read. Name every external operation or recorded reply a leaf would need proven, and what already proves it on this machine (recorded consumer replies), if anything. Say whether you would split this into more than one leaf and why. Keep it compact: one to two pages.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/map-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/purchase-decline-stop/slots/map-C.md"
