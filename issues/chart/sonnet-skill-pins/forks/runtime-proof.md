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

- Round 2026-09-29: slots/runtime-proof-merged.md, rebuttals runtime-proof-rebuttal-B.md and -C.md.

## Taken
- Operator question 2026-09-29, verbatim: "How are these gonna be trialled when I'm not using clawed code for implementation inside of the lifecycle at all?" Leaf seats run `harness: pi` (`akrogon config`). Precedent: `run-effort-guard-live.ts:3-5`, `:154` builds a scratch consumer and drives headless `claude -p --output-format json` dispatches from a bun script, so the seat's own harness only runs the script (A).
Operator 2026-09-29, verbatim: "1a, 2a, 3a, 4a,5a"
Round: slots/runtime-proof-merged.md.

- RP1 (1a) Pre-handoff probe, from a contrasting parent session, in a scratch consumer: five positive cases reconciled to `verified` (forked skill Sonnet/medium, same skill Sonnet/high, `meta-batch-slot-6` with a Sonnet/medium worker, `meta-batch-slot-11` with a Sonnet/high worker, judge fork Opus/high) and one expected-block case (`meta-batch-slot-1` with a Sonnet/medium worker blocked as `slot-worker-pin-mismatch`, no slot claim left). Static fixtures cover effort override and below-pin cap.
- RP2 (2a) Clients start plain interactive `claude`, which starts in auto mode on 2.1.283+. Every positive probe case and every trial runs with `--permission-mode auto --permission-prompts none`. Cases 1 and 3 also run under bypass as a diagnostic. Bypass never counts as a pass.
- RP3 (3a) Any child assistant entry naming a non-pinned model fails the run. `modelUsage` is recorded for D5 only, and a `claude-sonnet-5` key under auto is classifier usage. If substitution could happen without appearing in the transcript, the affected handoff is held.
- RP4 (4a) `HOST_VERSION_FLOOR` (`effort-guard.ts:10`) becomes 2.1.284 in the same change as the first Sonnet pin, after the probe passes on 2.1.284.
- RP5 (5a) One bun launcher and evidence collector with probe and trial modes, built on `run-effort-guard-live.ts`, scratch-only, deleting only folders it created. Retries and failures count toward cost per accepted result, judge cost recorded separately, judge inputs anonymized without changing artifact content.
- Foreclosed: bypass-only proof, a forced fallback reproduction, keeping 2.1.280, separate probe and trial scripts.
