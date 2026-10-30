# Sub-brief 2 — U2: floor code named in repair and verify instructions

## 1. Goal

Implement plan decisions D6–D7 of `plan.md` (leaf `archetype-copy-rules`): `subroutines/targeted/repair-paragraphs.md` gains one resolving line for `cross_site_heading_repeat`, and `subroutines/phases/verify.md` step 2 names the new code in the sentence describing what the mechanical floor emits.

## 2. Acceptance criteria

1. `repair-paragraphs.md` names `cross_site_heading_repeat` in a resolving instruction: rewrite the named heading in the site's own voice so it no longer matches the listed sites; a ranked-list section heading keeps its required "ranked list" ending.
2. `verify.md` step 2's sentence "The mechanical floor already emits its verbatim repeats as `cross_site_sentence_repeat` findings; ..." also names `cross_site_heading_repeat` (e.g., "… as `cross_site_sentence_repeat` and `cross_site_heading_repeat` findings;"). Every other verify.md text — the restated rule, exempt bullets — stays byte-identical.
3. The already-committed test passes: `the floor description and the paragraphs repair resolve cross_site_heading_repeat` in `cross-site-copy-rule.test.ts` goes green; the whole file stays green.

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — `## Item resolutions`, the `cross_site_sentence_repeat`/`cross_site_copy_review` bullet to extend
- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/subroutines/phases/verify.md` — step 2 `### 2. Judge` floor sentence
- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — the asserting test
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/archetype-templates/archetype-copy-rules/plan.md`

## 4. Change list and needed interfaces

Owns: `subroutines/targeted/repair-paragraphs.md` and `subroutines/phases/verify.md`. No prerequisites; disjoint paths vs U1/U3.

- repair-paragraphs.md: one line. Suggested: extend the existing `- \`cross_site_sentence_repeat: <detail>\`, \`cross_site_copy_review: <detail>\` —` bullet to include the new code, or add a sibling bullet: `- \`cross_site_heading_repeat: <detail>\` — rewrite the named heading in the site's own voice so it no longer matches the sites the item lists; a ranked-list section heading keeps its required "ranked list" ending.` Either satisfies the test (`contains 'cross_site_heading_repeat'` and `'ranked list'`); pick the form that reads cleanest as instruction.
- verify.md: edit only the one sentence so it names both codes.

## 5. Do-not, reasons and exceptions

- Do NOT edit tests; a red planned test after your correct edit is a mismatch returned to A.
- Do NOT alter the restated cross-site rule or exempt bullets in verify.md — the design locks them unchanged (round-1 2a withdrawn); exception: none.
- Do NOT touch `cross-site-copy-rule.md` — same lock.
- Do NOT add explanation beyond the required edits — minimal diff; exception: none.
- Mismatch rule stands: conflicts return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit both files (criteria 1–2). Advisory: 2 files, ~6 turns.
2. Run the section-7 command; the target test plus the file's other tests green (criterion 3).

## 7. Commands

```
akrogon run-check --name 'u2-floor-docs' -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts
```

Dependencies already installed; if a package error appears first run `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

`cross-site-copy-rule.test.ts` fully green; commit only the two instruction files with message `feat(archetype-copy-rules): name cross_site_heading_repeat in verify and repair instructions`; return the commit ID, pasted `check` line and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
