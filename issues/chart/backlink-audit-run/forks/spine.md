# Audit spine

## Question
Leaf review B F1 and C found no executable whole-audit proof. The backlink audit is agent prose (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:50-70`) and `scripts/smoke-promotion.ts:228-326` fabricates its own artifacts. Q1: how is the whole audit proven as one chain? Q2: which steps become fixed rules and which stay Claude judgment?

## Findings
- The framework already captures real Claude Code sessions and replays them in blocking tests: `.claude/workflow/scripts/lib/session-trace.ts:161` (`buildArgv`, `claude -p --output-format json --model --effort`), `lib/satellite-replay-consumer.ts` (`createReplayConsumer`), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` and `composition-spine.test.ts` (A).
- Fixed rules already exist as numbers in taken forks (disavow 10+ hosts, phrase rule, refdomain shares). Agent arithmetic produced today's bugs: `undefined` cluster, two brand-share values, heating 1 instead of 17 (A,B,C).

## Taken
Operator 2026-10-12, Q1: "1a - But this actually has to be done with the framework itself, which is run on claude code. So claude  code must be doing this." 1a: a prerequisite spine leaf captures real Claude Code (`claude -p`) sessions running the backlink skill on a scrubbed real pull slice through the existing session-trace capture, records them in-repo, and a replay spine test in `.claude/hooks/tests/` runs real scripts with agent stages replayed in the blocking selftest.

Operator 2026-10-12, Q2: "2a". Fixed scripts for counting and matching (normalize, classify, cluster, shares, toxicity and disavow rules, coverage counting, pack selection, inventory mapping, diff, promotion copy). Claude Code calls them as tools and keeps judgment: reports, review notes, competitor brand names, unclear-page marks, disavow justification with the operator, competitor relevance.

## Proof: claude -p launch
- Operation: one `claude -p` session in the argv form `buildArgv` emits.
- Command: `claude -p --output-format json --model claude-sonnet-5-5 --effort low "Reply with the single word ok." --allowedTools Skill`, run in an empty scratch directory.
- Identity: operator's Claude Code login on this machine (subscription auth, no API key in env).
- Version: Claude Code 2.1.296.
- Date: 2026-10-12T21:26:45Z.
- Result: `type: result`, `subtype: success`, `is_error: false`, `result: ok`, session `6dce2365-1ea6-4ef9-814f-3fbd84ec462e`, cost 0.0742 USD.
- Cleanup: scratch directory removed. No repo file written.
- Limits: proves the login launches a headless session with the capture argv form and returns parseable JSON. Does not prove skill dispatch inside a replay consumer, the `--dangerously-skip-permissions` form, effort `high`, the 1,800,000 ms session timeout (`session-trace.ts:14`) or capture cost for a full audit.
