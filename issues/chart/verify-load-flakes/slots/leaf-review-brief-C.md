# Leaf review brief: verify-load-flakes, slot C

You are slot C. Review one leaf draft as the implementer who will build it.

## Read

brief.md, design.md and readiness.yaml in /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/slots/verify-load-flakes-draft/. The operator's answer and binding decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/forks/repair-shape.md, section Taken.

## Task

Answer "builds as written" or list each disagreement: the line, why an implementer would guess, fail or build the wrong thing, evidence (path:line, command output, or source with URL and date), and the smallest correction. Check most closely: each done-criterion is an observable result with a named proof and a red-first where it fixes a bug; every binding decision is reflected in brief and architecture; the six functions, their callers and the `Open for the plan:` items are right at head; no hidden paid call, live write or lock conflict. Do not reopen rejected options. Mark low-confidence items. Under 40 lines.

Locks: no synthetic CPU load, parallel-lane or verify runs on this host; a single probe may run under `systemd-run --user --scope -p CPUQuota=<n>%`. Scratch under /tmp/verify-load-flakes-c/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/slots/leaf-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/slots/leaf-review-C.md"
