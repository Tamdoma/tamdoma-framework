# Opening map, chart domain-lane, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets the domain lane drift from the live Cloudflare Registrar API, leaves the billable per-site route without a checked-in one-site command, and checks tokens and name availability only at phase 16 of 17. Do not stop at the four reported lines. The session prefers the fix that leaves fewer parts (signposts 1a, 3a) and checks outside prerequisites at the first cheap point with the same code the late step uses (7a).

## Inputs

- Intake (operator words and the four reports #582, #613, #602, #606, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/INTAKE.md
- The session's direction (signposts, A's picks and the needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/forks/signposts.md, sections "## Taken" and "## Needs". Row N2 (Registrar read access for free domain-check calls) is pending; N6 (client data in fixtures) is pending.
- Carry from chart review-records (fork review-facts Q3): its leaf status-facts extracts one exported function in dev-cf-domain-purchase/libraries/purchase-approval.ts (planned purchase sites with their assigned pool entries) that purchaseApprovalFor, checkPurchaseApproval and STATUS call. This chart keeps approval and STATUS on that function. File overlap only, no ordering.
- Live surfaces to inspect at HEAD (the reports cite vendored consumer copies, so re-check each claim):
  - .claude/skills/dev-cf-domain-purchase/ (SKILL.md, libraries/purchase-approval.ts: parseAvailabilityResult, checkAvailabilityRequest, registerDomainRequest, RegistrationStatusPayload, RendererPurchaseOptions, runRendererPurchase, sitesNeedingPurchase; libraries/domain-purchase-core.ts; libraries/legacy-purchase-approval.ts; scripts/register-legacy-domain.ts; subroutines/phases/per-site.md, per-network.md, dry-run-availability.md; subroutines/validation/preflight.md; test/purchase-approval.test.ts and test/fixtures/empirical/)
  - .claude/workspaces/seo/blueprints/satellite-network-v2.md (foundation-init, network-plan, network-human-gate, per-site-domain-purchase rows)
  - .claude/skills/arch-plan-satellite-network/scripts/init.ts (hosting assignment, cf_hosting_pool) and scripts/network-plan.ts (where the planned domain gets baked into schema.json)
  - .claude/skills/admin-satellite-approve/ (purchase approval at the gate)
  - .claude/skills/dev-cf-pages-deploy/scripts/run-network.ts and dev-cf-workers-deploy (the reported example of a checked-in per-site runner), and the shared Cloudflare transport (cf-transport/transport.ts or wherever it lives) and secret/env resolution helpers
  - .claude/docs/secret-env-operator-setup.md
  - git log on the files above, including how #506 and #508 were closed
- Real recorded replies: consumer repos under /home/ivan/Work/personal/MDConsultingNY/ (for example "CosMedic LaserMD", the #582 origin) may hold real domain-check or registration-status replies in network output folders or run logs. Read them read-only; never write to them. Never read .env files or any token values (operator instruction, whole session). The consumer repos not on this machine may be read read-only with `gh api` (MDConsultingNY/cosmediclasermd, MDConsultingNY/good-vibe-medical, MDConsultingNY/ankle-and-foot-surgery-llc).
- Official reference: the Cloudflare Registrar API documentation (domain check, register, registration status), with the date read.
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4, domain-lane item: setup stops when an assigned account's token is missing or a planned domain is taken, using the purchase lane's own checks). No paid or live call is approved: do not call the Cloudflare API with any token.

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason.
4. Practitioner questions and pitfalls over the work's lifetime (registrar API drift, idempotent billable calls, early availability checks going stale before purchase), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (recorded real replies first, then free calls).
7. Anything redundant that can go with the fix (for example the legacy lane, the network-wide entry point, duplicate parsers or duplicate token checks).

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/slots/map-B.md"
