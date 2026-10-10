# Brief 4: website writer context test and marker safety (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/website-writing-brief-u4` (detached at lane HEAD `48acd3307`). Edit only there. Run `bun install --frozen-lockfile` there first.

## 1. Goal

A committed test proves that the real injected context of the website writers carries no deleted file and no retired name, and that the D9 approved marker leaves extraction output unchanged. Plan decisions D12 and the D17 fail-first run.

## 2. Acceptance criteria

1. New `.claude/hooks/tests/website-writer-context.test.ts` spawns the real CLI `bun .claude/skills/_shared/scripts/inject-context.ts`, copying the shape of `.claude/hooks/tests/landing-writer-context.test.ts` (temp dir, direct-mode handoff `{ $schema:'handoff-v1', mode:'direct', route, inputs:{}, outputs:{} }`, `leaks()` helper).
2. Contexts covered:
   - write-content routes `prep`, `default`, `finalize`, `apply-change`.
   - write-batch via `inject-context.ts --render meta-batch-slot-1 <handoff>`. Read `buildSlotRender` in `context-build.ts:360-404` for what the handoff needs. The `work.items` cover all 16 unit types in write-batch `batch.units` and the 3 repair kinds, each item with `spec_path`, `path`, `output_path`, `source_paths`.
   - test-audit-technical-seo routes `planning-local`, `planning-national`, `planning-ecommerce`.
3. For every writer context (write-content routes and the write-batch render):
   - None of the deleted-file tokens appear: `seo-conversion-blueprint`, `humanizer-seo-reconciliation`, `humanizer-contract/INDEX`, `principles-write`, `seo-conversion-manual`, `page-section-intelligence`, `competitor-analysis`, `entity-extraction`, `blueprint-application`, `paragraph-validation`, `cta-vectorization`.
   - No retired name appears, matched as words, case-insensitive: SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, vectorized, "12 principles", "professional neutral", "45 words", "21+ words". The same list includes the blueprint's 12 principle names: Context Injection, Simulated Specificity, Vector Space, Semantic Clustering, SPO Integrity, Trojan Horse Strategy, Entity Anchoring, Russian Doll Logic, Information Gain, Citation Nugget, Double Duty Rule, Conversion Pattern Integration, Technical Hygiene, Chunking Protocol. A name that also appears in non-mechanics framework text (check with `grep -rn` across `.claude/skills` outside fixtures) is excluded, with the reason written in the test next to the list.
   - No word cap matches `/\b\d+(\s*[-–]\s*\d+)?\s+words?\b/i`.
   - A `## Library: libraries/writer-brief.md` section is present.
   - No `## Principles` section is present.
4. Each meta-tag planning context contains no `50-60` and no `[Primary Keyword]`, `[Primary Value Prop]` or `[Store Name]`.
5. The three files `.claude/skills/_shared/libraries/{seo-conversion-manual is gone,usability-readability,r1-r7-execution-method}.md` are read as text: `seo-conversion-manual.md` does not exist, and the other two contain no retired name and no word cap.
6. The retired list (words, paths, cap regex) is exported once from `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` and imported by the new test, so U5's spine case reuses it. Literals that would match this test file itself are built by concatenation (lesson: an absence grep matches its own test).
7. Marker safety: a minimal writer page (frontmatter, one `<!-- section: hero -->` block with H1, hook paragraph and CTA link, `<!-- METADATA -->`) with and without one paragraph wrapped in `<!-- approved: client, ann-1, 2026-10-09 -->` / `<!-- /approved -->` yields identical output from `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` and from `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (call their exported functions or CLIs the way their own tests do). If either output differs, return a mismatch with the diff, and do not change the extractor.
8. Fail-first: the context test runs red on base `08a6c3a0d`. Run it from a detached base checkout (`base=$(mktemp -d); git worktree add --detach "$base" 08a6c3a0d`, copy the test and the replay.ts export in, `bun install --frozen-lockfile`, run, save the output to a file outside the worktree, then `git worktree remove --force "$base"`). Paste the failing names and tail in the report.

## 3. Read first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/writing-briefs/website-writing-brief/plan.md` (D12, D17).
- `.claude/hooks/tests/landing-writer-context.test.ts` (pattern), `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts`, `.claude/hooks/tests/client-voice-spine.test.ts:536-561` (`RETIRED_ACRONYMS`, `RETIRED_PHRASES`, `retiredNameHits`; leave that file unchanged, U5 switches it to the export).
- `.claude/skills/_shared/scripts/inject-context.ts`, `.claude/skills/_shared/scripts/context-build.ts:360-404`.
- Existing tests for the two extractors: `grep -rln "extract-template-family\|candidate-binding" .claude --include=*.test.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: new `.claude/hooks/tests/website-writer-context.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` (add the export only). Prerequisites: U1, U2, U3 landed (they are, at `48acd3307`). No shared test resource. Runs beside a repair worker that owns other test files.

## 5. Do-not, reasons and exceptions

- Do not edit skill files, extractors, `context-build.ts` or `client-voice-spine.test.ts`. They are owned elsewhere. A failing assertion that shows a real leak returns a mismatch naming file and line, with no test weakening.
- Do not assert wording or exact text of the brief. Check absence and the presence of a section only.
- Do not change any existing expectation in replay.ts. Only add the export.
- A conflict returns a mismatch with evidence. Exception: a revised brief from A.

Reasons restated: unit ownership, tests prove function not wording, and replay.ts serves recorded cases.

## 6. Ordered steps

1. Export the retired list from replay.ts (criterion 6).
2. Write the context test (criteria 1-5) and run it green on the lane.
3. Add the marker-safety case (criterion 7).
4. Fail-first base run (criterion 8).

Advisory size: 2 files, under 25 turns.

## 7. Commands

`bun test --isolate ./.claude/hooks/tests/website-writer-context.test.ts`, then `AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Commit in the worktree (no co-author line). The replay.ts change adds an export only, so its commit carries `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/replay.ts adds the shared retired-name export; no existing expectation changed`. Return the commit ID, the base red output and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
