# Brief U2: cheaper-proof rule doc (plan U2, criterion 4)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-pile-rules-u2
Leaf plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-pile-rules/plan.md

## 1. Goal

Plan D5. The repo's grounding docs state the cheaper-proof rule for moving a check out of a slower test, linked from the configured grounding index.

## 2. Numbered acceptance criteria

- AC1: New `.claude/guides/testing.md` states both clauses: (a) a check moved out of a slower test names the cheaper test that now proves it and shows that test failing on a planted defect; (b) a leaf that raises a heavy suite's time pastes the sorted `Done in` lines of its run into its plan.
- AC2: The Guides line of `docs/reference-index.md` links the new file. No other index line changes.

## 3. Read-first list

- The leaf plan (U2 plus verification row C4).
- `docs/reference-index.md` (Guides line only, plus one line of surrounding format).
- `.claude/guides/creating-skills.md` (first 40 lines: copy guide tone and heading shape).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `.claude/guides/testing.md` (new) and `docs/reference-index.md` (Guides line only). Chunks landing first: none. Shared test resource: none.

Binding facts: the current Guides line is `- Guides: [creating-skills.md](../.claude/guides/creating-skills.md), [creating-agents.md](../.claude/guides/creating-agents.md).` Append `, [testing.md](../.claude/guides/testing.md)` in the same style. Keep the new guide short: one rule section with the two clauses, each one or two sentences. `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e`.

## 5. Do-not, reasons and exceptions

- Do not touch any other `docs/reference-index.md` line: the index is shared across leaves. Exception: none.
- Do not invent extra rules or examples beyond the two clauses: the brief fixes the rule text. Exception: one sentence of plain context per clause at most.
- Do not touch code or tests: this unit is docs only. Exception: none.
- Do not change scope on conflict: return a mismatch naming the conflicting requirement, the actual file content, and the smallest brief correction. Exception: a revised brief from A authorizing that change.
- Restated: two clauses only, Guides line only, docs only, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the section 3 files (AC1, AC2).
2. Write `.claude/guides/testing.md` (AC1).
3. Edit the Guides line (AC2).
4. Verify with `grep -n 'cheaper\|Done in' .claude/guides/testing.md docs/reference-index.md`, run the section 7 commands, commit (AC1, AC2).

Advisory size: 2 files, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root, in order:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
grep -n 'cheaper\|Done in' .claude/guides/testing.md docs/reference-index.md
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1 and AC2 hold with pasted grep output, the section 7 commands pass, and the chunk is committed. No `Test-Change` trailer: no existing test file changes. Name limitations and unverified criteria explicitly.

End the return with these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
