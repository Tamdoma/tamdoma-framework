# Brief 6 — blind judge picks on true rows

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Judge every `true` row in `<LEAF>/implementation/scan.md` blind: pick the side that is the smallest change fitting the operator's goal (a single consistent instruction set; no evidence consulted). Your blind picks are scored against the evidence pass afterward — do not seek evidence (plan D4-D5; leaf `write-content-contradictions`).

## 2. Numbered acceptance criteria

1. `<LEAF>/implementation/judge-picks.md` exists with one line per `true` row: `R<n>: pick <A|B>, reason <one line>, contract_over_example: <what the judge weighed>`.
2. Contract-over-example recorded: where one side is a stated rule and the other an example/template row breaking it, note that weighing; file rank alone never decides.
3. Blind: you never open `implementation/evidence.md`, `implementation/evidence-*.md`, `.claude/hooks/`, `.claude/skills/_shared/scripts/`, or any test file. Your only inputs: `scan.md`, the quoted file lines it cites (you may re-read the quoted file+line inside `.claude/skills/write-content/` to see context around it), and the design goals.
4. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md` (operator goals: every true contradiction fixed, smallest behavior change, no operator approval), `<LEAF>/implementation/scan.md`
- Re-read only `.claude/skills/write-content/**` files at cited lines for context.

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/judge-picks.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Prerequisite: scan.md. Concurrent with evidence worker — never open its output.

## 5. Do-not, reasons and exceptions

- Do not open evidence/test/code surfaces (listed in 2.3) — blindness is the calibration. Exception: `.claude/skills/write-content/**` prose at cited lines for context.
- Do not edit or commit worktree files. Exception: none.
- Do not skip a `true` row; every one gets a pick. Rows marked `excluded-surface`/`outside-skill-side` still get a pick (used for the sibling's record). Exception: none.
- Restated: blind pick + reason on every true row, nothing else.

## 6. Ordered steps

1. Read scan.md true rows. For each, re-read the cited lines for context.
2. Pick the side that is the smallest behavior change toward one consistent instruction set; record `contract_over_example` reasoning.
3. Write judge-picks.md. Under 40 turns.

## 7. Commands

No code changes: `test_changed` does not apply. Read tools only.

## 8. Done-when, evidence and report

judge-picks.md covers every `true` row. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
