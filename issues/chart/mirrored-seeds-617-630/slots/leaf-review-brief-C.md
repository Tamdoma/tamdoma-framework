# Leaf review brief: mirrored-seeds-617-630, slot C

You are slot C, an implementer reviewing leaf drafts before they are handed off. The door (slot A, hc address t3k) wrote them. You review independently; other slots get the same brief and you do not read their returns.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the drafts and the code they change are the subject here). Name sections, never line ranges.

## Task

Read every draft as the implementer who must make each done-criterion pass inside the leaf's ownership:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-drafts/ISSUE.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-drafts/update-fixture-portability/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-drafts/rubric-content-pin/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-drafts/print-plan-dirty-tree/brief.md, design.md, readiness.yaml, state.yaml
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-drafts/test-path-fixes/brief.md, design.md, readiness.yaml, state.yaml

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/INTAKE.md (Sources #618, #619, #622, #625, #627, #629, #630), CHART.md (Destination, Off route), forks/test-portability.md (Taken, Proofs), slots/test-portability-merged.md, and the framework code at HEAD 9a03e89f3a (read-only; scratch probes under /tmp/claude-1000/ only). The chart-door shape rules for leaf files are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md sections `## Leaf files` and `## Preflight and validation`, and the test rules in /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Security: never read .env files (.env.example included) or any token value.

The fork picks are settled. Do not reopen them. Judge the drafts against them.

Return only disagreements, each with evidence (file and function, or a command you ran and its result) and the exact change you propose. Check at least: each criterion can pass inside the owned surfaces; nothing the leaf needs is missing or owned elsewhere; a criterion names a test file, assertion, test count or a `merge_checks` command (refuse those); a binding decision has no home; the claims about existing code (fixtures that clone the live tree, `reservedPaths`, `run-fixtures.ts` and its proof test, `section` in release-strip, `runKind`, the pin test, `createReplayConsumer` callers, the print-plan branch, the lighthouse regex, the site-fixture wrapper producers); each "Open for the plan" question is a real open point and not a guess the door should have settled; anything that would make the implementer guess. Write "none" if you find nothing. Do not edit the drafts or any repo file.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-review-C.md, then run:

```bash
hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/leaf-review-C.md"
```
