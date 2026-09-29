# Brief-4: allowlist doc line (U4)

## 1. Goal

Implement plan D9: the `write-satellite-content` SKILL.md allowlist sentence names page-subject entities as a source. No prerequisites; independent of U1-U3.

## 2. Numbered acceptance criteria

1. The sentence at `.claude/skills/write-satellite-content/SKILL.md` (~line 110, starting "For page kinds that can name people or providers") lists the page's subject entities (proper nouns from its sitemap title and its sitemap `city`/`geo_scope`) alongside the existing sources (dossier geography, `supplied_facts.author_name`, persona credentials/affiliations).
2. The same build-source parenthetical at `subroutines/targeted/page-kind-about.md:18` ("(built from dossier geography, `supplied_facts.author_name`, and persona credentials/affiliations)") gains the subject-entities source too, and a grep for `allowlist`/`proper_noun` across the skill's SKILL.md, kit, and subroutines shows no further stale build-source claim.

Revision note (B, 2026-09-29): criterion 2's second claim was confirmed by the first pass's mismatch return; landing order within the leaf does not matter since all units merge together, so commit both doc lines now.

## 3. Read-first list

- `.claude/skills/write-satellite-content/SKILL.md` ~line 110 (the exact sentence; minimal edit).
- Plan D9 + AC6 for the wording contract (no paid API, prep-side fix).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/SKILL.md` (one sentence only) and `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (the line-18 parenthetical only).
- No prerequisites, no consumed output, no shared resource. Suggested wording keeps the existing sentence and appends ", plus the page's own subject entities (proper nouns from its sitemap title and its sitemap `city`/`geo_scope`)" — keep it to one sentence.

## 5. Do-not, reasons and exceptions

- Do not edit scripts, tests, schema, or any other doc: scripts/tests belong to U1-U3, schema is frozen, and the plan names only these two source claims (SKILL.md sentence + about.md parenthetical). Exception: a revised brief from B.
- Do not rewrite surrounding paragraphs or restyle the file. Exception: none.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: one sentence only, no drive-by edits; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Edit the SKILL.md sentence and the about.md:18 parenthetical (criteria 1-2).
2. Grep `allowlist|proper_noun` across `.claude/skills/write-satellite-content/SKILL.md`, `kit/`, and `subroutines/`; confirm no further build-source claim is stale (criterion 2, lesson 2026-09-26 doc-gate-misses-second-changed-claim).
3. Commit only the two owned files.

Advisory size: 1 file, under 4 turns.

## 7. Commands

```bash
bun install
grep -rn 'allowlist\|proper_noun' ./.claude/skills/write-satellite-content/SKILL.md ./.claude/skills/write-satellite-content/kit/ ./.claude/skills/write-satellite-content/subroutines/
AKROGON_BASE=3a6ad12d27c887883cfc897e72d455c634289018 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-2 hold with pasted grep output and the commit ID of the one-file commit. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

(Rerun brief: the prior pass's prepared sentence and grep evidence are in `u4-mismatch-report.md` at the worktree root; the worktree is retained.)
