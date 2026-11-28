# Sub-brief 1 — coverage-first market region pick (check.fix, B-F1/A-F1)

Worktree: /home/ivan/.akrogon/worktrees/framework/market-region-pick-u1
Creation commit: 2bc9c18b88 (leaf HEAD; the red-first test is already on it)
Paths this unit owns: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (and `build-phrases.ts` only if the pick-line reason must change)

## 1. Goal

Review F1: in `buildPhrases`, `market_regions` picks the winner only when the rank-top region covers every office. Seed decision #697 ranks among COVERING regions first: pick the highest-ranked region that covers every office; keep every candidate in rank order ONLY when no region covers every office. Apply the same pick in the stdout `region pick:` line (`regionPickLines`), which must report the same winner.

## 2. Acceptance criteria

1. Given `plan.regions` ranked by volume where the top entry does not cover every office but a lower entry does, `phrases.market_regions === [{name, phrase, volume, covers_all: true}]` holding that covering entry only.
2. When no region covers every office, `market_regions` keeps every candidate in rank order with `covers_all: false` — unchanged.
3. `region pick:` stdout names the same winner as `market_regions[0]` and still lists every ranked candidate's coverage + volume.
4. `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'mr-c1'` green, including the new `mixed` case (partial 40 vs full-cover null → Western New York).

## 3. Read-first

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` — `buildPhrases` (~line 785-800, `rankedRegions`/`covering`/`marketRegions`), `regionPickLines` (~line 860), `byValueDesc`, `groupVolume`.
- `.claude/skills/arch-research-keywords/scripts/build-phrases.ts` — how `regionPickLines` is called.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list / interfaces

- `marketRegions`: winner = first entry of `rankedRegions` where `covering(entry)`; if found → `[{name, phrase, volume, covers_all: true}]`; else → all ranked entries with computed `covers_all`.
- `regionPickLines(plan, phrases, volumes)`: winner = `phrases.market_regions[0]` as today; when it `covers_all`, the reason text must reflect the coverage-first rule (e.g. "covers every office, picked by volume, record order on ties" stays accurate since coverage gates first; adjust wording only if needed to stay truthful — no output contract beyond the tests).
- Keep `plan.regions`, `Plan`/`Phrases` shapes, `localPlan`, `placeCells` unchanged.

## 5. Do-not

- Do not edit any test file — tests are committed; a red planned test is a mismatch back to A.
- No `git stash` subcommand ever (shared stash). Work aside = WIP commit, then `git reset --soft 2bc9c18b88` and one final commit before returning.
- Do not change `localPlan`, `region_limit`, `checkMarketFacts`, `placeCells`, fixtures or docs — out of scope.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps (~1 file, under 8 turns)

1. Run the targeted command below, confirm the `mixed` case red.
2. Edit `buildPhrases` pick per §4 (and `regionPickLines` wording if needed).
3. Rerun targeted command → green.
4. Commit once; report per §8.

## 7. Commands

Targeted: `bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'mr-c1'`
Keep output via `akrogon run-check --name u1-mr-c1 -- <same cmd>` and cite the `check u1-mr-c1:` line.
Install deps first if needed: `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when / report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
