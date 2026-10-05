# Brief 5: blind judge picks on rows.md

## 1. Goal

Pick a winning side for every candidate row in `rows.md` (52 rows, R01..R52), blind to any evidence verdict. Plan decision D5. You are the judge — a separate agent from the scanners; a parallel verifier is classifying the same rows independently, and your blind picks on evidenced rows will be scored against evidence.

## 2. Numbered acceptance criteria

1. Every R01..R52 row gets a pick (`A`, `B`, `neither — replace with <what>`, or `no-conflict`) written to `.temp/technical-seo-audit-contradictions/judge.md`, in row order.
2. Each pick records one or two sentences of reasoning: the smallest change that fits the operator's goals (the operator's stated goal: the skill should state internally consistent, externally accurate facts; smallest behavior change wins ties in spirit).
3. Record the contract-over-example consideration where relevant: a stated rule beats an example or template row that breaks it — say when this consideration applied.
4. You must not look for, open, or read any file named `verdicts.md` or the wave-4 worker output; your picks must be blind. Read only `rows.md` and the cited skill files.
5. No skill file is edited; no commit. Only `judge.md` is written.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u5`
- `.temp/technical-seo-audit-contradictions/rows.md` (the merged scan — already copied in)
- `.claude/skills/test-audit-technical-seo/` files as needed to read each quoted side in context
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/judge.md` (gitignored; nothing committed).

Pick entry format:

```
R<NN> | pick: A|B|neither|no-conflict | contract-over-example: yes|no
reason: <1-2 sentences>
replacement (if neither): <the wording side>
```

Judging guidance:
- `no-conflict` = you believe the row is a look-alike or unsure that needs no change (say why in reason).
- Flags in rows.md (`excluded-line`, `byte-stable`, `external-side`) are scope metadata, not evidence — for `excluded-line` and `byte-stable` rows write `pick: no-conflict` with reason `out of leaf scope`; for `external-side` still pick if you can.
- Read enough surrounding context to judge intent, not just the two quoted lines — but do not run web fetches; you judge text, the verifier owns sources.
- When both sides look wrong, pick `neither` and state the replacement proposition (one line).

## 5. Do-not, reasons and exceptions

- Do not read `verdicts.md`, `decisions.md`, or any other wave output. Reason: your score must be blind. Exception: none.
- Do not edit skill files. Reason: fixes are a later wave. Exception: none.
- Do not abstain wholesale; `no-conflict` needs a reason like any pick. Reason: undecided rows stall the leaf.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: blind picks only, no edits, no abstention without a reason, no scope change without a revised brief.

## 6. Ordered steps

1. Read `rows.md` fully; list all 52 ids.
2. For each row open both cited lines in context in your worktree; decide pick + reason (+ contract-over-example note).
3. Write `judge.md` in row order (AC1-3).
4. Verify: every R01..R52 id appears exactly once.

Advisory size: 52 rows, under 100 turns.

## 7. Commands

Artifact check:

```bash
test -s .temp/technical-seo-audit-contradictions/judge.md && grep -cE "^R[0-9]{2} \|" .temp/technical-seo-audit-contradictions/judge.md
# must print 52
```

## 8. Done-when, evidence and report

Done when judge.md holds one pick per row and the count check prints 52. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
