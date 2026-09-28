# Merged: operator source "Building with Claude Sonnet 5.5"

Addy Osmani, https://claude.dev/blog/building-with-claude-sonnet-5-5/, published and read 2026-09-28 by A, B and C independently (source-blog-A.md, -B.md, -C.md). Tags name agreeing slots.

## What the article adds

- S1 Selection rule: "Sonnet 5.5 fits best when the task has a clear spec and a way to check the result." Sonnet column (vs Opus 5.5): "Well-defined agent tasks you run repeatedly: investigation, review, drafting". Opus column: "Complex work requiring careful judgment, including long-horizon agentic coding and knowledge work". (A,B,C)
- S2 Writing and design claim is scoped to "polished documents, slides and spreadsheets ... where an eye for design helps". The table's examples name no long-form copy, brand identity or layout invention. (A,C) The prose also makes a general design claim, so absence of examples is not exclusion. (B) No eval against Opus 5.5 supports any design assignment. (A,B,C)
- S3 Claude Code defaults Sonnet 5.5 to medium, and the default model stays Opus 5.5. (A,B,C) The merged map's "lowers effort twice" line is withdrawn. (A,B,C)
- S4 Version gate: the `sonnet` alias resolves to Sonnet 5.5 from Claude Code v2.1.284. Installed host: 2.1.284. Repo floor `effort-guard.ts:10` is 2.1.280. (A,C) The alias milestone is not proof of the earliest version that honors an explicit `claude-sonnet-5-5` pin. (B) Raising the floor to 2.1.284 as a tested-support policy is proposed by C. (C) Auto-mode acceptance of a pinned `claude-sonnet-5-5` is still not stated. (A,B,C)
- S5 Effort: recalibrated, "your old setting won't carry over". Agentic work starts at medium when well specified, high when harder. (A,B,C)
- S6 At low it "sometimes skips a check that exercises the change". Low-pin briefs must require a real check, and low paired records compare artifact content, not only presence. (A,B,C)
- S7 Cost: "up to 30% less" is against Sonnet 5 only. No per-task figure against Opus 5.5. (A,B,C)
- S8 Refusals: server-side fallback retries some declines (cyber, frontier_llm) on Sonnet 5. Actual execution can then differ from the pin. (A,B,C) Whether this consumer enables it, and whether the transcript records the substitute model, are unknown. (B)
- S9 Images use the high-resolution tier, about 2.5x tokens vs Sonnet 4.6. The figure is for a 2000x1500 image against older models, not Opus. (B) Record image tokens in any capture-reading trial, including B's design trials. (B,C)
- S10 Tokenizer same as Sonnet 5. A difference from Opus 5.5 is not established. (B,C) Merged-map M6 tokenizer line withdrawn.
- S11 Haiku 5.5 arrives "in the coming weeks". Supports a model field over a second constant. (C)
- S12 Epic Games testimonial ("system design audit and a data-flow review") compares with an unnamed higher-tier model and concerns software design, not visual design. (A,C)

## What changes

- Skill-table: scoped writing (changelog, pitch copy, batch writers) starts at medium, high only when the medium paired record fails. (A,B,C) C withdraws rebuttal X4. Landing copy keeps a separate Sonnet high trial against Opus high. (B)
- Skill-table: row test is S1, a written spec plus a check that exists today. (A,C)
- Skill-table: design membership unchanged. (A,B,C) Mockup, variant and design audit remain split: keep Opus (A,C) vs high trial (B).
- Skill-table: test-check-batch moves from keep Opus to a conditional medium trial on seeded defects. (B) C keeps Opus. (C)
- Runtime-proof: record the host version, test fallback substitution and cover each changed path and slot pair. (A,B,C) Floor raise to 2.1.284 as a separate policy. (C)
- Batch-pool: "tasks you run repeatedly" fits the batch workers. (A) No change to the fork. (B,C)
- Destination-and-gate: no change to Q1, Q2, Q4, Q5 recommendations. (A,B,C)

## Destination-and-gate answers after the source

- Q1 per-skill `{ model, effort, basis }`, Opus default. (A,B,C)
- Q2 every skill, every route. (A,B,C)
- Q3 split. A: blind Opus judge agent plus mechanical gates, operator reads disputes. B: operator blind read for copy and design, supported by agent review and gates. C: mechanical gates decide wherever one exists, operator blind read only for copy and mockup rows.
- Q4 trials in implementation leaves, pin flips only on a passing record. Runtime probe still before handoff. (A,B,C)
- Q5 quality holds and measured cost or time per accepted result is lower. (A,B,C)

## Rebuttals
- B (source-blog-rebuttal-B.md): five attribution and scope corrections, applied above.
- C (source-blog-rebuttal-C.md): no disagreement. C withdraws its earlier unsourced claim that Opus 5.5 uses a different tokenizer.
