# Brief U1: arch-create-ia architecture templates — pageType column fix

## 1. Goal

Apply C10 to the five architecture templates: the `pageType` column (4th column of each site-tree row) carries only `CUSTOM`, `SECONDARY`, or the row's uppercase TYPE. Plan decisions D1, D5.

## 2. Acceptance criteria

1. Every one of the 31 site-tree rows in the five templates with a lowercase `*-page`-style pageType token is replaced by that row's uppercase TYPE value.
2. After edits: `grep -nE '\| *[a-z]+(-[a-z]+)+ *\| *"' .claude/skills/arch-create-ia/kit/architecture-template-*.md` returns zero matches.
3. Row check: `HOME` rows keep `CUSTOM`; `SERVICE` rows carry `SERVICE | SERVICE`; every changed row's new pageType equals its own TYPE column.
4. TYPE, URL, name and keyword columns, emoji and tree-drawing characters are byte-identical to base.
5. Scan record: each file was scanned for other contradiction/stale/wrong-fact rows in the pageType scope; findings beyond D1 rows are listed in the return (fixed only if a pageType row inside the owned files; anything else is recorded as a seed, not fixed).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/pagetype-forms/plan.md` — D1, D5
- `.claude/skills/arch-create-ia/kit/contracts.md` — TYPE registry (:12–49) and pageType contract (:128–141); these are the target-form definition, do not edit.
- `.claude/skills/arch-create-ia/SKILL.md` Step 3.5 (:293–316) — do not edit; machine-parsed.
- The five template files below.
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

Owned paths (no other file may be edited):

- `.claude/skills/arch-create-ia/kit/architecture-template-b2b.md` — rows 39–49
- `.claude/skills/arch-create-ia/kit/architecture-template-b2c.md` — rows 38–47
- `.claude/skills/arch-create-ia/kit/architecture-template-ecommerce.md` — rows 43–57
- `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md` — rows 37–40
- `.claude/skills/arch-create-ia/kit/architecture-template-service-area-business.md` — rows 39–42

Exact replacements (old pageType cell → new, equals the row's TYPE):

| Template | Line(s) | Old | New |
|---|---|---|---|
| b2b | 39–41 | `solution-page` | `SOLUTION` |
| b2b | 43–44 | `industry-page` | `INDUSTRY` |
| b2b | 46–48 | `resource-page` | `RESOURCE` |
| b2b | 49 | `case-study-page` | `RESOURCE` |
| b2c | 38–40 | `solution-page` | `SOLUTION` |
| b2c | 42–43 | `solution-page` | `SOLUTION` |
| b2c | 46–47 | `resource-page` | `RESOURCE` |
| ecommerce | 43–44, 47–48 | `category-page` | `CATEGORY` |
| ecommerce | 45–46 | `product-page` | `PRODUCT` |
| ecommerce | 50–51 | `category-page` | `COLLECTION` |
| ecommerce | 53 | `buying-guide` | `BUYING-GUIDE` |
| ecommerce | 54 | `comparison-page` | `COMPARISON` |
| ecommerce | 55–57 | `commerce-functional` | `FUNCTIONAL` |
| physical-location-business | 37–38 | `location-page` | `LOCATION` |
| physical-location-business | 40 | `service-page` | `SERVICE` |
| service-area-business | 39–40 | `location-page` | `SERVICE-AREA` |
| service-area-business | 42 | `service-page` | `SERVICE` |

No shared test resource. No prerequisite units. Line numbers are approximate; match on cell content, not position.

## 5. Do-not, reasons, exceptions

- Do not edit `contracts.md`, `SKILL.md`, `quickref.md`, `site-tree-diagram.md`, `subroutines/` or any file outside the five owned templates — `contracts.md`/`SKILL.md` already carry the target form and `SKILL.md`'s classification table is machine-parsed by `render-ready-core.ts`. Exception: a revised brief from A.
- Do not change the TYPE column, even where a row's TYPE looks inconsistent (e.g., PLB About/Contact carry `CUSTOM` vs contracts `SECONDARY`); that is a TYPE-column contradiction outside this leaf's scope — record it as a scan finding. Exception: none.
- Do not touch keyword, URL, emoji or tree-structure characters — the site-tree format is byte-stable output consumers rely on. Exception: none.
- Do not add tests or fixtures — prose-only fix; no test changes under this leaf's guard. Exception: none.
- Return a mismatch with evidence if any owned file's current content differs from the line map above so that the mapping cannot be applied verbatim; do not improvise a different replacement.
- Restated: out-of-scope files are excluded to protect a parsed contract; the TYPE column is excluded because it is outside this leaf; cell content outside the pageType column is excluded because it is byte-stable output. The only exception to any of these is a revised brief from A.

## 6. Ordered steps

1. `git grep -nE '\| *[a-z]+(-[a-z]+)+ *\| *"'` on the five owned files; paste the base list in the report.
2. Scan each owned file for other contradiction/stale rows (D5); record findings.
3. Apply the table replacements row by row.
4. Run the acceptance greps (criteria 2–3); paste output.
5. Commit as one fix commit; message `k4-policy:` prefix is not required — use a plain fix commit, e.g. `fix: arch-create-ia templates write uppercase TYPE in pageType column` with a body listing the row count.

Advisory size: 5 files, ~20 turns.

## 7. Commands

```bash
export AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76
bun run hooks:parity && bun run contracts:verify
```

Run the command's own exit status; do not pipe through grep/head before judging pass/fail.

## 8. Done-when, evidence, report

All five acceptance criteria pass with pasted grep output and the changed-tests command exits 0. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit ID: <sha>
