# How does the full context reach the fork?

## Question
Q1 · Delivery mechanism: paged `!` lines (O2), run bundle plus read gate (O3), or ship `bashOutputMaxChars: 128000` (O1)?
Q2 · Supersede the single `!` line lock for K identical page lines?
Q3 · Page size and page count, and what happens past the last page?
Q4 · Snapshot: each page rebuilds from source, or page 1 freezes one build that later pages read?

### Carries
- Destination (CHART.md): full context at any injected size, or a step the worker cannot skip.
- Operator 2026-10-04: "I think this one is about the file size inside of the framework when injecting as sub through subcommands."
- Operator 2026-10-04: content rewriting is its own chart, skill-model-rewrite.
- L1 skill-lane-argument-kind argument-kind-contract and skill-fork-lifecycle argument-kind-lock: one strict injector call on bare `$ARGUMENTS`, no `|| true`, no third shell line.
- L2 skill-fork-lifecycle batch-concurrency: canonical worker bodies, one-pass slot render.

## Findings
Map round: slots/map-A.md, map-B.md, map-C.md, map-merged.md (M1-M17, K1-K10), map-rebuttal-B.md, map-rebuttal-C.md.
- (A,B,C) Host cap is per `!` command (C probes p3, p8, p9). p9: ten lines, 232,440 chars delivered inline at the default setting.
- (A,C) recommend O2. (B) recommends O3 and requires a page-count, snapshot and overflow contract for O2.

## Operator 2026-10-04, round 1 reply (no answer taken yet)
"1 - Keep in mind that the next chart deals with the verbosity of the skills. Aren't we doing a double work Because we will still have to trim down for opus 5.5 and sonnet 5.5 class of modern models. The skills were written for old models and are just too verbose. I'm just afraid that we're gonna be doing double work. Can you test one skill how it would be rewritten according to the new rules without sacrificing any information inside of the skill but keeping it with maximum information density but also making it fit the new modern models like Opus 5.5 and Sonnet 5.5 without actually changing the skill process? | 2 - What would those pages be? At what point are they created in the process? | 3 - how and when would those pages be created? | 4 - I don't understand, dumb it down. |"

- Measurement chosen: prototype rewrite of arch-create-ia in a throwaway worktree (scratch, discarded), report at scratchpad/rewrite-proto/report.md, ledger for an independent loss check.
- Estimate from slots measure (A): if a rewrite keeps 70% of injected size, 30 routes stay over 30K. 50%: 18. 40%: 8. 30%: 2. Batch renders also grow with unit briefs.
- Operator 2026-10-04: "But see, this is where I have problems. Because what if the total knowledge that is required for a specific phase or subphase exceeds two hundred and eight thousand characters or whatever?"
- (A) Page count is a cheap knob (about 15 ms per extra line). The real limit is the model's context and attention. Over-limit must fail loudly before work, be caught at commit by the static route check, and be split at batch prep.
- (A) national-brand-website.md:134 development-component-build has no route:, so it resolves dev-build-astro default (207K). Live, not hypothetical.
- Operator 2026-10-04: "Okay, so this is fair. Two hundred and eighty thousand is fine. But then we would have to create better and smaller subroutines, am I correct Something that is maybe more modular than what we have right now. Or what? I definitely want to keep conditionals. Like I'm fiber guessed it that the dev build Astro reuires two hundred and eighty thousand for what exactly? Even with all the conditionals, it still has a case where it requires that many tokens. How is that possible?"
- (A) Finding M18: the development-component-build phase in all 4 blueprints and _template.md names no route:, and dev-build-astro declares no component-build route. It falls to `default` = `phases/whole-skill-default` (71K, 1,570 lines, the old 18-phase monolithic build) mapped to all 12 libraries: 207K. A phase subroutine `phases/component-build` exists (10K) with 4 mapped libraries; with always-library, kit and principles that is about 79K raw. Other routeless phases over 30K: test-audit-technical-seo seo-spider-crawl 65K, arch-create-wireframe wireframing 57K (3 blueprints), arch-create-ia information-architecture 39K, design-create-components design-components 38K. Whether those defaults are whole-skill fallbacks or real routes is unchecked.
- (A) Default check: test-audit-technical-seo `default` = all four whole-skill phases, design-create-components `default` = phases/whole-skill-default. arch-create-wireframe `default` is a real subroutine set, so its 57K is a real need. arch-create-ia `default` unchecked.
- Operator 2026-10-04, D1 (new fork routeless-phases): "d1 yes of course. This needs to be fixed." Q3 taken as 3a: "Two hundred and eighty thousand is fine." Q1, Q2, Q4 open.

## Answer
Operator 2026-10-04: "1a | 2a | 4a |" with 3a taken earlier ("Two hundred and eighty thousand is fine.").
- Q1 1a: paged injection. Fixed `!` page lines per skill, each printing page N of the same deterministic output, cut at the last line break under the page size. Rejected 1b (bundle file plus read-coverage hook gate) and 1c (ship `bashOutputMaxChars`).
- Q2 2a: L1 superseded for page lines only. Every page line is the same strict injector call on bare `$ARGUMENTS` plus a page number. No `|| true`, no guard, no other shell line. "Exactly one inject line" (`inject-context.ts:257`) becomes "exactly the page lines".
- Q3 3a: 10 lines of 28,000 characters (JavaScript string length), 280,000 max. Unused pages print one short fixed line. Over 280,000 fails loudly at start with skill, route, size and limit. A commit-time test runs every route and fails over the limit or near it. Batch prep splits a batch before dispatch instead of failing at start.
- Q4 4a: each page rebuilds from live files. No snapshot file. The live check (fork 3) compares the delivered prompt to one fresh build.
- Held disagreement: B preferred 1b and asked for a snapshot (4b). Carried into the leaf design.
- Operator 2026-10-04 (mid-turn): "You also need to make sure that everything loads in order if it gets split into pages. Did you think about that?"
- (A) Order contract for the leaf: (1) the builder keeps today's one fixed sequence (handoff, principles, kit, contracts, libraries, docs, unit briefs, subroutines); (2) page N starts at the character after page N-1 ends, so pages joined 1..10 equal the full output with no gap, overlap or reorder; (3) page lines sit in SKILL.md in ascending order 1..10, and Claude Code places each `!` output at its line's position (C p9: 8 pages arrived in file order, body after them intact). Checks: a commit test that pages 1..10 joined equal one full build for every route and batch case; the live check (fork 3) compares the delivered prompt with one fresh build, which catches reorder, gaps and duplicates. Whether Claude Code runs the 10 commands one after another or in parallel is not known and does not change placement.

Superseded in part (2026-10-04, forks/checks-acceptance.md): 31a replaces 4a's live comparison with page fingerprint lines, 33a makes "near the limit" (needs the tenth page) a warning, not a failure.
