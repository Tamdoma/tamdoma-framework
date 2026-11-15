# Map brief: form-delivery-other-deploys (slot A)

You are slot A in a chart door's blind opening map. Map independently: do not read any other slot's map file under this folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours.

## Task

Write a proportional territory map of this chart's intake: the material forks (each as one precise question with its options), the questions a practitioner who has run form delivery on static and Worker-rendered sites would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in inspected files (path and function, no line numbers needed) or a named outside source with URL and date read; mark model-knowledge claims as such together with the searches you ran. Propose a split by destination (leaves) with any real dependency. Name every external operation a leaf would call and the cheapest real observation that would prove it before handoff. Keep it compact: a list of numbered findings (F1, F2, ...), then forks (Q1, Q2, ...), then pitfalls, then proposed split.

## Intake (verbatim scope)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/INTAKE.md (read sections Scope and the two Source sections).

In short: the merged form-delivery check (`FORM_DELIVERY_FAILED` before any external call on `bring-up`, `review-deploy` and `go-live`) runs today only for website workspace projects on the static runtime. Extend it to landing-pages workspace deploys and join-offer deploys so no deploy kind ships a form that submits nowhere. Fork N9: how a live form's Formspark allowance (a workspace out of submissions answers 402 and drops every lead) and the account's form cap are watched over the forms' lifetime; no key for that exists today.

## Live surface (start here)

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: `workspaceIsWebsite`, `runFormDeliveryGate`, `runBringUp`, `runReviewDeploy`, `runGoLive`, `runJoinBringUp`, `runJoinGoLive`, `joinContextFor`, `deployModeFor`, `runEmdashBringUp`.
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/form-delivery/ (the shared browser check `verify-form-delivery.ts`).
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md (phases, extension points `emdash-add-offer`, `emdash-cms`).
- The emdash-add-offer extension and the join offers record `deliverables/development/offers.yaml` (locate them).
- The merged leaf: /home/ivan/Work/infra/tamdoma/framework/issues/closed/form-delivery/website-form-closure/ (brief.md, design.md).
- The original fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/forks/website-proof.md (section Taken, "Autopilot round 2" items 1 to 7).

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/forks/signposts.md, section Taken (A's picks 1a, 2a, 3a, 4a, 5a, 6a, 7a). In short: remove whole failure classes, silent lead loss first; fewer parts win; fix producers before adding checks; outside behavior proven by recorded real replies; fix forward, no migration of live sites; check outside prerequisites at the first cheap point with the same code the late step uses.
- website-proof Taken round 2: one shared browser check; the run never submits live (intercepted hosts with recorded replies); satellite forms stay exactly as they are (operator, #581 and #609 closed not a defect).
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any Formspark token value. Name keys only.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/map-A.md, then run:

hc send t3k "done A: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/map-A.md"
