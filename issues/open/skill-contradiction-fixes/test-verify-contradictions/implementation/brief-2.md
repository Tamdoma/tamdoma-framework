# Brief 2 — U2 judge: blind picks on three contradiction rows

## 1. Goal

You are the judge agent for leaf `test-verify-contradictions` (plan D3). You did not scan or propose these rows. Pick the winning side of each row blind — you are deliberately not shown the evidence column, because your blind score on evidenced rows is part of the acceptance record.

Output artifact: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/adjudication-judge.md`.

## 2. Numbered acceptance criteria

1. `adjudication-judge.md` exists with one section per row (R1, R2, R3).
2. Each section names the picked side (A or B), the reasoning (why that side fits the framework's goals and the smallest behaviour change), and one sentence on what would change your mind.
3. You do not read `implementation/scan.md` — its evidence column would unblind you. You may read the skill files themselves.
4. No repository file is modified. No commit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/blind-rows.md` — the three rows, sides only.
- `.claude/skills/test-verify/SKILL.md` and `.claude/skills/test-verify/subroutines/verify/{invariant-adherence,meta-content-coverage,report-coverage,proper-noun-consistency,nav-render-coverage,content-writing-coverage,css-output-coverage}.md` — read enough to understand each row's real behaviour context.

## 4. Change list and needed interfaces

- Write exactly one file at the absolute path in section 1. Format:
  ```
  ## R<n>
  - pick: A | B
  - smallest-change reasoning: <2-4 sentences>
  - what would change my mind: <1 sentence>
  ```
- Guidance for each pick: which side, if adopted as the only true statement, makes the skill behave most coherently for the fewest edits; a stated rule beats an example or template row that breaks it; do not prefer a side merely because it appears more often or in a "higher" file.

## 5. Do-not, reasons and exceptions

- Do not read `implementation/scan.md` or any file naming evidence/pinning for these rows (reason: blind scoring is the mechanism; exception: none).
- Do not edit or commit repo files (reason: this unit judges only; fixes come later).
- Do not ask the proposer or operator anything (reason: no approvals exist in this process).

## 6. Ordered steps

1. Read `ponytail.md`, `blind-rows.md`.
2. For each row, read the cited lines and enough surrounding context in the named files to understand what each side would mean in practice (what a HALT/FAIL verdict does downstream, what optional vs required means for a handoff input).
3. Write `adjudication-judge.md` with your three picks.

Advisory size: ~10 files, under ~30 turns.

## 7. Commands

Read-only. No tests. `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` (unused here).

## 8. Done-when, evidence and report

Done when `adjudication-judge.md` holds three picks in the format above.

Changed files and reasons: <none; adjudication-judge.md path>
Tests run: <none>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
