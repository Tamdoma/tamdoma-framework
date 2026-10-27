# U6 — docs: review + variety subroutine rewrites, repair doc deletion (plan D6)

## 1. Goal

Rewrite the two review subroutine docs and delete the repair doc + repair script + their tests, so skill text matches the P1-only, kind/state, package-hash contract. Plan decision D6.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` rewritten: the reviewer judges every `spec.page_kinds` page (not just `/`); P1-only verdict (`p1.pass|p1.fail`); `kind:'design'` documented — a template-part heading defect (a package-declared partial, e.g. the rendered heading element mismatched to its design role) routes as a design defect, NOT a content halt; findings name `page_kind`/`state`. Keep the same frontmatter and section style as the current file.
2. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` rewritten: kind/state pairs (`state` + `page_kind` iff default), same-look pair route, no profile/module/variant text.
3. `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md` deleted.
4. `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` and `.claude/skills/dev-render-satellite/test/profile-repair.test.ts` and `.claude/skills/dev-render-satellite/test/design-review-profile.test.ts` deleted.
5. `.claude/skills/test-audit-design-impeccable/SKILL.md`, `.claude/skills/test-audit-satellite-network/SKILL.md`, `.claude/skills/test-rendered-satellite-batch/SKILL.md` updated: remove `profile`/`module`/`pinned`/`repair`-script/`homepage-variety` references that describe deleted machinery; add `network-variety` naming; drop `reads.repair`/`repairs` keys from the batch frontmatter if present. Keep each file's existing structure; edit lines, don't rewrite wholesale.
6. `grep -rn 'rendered-satellite-repair\|apply-review-repair\|profile-repair\|design-review-profile' .claude/` outside your deleted paths returns only test/guard references that name deletions (e.g. spine guards asserting the files are gone) — list any leftover references in your report for A to adjudicate; do not fix other files.
7. `.claude/skills/test-rendered-satellite-batch/test/` and `.claude/skills/dev-render-satellite/test/` typecheck/tests that don't touch deleted machinery still pass — run `bun test ./.claude/skills/test-rendered-satellite-batch/test/` and report any file that fails only because it imported a deleted path (list it, don't fix).

## 3. Read-first list

- All three subroutine docs listed above
- All three SKILL.md files
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: the two subroutine docs, `rendered-satellite-repair.md`, `apply-review-repair.ts`, `profile-repair.test.ts`, `design-review-profile.test.ts`, and the three SKILL.md files.
- Consumes: nothing.
- Lands first (W2): U1–U3. Parallel with U4/U5 (disjoint paths).

## 5. Do-not, reasons and exceptions

- Do not edit scripts, records, capture, tests outside the named deletions, or fixtures.
- Do not rename `rendered-satellite-review`/`rendered-satellite-variety` subroutine filenames — content changes only.
- Do not delete `homepage-chain` docs or `recorded-satellite-review.md` beyond what's listed — `satellite-chain.ts` doesn't exist; grep for stale names inside the docs you own and fix them there only.
- Leftover references in files you don't own go in the report, not your diff.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read both subroutine docs; rewrite content per criteria 1–2.
2. Delete the four files.
3. Grep for stale names in the three SKILL.md files; edit those lines.
4. Run the batch test dir; note failures caused by deleted imports.
5. Commit.

Advisory size: ~8 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/test-rendered-satellite-batch/test/`

## 8. Done-when, evidence and report

Docs rewritten, four files deleted, SKILL.md files updated; report lists leftover references A must handle.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
