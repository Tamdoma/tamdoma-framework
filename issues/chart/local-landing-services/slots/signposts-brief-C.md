# Signposts missed-angles brief, slot C

You are consultant slot C for a chart-issues door (A) on the repository /home/ivan/Work/infra/tamdoma/framework. Work read-only except your return file.

Task: read the signposts draft at /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-landing-services/slots/signposts-draft.md and the intakes it names (each chart's INTAKE.md under /home/ivan/Work/infra/tamdoma/framework/issues/chart/<chart>/INTAKE.md; sources are verbatim GitHub reports). Inspect code where a claim depends on it. Then return missed angles only, numbered M1, M2, ...:

- a signposts question the draft misses that would change several picks across these charts;
- a wrong split: a report in the wrong chart, two charts sharing one root cause, or one chart hiding two destinations; cite files;
- a shared mechanism across charts that one fix could remove (e.g. one helper several reports work around), with paths;
- a report already fixed on main, a duplicate, or one that is not a defect, with evidence (git log, file:line);
- a disagreement with a recommended option, with the reason.

Lean toward removing code and complexity over adding. The operator wants the simplest, most elegant fixes that solve most problems.

Locks: seed decisions #936 (/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-landing-services/forks/seed-936.md) and #938 (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/seed-938.md) are taken; do not argue them, only report a fact that blocks building them.

Reading rule: read process text by named section for the step you answer; locate the section before reading it; batch independent reads with output bounded to those sections; read content you already hold at most once per session. Unread sections, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges. Never open .env files.

Return: write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-landing-services/slots/signposts-C.md (each item: claim, evidence with path or command and tier, consequence). Keep it compact. Then run:
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-landing-services/slots/signposts-C.md"
