# Review A: strip-removed-field

Base: `1b033431059ad5a9fb4ff483c9bf68164ba5acec`
Reviewed head: `1ae24aa6e` (`strip-removed-field: remove handoff.subroutines and inputs.subroutines from skills, add validator rejection`)
Diff: 62 files, +169/-256. No AREA.md files in diff.

## Verification evidence

- `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` → no output, exit 1 (criterion 1)
- `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` → no output, exit 1 (criterion 2)
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 269 pass, 0 fail, new `inputs-subroutines-removed` test present and passing (criterion 5)
- `bun run skills:scan` → exit 0, `compliant=79 failures=0 regressions=0` (criterion 4)
- `bun run hooks:selftest` → 1330 pass, 0 fail; `bun run hooks:typecheck` → exit 0 (criterion 6)
- `test_changed` (`hooks:parity` + `contracts:verify`) → pass; `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated)
- Criterion 3: `test-verify` (`:99,:117,:200-202`), `test-audit-journey-strategy` (`:240-242`), `test-audit-technical-seo` (`:361-363`) each show both branches keyed on the resolved route; report quotes match the diff.
- Validator check sits beside `handoff-subroutines-removed` guarded by `isRecord(h.inputs)`, verbatim message per D3.
- Blueprint examples re-keyed to real route names verified against `routes:` maps: `dev-build-astro` `apply-change`, `test-verify` `render`, `write-content`/`design-create-mockup` `targeted`, `design-create-components` `prep`.
- Live keys preserved: `context_loading.targets.subroutines`, `targets.full`, `routes:` maps, `subroutines/` folder names all intact. No executable files touched.

## Findings

### Fix

- F1 — `.claude/skills/meta-update-skill-subroutines/libraries/dispatcher-contract.md` spawn example now reads `route: spec/validate-schema`. `spec/validate-schema` is a subroutine target, not a route name; `meta-update-skill-subroutines` declares only `routes: default`. `resolveRouteEntries` (`subroutine-registry.ts:131`) resolves an unknown route to `[]`, so a reader copying this example gets silent local planning instead of the intended subroutine. The pre-diff `subroutines: [spec/validate-schema]` example worked under the old contract; the rewrite introduced a wrong invocation. Repair: use a declared route name or reword the example to show a `routes:` map entry carrying the target.

### Nits

- N1 — `write-content/SKILL.md` keeps six `variants[].when: {subroutines: [...]}` conditions after its `inputs.subroutines` declaration was removed; `dev-build-astro/SKILL.md` has the same untouched at base. These were already dead (`variantConditionMatches` uses `expected.includes(resolved)` on a scalar, never matching) and are now permanently dead. Report discloses this as a known limitation with correct reasoning: `route` is a scalar name and cannot express per-subroutine matching, so re-keying would not restore semantics. Recorded for chart follow-up; no behavior change.

## Verdict

`fix` — one doc-contract defect introduced by the rewrite (F1). All six acceptance criteria verified; checks green.

---

## Re-check after check.fix (round 1)

Repair diff reviewed: `1ae24aa6e..c831f700c` (commits `6dcffbaa1`, `c831f700c`).

### Earlier findings

- F1 confirmed fixed: `dispatcher-contract.md` spawn example now uses `route: default`, a declared route on `meta-update-skill-subroutines` whose `default` entry list includes `spec/validate-schema`.
- orchestration.md rewording ("a resolved route carrying `build/page-builder`") is accurate descriptive prose; `build/page-builder` exists as a subroutine file.

### New blocking finding

- F2 — `.claude/skills/_shared/common-boilerplate.md:72` (introduced by repair commit `6dcffbaa1`): the rewritten unit-execution exception lists `inputs.batch_assignments_path` and resolved `batch/*` route entries as unit evidence. `dispatchCarriesUnitEvidence` (`validate-parallel-execution.ts:365-371`) counts only `work.items`, `inputs.unit_spec_path`, and `units/*` entries; `batch_assignments_path` is never read, and the test suite states "post-D9: batch/* entries no longer count as unit evidence" (`parallel-execution-mandate.test.ts:421`). The repair replaced a stale field name with a factually wrong evidence list. Repair: enumerate the real signals — `work.items`, `inputs.unit_spec_path`, or a resolved `units/*` route entry.

### Re-check verdict

`fix` — repair resolved F1 but introduced F2.

---

## Re-check after check.fix (round 2)

Repair diff reviewed: `c831f700c..114abb058` (commit `114abb058`).

### Earlier findings

- F2 confirmed fixed: `common-boilerplate.md:72` now lists `work.items`, `inputs.unit_spec_path`, or a resolved `units/*` route entry — matching `dispatchCarriesUnitEvidence` (`validate-parallel-execution.ts:365-371`) exactly. `batch_assignments_path` and `batch/*` removed.
- F1 remains fixed; no other hunks in this repair diff.

### Re-check verdict

`ready` — all findings resolved, no repair-introduced defects.

---

## Merge evidence

- Rebased onto `origin/main` `4c78c7074`; one same-line `LESSONS.md` conflict resolved keeping both entries.
- Post-rebase checks: `hooks:parity` 13/0 fail; `contracts:verify` ok (pre-existing `outputs_written` warnings); `hooks:selftest` 1346 pass/0 fail.
- Pushed `8cc26fbaf` fast-forward to `origin/main` (`4c78c7074..8cc26fbaf`).
