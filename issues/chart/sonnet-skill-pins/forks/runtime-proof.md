# Runtime proof

## Question
Q1 · Does Claude Code, in this repo's auto mode, run a forked skill and a batch slot on `claude-sonnet-5-5` at the pinned effort, with the transcript reporting that exact model string?

### Carries
- Take operation-proof rule: a real call with the leaf's identity before handoff, no waiver.
- LESSONS 2026-09-12 and 2026-09-26: no live hooks against the framework checkout, separate launcher processes for slot fanout.
- Reusable tools: `.claude/workflow/scripts/run-slot-scratch.ts`, `check-slot-scratch-run.ts`, `run-effort-guard-live.ts`.

## Findings
- code.claude.com/docs/en/skills (read 2026-09-28): in auto mode "a model that auto mode doesn't support also isn't used, and the session keeps its current model" (C). `.claude/settings.json` has an `autoMode` block (C).
- `effort-evidence.ts:197`, `session-trace.ts:174` compare the observed model string exactly (A,B,C).
- Operator source 2026-09-28 (slots/source-blog-merged.md): the `sonnet` alias resolves to Sonnet 5.5 from Claude Code v2.1.284. Installed host is 2.1.284 (`claude --version`, 2026-09-28). Repo floor `effort-guard.ts:10` is 2.1.280. The alias milestone does not prove the earliest version honoring an explicit pin (B). Server-side fallback can run a declined request on Sonnet 5, and whether the transcript records that is unknown (A,B,C). Probe covers each changed path and slot pair (A,B,C).

## Taken
