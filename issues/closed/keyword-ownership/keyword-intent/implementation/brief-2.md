# Brief 2: e-commerce meta planning copies the IA keyword; spine fixture rows (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/keyword-intent-u2`. Paths are relative to it. Prerequisite already landed: test commit `4ed9ec926e`. Owned paths: `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md`, `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md`. Shared test resource: none.

## 1. Goal

Plan decisions D10 and D11: the e-commerce meta planner copies each page's IA keyword unchanged and builds CATEGORY and BUYING_GUIDE descriptions from the page's own keyword; the spine e-commerce IA fixture gains one CATEGORY and one BUYING-GUIDE row and Cart carries `-`.

## 2. Numbered acceptance criteria

1. `keyword-intent.test.ts` case "criterion 3: e-commerce meta planning lists the IA keyword and drops the old formats" passes.
2. `keyword-intent.test.ts` case "criterion 2: the fixture tree and table hold CATEGORY and BUYING-GUIDE rows and Cart carries -" passes. (The other two criterion 2 cases need a new recording made later by A; they stay red here.)
3. `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` still passes (it replays the old recording; the fixture is read only by the capture script).

## 3. Read-first list

- Both owned files, whole.
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`
- `.claude/skills/write-content/scripts/map-unit-types.ts` lines 55-85 (unit type names `category-page`, `buying-guide`).

## 4. Change list

1. `ecommerce-meta-tag-generation.md`:
   - `## Input` table: add a row after `ia_pages`: `| \`ia_keyword\` | string | Yes | Each page's primary keyword from the IA site tree (fifth column); \`-\` for noindex pages |`.
   - The `> **Input Resolution:**` note becomes: `` > **Input Resolution:** `ia_pages` comes from the IA deliverable (`architecture.md`). Each entry must have a `template_type`, `page_name` and `ia_keyword`. ``
   - Under `## Process`, before `### Title Tag Generation (P2)`, add:

     ```
     ### Target Keyword (P1)

     Copy each page's Target Keyword from the IA unchanged. A page whose IA keyword is `-` carries `-`. If a keyword looks wrong, do not change it here: note it in the log and send the change back to the arch-create-ia `targeted` route (`targeted/apply-change`).
     ```
   - Meta description table, CATEGORY row: format `` `[Page keyword, as shoppers browse it]. [What's available]. [Trust signal + CTA].` `` example `` `Camping gear for every trip: tents, sleeping bags, and camp cooking. Free shipping over $50. Browse now.` ``
   - BUYING_GUIDE row: format `` `[Page keyword, as the question the guide answers]. [What the guide covers]. [CTA].` `` example `` `How to choose a backpacking tent: we compare weight, price, and durability. Read the guide.` ``
   - Description guideline `- Include product/category keyword naturally` becomes `- Include the page's own Target Keyword naturally`.
   - Nothing else (the "When to Use" line keeps "Steps P2-P3" untouched is fine; do not touch local/national planning files).

2. `family/ia/ecommerce.md`:
   - `## Site Tree`: insert before the Cart line:
     ```
     - Day Packs | /shop/day-packs/ | CATEGORY | CATEGORY | "day packs"
     - What to Pack for a Day Hike | /guides/what-to-pack-for-a-day-hike/ | BUYING-GUIDE | BUYING-GUIDE | "what to pack for a day hike"
     ```
     and change the Cart line keyword `"cart noindex"` to `-` (no quotes).
   - `## Page Inventory` table: insert before the cart row:
     ```
     | day-packs | /shop/day-packs/ | category-page | CATEGORY | Day Packs | day packs |
     | what-to-pack-for-a-day-hike | /guides/what-to-pack-for-a-day-hike/ | buying-guide | BUYING-GUIDE | What to Pack for a Day Hike | what to pack for a day hike |
     ```
     and change the cart row's Target Keyword `none` to `-`.

## 5. Do-not, reasons and exceptions

- Do not touch `recordings/` or `scripts/capture.ts`: A re-records later under a paid grant.
- Do not edit `meta-tag-generation.md` or `national-meta-tag-generation.md`: design keeps local and national planning unchanged.
- Do not edit or add any test: tests are A's; a planned case red for your files' reason is a mismatch you return with output.
- Do not run `capture.ts` or any `claude` command: paid, outside your brief.
- Exception for each: a revised brief from A.

Reasons restated: recordings need a paid run A controls; design scope; tests locked; paid runs bounded. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Apply item 1, then item 2.
3. Run section 7 commands.
4. Commit once: `docs(technical-seo): copy the IA keyword into e-commerce meta planning; spine fixture rows`. No co-author line.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-c3meta -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts -t "meta planning lists"`
- `akrogon run-check --name u2-c2fixture -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts -t "fixture tree and table"`
- `akrogon run-check --name u2-spine -- bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`

## 8. Done-when, evidence and report

Done when both items are committed and section 7 commands are green. Paste the `check <label>: <exit> <path>` lines and short excerpts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
