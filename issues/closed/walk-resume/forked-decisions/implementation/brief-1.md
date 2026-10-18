# Worker brief 1: forked-tools scan

Worktree: `/home/ivan/.akrogon/worktrees/framework/forked-decisions-u1`

## 1. Goal

Add the `forked_tools` blocking finding kind to `.claude/hooks/scripts/scan-skill-shape.ts` (plan D1): a skill whose frontmatter `context` is `fork` must not list `AskUserQuestion` in `tools` or `allowed-tools`. The planned tests already committed on this branch go green.

## 2. Acceptance criteria

1. A `context: fork` SKILL.md with `AskUserQuestion` in `tools` (comma-separated string or YAML array) produces one `forked_tools` violation and exit 1.
2. Same for `allowed-tools` (YAML inline array or block list).
3. An inline skill (any `context` other than `fork`, or no `context`) listing `AskUserQuestion` produces no `forked_tools` finding.
4. A `context: fork` skill without `AskUserQuestion` produces none.
5. `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — the five planted `forked-decisions:` cases go green; the live-tree case stays red until sibling unit 2 removes `AskUserQuestion` from the two real skills (expected red now; do not "fix" it and do not edit the test).
6. `bun .claude/hooks/scripts/scan-skill-shape.ts` still exits 0 on this worktree (the two real skills still list `AskUserQuestion` here — that means the live scan will report the two new `forked_tools` violations and exit 1; that is expected and correct, record it).

## 3. Read-first

- `.claude/hooks/scripts/scan-skill-shape.ts` — whole file; pattern to copy is `checkRoutesFieldVisibility` (frontmatter-derived finding) plus `FINDING_CLASSIFICATION`.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — the committed `forked-decisions:` tests at the bottom are your spec.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- The two real offenders for verification only: `.claude/skills/dev-cf-workers-setup/SKILL.md` and `.claude/skills/dev-cf-domain-purchase/SKILL.md` (`tools` string + `allowed-tools` array forms both appear there — cover both shapes).

## 4. Change list and needed interfaces

Owns (no other unit touches these):
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/tests/scan-skill-shape.test.ts` (should need no edit; only if a defect in the committed tests blocks you, return a mismatch instead)

Changes in `scan-skill-shape.ts`:
- Add `'forked_tools'` to `FindingKind` and `FINDING_CLASSIFICATION` as `'blocking'`.
- New `checkForkedTools(skill: Skill, root: string): Finding[]`: `extractFrontmatter(skill.content)`; skip on parse error or `context !== 'fork'`; parse `tools` and `allowed-tools` values — each may be a string (`'Read, Write, AskUserQuestion'`) or a YAML array (`['Read', 'AskUserQuestion']` or block form, both land as a string array from js-yaml); if `AskUserQuestion` appears in either list emit one finding: `Context-fork skill lists AskUserQuestion` (exact message your choice; include which field listed it).
- Call it in `scanRepo`'s per-skill findings list alongside the other checks.
- ShapeChecks/report shape: `forked_tools` is not added to `ShapeChecks`; it is a plain finding like `plural_residue`.

## 5. Do-not

- Do not edit any test file — planned tests are red-first spec; a wrong or red expectation is a mismatch returned to A. Exception: none.
- Do not touch the two SKILL.mds (sibling unit 2 owns them); exception: none.
- No prose/word scanning, no new scanner file, no doc updates; exception: none.
- Reason: scope split is per the plan; returning a mismatch names the conflicting requirement, the evidence, and the smallest brief correction.

## 6. Ordered steps

1. Read the scanner and the committed tests (criterion 5 lists them).
2. Add `forked_tools` to `FindingKind` union and `FINDING_CLASSIFICATION` (blocking).
3. Write `checkForkedTools`; wire into `scanRepo` findings.
4. Run `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`; confirm the five planted cases pass and the live-tree case reports the two real violations (still red overall — expected).
5. Run `bun .claude/hooks/scripts/scan-skill-shape.ts` on the worktree; confirm exactly two `forked_tools` violations (one per real skill) and exit 1.
6. Commit only `.claude/hooks/scripts/scan-skill-shape.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` (record exact exit and the pass/fail counts; the live-tree case failing is expected and is the only allowed red)
- `bun .claude/hooks/scripts/scan-skill-shape.ts` (expect exit 1 with exactly the two real `forked_tools` violations)

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

`forked_tools` exists as a blocking finding; planted tests green; live scan reports exactly the two real skills as violations. Commit your change on the worktree HEAD and report the commit id.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
