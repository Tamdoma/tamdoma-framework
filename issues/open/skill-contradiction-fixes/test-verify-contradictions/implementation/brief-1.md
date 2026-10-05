# Brief 1 — U1 scan: contradiction/stale/wrong-fact candidates in test-verify

## 1. Goal

Produce the complete scan record for `.claude/skills/test-verify/` (plan D1, D2). No file is fixed in this unit. Output artifact: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/scan.md`.

## 2. Numbered acceptance criteria

1. `implementation/scan.md` exists and lists every candidate row found in the scan surface.
2. Every row quotes both sides verbatim with `file:line` for each side, gives a class (`true`, `look-alike`, `unsure`), and gives a deciding-evidence cite when evidence exists (code, test, confirmed same-field consumer, dated source, computation).
3. Rows with a side outside `.claude/skills/test-verify/` are listed separately as seed candidates (they change nothing here).
4. No repository file is modified. No commit is made.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf design (binding rules): `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/design.md` — "Decided shape (summary for leaves)" section.
- Scan surface: `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/*.md` (16 files), `.claude/skills/test-verify/schemas/redirect-coverage-report.schema.json`, `.claude/skills/test-verify/kit/fixtures/**/case.json`, comments/docstrings inside `.claude/skills/test-verify/scripts/*.{ts,js}` and `.claude/skills/test-verify/test/*.ts`.
- Evidence surfaces for cross-checks: `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (pins literal strings in three specs), `.claude/hooks/infrastructure/operator-invariants.ts` (hook-side `artifact-*` kinds), `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` (emitted `META_*` codes), `.claude/skills/_shared/scripts/gate-repairs.ts` (ROUTE_KINDS, emit semantics), `.claude/skills/_shared/common-boilerplate.md` (shared text the SKILL.md references).

## 4. Change list and needed interfaces

- Write exactly one file: `implementation/scan.md` at the absolute leaf path above (write it there, not in your worktree's `issues/` — issue artifacts never go on a branch).
- Row record format (one per candidate):
  ```
  ### R<n> (<slug-ish name>)
  - side A: "<verbatim>" — <file>:<line>
  - side B: "<verbatim>" — <file>:<line>
  - class: true | look-alike | unsure
  - evidence: <cite: file:line, test name, consumer path, dated source, or formula+inputs> | none
  - pinned: yes (names the pinner, e.g. verify-spec-contracts.ts:<line>) | no
  - scope: in-skill | seed (side outside skill: <path>)
  - notes: <why classed unsure / what would decide it>
  ```
- Definitions: a **contradiction** is two statements that cannot both hold (including one statement vs what code/tests/emitters actually do). A **stale fact** is a dated claim now false (name the dated outside source that would prove it — model memory is not a source). A **wrong fact** is provably false by computation (name formula + inputs). **Look-alike**: reads like a conflict but both sides hold in their contexts. **Unsure**: genuinely undecidable from available evidence.
- Check every spec's declared numbers, paths, code names, gate fields, coverage_basis strings and input keys against the scripts and hooks that pin or consume them.
- Count the rows; the earlier sample hinted ~6 true but the scan decides.

## 5. Do-not, reasons and exceptions

- Do not edit any file under `.claude/` — this unit scans only; fixes are later units (reason: one commit per true row, after adjudication).
- Do not commit anything (artifact lives in the leaf folder off-branch; reason: `akrogon phase` refuses `issues/` files on a branch).
- Do not fix, reword or "improve" — a row is a record, not an edit (reason: adjudication is a separate unit with separate agents).
- Do not judge which side wins — only class and cite evidence; a separate judge picks on no-evidence rows (reason: locked design separates proposer, judge, second agent).
- If the scan surface is materially different from section 3 (e.g. files added), return a mismatch with evidence instead of silently re-scoping. Exception: a revised brief from A.

## 6. Ordered steps

1. Read `ponytail.md`, then SKILL.md fully; note every factual/behavioral claim it makes (Step contracts, sanctions resolver path and flags, repairs epilogue shapes, subroutine table, routes, produces).
2. Read all 16 `subroutines/verify/*.md`; for each, extract: declared fail codes, gates, input keys, coverage_basis strings, referenced paths/scripts, numeric caps, cross-references to other skills/hooks.
3. Cross-check each claim against the code that pins it: `verify-spec-contracts.ts` anchors, `gate-repairs.ts` ROUTE_KINDS and emit behavior, `operator-invariants.ts` recipe kinds, `verify-h1-meta-content.js` emitted codes, `inject-context.ts` route/page behavior, `sanctions-register` script existence and flags, fixture case.json contents vs spec claims.
4. Diff claims against each other within the skill (SKILL.md vs subroutines, spec vs spec, e.g. tables vs prose, counts that disagree, names that disagree).
5. Check the schema JSON and kit fixture case.json files for contradictions with the specs that consume them.
6. Write `implementation/scan.md` in the row format above, ordered: true rows first (with evidence), then no-evidence true candidates, then look-alikes, then unsure, then seed candidates.

Advisory size: ~45 files to read, under ~90 turns.

## 7. Commands

No changed-tests apply to this unit (read-only). You may run read-only commands: `grep`, `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` (prints current pin status), `bun run test:*` proof commands only if needed to confirm a row's class — record what you ran in the report. `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`.

## 8. Done-when, evidence and report

Done when `implementation/scan.md` exists with every candidate row in the required format and zero repository edits. Report back with the four fill-ins:

Changed files and reasons: <none expected; scan.md path>
Tests run: <commands and results, or none>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
