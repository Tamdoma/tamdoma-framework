# Brief 3 — Orchestrator lane procedure and handoff-contract docs (wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-record-lane-u2` (detached at `60460aaab`; no install needed — doc-only unit, but `bun install --frozen-lockfile --backend=copyfile` if you run tests).

## 1. Goal

Update two orchestrator docs so the collection lane is a first-class procedure. Plan decisions D5, D7.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/halt.md` contains the strings `MISSING_BUSINESS_DATA`, `PRODUCT_RECORD_MISSING`, and `admin-add-business-records`, and its new procedure orders: gather facts with sources → direct-mode lane handoff (`outputs.business_paths` = exact missing record files, `inputs.records` = `{path, facts: [{fact, source}], content?}` per file, `outputs.log_path` under `/.spec/admin/logs/admin-add-business-records/`) → Skill dispatch → rerun the halted prep with a fresh handoff/log path.
2. The procedure states create-only: the lane refuses to write an existing file, so a batch larger than one dispatch's window (~60 records / one product batch) goes to a second dispatch with the remainder, never a re-dispatch to overwrite.
3. `.claude/workflow/orchestrator/handoff-schema.md`'s `business_paths` row names `admin-add-business-records` as the exception that may declare any exact file under the business root outside `from-client/` for create-only writes; other skills keep exact-`produces` admission and the invalid/undeclared refusals.
4. Planned test `business-record-lane.test.ts` test "halt.md and the handoff contract document the lane" passes (it asserts the three strings in halt.md and the skill name in handoff-schema.md, read from the source checkout — this is asserted against the live repo files, so correct content here is what matters).

You write and edit no test file.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/orchestrator/halt.md` — whole file; first-class code list near the top (the `MISSING_INPUT` line) and the Step 1-6 re-dispatch flow.
- `.claude/workflow/orchestrator/handoff-schema.md` — the `business_paths` table row (~line 228) and the paragraph after it (~line 234).
- `.claude/hooks/tests/business-record-lane.test.ts` — the "halt.md and the handoff contract document the lane" test.
- The lane contract to describe: handoff `mode: direct`, no `phase`/`scope`/`route`; `outputs.business_paths` = exact record files; `inputs.records[]` items `{path, facts: [{fact, source}], content?}`; `outputs.log_path` under `/.spec/admin/logs/admin-add-business-records/`; writes create-only via Write.

## 4. Change list and needed interfaces

Owned paths: `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator/handoff-schema.md`. Shared test resource: none.

Edits:
1. `halt.md`: add two lines to the first-class code list: `MISSING_BUSINESS_DATA` and `PRODUCT_RECORD_MISSING` — the skill cannot proceed because business records are missing (per category vs per named record path).
2. `halt.md`: add a `### Missing Business Records` subsection after the existing HALT procedure covering: Steps 1-3 unchanged (check the business folder first, present missing items to the operator); gather each fact and its source from the operator; draft the direct-mode `admin-add-business-records` handoff per the contract above; dispatch through the Skill lane; rerun the halted prep with a fresh handoff and `outputs.log_path`; for batches too large for one dispatch's window (guideline ~60 records), dispatch again with the remainder — the lane is create-only, it refuses files that already exist.
3. `handoff-schema.md`: amend the `business_paths` row so it reads that entries are exact files under `/.spec/shared/business/` each listed in the skill's `produces`, except `admin-add-business-records`, which may declare any exact file under the business root outside `from-client/` for create-only writes; dispatch validation still refuses others with `handoff-business-path-invalid` or `handoff-business-path-undeclared`.

## 5. Do-not, reasons and exceptions

- Do NOT edit `write-content` SKILL.md or subroutine halt strings — the lane is an orchestrator procedure, not a worker hint. Exception: none.
- Do NOT document the lane as available during user phases or under a checkpoint stop — the procedure starts from an already-returned HALT. Exception: none.
- Do NOT mention ecommerce team intake or `ecommerce-website.md` — sibling leaf `ecommerce-team-intake` owns it. Exception: none.
- Do NOT add new orchestrator files or restructure `halt.md`'s heading levels — one code-list line pair + one subsection. Exception: none.
- Do NOT add approval/consent machinery — the hook verifies paths and create-only, never truth (binding #109 / lane-shape Q2). Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Restated: exclusions bind unless A revises this brief.

## 6. Ordered steps

1. Read `halt.md` fully and `handoff-schema.md` around the `business_paths` row.
2. Apply the `halt.md` edits (acceptance criterion 1-2).
3. Apply the `handoff-schema.md` row amendment (criterion 3).
4. Optionally run `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` — the doc test needs source-checkout files; green there is A's assertion, not required from you.
5. Commit only the two doc files on the detached HEAD with message `docs(business-record-lane): halt procedure and business_paths lane clause`; record the commit id.

Advisory size: 2 files, ~8 turns.

## 7. Commands

None required (doc-only). If you want a smoke read: `grep -n "admin-add-business-records\|MISSING_BUSINESS_DATA\|PRODUCT_RECORD_MISSING" .claude/workflow/orchestrator/halt.md .claude/workflow/orchestrator/handoff-schema.md`.

## 8. Done-when, evidence and report

Both files edited per section 4, one commit holding only those two files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
