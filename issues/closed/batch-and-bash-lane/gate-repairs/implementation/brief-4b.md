# Brief 4b: test-verify foundation and render repairs

## 1. Goal

Give `development-foundation-verify` and `development-render-verify` their repairs output (plan D1-D5, D10): finding-to-kind tables plus repairs declarations in the six foundation/render subroutines, reusing the brief-4a Step 4 epilogue.

## 2. Numbered acceptance criteria

1. `content-extraction-coverage.md` maps a missing/renamed/empty source section to kind `missing_fields` (route `development-foundation-verify`), with unit derivation from the extraction manifest/assignments refs.
2. `component-coverage.md` declares its FAIL findings (missing/ambiguous component file, missing typed-nav markers) unmappable: blocked verdict naming the finding, no repairs file.
3. Each of `render-coverage.md`, `image-coverage.md`, `meta-content-coverage.md`, `nav-render-coverage.md` maps its FAIL codes to kind `failing_checks` (route `development-render-verify`), except `META_PLAN_AMBIGUOUS` and `META_PLAN_UNREADABLE`, which are unmappable (blocked, no file). HALT codes stay halt (no file).
4. All six subroutines declare `dirname(outputs.log_path)/repairs.json` in an `outputs:` block and point at the SKILL Step 4 epilogue for the emit procedure (no duplicated procedure text).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/SKILL.md` Step 4 epilogue (brief-4a output; reference it, do not restate it)
- The six subroutine files named in §2
- `.claude/skills/_shared/scripts/gate-repairs.ts` (exact CLI and schema for the one-line pointer)
- Pattern to copy: the brief-4a mapping-table shape in `content-writing-coverage.md`.

## 4. Change list and needed interfaces

- Edit only the six subroutine files. Each gets a mapping table (finding code to kind to items content) plus an `outputs:` block plus a one-line pointer to the SKILL epilogue. Keep thresholds and coverage bases untouched.
- Render FAIL codes to map (verify against the live files): `RENDER_PARAGRAPH_MISSING:<route>:<count>`; image `EMPTY`/`BROKEN_SRC`/`STAND_IN_SRC`/`UNAPPROVED_SRC`/`IMAGE_COVERAGE_NO_DIST`; every `META_*` FAIL except the two plan-shape codes; the nav-render FAIL codes in that file. `items` cite the check code plus page plus slot/line.
- Unit derivation: extraction units from the data-extraction manifest refs in the phase handoff; render units from the assembled page slug to the page-assembly unit. Ground each in the live handoff/fixture shape.

## 5. Do-not, reasons and exceptions

- Do not change verdict thresholds or coverage bases; reason: judging is a locked exclusion. Exception: none.
- Do not edit the SKILL, other subroutines, scripts, or tests; reason: other briefs own them. Exception: none.
- Do not duplicate the emit procedure per file; reason: one procedure stays consistent (DRY). Exception: none.
- Do not invent handoff fields for unit derivation; reason: agents resolve live paths only. Exception: mismatch with live evidence when underivable.
- Restated: thresholds frozen, six files only, procedure referenced not copied, derivations live-grounded; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files and the live extraction/assembly handoff shapes for unit derivation.
2. Write the foundation tables and declarations for criteria 1-2.
3. Write the four render tables and declarations for criterion 3, with the two plan-shape codes called out as unmappable.
4. Add the outputs blocks and epilogue pointers for criterion 4; run the §7 command.

Advisory size: 6 files, about 24 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold by doc content (quote each mapping table's rows and the outputs declarations in the report). Runnable coverage comes from briefs 7 and 8.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
