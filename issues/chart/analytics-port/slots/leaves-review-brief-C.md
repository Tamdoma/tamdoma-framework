# Leaf review brief, analytics-port, slot C

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Review each draft as the implementer who will receive it: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/leaves/{reference-apply-port,apply-proves-its-run,buffalo-live-readback}/{brief.md,design.md,readiness.yaml,state.yaml} and the two `*.ISSUE.md` index drafts there. `buffalo-live-readback` stays a draft (waits on N1); review it the same way.

Check: each done-criterion can be met inside the leaf's owned surfaces and dependencies; each names an observable result, never a test file, assertion or test count, and no `merge_checks` command (`framework:verify`); a wrong path, symbol or field name; a criterion resting on something not on framework main or R1; a binding decision without a home; a cross-leaf claim without an owner. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md "Standing design lines" (machinery, live-run, recorded-output, model-choice). Return disagreements only, each with fact, evidence (path and symbol, or command) and the edit you propose, per leaf. Under 50 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/leaves-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/leaves-review-C.md"
