# Unit 2: coverage wording + prep subroutine (D9)

Worktree: `/home/ivan/.akrogon/worktrees/framework/inventory-projection-u2` (detached at leaf HEAD `2d275e1c8`; run `bun install --frozen-lockfile --backend=copyfile` there before tests). You own exactly four files:

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (one string only, line ~361)
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` (lines ~47 and ~49)
- `.claude/extensions/redirect-continuity/extension.md` (lines ~5 and ~21)
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` (body paragraph)

Nothing else may be edited.

## 1. Goal

Narrow the recorded coverage surface from "every crawled-200 URL" to "eligible crawled HTML and PDF server paths" (the inventory now excludes non-HTML/PDF rows, non-200s, anchors, and hashbang client routes by itself) and teach the prep subroutine to record the command's JSON summary in the execution log. Plan decision D9.

## 2. Acceptance criteria (planned tests, already committed — never edit them)

- `coverage basis names eligible crawled HTML and PDF server paths` in `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` must go green in your worktree: the report's `coverage_basis.surface` contains `eligible crawled HTML and PDF server paths`.
- Every previously-passing test in that file stays green. In your worktree the nine other new/changed projection tests are red — they are sibling-owned (the projection rewrite is another unit); red output confined to them is expected and not yours to repair.

## 3. Read-first

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:355-370` (the emitted `coverage_basis`)
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md:40-50` (mirrored `coverage_basis` line at ~:49 plus the "unclassified crawled 200" sentence at ~:47)
- `.claude/extensions/redirect-continuity/extension.md:1-25` (line 5 and line 21)
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` (whole file, 31 lines)
- `.claude/skills/test-audit-technical-seo/SKILL.md:335-345` (execution log = `handoff.outputs.log_path`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

1. `verify-redirect-continuity.ts`: change only the `surface` string to `"eligible crawled HTML and PDF server paths classified against the approved redirect map and every emitted _redirects rule"`.
2. `verify/redirect-continuity.md`: update the `coverage_basis:` line's `surface=` to the same new wording; adjust the "fails on any unclassified crawled `200`" sentence to name the eligible crawled HTML and PDF server paths so the doc matches the emitted string.
3. `extension.md`: line 5 — "emits only crawled `200` URLs" becomes wording that says it emits eligible crawled HTML and PDF server paths with crawl and canonical provenance; line 21 — "complete crawled-`200` classification" becomes complete classification of the eligible crawled HTML and PDF server paths.
4. `prep/redirect-inventory.md`: rewrite the final paragraph so it (a) keeps the existing failure contract (`latest.json`, `manifest.json`, `raw/`, `internal_all.csv` absent or malformed fails), (b) describes the emitted file as every unique eligible crawled HTML/PDF server path with original URL, path-only source, final status and final canonical URL, (c) states the new semantics: ordinary anchors are dropped from sources and the canonical fallback, a blank canonical resolves to the fragment-free crawled URL, `#!` rows are excluded and listed as client routes outside server-path coverage, distinct HTML/PDF query variants on one path are a collision error, rows fail on disagreeing canonicals, (d) directs the runner to record the command's JSON summary line (raw rows, exclusions by reason, coalesced rows, emitted entries, hashbang URLs) into the execution log at `handoff.outputs.log_path`. Keep the frontmatter, heading and command block unchanged.

Prerequisites: none. Shared test resource: none (a sibling unit rewrites the projection script in parallel — never touch it or the fixtures file).

## 5. Do-not

- Do not edit `build-redirect-inventory.ts`, the fixtures file, any schema, or `SKILL.md` — sibling/plan-owned.
- Do not restructure the docs or rewrite unrelated sentences; smallest accurate wording change wins.
- Do not invent summary key names beyond what section 4.4 lists; the command's own JSON line is the contract and a sibling unit is defining it — the doc may describe the fields loosely.
- Schema `redirect-coverage-report.schema.json` requires only a non-empty `surface` string — no schema change needed; do not touch it.
- Scope or interface trouble → return a mismatch with evidence; the exception is a revised brief from A. These exclusions exist to keep the leaf inside its locked design; a real conflict returns to A, never a workaround.

## 6. Ordered steps

1. Read the four files and the test assertion.
2. Apply the edits in section 4 order.
3. Run the fixture command; confirm your test is green and reds are confined to the sibling-owned projection tests.
4. Commit on the detached HEAD: `docs(inventory-projection): narrow coverage basis to eligible server paths`.

Advisory size: 4 files, under 16 turns.

## 7. Commands

```bash
akrogon run-check --name u2-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts
```

## 8. Done-when, evidence and report

`coverage basis names eligible crawled HTML and PDF server paths` green; all previously-green tests still green; reds confined to sibling-owned tests; commit ID reported. Keep command output only via `akrogon run-check` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
