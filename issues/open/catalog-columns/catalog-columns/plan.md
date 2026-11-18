# Plan: catalog-columns

Slot A, phase plan.synthesis. Leaf base: `AKROGON_BASE=1e182f02d26193f653485106a29599e809a1c9fb` (== HEAD at planning). Worktree `/home/ivan/.akrogon/worktrees/framework/catalog-columns`, clean.

## Decisions

- D1 (design open question resolved): `parseCatalogTable` (`.claude/hooks/scripts/scan-skill-shape.ts:388`) finds the `id` column by header name (`headers.indexOf('id')`), not position. Dropping middle or trailing columns keeps parsing unchanged. No reader fix needed.
- D2: In the 43 catalog tables shaped `| id | purpose | use when | multi-fit | key inputs | key outputs |`, drop the last two cells of header, separator and every data row. In `dev-create-pitch` and `dev-index-urls` (`| id | purpose | use when | key inputs/outputs | multi-subroutine fit |`), drop the fourth cell only. In `dev-cf-workers-setup` (`| id | purpose | use when | key outputs |`), drop the last cell only.
- D3: Producer files: `_template/SKILL.md` and `meta-create-skill/kit/partitioned-skill-template.md` drop the two cells from their catalog tables; `meta-create-skill/kit/skill-template.md` drops the two cells from the apply-change row table (keep the section); `meta-create-skill/subroutines/phases/whole-skill-default.md` drops the two cells at :391 and shortens :394 to the required-columns sentence plus the sort sentence; `meta-update-skill-subroutines/subroutines/updater/skill-table.md` drops input rows :42-43, the two cells from the pattern header :86, the two cells from the build row :117, and trims :120 to the required-columns and reject clauses; `meta-update-skill-subroutines/SKILL.md` drops its own catalog cells and removes `optional key_inputs`, `optional key_outputs` from the `skill_table_update` field list :191 and lines :403-404 from the example; `kit/subroutine-spec-template.yaml` drops :104-105; `libraries/subroutine-spec-schema.md` drops the `key_inputs`/`key_outputs` example lines at :359-360, :400-401, :439-440; `skill-shape-contract.md` drops row :23; `common-boilerplate.md` drops the "Optional columns" block :112-114.
- D4: Retire the lesson: delete the `2026-09-19 catalog-row-stale` line at `learnings/LESSONS.md:93` and append `Applied <date> by <commit>: catalogs no longer restate subroutine inputs or outputs` to `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md`. Mechanism is stopped: no catalog column remains to restate inputs.
- D5: `.jsonl` recordings keep old catalog text (design line, 236 files); no re-capture. The C1 grep excludes `*.jsonl` exactly as the brief writes it.
- D6 (conflict note for review): none — brief and design agree.

## Read-first

