# Brief 1: scan design-create-design-system for contradiction rows

## 1. Goal

Produce the complete candidate list for leaf `design-system-contradictions`: every contradiction, stale fact and wrong fact inside `.claude/skills/design-create-design-system/` (plan D1–D3). Output is a scan artifact, not code changes.

## 2. Numbered acceptance criteria

1. Every markdown and kit-text file under `.claude/skills/design-create-design-system/` is read end to end: `SKILL.md`, `subroutines/**/*.md`, `kit/*.md` and `kit/*.yaml`, `libraries/*.md`, `verification-gates.json`. `scripts/` and `test/` are read as evidence surfaces too.
2. `implementation/scan.md` (at the absolute leaf path given in section 6) holds two sections: `## Candidates` — one numbered entry per candidate quoting both sides verbatim with `file:line` and nothing else; `## Proposals` — one line per candidate with proposed class (true / look-alike / unsure / cross-boundary seed), proposed winning side, and evidence cite.
3. The five seed candidates below appear in the artifact (re-classed by your own reading, not by trusting the seed):
   - `subroutines/tokens/color-system.md` "Info (blue family)" vs `libraries/tailwind-colors.md` "Info | cyan-600"
   - `kit/pattern-brief-template.yaml` fonts "MUST be Google Font" vs `SKILL.md` "no preferred provider" claim (~line 261)
   - `kit/quickref.md` large-text "18px" vs `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (~line 217) 24px — one side outside the skill, mark cross-boundary seed
   - `SKILL.md` (~line 319) `per-site-design-system` route vs `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (~line 91) absent-token list — check `verification-gates.json` for a gate under that phase before classing
   - `libraries/tailwind-colors.md` (~line 178) `#0d9488` labeled 4.5:1 — compute with `contrastRatio`/`relativeLuminance` from `contrast-core.ts` (lines 186-210) and record inputs
4. Cross-boundary candidates (a side outside `.claude/skills/design-create-design-system/`) are recorded with class `cross-boundary seed`; the wcag-contrast.md contrast tables are scanned but any row whose fix would edit them is classed cross-boundary seed naming sibling leaf `stale-and-math-facts`.
5. `Candidates` section contains no verdicts — only quotes and locations (blind-judge layout).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/plan.md` (this leaf's plan; your copy lives at the leaf path, read it there)
- Every file under `.claude/skills/design-create-design-system/` in your worktree
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` lines 180-220 (WCAG math)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines 80-100 (absent-token list)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

You change no repo file. You write one artifact file. `contrastRatio({red,green,blue,alpha}, ...)` in `contrast-core.ts` is the formula source for math rows; run it with `bun -e` importing the module, or reproduce `relativeLuminance`+`contrastRatio` inline — record which, plus exact inputs.

Owned paths: none in the repo; artifact `scan.md` only. Shared test resource: none. Prerequisite: none (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit any file under `.claude/` or `git commit` — the fixer is a different agent (non-rewriter rule); exception: none.
- Do not mark a row `true` without naming the evidence in Proposals — unfixed-by-evidence rows go through a judge later; exception: none.
- Do not propose fixing the wcag-contrast.md contrast tables or the skill `description:` value — excluded from this leaf's fixes; exception: none.
- Do not write the artifact inside your worktree under `issues/` — artifacts live at the absolute leaf path only; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief.

## 6. Ordered steps

1. Read the plan and every skill file (criteria 1, 2).
2. Check the five seeds against live code (criterion 3).
3. Sweep for additional contradictions (same term, different value/rule in two places), stale facts (dated claims that aged), wrong facts (computable claims; run the math).
4. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/scan.md` with the two sections.

Advisory size: ~10 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — you change no code, so run it once at the end to confirm a clean worktree; a red here is not yours, report it.

## 8. Done-when, evidence and report

Done when `scan.md` exists with both sections covering every file and seed. Report back the file path, candidate counts by proposed class, and the seed re-class results. Fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
