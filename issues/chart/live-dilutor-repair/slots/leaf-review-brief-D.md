# Leaf review brief: live-dilutor-repair, slot D

You are slot D, an implementer reviewing leaf drafts before they are handed off. The door (slot A, hc address t3k) wrote them. You review independently; other slots get the same brief and you do not read their returns.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the drafts and the code they change are the subject here). Name sections, never line ranges.

## Task

Read every draft as the implementer who must make each done-criterion pass inside the leaf's ownership:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/leaf-drafts/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/leaf-drafts/deployed-dilutor-swap/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/leaf-drafts/liveness-prepass/brief.md, design.md, readiness.yaml, state.yaml

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/forks/live-repair.md (Taken and Correction C1 are settled; Findings holds the proofs P1 to P6), /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/CHART.md Off route, your own earlier returns under /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/, and the framework code at HEAD (start with `predeploy-dilutor-swap.ts` `main`, `dilutor-opener.ts`, `admin-satellite-republish/scripts/republish.ts` `republishSite`, `prepare-briefs.ts` `planRun`, `verify-network.ts`, `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`, `render-sites.ts` `renderSites` and `recordPrepassFailure`, `audit-core.ts` `checkDilutorLiveness` and `runNamedCheck`, and the tests the proofs name). The chart-door shape rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and the test rules in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

The picks under Taken and C1 are settled. Do not reopen them. Judge the drafts against them. This review is also the check of correction C1: say if any C1 item is missing from or misstated in the drafts.

Return only disagreements, each with evidence (file and function, or a command you ran and its result) and the exact change you propose. Check at least: each criterion can pass inside the owned surfaces; nothing the leaf needs is missing or owned elsewhere; a criterion names a test file, assertion, test count or a `merge_checks` command (refuse those); a binding decision has no home; the two "Open for the plan" items in each design; anything that would make the implementer guess. Write "none" if you find nothing. Do not edit the drafts or any repo file.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/leaf-review-D.md, then run:

```bash
hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/leaf-review-D.md"
```
