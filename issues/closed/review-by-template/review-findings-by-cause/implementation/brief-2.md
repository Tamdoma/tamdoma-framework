# brief-2: review doc + sibling docs (unit U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/review-findings-by-cause-u2
Creation commit (leaf HEAD): b214061df1

## 1. Goal

`finished-site-review.md` Steps 2-4 state the by-cause contract: judge only looked-at pages, one finding per cause, emit-consumed sanctions, cause-token dispositions, renamed `first-screen` judgment, and the operator lane. Plan decisions D6, D8, D9 + D7 doc side.

## 2. Acceptance criteria

- Step 2: judge only looked-at pages from `captures[].tiles` and the measured-JSON fields `REVIEW_EVIDENCE_FIELDS` exports (cite `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`); runtime judgment names are closed to the exported list `REVIEW_JUDGMENTS` in `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts`; framework leaves still extend the list (that module and this table together).
- Judgment table: `product-first-screen` renamed `first-screen`; its question becomes "does this page's main action (reporter text) and, on product routes, its price show inside the first 800 CSS px of the 360x800 capture, on every looked-at page with a main action"; consent rules (dismissed state, first-visit coverage as own finding, undismissable/still-covered defect, `status: incomplete` group) keep but read page-generic, not product-only.
- Step 3: finding shape `{cause, judgment, producer, summary, routes[], evidence}` — `cause` a readable slug the reviewer reuses from its cause list or mints; `routes[]` all manifest routes the cause names; `summary` one line. `site-review.json` `findings` schema updated; `routes` still lists every manifest route. The reviewer's cause list = the previous review's causes (from `prior_findings`/`prior_review` carried state) plus every sanctioned cause id for `verify/finished-site-review`, read from `sanctions.yaml` before judging; a sanctioned cause is reported `WARN`, not re-litigated. A cosmetic defect the reviewer judges not worth a repair round may go `producer: operator` with its reason. Carried pages keep carried findings verbatim. `unproven` names the accepted misses (defect inside one section on an unlooked member; `rhythm` seams on unlooked members).
- Step 4: verdict `fail` when an unsanctioned cause carries a `dev-assemble-batch` entry; `pass` otherwise incl. all-operator findings (dispositions preserved as today). Repairs mapping: each emitted `findings.json` entry carries `kind: rendered_review` + `cause`, `judgment`, `routes` (the cause's routes bound to that unit), `unit_id`, `path`, `spec_path`, `producer`, `producer_output_dir`, `items` where each item string names the cause and its bound routes (example `dead-cta: missing-action on /`). Unit binding text (assembly `.page-map.json`, compose manifest, writer manifest) unchanged except binding per cause-route. write-batch/design-compose-batch redirect-to-operator paragraph kept. Unbound operator entry: `unit_id: 'site-review:<cause>'` (replaces `site-review:<route>:<judgment>`), `path` = first route, `routes` = all unbound routes.
- Step 4 sanction wording: the per-finding SKILL.md Step 3 resolver no longer applies to this review; `emit` consumes the register by cause (`rule_id: verify/finished-site-review`, `scope: <cause>`); sanctioned cause = `WARN` line, no `operator_dispositions` entry; unsanctioned operator cause prints once with its page count plus a commented paste-ready entry (`rule_id`, `scope`, `authority`, `justification`, `date`); `UNUSED_SANCTION` for unreferenced entries. Add: "copy `emit`'s stdout verbatim into this gate log under `## Operator decisions` before the Final Verdict" (D6).
- `coverage_basis` line: judged surface = looked-at routes (update "every route ... light-measured at 360, with the looked-at routes fully captured" to say judgment covers the looked-at routes; keep census of the light pass).
- `.claude/skills/test-verify/SKILL.md`: Step 3 "Apply Sanctions" gains one exception clause for `verify/finished-site-review` (emit consumes the register by cause; its subroutine doc owns the rule); line ~318 subroutine table mentions `first-screen` instead of `product-first-screen`.
- `.claude/workflow/orchestrator/parallel.md` line ~202: "(a rendered review emits one per judgment)" → cause-per-unit wording (a rendered review emits one entry per cause bound unit).

## 3. Read-first list

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (owned: Steps 2-4 + `coverage_basis`; Step 1 stays verbatim except the carry paragraph if needed — it already matches).
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` lines 55-80 for `REVIEW_EVIDENCE_FIELDS` names; `ManifestRoute.prior_findings` comment.
- `.claude/skills/test-verify/SKILL.md` Step 3 (~l.216) and table l.318.
- `.claude/workflow/orchestrator/parallel.md` l.200-210.
- `ponytail.md` in this skill folder.
- Sibling unit writes `review-judgments.ts`; cite it by path/name `REVIEW_JUDGMENTS` — it may not exist in your worktree; that is expected, do not create it.

## 4. Change list and interfaces

Owned paths: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, `.claude/skills/test-verify/SKILL.md` (two small edits), `.claude/workflow/orchestrator/parallel.md` (one phrase). No shared test resource. No prerequisite chunks. Interface to U1: the module path `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts` and export `REVIEW_JUDGMENTS`; the `site-review:<cause>` token form; the print tokens `WARN:`, `OPERATOR_DECISION:`, `UNUSED_SANCTION:`.

## 5. Do-not, reasons and exceptions

- Do not rewrite Step 1, the inputs/outputs frontmatter, or the producer/lane tables' substance — scope is Steps 2-4 plus `coverage_basis`. Exception: a wording edit needed to keep a removed reference consistent.
- Do not soften "one finding per defect" into per-route output — findings are per cause; each cause's `routes[]` carries the routes.
- Do not mention unwritten behavior: emit does not write the register, does not read `.page-map.json`, and the reviewer reads `sanctions.yaml` itself.
- A doc test staying red because the new doc does not yet say what a criterion requires is a real defect in your doc; a test wrong in its expectation returns a mismatch, never a test edit.
- Never run `git stash`; work aside goes in a WIP commit, then `git reset --soft b214061df1` and one final commit.
- A conflict with the brief returns a mismatch with evidence to A; the exception is a revised brief.

## 6. Ordered steps

1. Read `finished-site-review.md` end-to-end; read the brief's ACs again.
2. Rewrite Step 2 (looked-at-only, judgment table with `first-screen`, closed list citing `REVIEW_JUDGMENTS`/`REVIEW_EVIDENCE_FIELDS`).
3. Rewrite Step 3 (finding shape, cause list incl. `sanctions.yaml` read, cosmetic-operator row, carried findings, `unproven` misses) and the `site-review.json` schema block.
4. Rewrite Step 4 (emit-consumed sanctions, per-cause entries, item naming, unbound token, decision-block stdout copy instruction, verdict rule).
5. Update `coverage_basis` line; SKILL.md Step 3 clause + l.318; parallel.md phrase.
6. Run the section-7 doc test; it must pass.

Advisory: ~3 files, under 20 turns.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts
```

## 8. Done-when, evidence and report

All ACs green; the whole test file passes; commit lands only owned paths. Report cites `akrogon run-check` for test runs per the kept-output rule, commit ID, and the four fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
