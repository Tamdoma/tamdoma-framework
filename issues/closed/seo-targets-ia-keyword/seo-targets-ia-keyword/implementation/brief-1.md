# Brief 1 (U1): the one keyword check in check-seo-plan.ts

## 1. Goal

Plan decisions D1, D2 and D3. The SEO planning gate `check-seo-plan.ts` reads the stamped page plan and checks each route's meta-mapping row against the plan entry's `keyword`. The gate's fault list in `SKILL.md` names the new code.

## 2. Numbered acceptance criteria

1. `check()` reads the plan with `readStampedPlan` (from `../../arch-create-ia/scripts/ia-plan`), not `readPagePlan`. An unstamped plan exits 2, and stderr carries the existing `PAGE_PLAN_UNSTAMPED … run arch-create-ia/scripts/stamp-page-plan.ts` message, through the existing `IaPlanError` catch. Add no new error path.
2. For a route whose plan `keyword` is not `-` and which has a meta-mapping row, the check emits fault code `SEO_PLAN_KEYWORD` in these two cases. Both lines may print for one route.
   - `SEO_PLAN_KEYWORD <route> primary keyword "<pk>" is not the plan keyword "<kw>"` when the normalized word sequences of `record.primary_keyword` and the plan keyword differ.
   - `SEO_PLAN_KEYWORD <route> title tag "<title>" misses <w1, w2> of the plan keyword "<kw>"` when any normalized keyword word is absent from the normalized word set of `record.title`.
   - Normalization is one helper: lower case, replace every character that is not a letter, digit or whitespace with a space (`/[^\p{L}\p{N}\s]/gu`), split on whitespace, drop empties.
3. A `-` plan keyword skips both cases, whatever `primary_keyword` holds. A route with no meta row keeps only `SEO_PLAN_PAGE_MISSING`.
4. `.claude/skills/test-audit-technical-seo/SKILL.md` line ~448 lists `SEO_PLAN_KEYWORD` in the fault list. One short clause states the repair: set the row's Target Keyword to the page plan `keyword` and put every keyword word in the title tag.
5. The header comment of `check-seo-plan.ts` mentions that the plan must be stamped and that the keyword check uses the plan entry `keyword`.
6. Planned test `[seo-c8]` (already committed) passes: `akrogon run-check --name u1-seo-c8 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'seo-c8'`.

Expected and accepted: `[seo-c1]` and `[seo-c7]` for buffalo and national fail after this change, because their recorded meta-mappings use the read query. Later units re-record them. Do not touch those tests or the recordings.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` (whole file, about 205 lines; `routeFaults` and `check()` are the edit points).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:123-141` (`readPagePlan`, `StampedEntry`, `readStampedPlan`).
- `.claude/hooks/tests/ia-spine.test.ts`, test `[seo-c8]` (search `seo-c8`).
- `/home/ivan/.akrogon/releases/47bca6c1c62a3e6e320179a7a98baf54443d1922/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `check-seo-plan.ts`:
  - Import `type StampedEntry, readStampedPlan` in place of `readPagePlan`.
  - Add a `words` helper and a `keywordFaults(route, keyword, record): string[]`.
  - `routeFaults` takes the `StampedEntry` (or route plus keyword) and concatenates `keywordFaults` onto `metaFaults` when `record` is defined.
  - `check()` maps entries from `readStampedPlan` and uses them for both `routes` and the per-route call.
- `SKILL.md`: fault list line only.
- Interfaces: `readStampedPlan(file: string): StampedEntry[]`, where `StampedEntry` has `route` and `keyword: string`. `MetaRecord` already has `title` and `primary_keyword`.
- Owned paths: those two files only. Must land first: nothing. Shared test resource: none. Worker worktree created at commit: `4aeece61cea7e17d354b64b752a3477453e20af9`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Tests are locked after planning. A wrong or red planned test is a mismatch you return with evidence.
- Do not add other checks (H1 keyword, place-twice, length, order or separator). The seed decision rejected them.
- Do not edit other SKILL.md lines or the planning subroutines. U2 owns that text.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit, and before returning run `git reset --soft <creation commit>` and make the unit's one commit.
- Exception to all of the above: a revised brief from A.

Reasons restated: locked tests, a locked seed decision, disjoint ownership with U2, and a shared stash. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install deps in the worker worktree: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `check-seo-plan.ts` per criteria 1-3 and 5.
3. Edit the `SKILL.md` fault list per criterion 4.
4. Run `bun x tsc --noEmit -p tsconfig.skills.json 2>&1 | grep check-seo-plan`. It should print nothing for this file.
5. Run the criterion 6 command until green.
6. Commit once with message `feat(seo-planning): check primary keyword and title tag against the stamped plan keyword`. Add no trailers and no co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-seo-c8 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'seo-c8'`
- `bun x tsc --noEmit -p tsconfig.skills.json`. Report only errors in `check-seo-plan.ts`.

## 8. Done-when, evidence and report

Done when criterion 6 is green, typecheck shows no `check-seo-plan.ts` error, and one commit exists. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
