# Unit 5 — Skill docs (last-step runner line)

## 1. Goal

Each of the seven skills carrying `verification-gates.json` gains one line telling the worker to run the gate runner as its last step. Plan decision D11. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md`.

## 2. Numbered acceptance criteria

1. The seven SKILL.md files each contain one line instructing the worker: as the skill's last step run `bun .claude/hooks/scripts/run-verification-gates.ts --handoff <the dispatch handoff path>`, repeating until the command reports the complete gate set.
2. The line lands where a worker performing the skill actually reads it (end of the SKILL.md procedure/body), not buried in frontmatter or an appendix.
3. No other file changed; no other wording touched.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — D11 and Docs section.
- The seven files (below) — open each to find the procedure's tail.
- `.claude/hooks/scripts/run-verification-gates.ts` — confirm the `--handoff` form name matches what unit 2 landed (your HEAD includes it).
- `ponytail.md` in the skill folder.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/arch-create-analytics-config/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-satellite-homepage/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-emdash/SKILL.md`
- `.claude/skills/dev-create-pitch/SKILL.md`
- `.claude/skills/write-satellite-content/SKILL.md`

One added line each, e.g.: `Last step, run gates: \`bun .claude/hooks/scripts/run-verification-gates.ts --handoff <the dispatch handoff path>\`; repeat until it reports the complete set.` Follow each file's own instruction style.

## 5. Do-not, reasons and exceptions

- Do NOT touch any code or test file.
- Do NOT rewrite procedure text — one added line per file.
- Restated: seven files, one line each; anything more returns as a mismatch.

## 6. Ordered steps

1. Open each SKILL.md, find the procedure tail.
2. Add the line.
3. `git diff` — confirm 7 files, one added line each.

Advisory size: 7 files, under 20 turns.

## 7. Commands

- `git diff` — your own review.
- No test command (docs only).

## 8. Done-when, evidence and report

Criteria 1–3 hold; commit `docs(skills): last-step gate-runner instruction` on your worktree. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
