# Writer model

## Question
Q1: Do the six page writers keep Sonnet 5.5 high, or move to Opus 5.5 medium?
Q2: How is the review skill's pin chosen: a one-off planted-error test across Opus medium, Opus high and Sonnet medium, or a fixed pin now?
Q3: Which pin runs the new research skill?

### Carries
- Map K10, F10 (write-batch pins separately, skill-effort-pins test).

## Findings
Merge: [slots/writer-model-merged.md](../slots/writer-model-merged.md), rebuttals applied.
- F1 All six writers are claude-sonnet-5-5/high today, an operator call on 2026-09-29 (issues/closed/sonnet-writing). The #187/#189 failures trace to inputs and rules, not the writer model. All three seats keep Sonnet high (A,B,C).
- F2 Opus 5.5 costs $4/$20 per MTok, Sonnet 5.5 $2/$10. Cache reads are 5% of input on Opus, 10% on Sonnet (platform.claude.com/docs/en/about-claude/models/overview, read 2026-10-07).
- F3 Anthropic: run an effort sweep on your own evals instead of carrying settings over. Opus 5.5 defaults to medium, Sonnet 5.5 to high (platform.claude.com/docs/en/build-with-claude/effort, read 2026-10-07).
- F4 No prep/batch split. Landing and pitch cannot split inside one skill, and nothing shows prep is the fault (B,C).
- F5 The reviewer is a direct skill, so no slot group changes. Writers on Sonnet medium would need a new slot group, and Opus medium would reuse slots 1-5 (B,C).
- F6 Plumbing: frontmatter pin, contracts-verify oracle row with new basis operator-2026-10-07, pin-test counts set once for the research and review skills minus test-content-quality, real model and effort proved from runtime receipts (B,C).
- F7 One review pass, no escalation loop, no style bans, approved copy untouched, whatever the pin (B, checks Q3-3a). Large sites are reviewed in page batches inside one run, never subagents (C).

## Taken
Operator 2026-10-07, verbatim: "1a | 2a | 3a |". Restated once ("elid").

- Q1-1a: the six page writers keep claude-sonnet-5-5/high (write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch). No pin, slot-group or oracle change for them. No prep/batch split.
- Q2-2a: the review skill starts at claude-opus-5-5/medium. Before its pin is final, the review leaf runs one planted-error test: a few draft pages with known defects (unsupported claim, source-context error, repeated sibling passage, approved-text conflict) beside clean passages, copied to scratch, reviewed separately by Opus 5.5 medium, Opus 5.5 high and Sonnet 5.5 medium. The agent picks from scored results, amended by handoff-tests Q1-1a. The pin is the cheapest one that catches the planted defects without damaging clean or approved text, with actual tokens and wall time recorded. The packet is discarded and never becomes a repo test or a client artifact (B F11-F14, C R1). The rewrite run's review log is later evidence, never sufficient on its own (B R3).
- Q3-3a: the research skill pins claude-opus-5-5/medium.
- Plumbing: oracle rows with basis operator-2026-10-07 for both new skills, pin-test counts set once for research and review added and test-content-quality removed, real model and effort proved from runtime receipts (F6).

Foreclosed: Opus writers (1b), reviewer pinned without a test (2b, 2c), Sonnet research (3b).

## Proofs
- P2 pinned child runs, A, 2026-10-07, Claude Code 2.1.292, operator's existing `claude` login (no .env value).
  - Command: `claude -p --model <m> --effort <e> --output-format json "Reply with the single word OK."` for claude-sonnet-5-5/high, claude-opus-5-5/medium, claude-opus-5-5/high, claude-sonnet-5-5/medium.
  - Result: all four returned OK with `is_error: false`. Model shown by JSON `modelUsage` key, effort by the session transcript (`"effort":"high"`), tokens and cost by `usage` and `total_cost_usd`.
  - Cleanup: none needed, read-only calls. Limits: a standalone reply, not a Skill dispatch under hooks, slots or the session lease. Not run from inside an akrogon-dispatched session, so the env-leak case (forks/handoff-tests.md F2) is unproven.
