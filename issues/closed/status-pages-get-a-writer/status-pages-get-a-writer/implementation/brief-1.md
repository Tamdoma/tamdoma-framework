# Brief 1: mapper maps SECONDARY rows to custom-page (U1)

## 1. Goal

Plan D1. Every SECONDARY IA row that no URL rule binds maps to `custom-page` in every scope. `PAGE_TYPES` stays the identical array.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/write-content/scripts/map-unit-types.ts <ia> LOCAL` maps `/thank-you/` and `/form-error/` SECONDARY rows to `custom-page`, while `/privacy`, `/terms` still map to `legal-page` and `/contact` to `core-contact`. NATIONAL `/careers` and ECOMMERCE `/returns` map with no `UNMAPPED_IA_PAGE`.
2. The exported `PAGE_TYPES` is exactly `['SERVICE','SERVICE-LOCATION','SERVICE-AREA-COMBO','LOCATION','SERVICE-AREA','SOLUTION','INDUSTRY','RESOURCE','PRODUCT','CATEGORY','COLLECTION','BUYING-GUIDE','COMPARISON','FUNCTIONAL','CUSTOM','SECONDARY']`, the same values in the same order.

The planned tests are already committed in `.claude/hooks/tests/map-unit-types.test.ts`:
- describe "SECONDARY rows map to custom-page in every scope (status-pages-get-a-writer criterion 1)"
- test "PAGE_TYPES keeps the same pageType set (status-pages-get-a-writer criterion 2)"
- the flipped refusal case "an IA row no mapping claims exits non-zero..."

They are red on the creation commit and go green with this change. You write and edit no test.

## 3. Read-first list

- `.claude/skills/write-content/scripts/map-unit-types.ts:43-70` (URL_RULES, TYPE_RULES, PAGE_TYPES) and `:144-152` (`classify`, URL rules first).
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts:6,177-179` (the only `PAGE_TYPES` consumer).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `map-unit-types.ts:66`: `{ types: ['CUSTOM'], unitType: 'custom-page', scope: 'All' }` becomes `{ types: ['CUSTOM', 'SECONDARY'], unitType: 'custom-page', scope: 'All' }`.
- `map-unit-types.ts:70`: drop the trailing `, 'SECONDARY'` so the export is `[...new Set(TYPE_RULES.flatMap((rule: TypeRule) => rule.types))]`. CUSTOM is the last rule, so SECONDARY stays last.
- Nothing else changes: `classify`, URL_RULES and the comments stay as they are.
- Owned path: `.claude/skills/write-content/scripts/map-unit-types.ts` only. No shared test resource (the tests write temp IA files). No prerequisite unit.
- Worktree creation commit: `b866f7f5c061cbcecbb96d2395bdadc9237d7748`.

## 5. Do-not, reasons and exceptions

- Do not edit any test. The planned tests belong to A. A wrong or still-red planned test is a mismatch you return with evidence. Exception: none.
- Do not reorder TYPE_RULES or touch `classify`. URL-first binding is what keeps `/privacy` and `/terms` on `legal-page`. Exception: a revised brief from A.
- Do not add a route list. The locked decision maps every SECONDARY row with no URL list. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing it.
- Never run any `git stash` subcommand. Every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To check base behavior, use a second worktree of the base.
- To set work aside, commit it as a WIP commit. Before returning, run `git reset --soft b866f7f5c061cbcecbb96d2395bdadc9237d7748` and make the unit's one returned commit.
- Stop runs only with `akrogon stop-run <run-id>`, never by command-line pattern.

Reasons restated: tests are A's, URL-first order protects the legal and core routes, a route list contradicts the lock, and the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install dependencies: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `map-unit-types.ts:66` (criterion 1).
3. Edit `map-unit-types.ts:70` (criterion 2).
4. Run the section 7 command. It must be green.
5. Commit once: `feat(map-unit-types): SECONDARY rows map to custom-page in every scope`, with no co-author line.

Advisory size: 1 file, under 6 turns.

## 7. Commands

`akrogon run-check --name u1-mapper -- bun test ./.claude/hooks/tests/map-unit-types.test.ts ./.claude/hooks/tests/url-rule.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts ./.claude/hooks/tests/business-facts-check.test.ts`

## 8. Done-when, evidence and report

Done when the section 7 command exits 0 and the commit holds only `map-unit-types.ts`. Cite the printed `check u1-mapper: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
