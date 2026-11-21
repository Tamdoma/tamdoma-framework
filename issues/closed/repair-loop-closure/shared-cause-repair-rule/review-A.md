# Review A: shared-cause-repair-rule

Initial review, slot A (blind; no peer contact).

Base: `4e5832fe2c319e2b74081d538f86a92e4f5571b0`. Reviewed head: `6e16d04558` (commits `25c4049242`, `cbc5eb043b`, `6e16d04558`).

## Scope checked

- Diff: one new test file, one added paragraph in each of the two targeted subroutines; nothing else.
- Plan D1–D6, brief criteria 1–2, design exclusions (no remedy lanes, no `(kind component)` wording, no `REPAIR_OWNERS`/`apply-change.md`/`parallel.md`/`SKILL.md` changes).

## Findings

Criterion 1: paragraph present in both files, byte-identical, positioned as a step-3 continuation per design ("one paragraph after step 3", "the same paragraph next to its 'Change nothing else' step"). All criterion elements verified against live text: change-nothing + `failed` report; file, missing behavior, line-when-shown else import or supplied finding/data citation; the three cause classes (shared component/util/layout under `src/`, approved data or extraction output, checker); not-a-repair sentence; no remedy lane named (`apply-change`, `gate-exits`, `Selected-page rewrite` all absent). Conforms.

Criterion 2: model-choice half recorded in plan D5 + report (worker `failed` behavior unproven, no recording exists, live round exercises it later). Mechanical half: `bun run hooks:verify` green (`check criterion2-hooks-verify: 0 implementation/check-criterion2-hooks-verify-1795204693135-2177820.log`), `akrogon verify` green on `cbc5eb043b`.

Test file: mechanical presence/absence assertions at the real boundary (rendered `## Subroutine:` section), not exact-prose matching; absence assertions cover the three remedy lanes plus clause list; cross-file identity check is whitespace-normalized. Extraction boundary correctly skips the subroutine file's own frontmatter `---` markers. No mock of the unit under test. Red-at-planning evidence recorded (`check criterion1-rule-rendered-red: 1 implementation/check-criterion1-rule-rendered-red-1795204431861-2083815.log`).

Docs: no `AREA.md` touched. `dev-assemble-batch/SKILL.md` and `parallel.md` claims still accurate (repair-kind map, subroutine injection, parent repair lane). No documented behavior claim made stale.

Grant/count audit: no grants, no paid or live operations; check log count matches report.

Nits: none found.

## Verdict

ready — `akrogon phase shared-cause-repair-rule merge --slot A --verdict ready`
