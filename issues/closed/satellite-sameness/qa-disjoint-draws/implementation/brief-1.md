# Sub-brief 1: QA exclusion input and capacity code in generate-sitemap.ts (plan D1, D4)

Worktree: /home/ivan/.akrogon/worktrees/framework/qa-disjoint-draws-u1

## 1. Goal

Give `generateSitemap` the QA exclusion input the draw channel needs and give the QA joint draw its own capacity halt code, so later units (site-draws preview, build-pools) can pass drawn question slugs, topic slugs and slugified geo-scope values into the same filter that `excluded_record_ids` uses for page records. Plan decisions: D1, D4.

## 2. Acceptance criteria

1. `GenerateInput` gains `excluded_qa?: { question_slugs: string[]; topic_slugs: string[]; geo_scope_slugs: string[] }`.
2. In `buildPages`, for `local_qa` inputs: `qaQuestions` is filtered to records whose `slug` is not in `question_slugs`; `qaTopics` to topics whose `slugify(topic)` is not in `topic_slugs`; `qaGeoScopes` to scopes whose `slugify(scope)` is not in `geo_scope_slugs`. Filtering happens before `assertPoolSize` calls and before the joint/geo draws, so `QA_QUESTION_POOL_TOO_SMALL`, `QA_TOPIC_POOL_TOO_SMALL` and `QA_GEO_SCOPE_POOL_TOO_SMALL` see the post-exclusion sizes.
3. When `ensureQaJoint` calls `jointSelection` and it throws `SitemapGenerationError` with code `PAGE_RECORD_GROUP_CAPACITY`, `ensureQaJoint` rethrows `SitemapGenerationError` code `QA_TOPIC_GROUP_CAPACITY` with the same `details` (`site_id`, `page_kind`, `need`, `have`). Any other error propagates unchanged. Only the QA call site is re-mapped; record joints keep `PAGE_RECORD_GROUP_CAPACITY`.
4. `.claude/skills/arch-differentiate-satellite-anatomy/process.md` failure-mode table gains a `QA_TOPIC_GROUP_CAPACITY` row in the same table format: no topic combination in the remaining QA pool covers the question count; detail carries site_id, page_kind, need, have.
5. The planned test `a group with no drawable cluster halts QA_TOPIC_GROUP_CAPACITY` in `test/question-records.test.ts` passes; every other test in that file stays green; `partner_business` byte-freeze is unchanged.

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `GenerateInput` (~line 30), `buildPages` (~line 520: `qaQuestions`/`qaTopics`/`qaGeoScopes` loads, `excludedRecordIds` filter pattern, `ensureQaJoint` ~570, `assertPoolSize`, geo `drawWithoutReplacement` ~605)
- `.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` — the already-committed `QA_TOPIC_GROUP_CAPACITY` expectation (do not edit tests)
- `.claude/skills/arch-differentiate-satellite-anatomy/process.md` — failure-mode table ~line 32
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Pattern to copy: the `excludedRecordIds` set/filter directly above the `recordPool` loop.

## 4. Change list and needed interfaces

- `generate-sitemap.ts`: add the `excluded_qa` field to `GenerateInput`; in `buildPages` build three `Set`s from `input.excluded_qa` (default empty); apply `.filter` to the three QA pool loads (`qaQuestions` by `record.slug`, `qaTopics` by `slugify(topic)`, `qaGeoScopes` by `slugify(scope)`); wrap the `jointSelection` call inside `ensureQaJoint` in a `try/catch` rethrowing `QA_TOPIC_GROUP_CAPACITY` with `error.details` when `error instanceof SitemapGenerationError && error.code === 'PAGE_RECORD_GROUP_CAPACITY'` — import nothing new (all types already imported).
- `process.md`: one new table row next to `PAGE_RECORD_GROUP_CAPACITY`.
- No test edits. `slugify` is already imported in generate-sitemap.ts.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red planned test is a mismatch returned to A, the exception is a revised brief.
- Do not filter `neighborhoods`, slug pools or `page-records` — records keep `excluded_record_ids`; only the three QA pools take `excluded_qa`.
- Do not change `jointSelection` itself — the re-map lives at the QA call site so record joints keep their code.
- Do not add validation of the new input — trust the `GenerateInput` contract like `excluded_record_ids`.
- Do not rename `excluded_record_ids` or refactor `buildPages` — minimal diff.
- Mismatch path: return a mismatch with evidence to A instead of changing scope or interfaces; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `generate-sitemap.ts`; add `excluded_qa` to `GenerateInput` (criterion 1).
2. Filter the three QA loads in `buildPages` (criterion 2).
3. Wrap `jointSelection` in `ensureQaJoint` with the `QA_TOPIC_GROUP_CAPACITY` rethrow (criterion 3).
4. Add the `process.md` table row (criterion 4).
5. Run the targeted test command (section 7); confirm the whole file green.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Run from the worktree root:

```bash
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name u1-question-records -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts
akrogon run-check --name u1-anatomy -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/
```

## 8. Done-when, evidence and report

All acceptance criteria green: `u1-question-records` and `u1-anatomy` exit 0 with cited `check <label>: <exit> <path>` lines. Commit only your chunk on the detached HEAD (`git add` the two files, commit `feat(qa-disjoint-draws): QA exclusion input and QA_TOPIC_GROUP_CAPACITY in generate-sitemap`), return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
