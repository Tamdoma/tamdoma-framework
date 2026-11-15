# Leaf review brief: skills-typecheck, slot D

You are slot D, an implementer reviewing leaf drafts before they are handed off. The door (slot A, hc address t3k) wrote them. You review independently; other slots get the same brief and you do not read their returns.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the drafts and the code they change are the subject here). Name sections, never line ranges.

## Task

Read every draft as the implementer who must make each done-criterion pass inside the leaf's ownership:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaf-drafts/skills-typecheck/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaf-drafts/skills-typecheck/skill-type-fixes/{brief.md,design.md,readiness.yaml,state.yaml}
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaf-drafts/skills-typecheck/skills-typecheck-switch/{brief.md,design.md,readiness.yaml,state.yaml}

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/INTAKE.md; the fork files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/ (scope.md, check-shape.md, backlog-and-leaves.md, each with its Taken section, and signposts.md row N4); the framework code at HEAD (package.json scripts `skills:typecheck`, `framework:verify:cheap`, `framework:verify:rest-d`, `test:redirect-continuity`, `ahrefs:typecheck`; tsconfig.skills.json, tsconfig.base.json, tsconfig.ahrefs.json; learnings/LESSONS.md and learnings/history/2026-11-13-skills-typecheck-fixed-list.md; the failing scripts the skill-type-fixes design names). You may run `npx tsc --noEmit -p <your own scratch copy of the design config>` in your own scratch folder; do not edit repo files. The chart-door shape rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and the test rules in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

The operator's D3 approval (whole-tree config, tests/fixtures/dev-build-astro kit out by one rule, real errors fixed before the switch with no exclusion list, the two merge-only checks go) and A's picks recorded under Taken in check-shape.md and backlog-and-leaves.md are settled. Do not reopen them. Judge the drafts against them.

Return only disagreements, each with evidence (file and function, or a command you ran and its result) and the exact change you propose. Check at least: each criterion can pass inside the owned surfaces; nothing a leaf needs is missing or owned elsewhere; a criterion names a test file, assertion, test count or a `merge_checks` command (refuse those); a binding decision has no home; the straggler rule in skills-typecheck-switch's design; criterion 2 of skills-typecheck-switch (planted error, not committed); the readiness proofs cover each pre-existing key part; anything that would make the implementer guess. Write "none" if you find nothing. Do not edit the drafts or any repo file.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaf-review-D.md, then run:

```bash
hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaf-review-D.md"
```
