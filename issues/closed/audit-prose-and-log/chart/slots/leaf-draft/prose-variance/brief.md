# Brief: prose-variance

## What
`checkLlmTic` measures sentence-length variance over prose segments only: text split at block-level element boundaries, counting only segments closed by `.`, `!` or `?`. Thresholds and the banned-word check are unchanged.

## Why
`checkLlmTic` (`audit-core.ts:844-850`) strips every page and splits on `[.!?]+` (both), so nav lists, footer link lists and copyright lines merge into 165-187-word "sentences". 3 of 10 sites halted `LLM_TIC_DETECTED` with fine prose. The reporter's local fix measured 0.46-0.60 on all 10 sites with thresholds unchanged (#88).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. Sentence lengths come from segments split at block-level element boundaries (at least `p`, `li`, `h1`-`h6`, `td`, `th`, `blockquote`, `figcaption`, `dt`, `dd`, `button`, `a` inside `nav`, `header`, `footer`), then split on `[.!?]`, counting only segments that end with `.`, `!` or `?`. The banned-word check keeps using the whole visible text.
2. `sentence_length_variance_min` and `_max` are unchanged.
3. Fixture cases in `test-audit-satellite-network/test/run-fixtures.ts`: a page with ordinary prose plus a 20-link footer and nav passes. Negative cases: uniform robotic prose still halts `LLM_TIC_DETECTED`, and one-word nav labels do not count as sentences. Fixture pages that passed only because link text merged into a sentence get a real second sentence.
4. `bun run test:audit-satellite-network` passes and the report records the command and exit code.
5. The configured `checks` commands from `issues/config.yaml` pass.
