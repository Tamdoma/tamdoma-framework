# Worker brief R1 — check.fix repair: uncovered empty-facts pages + capture floor with publisher

## 1. Goal

Repair review findings F1 and F2 from `review-B.md` (check.repair, Handed to A). One worker owns both because they touch the same files. Plan contract: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-research/plan.md`; findings: `…/topic-facts-research/review-B.md`.

Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-facts-research-r1` (your cwd, detached HEAD at lane `c90791550`).

## 2. Acceptance criteria

1. `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` green with the corrected C2/C4/C5 below.
2. `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`, `build-pools.test.ts`, `pool-parity.test.ts`, `./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` all still pass.
3. `bun run hooks:typecheck` clean.

## 3. Read-first

- `review-B.md` F1 + F2 (the findings, verbatim requirements)
- `plan.md` D5, D8, D9 + Implementation notes 2026-10-23 entries 1–2
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` (`buildCaptureRecord`, `buildTopicFactsFile`, the usable comment)
- `.claude/skills/arch-discover-providers/test/topic-facts.test.ts` (C2, C4, C5)
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` (`writeEmptyFacts`)
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md` (floor wording)
- skills/implement-issue `ponytail.md`

## 4. Change list — TESTS FIRST (A's authorized correction)

Commit test edits FIRST, in their own commit, before any production change. They will be red until step 5 lands.

- **C5 (topic-facts.test.ts)**: its targeted-source capture is 1765 chars and relies on the publisher bypass. Make it genuinely above the floor: `'Search-found guidance text. '.repeat(60)` → `.repeat(80)` (the only change; keeps the same URL, publisher and assertions).
- **C2**: add the publisher-present negative case B requires — after the existing unusable assertions, build a second record `buildCaptureRecord({...same bot-wall html..., publisher: 'Example Publisher'})`, assert `usable` is false and `chars` below the floor. No new test file, same test.
- **C4**: judgments entries with `facts: []` must count as uncovered. Extend the existing case: in addition to the two absent pages, give one further topic page a present entry with `facts: []`; expect `TOPIC_FACTS_UNCOVERED` naming all three sites/slugs/titles in one message.

## 5. Change list — production (second commit)

- `buildTopicFactsFile` (topic-facts.ts): a judgment entry with `facts.length === 0` is uncovered — it belongs in the `TOPIC_FACTS_UNCOVERED` list exactly like an absent entry. Duplicate-entry detection still uses every entry (a second entry for the same page is INVALID even when the first is empty). Update the function doc comment: "one entry per topic page, each carrying at least one fact" is required.
- `buildCaptureRecord` (topic-facts.ts): remove the publisher exception — `usable` is `2xx && chars >= CAPTURE_MIN_CHARS`, no `|| publisher` term; drop the comment's exception sentence (keep one line: the floor marks bot-check pages unusable).
- `fit-helpers.ts`: `writeAllEligible`/`writeEligibility` can no longer seed `facts: []` pages — `buildTopicFactsFile` now refuses them. Rewrite `writeEmptyFacts` (rename `writeSeededFacts`) to seed a bound file with real facts: take the first citation URL from `bound.input.citations`; write a capture record for it under `outputDir/captures/` via `buildCaptureRecord` with a fixed excerpt + padding (`'Seeded fixture fact text. '` repeated to pass the floor — pick a short excerpt line and pad the total past `CAPTURE_MIN_CHARS`); freeze judgments `{pages: topic_pages.map(p => ({site_id, slug, facts:[{excerpt, source_url: url}]}))}` through `boundFactsInput` + `buildTopicFactsFile` + `writeJsonFile` as now. IMPORTANT: write the capture BEFORE calling `boundFactsInput` so `captures_sha256` binds it. If `bound.topic_pages` is empty, write the artifact with `pages: []` and no capture. If topic pages exist but `bound.input.citations` is empty, throw a clear Error naming the seed gap rather than freezing empty. Update the header comment (no longer "facts: []").
- `subroutines/finalize/topic-facts.md`: the excerpt-rule paragraph says "Captures below the minimum size are unusable" — keep; in step 4 remove any implication that `--publisher` relaxes the floor (it only records the publisher for credit). Check wording and adjust minimally.

## 6. Do-not

- No new test files, no other test edits; no weakening of C1–C5 assertions beyond what §4 states.
- Do not touch `build-pools.ts`, `run-fixture-network.ts`, `satellite-replay-consumer.ts`, the snapshot, or fixture data files (captures/judgments/citations) — they are already consistent.
- Do not edit `plan.md` or `design.md` — A corrects plan notes separately.
- Commit granularity: commit 1 = test edits only (trailer `Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts review F1+F2: C5 capture raised to the floor, C2 gains the publisher-present floor case, C4 covers facts:[] pages as uncovered`); commit 2 = production + helper + subroutine edits (trailer `Test-Change: .claude/skills/arch-discover-providers/test/fit-helpers.ts review F1: seeded facts now satisfy the at-least-one-fact rule`). Two commits total.
- Reasons: test lock discipline + findings scope. Exceptions: none without a revised brief from A.

## 7. Ordered steps

1. Read review-B F1/F2, plan notes, and the three test cases.
2. Test edits (§4) → commit 1. Run `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — expect red (C2 publisher case, C4 empty-facts, C5 usable now false). Capture the red output for your report.
3. Production edits (§5) → commit 2.
4. Run all §7 commands; fix failures inside your scope only.

Advisory: ~4 files, ~20 turns.

## 8. Commands

- `akrogon run-check --name r1-facts -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`
- `akrogon run-check --name r1-dilutor -- bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts`
- `akrogon run-check --name r1-pools -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `akrogon run-check --name r1-parity -- bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts`
- `akrogon run-check --name r1-fixture -- bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`
- `akrogon run-check --name r1-tsc -- bun run hooks:typecheck`

Install deps first if node_modules absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Cite each `check <label>: <exit> <path>` line.

## 9. Done-when, evidence, report

All commands exit 0, two commits on detached HEAD as §6 requires. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
