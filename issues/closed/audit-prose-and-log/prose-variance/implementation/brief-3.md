# Brief-3: prose variance doc (Unit 3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/prose-variance-u3` (detached at lane HEAD). Edit only inside that worktree.

## 1. Goal

Document prose-block variance versus whole-text bans in the check subroutine. Binds plan checklist steps 3-4 and the docs-affected list. No prerequisite; independent of Units 1 and 2.

## 2. Numbered acceptance criteria

- U3.1: `subroutines/validation/check-llm-tic.md` Steps 2-3 state that variance counts terminated sentences from prose-block segments (`p`, `li`, headings, table cells, `blockquote`, `figcaption`, `dt`/`dd`, `button`, anchors inside `nav`/`header`/`footer`) while banned-word frequency still uses the whole visible text.
- U3.2: threshold numbers are unchanged everywhere; a grep over `SKILL.md`, `kit/quickref.md`, and the subroutine doc shows every variance claim and confirms no other file needs an edit, with the grep output pasted as evidence.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` (full file, 45 lines)
- `.claude/skills/test-audit-satellite-network/SKILL.md` catalog row for `validation/check-llm-tic`
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` threshold table
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` only.
- Must land first: none.
- Shared test resource: none.
- No code interface; keep frontmatter, inputs, outputs, and halt conditions byte-identical unless a variance claim lives in them.

## 5. Do-not, reasons and exceptions

- Do not touch code, fixtures, or tests: Units 1 and 2 own them. Exception: a revised brief from B.
- Do not change threshold numbers or add new behavior claims beyond plan D1-D5: C2 freezes the numbers. Exception: none.
- Do not reword unrelated sections: minimal diff keeps review honest. Exception: a stale variance claim found by the U3.2 grep, fixed in place and reported.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: code/fixture ownership, number freeze (C2), minimal diff.

## 6. Ordered steps

1. Grep the three doc paths for `variance|sentence|banned` and record every claim (U3.2). (Advisory size: 1 file, under 5 turns.)
2. Rewrite Steps 2-3 of the subroutine doc per U3.1 (U3.1).
3. Run the section 7 command.
4. `git add` only the subroutine doc and commit with message `prose-variance u3: llm-tic subroutine wording`.

## 7. Commands

Run with the lane base (B's supplied value, already resolved):

```bash
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first if `node_modules` is absent. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when U3.1-U3.2 hold, the section 7 command exits 0, and one commit holds only the subroutine doc. Paste the grep output and the command result in the return. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
