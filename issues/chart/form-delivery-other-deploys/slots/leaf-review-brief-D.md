# Leaf review brief: form-delivery-other-deploys, slot D

You are slot D, an implementer reviewing leaf drafts before they are handed off. The door (slot A, hc address t3k) wrote them. You review independently; other slots get the same brief and you do not read their returns.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the drafts and the code they change are the subject here). Name sections, never line ranges.

## Task

Read every draft as the implementer who must make each done-criterion pass inside the leaf's ownership:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-drafts/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-drafts/landing-form-gate/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-drafts/join-form-gate/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-drafts/formspark-allowance-floor/brief.md, design.md, readiness.yaml, state.yaml

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/CHART.md (Destination, Forks taken, Off route), /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/forks/landing-gate.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/forks/join-gate.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/forks/allowance-watch.md (Taken, Corrections, Charting observations), and the framework code at HEAD 8fcfb0dfcf. Start with `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`workspaceIsWebsite`, `runFormDeliveryGate`, `runBringUp`, `runReviewDeploy`, `runGoLive`, `runPrep`, `runJoinPrep`, `JoinPrepEvidence`), `scripts/libraries/unchanged-output.ts` (`folderUrlPrefixes`, `normalizeRoute`), `data/deploy-log.schema.json`, the deploy tests' `describe("form delivery gate")` and join-prep cases, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/website/blueprints/local-business-website.md` (`development-build-verify`), `integrations/formspark/commands/doctor.ts`, `integrations/formspark/provision-run.ts`, their tests, and `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`. The open leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/phase-contract-tables/brief.md touches the blueprint tables. The chart-door shape rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and the test rules in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

The fork picks and Correction 1 are settled. Do not reopen them. Judge the drafts against them.

Return only disagreements, each with evidence (file and function, or a command you ran and its result) and the exact change you propose. Check at least: each criterion can pass inside the owned surfaces; nothing the leaf needs is missing or owned elsewhere; a criterion names a test file, assertion, test count or a `merge_checks` command (refuse those); a binding decision has no home; the claims about existing code (callers of `runPrep`, join-prep tests building real trees, the doctor test mock, the landing deploy output folder); A's pick at leaf drafting in formspark-allowance-floor/design.md (the `info` channel); anything that would make the implementer guess. Write "none" if you find nothing. Do not edit the drafts or any repo file.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-review-D.md, then run:

```bash
hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery-other-deploys/slots/leaf-review-D.md"
```
