# Report 3: meta plan summary script + consumers

Changed files and reasons:
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (new) — CJS port of the proven parser; exports `parseMetaMapping` + `normalizeRouteKey` (criterion 1)
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` (new) — CLI emitting `{plan, plan_violations, rendered}`; spawns `extract-meta-slice.js` for `--dist`; exit 2 + `META_PLAN_UNREADABLE:<path>` on unreadable mapping (criterion 2)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — steps 9-10 and the parser-shape section now consume the script's JSON; every FAIL code, threshold, discovery rule, indexable filter, and `coverage_basis` preserved (criterion 3)
- `.claude/skills/test-audit-technical-seo/subroutines/planning/{meta-tag-generation,ecommerce-meta-tag-generation,national-meta-tag-generation}.md` — Summary table generated from `meta-plan-summary.js` output, never prose (criterion 4)
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` — contract paragraph naming `meta-mapping.js` and its exports (criterion 5)
- `.claude/skills/test-verify/scripts/test-meta-content-coverage.ts` — inline parser replaced with `createRequire` of `meta-mapping.js`; new `assertMetaPlanSummary` case (criterion 6)

Tests run:
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → `PASS meta-content-coverage smoke` (all existing cases + new summary case green)
- `AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (warnings are pre-existing malformed `outputs_written` in test-audit-backlink-portfolio, untouched)
- Real invocation: `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <fixture> --dist <fixture dist>` → exit 0, stdout `{"plan":[{"/","Home",...},{"/about/","AAA...(69)",...}],"plan_violations":["META_PLAN_TITLE_OVERCAP:/about/:69"],"rendered":[{"/about/",...},{"/",...}]}`; `--mapping <missing>` → exit 2, stderr `META_PLAN_UNREADABLE:<path>`

Known limitations: none known

Unverified criteria: none
