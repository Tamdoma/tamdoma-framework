# Leaf review brief, slot B: emdash-launch-fleet

You are consultant slot B. Review the five draft leaves under /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/slots/leaf-drafts/ (each: brief.md, design.md, readiness.yaml, state.yaml) against main and the chart's forks (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/). Report only defects: a done-criterion that cannot be proven as written or is red/green for the wrong reason, a What that contradicts its fork's Taken section, a wrong path or name, a missing consumer the change breaks, a source on the wrong leaf, or an outdated expectation not named. For each: leaf, file, the line, evidence (path:line or command, tier, date) and the consequence if handed off as written. Say "no defect" per leaf when clean. No style edits, no new options.

Reading rule: read process text by named section for the step you answer; locate the section before reading it; batch independent reads with output bounded to those sections; read content you already hold at most once per session. Unread sections, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges. Never open .env files.

Return: write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/slots/leaf-review-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/slots/leaf-review-B.md"
