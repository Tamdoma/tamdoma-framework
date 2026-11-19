# Brief 1: carry page reviews into unit specs (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-assigned-reviews-u1`, created detached at `ba73ef263`. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-assigned-reviews/page-assigned-reviews/plan.md` (D1-D6, D11).

## 1. Goal

The reviews `customers/google-reviews-by-page.md` assigns to a route reach that route's unit spec as `inputs.reviews`, byte for byte, through a new script run by a new prep Step 5d. Decisions D1-D6 and the U1 part of D11.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-reviews-carriage.test.ts` passes (7 cases). It is planned and committed; you never edit it. If it is wrong, return a mismatch.
2. Prep doc, contracts, discovery list, write-content data categories and admin-add-business-records row shape state the behaviour below (read by the reviewer; no test).

## 3. Read-first list

- `.claude/hooks/tests/page-reviews-carriage.test.ts` (the contract: CLI args, exit codes, stderr content, byte compares).
- Pattern to copy: `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (parseArgs CLI, spec discovery, compute all then write, error class, exit 1 line).
- Helpers to reuse: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (`readYamlFile`, `toYaml`, `writeAtomic`, `text`, `Shape`, `Bad`), `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (`isRecord`, `Yaml`, `YamlRecord`).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Rewrite Mode list item 2, Step 2.6b allowed list, Steps 5b and 5c).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-content/scripts/carry-page-reviews.ts` (new), `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/business-data-discovery.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/admin-add-business-records/SKILL.md`. Nothing must land first. No shared test resource.

Script (D1-D5):
- CLI: `bun carry-page-reviews.ts --record <business_data_path>/customers/google-reviews-by-page.md --specs <spec_output_path> [unit_id ...]`. Missing `--record` or `--specs`: usage line, exit 2.
- Exit 0 prints `REVIEWS <unit_id> <n>` per written spec. Exit 1 prints on stderr `carry-page-reviews: <CODE>: <label or line>: <detail>; edit <record path> by hand and rerun the step`. Codes: `LABEL_UNKNOWN`, `ROW_INVALID`, `ROUTE_UNKNOWN`, `SPEC_INVALID`. Only your error class maps to exit 1; anything else rethrows.
- Record parse (D2), per line: blank lines and lines starting `#` are layout. Every other line must match `- <label>: <body>`, label running to the first `": "`. `Note` label: dropped. Label starting `/`: route. Label `Pool <service>`: reserve, body checked then dropped. Anything else, including a non-row line: `LABEL_UNKNOWN`. Route or pool body must match `^(.+?), ([1-5]) stars: "(.+)" \(source: (.+)\)$`, else `ROW_INVALID`.
- Row (D3): `{reviewer, stars, quote, source}`; reviewer, quote, source are the captured substrings unchanged; stars is the integer. Record order.
- Specs (D4): every `<specs>/*.yaml` except `_`-prefixed and `internal-links.yaml`. Every route label must equal the `route` of one of those specs (exact string), else `ROUTE_UNKNOWN`. With unit ids, write only `<specs>/<unit_id>.yaml`; labels are still checked against every spec. A named unit id with no spec, or a spec without a mapping `inputs`: `SPEC_INVALID`.
- Writes (D5): `inputs.reviews` replaced, never merged: own route's rows or `[]`. A missing record file means no rows (every written spec gets `[]`). Parse and check everything before any write; one stop writes nothing. `writeAtomic(file, toYaml({...spec, inputs: {...inputs, reviews}}))`.
- Header comment like carry-wireframe-briefs: purpose, usage, exit codes. Strict types, no `any`.

Docs (D6, D11), plain short sentences, no history wording:
- `extract-unit-specs.md`: new `### Step 5d: Carry Page Reviews` right after Step 5c. Runs in every mode right after 5c: `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/carry-page-reviews.ts" --record <business_data_path>/customers/google-reviews-by-page.md --specs <spec_output_path> [unit_id ...]`. Rewrite Mode passes the selected unit ids. Every spec gets `inputs.reviews`, `[]` when the record is absent or assigns the page nothing. Pool and note rows never enter a spec. Exit 1: HALT with the script's error text (the author edits the record by hand and reruns the step). Prep never copies anything else from this record. Rewrite Mode item 2: add 5d beside 5b and 5c (both places it lists them). Step 2.6b allowed list: add `reviews[]`. Add `reviews` to the local spec template's inputs (near `area_facts`) with a `# Step 5d` comment.
- `kit/contracts.md` § Required Unit Spec Fields: add `reviews: [{reviewer, stars, quote, source}]` as a field every unit spec carries (prep Step 5d, `[]` when none), next to the shared inputs.
- `_shared/business-data-discovery.md` table (line ~32): row `Page reviews | <business_data_path>/customers/google-reviews-by-page.md | Read by write-content/scripts/carry-page-reviews.ts only (prep Step 5d); never copied by prep`. Adjust the Method cell to fit the table.
- `write-content/SKILL.md` line ~245 data categories: add `customers/google-reviews-by-page` with a note that it is read by the reviews script only (prep Step 5d) and prep never copies from it.
- `admin-add-business-records/SKILL.md` Step 2 / record shapes: state the row shape for `customers/google-reviews-by-page.md`: standard layout, each row `- <label>: <reviewer>, <stars> stars: "<quote>" (source: <source>)`; a label starting `/` is the page route the review is assigned to; `Pool <service>` is the author's reserve, never placed on a page; `- Note: <text>` is free text, including do-not-quote lines; any other label stops prep Step 5d.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture: planned tests are A's. Exception: none; return a mismatch.
- Do not touch `test-verify/scripts/*`, `writer-brief.md` or `write-review-copy/*`: other units own them.
- Do not add pool allocation, duplicate-quote checks, route normalisation or a Step 7 gap list: excluded by the design.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, then before returning `git reset --soft ba73ef263` and make one commit.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.

Reasons and exceptions restated: tests belong to A (mismatch only); other paths belong to other units; excluded features are design-locked; the stash is shared; scope changes need A's revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Write `carry-page-reviews.ts` (criterion 1); run the command in section 7 until green.
3. Edit the five docs (criterion 2).
4. Run `bunx tsc --noEmit -p tsconfig.skills.json` through run-check and `bunx biome lint` on the new script.
5. One commit, message `feat(write-content): carry page-assigned reviews into unit specs (prep Step 5d)`. No co-author line.

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `akrogon run-check --name u1-carriage -- bun test --isolate ./.claude/hooks/tests/page-reviews-carriage.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`
- `akrogon run-check --name u1-lint -- bunx biome lint .claude/skills/write-content/scripts/carry-page-reviews.ts`

## 8. Done-when, evidence and report

Done when the carriage test is green, typecheck and lint exit 0, docs edited, one commit made. Cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
