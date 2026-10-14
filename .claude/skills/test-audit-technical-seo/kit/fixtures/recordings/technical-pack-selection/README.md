# technical-pack-selection recording

Live claude -p capture of skill test-audit-technical-seo route analysis
(validation/spider-findings-ingest, then validation/spider-findings-triage)
over the committed real crawl input
.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/
(crawl 2026.08.11.04.53.58).

## Layout

- output/findings.json: verbatim ingest output; root
  provenance.target_host is mdconsultingny.com. Never hand-edit;
  recapture instead.
- session.json: SessionRecord (argv, session_id, dispatches).
- handoff.json: the handoff JSON dispatched into the consumer.
- transcript-child.jsonl: child worker transcript.
- captures/: hook stdin captures (pretool/posttool/subagentstop).
- log.md: child execution log, when the run produced one.
- meta.json: source, revision_hint, captured_at, claude_version, launch.
- scripts/capture.ts: this driver; rebuilds a replay consumer from the
  worktree HEAD and reruns the session.

Consumed by .claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts.

## Recapture

The worktree must be clean (createReplayConsumer refuses dirty trees):

    bun .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts
