# Sub-brief 2 — writer-facing rule bullet in quickref.md

## 1. Goal

Plan decision D10: add one bullet to the `## Writing brief` section of `.claude/skills/write-satellite-content/kit/quickref.md` telling writers how the category total may appear. You own exactly that one file.

## 2. Acceptance criteria

1. `## Writing brief` gains exactly one new bullet stating all three clauses: the ranking's category total may always appear inside the quoted label or criterion text; anywhere else only as `of N` or `of the N`; and in a sentence that names a provider whose own dossier figure equals N (or under a heading naming such a provider), that number needs the provider's source named in the sentence like any provider figure.
2. No other line in quickref.md changes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/kit/quickref.md` — `## Writing brief` section and its existing bullet style (terse, imperative).
- Leaf design.md decision 4 (copied into §1); no other file needed.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- File: `.claude/skills/write-satellite-content/kit/quickref.md`.
- Add one bullet under `## Writing brief`, matching the section's existing bullet punctuation and voice. Suggested wording (adjust only to match file style): `The category total may always appear inside the quoted label or criterion; anywhere else print it only as "of N"/"of the N", and in a sentence or under a heading naming a provider whose own figure equals N, that number needs the provider's source named like any provider figure.`

Chunks that must land first: none. Owned paths: `kit/quickref.md` only. Shared resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit any other section, file, test or script — doc-only unit.
- Do not paraphrase away a clause — all three clauses are the brief's decision-4 requirement; dropping one is a mismatch.
- Reason: the bullet is the leaf's only writer-facing deliverable; the exception is a revised brief from A.

## 6. Ordered steps

1. Read `## Writing brief` in quickref.md.
2. Add the bullet.
3. Run §7 and commit only `kit/quickref.md` on a detached HEAD, `docs(write-satellite-content):` subject, commit id in the report.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```
akrogon run-check --name u2-quickref -- grep -n "of N" .claude/skills/write-satellite-content/kit/quickref.md
```

Green = the grep prints the new bullet line.

## 8. Done-when, evidence and report

§2 holds and §7 prints the bullet. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
