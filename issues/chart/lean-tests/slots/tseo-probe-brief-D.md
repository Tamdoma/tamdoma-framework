# Technical-SEO spine probe (slot D)

Your leaf review F1 found that the drafted technical-SEO spine would not follow `website/blueprints/technical-seo-fix.md`. B adds (S4): the plan-stage recordings sit in `.claude/hooks/tests/fixtures/ia-spine/seo-planning/<case>/` (owned by leaf `seo-planning-spine-trim`) and `ia-spine.test.ts` stage 7 already runs `check-seo-plan.ts` over them.

Task: find the smallest path for a headless spine that proves the blueprint's fix path, with no network and no model call:
1. One committed recording of an approved finding (crawl findings or remediation pack) the blueprint consumes, with its path and stamp.
2. Its real website-side consumer (the step that applies the approved fix, `dev-build-astro` or its script) and the remediation check (`test-verify` remediation route), each by file and entry point.
3. One free run of that path on main over the recording: the command, its exit, and the observed result; then the same run with the approved fix omitted (scratch copy), showing the check detects it. Use `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/direct --name tseo-probe -- <cmd>` so the log is kept.
4. Which fixture folders the spine would read, and which other leaf owns each (ia-spine is `seo-planning-spine-trim`; `test-audit-technical-seo/kit/fixtures/` and `.claude/hooks/tests/fixtures/technical-seo-crawl/` are `technical-seo-spine`).
5. If no such path exists without building new machinery or a paid capture, say so plainly and name the gap.

Read only, apart from scratch copies outside the repo. No paid runs. Never open, print or write `.env` or `.env.*`.

Reading rule: read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/tseo-probe-D.md, then run: hc send t4vv "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/tseo-probe-D.md"
