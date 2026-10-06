# Sub-brief 4: apply the 14 confirmed fixes, one commit per row

## 1. Goal

Apply every `true` row in `implementation/row-decisions.md` to `.claude/skills/arch-create-ia/` in your worktree (plan U4, decisions D6, D7, D9, D11). One commit per row, using the commit subject the decision file names. Afterwards the skill states only the chosen side at every in-scope occurrence.

## 2. Acceptance criteria

1. Exactly 14 commits on top of base `e612d10ee`, one per true row (C1, C2, C3, C4, C5, C6, C8, S1, S2, F5, F6, F7, F13, F15, F16 — 15 rows listed but F16's template emoji changes ride in C3's commit per the decision file, so the count is 15 commits total including it; recount: C1,C2,C3,C4,C5,C6,C8,S1,S2,F5,F6,F7,F13,F15,F16 = 15 commits, one per row).
2. Each commit's subject is the exact line the decision file names (e.g. `k4-policy: C1 policy pages TYPE SECONDARY`, `fix(arch-create-ia): S1 rel next prev retired`).
3. Each commit touches only `.claude/skills/arch-create-ia/` files and changes every in-scope occurrence listed for that row — no other occurrences, no other rows.
4. After all commits: grep of each losing side's text inside the skill returns zero hits for in-scope lines (e.g. no `2,000 – 4,000`, no "duplicate content penalty", no "Invoke during Step 1" for business-type, no FUNCTIONAL shipping/returns rows).
5. Never edited: SKILL.md `description:` value, `kit/contracts.md` "pageType Values" block, the pageType column of the five `kit/architecture-template-*.md` files (those cells stay as they are — a SECONDARY pageType under a CUSTOM TYPE is intentional, other leaf), anything outside the skill directory.
6. No test or fixture file is touched. `ponytail.md` does not exist — skip that read-first line.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/implementation/row-decisions.md` — the binding fix spec; follow its "Per-true-row fix spec" section exactly.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/plan.md` — D6, D7, D11.

## 4. Change list and interfaces

Owns: `.claude/skills/arch-create-ia/**` markdown (minus D7 lines). Commits in your worktree only; A cherry-picks. Prerequisite: U3 output exists. Shared resource: none.

## 5. Do-not

- Do not combine rows into one commit or split one row across commits — the audit trail is one commit per row.
- Do not "fix" template pageType cells or the contracts pageType Values block (L2's leaf, D7).
- Do not touch look-alike/unsure/seed rows or reword anything a row does not name.
- Do not add tests, comments, or refactors — prose/template replacement only.
- Mismatch (spec doesn't match the file) → return it with evidence; exception: revised brief from A.

Reasons restated: per-row commits are the locked audit shape; excluded lines belong to another leaf; unscoped edits void the diff-only-what-the-row-names rule.

## 6. Ordered steps

1. `cd` to your worktree; `bun install` if `node_modules` absent.
2. For each row in decision order: read the listed lines, apply the named replacement to every listed occurrence, `git add` only the skill files, commit with the row's subject.
3. After all commits, run the losing-side greps (AC 4) and paste results.
4. Run the section-7 command and paste results.

Advisory: ~20 file edits across ~10 files, 15 commits; under 60 turns.

## 7. Commands

`cd <worktree> && AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify` — run once after the last commit; report failures.

## 8. Done-when, evidence, report

Done when all 15 commits exist (`git log --oneline e612d10ee..HEAD` pasted), losing-side greps are empty, and checks pass. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
