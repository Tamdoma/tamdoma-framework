# Brief U1: motion-reference.md first-viewport guidance

Worktree: /home/ivan/.akrogon/worktrees/framework/hero-first-paint-u1
Leaf: hero-first-paint (framework repo)

## 1. Goal

Plan decision D7: `.claude/skills/design-create-mockup/libraries/motion-reference.md`
stops teaching a hidden start for first-viewport content in its "Staggered
reveals" and "Masked line reveal" sections, and states that hero and
first-viewport content uses transform-only motion with opacity held at 1.

## 2. Acceptance criteria

1. The "Staggered reveals" section contains no `opacity: 0` (checked literally)
   and contains `first-viewport` (case-insensitive), the word `transform-only`,
   and `opacity 1`.
2. The "Masked line reveal" section satisfies the same three checks.
3. No other section is edited; the hidden-start examples may stay only if the
   section frames them as below-fold content — but the simplest compliant edit
   removes the hidden start from the example code, per the locked design
   ("point hero motion at transform-only entrances with opacity held at 1").
   Normative wording belongs in `performance-checklist.md`, not here.

## 3. Read-first list

- `.claude/skills/design-create-mockup/libraries/motion-reference.md` lines
  ~80-140 (the two sections)
- `.claude/skills/design-create-mockup/test/motion-reference.test.mjs` (the
  failing planned test you make green — read it, do not edit it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `.claude/skills/design-create-mockup/libraries/motion-reference.md`: edit
  only the two named sections. The planned test parses each `###` section body
  up to the next heading; keep `opacity: 0` out of both bodies and add one
  short guidance line each covering: hero and first-viewport content uses
  transform-only motion with opacity 1.

## 5. Do-not, reasons and exceptions

- Do not edit `performance-checklist.md`, `design-create-components`, or any
  other section/file — locked scope.
- Do not edit the test file — a worker writes and edits no test; a planned
  test that is wrong returns a mismatch, never a test fix.
- Do not add hidden-start text elsewhere — the criterion is about these two
  sections.
- Return a mismatch with evidence instead of changing scope; the exception is
  a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the test file, then the two sections.
2. Edit "Staggered reveals": drop the `opacity: 0` hidden start from the
   example; add the first-viewport guidance line.
3. Edit "Masked line reveal" the same way.
4. Run the command in section 7 until green.
5. Commit on the detached worktree HEAD.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test (run with akrogon run-check, cite the `check <label>: <exit>
<path>` line it prints to stderr):

    akrogon run-check --name motion-reference -- bun test ./.claude/skills/design-create-mockup/test/motion-reference.test.mjs

## 8. Done-when, evidence and report

Test passes; commit exists on the worktree's detached HEAD; return the commit
ID with this report filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
