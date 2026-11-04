# Worker brief 2: part-label mirror deletion + anatomy schema

Worktree: `/home/ivan/.akrogon/worktrees/framework/writer-part-lists-u2` (detached at leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` before tests)

## 1. Goal

Plan decisions D2 and D3 (criterion 2 and the schema half of criterion 1). The part-label mirror is deleted: `scripts/page-kind-parts.ts` goes away, `assemble-page.ts` drops the import, the `normalizeLabel` helper and the `part_label_heading` heading loop; `verify-network.ts` drops the `part_label_heading` ITEM_KIND entry; `repair-paragraphs.md` drops its repair line. The anatomy schema drops `required_sections`, `optional_sections`, `body_link_host`.

## 2. Acceptance criteria

1. `scripts/page-kind-parts.ts` deleted.
2. `assemble-page.ts`: no `partLabelsFor` import, no `normalizeLabel`, no part-label finding loop; `findBodyHeadings` import stays (used by the proper-noun heading downcase set). Behavior otherwise identical — every other finding kind unchanged.
3. `verify-network.ts`: `part_label_heading: 'paragraphs',` line removed from `ITEM_KIND`; the map comment may be adjusted minimally if it names the entry.
4. `subroutines/targeted/repair-paragraphs.md`: the `part_label_heading` repair bullet removed; nothing else touched.
5. `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`: `$defs.page_kind_anatomy.required` and `.properties` lose the three fields; `dilutor_placeholder_count_range`, `target_word_count_band`, `integer_range` and the 15-kind `page_kinds.required` list unchanged. (`test-satellite-network-blueprint.ts` reads only `page_kinds.required`.)
6. `git grep -n "PART_LABELS\|part_label_heading" -- .` over your owned files returns nothing (test files are excluded by scope — you own none).

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts`, `assemble-page.ts` (import block ~L60, `normalizeLabel` ~L247, the heading loop ~L399-407), `verify-network.ts` (~L140), `subroutines/targeted/repair-paragraphs.md` (~L29)
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (new case: `## Who writes it` home body must assemble), `content-weaver-contract.test.ts` (schema-vs-fixture pair test)
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Owned: the 5 files above. Nothing else.
- assemble-page context: `findBodyHeadings(sessionBody)` is still called later for `headingLines`; keep the import. `normalizeLabel` is used only by the deleted block — delete it too. The deleted block sits between the `body_h1` loop and the proper-noun paragraph scan; remove it cleanly with its comment.
- No prerequisite units; disjoint paths; no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch test files, templates, kit/quickref.md, SKILL.md files, satellite.md, prep.md or fixtures — units 1 and 3 own those.
- Do not change any other finding kind, ITEM_KIND mapping or behavior: the deletion is the whole change; guarding the absence adds nothing.
- Do not write or edit tests. A planned test that looks wrong returns a mismatch.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from A.

Restating: the leaf removes the mirror instead of guarding it; every exclusion exists to keep that diff minimal and non-colliding.

## 6. Ordered steps

1. Read the owned files and the two test files. (Advisory: ~5 files, under 25 turns.)
2. Edit per section 4.
3. Run both targeted commands; expect green on the new case, the schema-pair test and every test that does not depend on unit 1's templates (template-token failures inside `direction-instructions.test.ts` are not yours).
4. Commit one commit on the detached HEAD.

## 7. Commands

```bash
bun test --isolate -t 'home body' ./.claude/skills/write-satellite-content/test/assemble-page.test.ts
bun test --isolate -t 'schemas and satellite-network config example|structural validation|one canonical body per page kind|canonical page kinds|canonical page-kind subroutines' ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
```

## 8. Done-when, evidence and report

Both commands green (the `-t` filter in the second must actually match tests — check the summary line); `git grep` clean on owned files; one commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
