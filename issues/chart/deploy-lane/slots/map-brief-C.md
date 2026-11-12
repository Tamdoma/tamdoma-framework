# Opening map, chart deploy-lane, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanisms that (1) leave a satellite network deploy with no way forward after a halted run and an operator rebuild (#588, every rerun halts DEPLOY_RECONCILE_DIST_CHANGED), and (2) decide liveness from the OS resolver and its negative cache instead of public DNS (#608, stalls up to LIVENESS_SETTLE_TIMEOUT). Do not stop at the reported lines. The session prefers the fix that leaves fewer parts and merges a fix that already exists in a sibling copy into one shared part (signposts 1a, 3a), gives every billable or live step a way forward from a halt and lets live outside state win for outside facts (7a), and proves outside behavior with recorded real replies first (5a).

## Inputs

- Intake (operator words and reports #588, #608, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/INTAKE.md
- The session's direction (signposts, A's picks, needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/forks/signposts.md, sections "## Taken" and "## Needs". Row N7 (a Cloudflare Workers test target, only if recorded replies cannot prove the reconcile path) is pending; no live or paid call is approved.
- Live surfaces to inspect at HEAD (the reports cite vendored consumer copies, so re-check each claim):
  - .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts (reconcilePendingSite, the activated() closure, resetPendingAttempt, finishActivatedDeploy, readActiveDeployment, readVersionTag, recordDeployFailure, writeFailure, renameTerminalDeployDir, the pending-record writer), scripts/run-network.ts (the reconcile call and the loop around it), scripts/run-per-site.ts, kit/quickref.md (halt codes), SKILL.md, subroutines/phases/, subroutines/validation/liveness/ and liveness.md, subroutines/validation/url-smoke/, test/
  - .claude/skills/_shared/libraries/cf-transport/ (transport.ts lookup via node:dns/promises, index.ts, cf-transport.test.ts) and every caller of transport.lookup
  - .claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts (the sibling that already queries public DNS-over-HTTPS, after closed #19) and its callers and tests
  - .claude/skills/dev-cf-domain-purchase/ (where the purchase lane re-checks names through DoH, if it does)
  - .claude/workspaces/seo/blueprints/satellite-network-v2.md (network-deploy rows) and the ledger state helpers (transitionSite, appendPhaseLog)
  - git log on the files above, including closed #562 (orphan Worker, DEPLOY_RECONCILE_UNRESOLVED) and #19
- Real recorded replies and run artifacts: consumer repos under /home/ivan/Work/personal/MDConsultingNY/ (for example younger-you-aesthetics, the #588 origin, and ankle-and-foot-surgery-llc, the #608 origin) may hold deploy_pending.json, deploy_error.json, deploy logs and wrangler replies. Read them read-only; never write to them. Never read .env files or any token values (operator instruction, whole session).
- Official references, with the date read: Cloudflare Workers versions and deployments (wrangler deployments status, versions view, tags/annotations), DNS-over-HTTPS JSON API (Cloudflare 1.1.1.1 and Google), Node dns.lookup vs dns.resolve and negative caching (RFC 2308).
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4). Do not call the Cloudflare API or wrangler with any token; free unauthenticated public DoH reads are allowed.

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences each.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. For #588 include what the right behavior is when an activated attempt's dist changed (adopt and finish, redeploy over it, or reset), and whether recovery belongs inside the normal run or in an operator command.
4. Practitioner questions and pitfalls over the work's lifetime (public resolver lag versus authoritative, DoH outages, split-horizon, URL smoke fetch using the same OS cache, idempotent re-activation, ledger state consistency), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (recorded real replies first, then free calls).
7. Anything redundant that can go with the fix (duplicate DNS readiness code across the two deploy skills, reset paths, halt codes).

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/slots/map-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/slots/map-C.md"
