# Signposts brief, slot D

You are slot D, a consultant to a chart door (slot A, hc terminal t1xr) charting 43 newly pulled GitHub issues for the registered repo `framework` at /home/ivan/Work/infra/tamdoma/framework. The operator handed the work to A under full autopilot: A answers the session's signposts and every fork. This exchange adds angles A may have missed before A answers the signposts. Work read-only: edit nothing except your return file, start no agents.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence.

## Context

The 43 seeds are grouped into nine charts. Each chart folder holds INTAKE.md with the verbatim reports:

1. /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-run-defects/INTAKE.md (#631 #632 #634)
2. /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-env-docs/INTAKE.md (#636 #637 #638 #639)
3. /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-build-gates/INTAKE.md (#642 #647 #649 #651 #654 #657 #677)
4. /home/ivan/Work/infra/tamdoma/framework/issues/chart/nav-schema-verifiers/INTAKE.md (#646 #655 #660 #662)
5. /home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-lane/INTAKE.md (#652 #675 #676 #679 #681 #682 #683)
6. /home/ivan/Work/infra/tamdoma/framework/issues/chart/orchestrator-recovery/INTAKE.md (#653 #661 #678 #680 #684)
7. /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-hygiene/INTAKE.md (#633 #665 #668 #669 #670 #671 #672 #673)
8. /home/ivan/Work/infra/tamdoma/framework/issues/chart/skill-catalog-drift/INTAKE.md (#663 #664 #666 #667)
9. /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-ad-consent/INTAKE.md (#648)

#650 was skipped: it is already charted and handed off in issues/chart/framework-model-judgment. Repo lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md. Live lifecycle: `akrogon status` (read-only).

A's draft signposts questions (each steers picks across several charts):

1. Chart order: client-run blockers first (astro-build-gates, technical-seo-lane, nav-schema-verifiers, orchestrator-recovery), then machinery health (test-hygiene, skill-catalog-drift), then docs and small features (emdash-env-docs, satellite-run-defects, analytics-ad-consent)?
2. Fix depth: fix the rule that produces each reported failure so the whole class goes, or patch the reported case only?
3. A gate whose check cannot prove its claim: remove it, or repair its rule?
4. Doc drift: correct the text only, or also add a check that stops the drift, and when?
5. Leaf size: one leaf per seed, or one leaf per shared mechanism with independently checkable outcomes?
6. Client data: charting proofs read client repos read-only and never write client sites or deploys?

## Task

Read the intakes as needed. Write blind notes with your own position, not a review of A:

1. Grouping: any seed you would move to another chart, split out or merge, with the evidence (path or seed text).
2. For each draft question: your pick and reason, or why it is not a signposts question.
3. Missed signposts questions: up to three, each one that changes picks across several charts where evidence cannot settle it, with options and your pick.
4. Cross-chart pitfalls: shared mechanisms or files several charts would touch, and dependencies that should order the charts.
5. Needs: every operator-only supply or approval you foresee charting or the leaves will need (keys, accounts, paid launches, live writes), or none.

Keep it under 900 words.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-run-defects/slots/signposts-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-run-defects/slots/signposts-D.md"
