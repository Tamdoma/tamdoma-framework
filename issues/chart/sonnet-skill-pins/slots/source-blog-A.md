# Source blog, view A

Source: Addy Osmani, "Building with Claude Sonnet 5.5", https://claude.dev/blog/building-with-claude-sonnet-5-5/, published and read 2026-09-28. Read through a fetch summarizer; quotes below are the returned text.

## Findings

- N1 Selection rule (vs Opus 5.5): "Sonnet 5.5 works best when the task has a clear spec and a way to check the result." Opus 5.5 for "complex work requiring careful judgment, including long-horizon agentic coding and knowledge work."
- N2 Sonnet uses (vs Opus 5.5): "well-scoped everyday tasks like fixing bugs and quickly iterating on features", "polished documents, slides and spreadsheets, such as one-pagers, diagrams, summary slides, document edits and spreadsheet cleanup, where an eye for design helps", "well-defined agent tasks you run repeatedly".
- N3 Claude Code (no comparison): the `sonnet` alias resolves to Sonnet 5.5 from v2.1.284. It "runs at `medium` effort by default". "You can't turn thinking off for Sonnet 5.5 in Claude Code, and effort sets how much the model thinks." Installed here: `claude --version` = 2.1.284.
- N4 Effort (vs Sonnet 5): "Effort levels are recalibrated". Start `high` unless agentic or time-critical. Agentic: `medium` for well-defined tasks, `high` for harder ones. "Thinking counts toward `max_tokens`, so leave room."
- N5 Verification (no comparison): "When you change code that can be run, built, or type-checked, run a real check that exercises the change before reporting it done."
- N6 Cost (vs Sonnet 5 only): "costs up to 30% less for most work" because it "typically needs far fewer tokens". No per-task cost against Opus 5.5.
- N7 Design (vs "a higher-tier model", unnamed): Epic Games, "cleared the same quality bar you'd expect from a higher-tier model, holding up on a system design audit and a data-flow review". This is software system design, not visual design.
- N8 Refusals (no comparison): "Server-side fallback functionality retries certain decline types on Sonnet 5."
- N9 Evals (vs Sonnet 5): remove old workarounds and "re-run your evals before tuning anything else."

## Changes to the merged map

- M2, M3: no change. No new Opus 5.5 speed or writing comparison.
- M5: B's R-B3 is confirmed. Claude Code defaults Sonnet 5.5 to medium, not the API's high. The "lowers effort twice" wording is dropped.
- M7: partly resolved. v2.1.284 knows Sonnet 5.5 through the `sonnet` alias. Auto-mode support for a pinned `claude-sonnet-5-5` in a forked skill is still unproven. runtime-proof keeps its probe.
- New risk K7: a refusal can be retried server-side on Sonnet 5. The transcript would then report a model string other than the pin, and effort-evidence would flag a mismatch. Probe scope for runtime-proof.
- Classification: N1 gives the row test. A skill is a candidate only when it has a written spec and a mechanical or judge check of its output. This confirms the agreed fits and the agreed keep-Opus rows. It does not settle the mockup or design-audit splits, because N7 concerns software design reviews.
- G3 batch-pool: N2 "well-defined agent tasks you run repeatedly" matches the batch workers. It strengthens the case for a second pool, not for moving the whole pool.
- G4 starting effort: N4 says forked agentic workers start at medium when well defined and high when harder. This supports B's medium start for batch writers over C's high, with high as the step-up when medium fails.
- New pitfall for low pins: N5. Low-effort workers need the brief to require a real check before reporting done.

## Destination-and-gate answers after this source

- Q1 1a. Unchanged.
- Q2 2a. N1 makes the checkable result the condition for moving, so each skill needs its own check.
- Q3 3a. Unchanged.
- Q4 4a. Unchanged.
- Q5 5a. N6 gives no cost gain against Opus 5.5, so cost still has to be measured per skill.
