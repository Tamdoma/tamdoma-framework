# Brief-fix1: check.fix round 1 (one Fix plus five Nits)

## 1. Goal

Close review-A F1 (blocking) and five Nits (A-N2, A-N3, B-N1, B-N2, B-N3) without weakening criteria or failing tests. A-N4 is declined by B (schema/parser single authority; rationale in report, no action).

## 2. Numbered acceptance criteria

1. F1: `test-audit-satellite-network/SKILL.md` line 45 no longer says "(stub; script lands in the follow-up brief)". The `phases/rendered-review-verify` row reads "Rendered-review gate: comparison rerun, review freshness, P2 coverage, envelope merge, pre-gate STATUS". Grep for "stub" in that file returns nothing.
2. A-N2: `docs/reference-index.md` skills line reads "85 skills plus `_shared`, `_principles`, `_template`" (top-level SKILL.md dirs minus `_template`; verify by command, 86 dirs total including `_template`).
3. A-N3: `capturePageSet` in `_shared/libraries/satellite-site-capture.ts` captures `/` whenever the sitemap emits it, even if another `home`-kind page precedes it (prefer `url_path === '/'` for the home slot; keep first-of-kind for other kinds). One runner case proves it with a sitemap listing a `home`-kind page before `/`.
4. B-N1: plan implementation notes under the leaf (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/satellite-review/plan.md`) say worker logs land under `.spec/testing/logs/test-rendered-satellite-batch/` per the batch-lane log rule, not `<network_root>/08-review/logs`. One dated line appended to the notes section; no locked decision touched.
5. B-N2: `REVIEW_DEBUG` helper and its call sites removed from the audit runner; runner output byte-identical apart from the removal (full runner green).
6. B-N3: `admin-satellite-approve/SKILL.md` gains one renderer-contract paragraph (review-bound approval: equal audited/recorded/current dist hashes, fresh passing review per site, empty repairs, p2_coverage). Legacy lines untouched.

## 3. Read-first list

- `review-A.md` F1-N4 plus `review-B.md` N1-N3 under the leaf `implementation/../` (findings text)
- The six files named above (each fix is 1-10 lines in its file's existing style)
- `test-audit-satellite-network/test/run-fixtures.ts` review-helper block (where the A-N3 case lands)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- F1: one table-cell edit in the audit SKILL.md.
- A-N2: one line in `docs/reference-index.md`. Count method: `ls .claude/skills/*/SKILL.md | wc -l` (=86) minus `_template` (=85). Do not recount nested library SKILL.md files.
- A-N3: in `capturePageSet`, select the home page as the entry with `url_path === '/'` when present, else first `home`-kind entry. Add one `CaseResult` in the runner beside the prep cases: two-page sitemap (`/later` kind home first, `/` kind home second), assert capture manifest covers `/`.
- B-N1: append one dated line to plan.md `## Implementation notes` (leaf path above): worker log-dir correction with the batch-lane reason.
- B-N2: delete `reviewDebug` definition plus call sites; keep all case assertions.
- B-N3: append renderer paragraph after the Process list in the approve SKILL.md; do not alter legacy steps.

## 5. Do-not, reasons and exceptions

- Do not touch production behavior beyond the A-N3 home preference: F1/N1/N3 are docs, N2 is dead-code removal. Exception: none.
- Do not run any formatter or `--write` fixer: hand-match file style (2-space, file's own quotes). Exception: none.
- Do not weaken any criterion or existing test. Exception: none.
- Do not touch A-N4 (schema findings): declined by B. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: docs plus one guarded edge plus dead-code removal, no formatters, no weakening, N4 out of scope; mismatch over silent change.

## 6. Ordered steps

1. Doc fixes (criteria 1, 2, 4, 6): apply the four doc edits, grep-verify each.
2. Home edge (criterion 3): implement preference plus runner case red/green.
3. Dead code (criterion 5): remove helper, run full audit runner green.
4. Run section 7 command; repair within this brief only.

Advisory size: about 7 files and under 16 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted runner output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
