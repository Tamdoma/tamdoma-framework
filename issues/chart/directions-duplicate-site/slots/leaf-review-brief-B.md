# Leaf review brief: directions-duplicate-site, slot B

You are slot B, an implementer reviewing leaf drafts before they are handed off. The door (slot A, hc address t3k) wrote them. You review independently; other slots get the same brief and you do not read their returns.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the drafts and the code they change are the subject here). Name sections, never line ranges.

## Task

Read every draft as the implementer who must make each done-criterion pass inside the leaf's ownership:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-drafts/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-drafts/directions-repeat-refusal/brief.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-drafts/directions-repeat-refusal/design.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-drafts/directions-repeat-refusal/readiness.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-drafts/directions-repeat-refusal/state.yaml

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/forks/duplicate-row.md (the operator's answer is under Taken; Findings L1 to L6 and F8), /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/CHART.md Off route, and the framework code at HEAD (start with `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` `validateHomepageDirections`, `scripts/design-prep.ts` `emitPlanOnly` and its caller, `verification-gates.json`, `subroutines/units/network-plan.md` rule 1 and `## Repair mode`, and the tests under `.claude/skills/design-satellite-homepage/test/`). The chart-door shape rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and the test rules in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

The operator's answer (refuse a repeated site, name it, say to delete one row) is settled. Do not reopen it. Judge the drafts against it.

Return only disagreements, each with evidence (file and function, or a command you ran and its result) and the exact change you propose. Check at least: each criterion can pass inside the owned surfaces; nothing the leaf needs is missing or owned elsewhere; a criterion names a test file, assertion, test count or a `merge_checks` command (refuse those); a binding decision has no home; A's two picks under "A's picks at leaf drafting" in design.md; anything that would make the implementer guess. Write "none" if you find nothing. Do not edit the drafts or any repo file.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-review-B.md, then run:

```bash
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/directions-duplicate-site/slots/leaf-review-B.md"
```