- `.claude/hooks/scripts/scan-skill-shape.ts` (parseCatalogTable, :377-425; FINDING_CLASSIFICATION :165-176)
- `.claude/workflow/skill-shape-contract.md` (:15-30 catalog field table)
- `.claude/skills/_shared/common-boilerplate.md` (:100-120 catalog contract)
- `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` (whole file, 186 lines)
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` (:7-41 tables, :320-445 examples)
- `learnings/LESSONS.md` (:93), `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md`
- `docs/reference-index.md` (grounding index)

## Interfaces

- `bun run skills:scan` = `bun .claude/hooks/scripts/scan-skill-shape.ts`; exit 0 with report-only shape findings (no tracker file exists at base, so catalog findings never block; base `shape_findings=0`).
- Catalog reader consumed: only `id`, found by header name (D1).
- Overlap: open leaf `dead-variant-conditions` edits front matter of `write-content`, `dev-build-astro`, `design-create-design-system`, `dev-lens-connector` SKILL.md files — same files, different sections; `learnings/LESSONS.md` is `merge=union`.

## Checklist (waves)

### Wave 1 (three units, disjoint paths, no prerequisites)

- U1 — catalog tables, 46 `.claude/skills/*/SKILL.md` files (the 43 standard, plus `dev-create-pitch`, `dev-index-urls`, `dev-cf-workers-setup`; the standard set includes `meta-create-skill` and `meta-update-skill-subroutines`). Edits per D2.
- U2 — producer files: `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/skill-template.md`, `kit/partitioned-skill-template.md`, `subroutines/phases/whole-skill-default.md`, `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md`, `kit/subroutine-spec-template.yaml`, `libraries/subroutine-spec-schema.md`, `.claude/skills/_shared/common-boilerplate.md`, `.claude/workflow/skill-shape-contract.md`, plus the `skill_table_update` field list and example inside `meta-update-skill-subroutines/SKILL.md` (:191, :403-404 only — not its catalog table, which U1 owns). Edits per D3. Boundary note for the implementer: `meta-update-skill-subroutines/SKILL.md` is owned by both units for different regions; if workers collide on it, give U2 the whole file's non-catalog regions.
- U3 — lesson retirement: `learnings/LESSONS.md`, `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md`. Edits per D4.

Shared test resource: none per unit (verification runs once at leaf end). `meta-update-skill-subroutines/SKILL.md` is the only file touched by two units — see U2 note.

### Doc impact

No agent doc or human doc is affected beyond the edited files themselves; `skill-shape-contract.md` is the only human doc edited and is owned by U2.

## Criterion proofs

### C1 — no skill catalog, template or updater surface carries a key-inputs/key-outputs column or field

- Boundary: text content of `.claude/` minus `*.jsonl`.
- Before: 55 files match (46 SKILL.md catalogs, 9 producers). After: zero matches.
- Failure caught: a column, field or producer line left behind.
- Command: `grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude --exclude='*.jsonl'` → no output (exit 1 = pass). Run via `akrogon run-check --name c1-grep -- sh -c '! grep ...'`.
- Red shown at planning: at base the grep lists all 55 files (check c1-grep, exit 1 under `!`, log `implementation/check-c1-grep-1795018227785-2983084.log`). A head that left any column behind reproduces this output.
- Size: seconds. Rerun trigger: any .claude text change; model-facing inputs none; consumers: the leaf report and reviewing seat replay the same command.

### C2 — every catalog keeps the same subroutine ids; every skill shape stays valid

- Boundary: catalog `id` cell sets across `.claude/skills/*/SKILL.md`, base vs head; and the scan's shape findings.
- Before/after: identical sorted `file id` list; `shape_findings` stays at base count 0.
- Failure caught: a data row dropped or added, an `id` cell corrupted, a column-removal that damaged the `id` column or table shape.
- Commands:
  1. `akrogon run-check --name c2-idcompare -- sh -c 'diff -u <(git ls-tree -r --name-only "$AKROGON_BASE" -- .claude/skills | grep "/SKILL.md$" | while read -r f; do git show "$AKROGON_BASE:$f" | awk -v f="$f" "/^## Subroutines/{t=1;next} /^## /{t=0} t&&/^\| \`/{sub(/^\| \`/,\"\",\$0); sub(/\`.*/,\"\",\$0); print f\" \"\$0}"; done | sort) <(for f in .claude/skills/*/SKILL.md; do awk -v f="$f" "/^## Subroutines/{t=1;next} /^## /{t=0} t&&/^\| \`/{sub(/^\| \`/,\"\",\$0); sub(/\`.*/,\"\",\$0); print f\" \"\$0}" "$f"; done | sort)'`
  2. `akrogon run-check --name c2-scan -- bun run skills:scan` → exit 0; and `bun .claude/hooks/scripts/scan-skill-shape.ts --json` shows `shape_findings` empty (base value recorded at planning: `[]`, count=0).
- Red shown at planning: deleting row `verify/component-coverage` from `test-verify/SKILL.md` made command 1 diff the missing `test-verify/SKILL.md verify/component-coverage` line, exit 1 (check c2-idcompare-red, log `implementation/check-c2-idcompare-red-1795018249167-2984476.log`); deleting the `id` column made the scan emit 19 catalog_presence/surjection shape findings (check c2-scan-red kept log `implementation/check-c2-scan-red-1795018256611-2985133.log` — exit 0 is expected without a tracker, the findings list is the signal). Temporary edits reverted; tree clean.
- Size: seconds. Rerun trigger: any catalog table change. Model-facing inputs none; consumer replay is the two commands.

### C3 — the lesson stops

- Boundary: `learnings/LESSONS.md` line 93 and the history file tail.
- Before: line present, no Applied line. After: line absent, Applied line present.
- Failure caught: lesson left listed (mechanism falsely claimed stopped) or history missing evidence.
- Command: `git diff "$AKROGON_BASE" -- learnings/` reviewed in the leaf report.
- Red shown at planning: not applicable — proof is the diff itself.
- Size: seconds. Rerun trigger: none.

## Condition trace (decisions vs criteria)

- D2 can break C1 by leaving a column variant: covered by C1 grep which matches all three header shapes (verified: `key inputs/outputs` matches pattern `key inputs`).
- D2 can break C2 by dropping an id row or corrupting the `id` column: covered by C2 commands 1 and 2, both shown red at planning.
- D3 can break C1 by leaving producer mentions (e.g. the `key inputs/outputs` contract row, yaml fields, prose sentence): covered by C1 grep, whose base output lists every one of those lines.
- D2/D3 cannot break the `.jsonl` preservation condition: no unit touches `.jsonl` paths (D5).
- D4 satisfies C3 verbatim; no other decision reaches `learnings/`.
- No freshness, retry, refusal or between-conditions exist in the criteria beyond the above.

## Tests and checks to run

No new committed tests: C1 is proven by the grep the brief names, C2 by the id-compare command plus the existing `skills:scan` surface, C3 by the diff. No existing test or checks command is displaced; `checks.cheap` runs `skills:scan` among others at merge time.

Planned runs at implement end: c1-grep (C1), c2-idcompare (C2), c2-scan (C2), git diff of learnings (C3).

## Run-check count lines (plan pass)

- c1-grep: base red, exit 1, run 225a817d-e0c4-4174-bba7-62bba355ecbc, log `implementation/check-c1-grep-1795018227785-2983084.log`. Unpaid local command; no grant bound.
- c2-idcompare: clean-tree control, exit 0, run 68b5b77d-5b32-47f5-9705-6ad0b659701a, log `implementation/check-c2-idcompare-1795018235460-2983566.log`.
- c2-idcompare-red: red demonstration (row deleted), exit 1, run a74850fa-23b8-40a3-8f60-ddb66c1bdc8c, log `implementation/check-c2-idcompare-red-1795018249167-2984476.log`.
- c2-scan-red: red demonstration (id column dropped), exit 0 with 19 shape findings, kept log `implementation/check-c2-scan-red-1795018256611-2985133.log`.
- grants[]: none declared; no paid or live operations this pass.

## Blockers

None. `env_names` empty; no `Missing:` lines in `akrogon status`.
