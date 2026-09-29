# Brief: pool-smell-freeze

## What
`arch-discover-providers/scripts/build-pools.ts` applies the same pool-smell rules that content-prep applies, before it freezes anything. A pool that `_shared/scripts/pool-smell.ts` would reject halts the freeze with a typed error naming the pool file, the field and the rule, and nothing is written.

The research subroutine is told the same rules (banned tokens, phrase patterns and the phrase-repetition threshold from `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`), so a session produces pools that pass.

The fixture network's recorded research (`.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json` and the frozen pools built from it) is replaced by a recording that passes, produced by one real subscription research session, and the fixture then runs `build-pools.ts` real.

## Why
live-replay's live run failed at content-prep because the frozen fixture pools fail pool-smell:

```text
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-leak-detection-tools
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-7-drain-cleaning-methods
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-3-water-filtration-options
POOL_SMELL_FAILED qa-questions: question: phrase repetition above threshold: 0.074 > 0.05
```

`build-pools.ts` never applies the gate, so research output that breaks the bans freezes cleanly and fails only at `write-satellite-content/scripts/prepare-briefs.ts`, after plan has drawn slugs from it. The reproduction is in `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`.

## Done-criteria
1. `build-pools.ts` runs the pool-smell rules over every pool it would freeze, reusing the exported functions of `_shared/scripts/pool-smell.ts` (no second copy of the rules or the ban file path). Any failure halts with a typed error naming the pool file, field and rule, and writes nothing.
2. Negative tests for `build-pools.ts`: a slug pool containing `top-5-...`, a pool containing a banned token, and a question pool above the phrase-repetition threshold each halt with the named error and no write.
3. The research subroutine's instructions state the banned tokens, phrase patterns and repetition threshold, read from `llm-tic-bans.json`, not copied values.
4. One real subscription research session on the fixture network's config replaces the recorded observations. The fixture runs `build-pools.ts` real on them. The implementation report records the session id, transcript path and observations hash. The session runs with `ANTHROPIC_API_KEY` unset.
5. `bun .claude/skills/_shared/scripts/pool-smell.ts` over the fixture network's frozen pools exits 0, and a test in `framework:verify:core` asserts it.
6. Every downstream fixture step passes on the new recording: `bun run test:satellite-fixture-network`, the arch-discover-providers tests, `bun run hooks:typecheck` and `bun run framework:verify`.

## Needs
A logged-in Claude Code subscription on the machine that runs the research session in criterion 4. No API key and no env value.
