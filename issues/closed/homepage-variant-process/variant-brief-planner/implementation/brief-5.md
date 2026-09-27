# Brief 5: one_of one-liners + blueprint counts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Flip the 6 remaining manifests to `at_most_one` and pin the 3 website blueprints to 3 variants + `client_direction` (plan D9; brief C17 manifest part, C18). Trivial one-liners: no test needed, grep proof only.

## 2. Numbered acceptance criteria

1. Mode line is `- mode: at_most_one` in `page-assembler.md:31`, `variant-builder.md:60`, `page-builder.md:60`, `whole-skill-page-mockups.md:45`, `whole-skill-mockup-refine.md:39`, `page-planner.md:22`; `git diff` shows exactly one changed line per file.
2. Each blueprint Mockups phase says 3 variants: diagram `Creates 3 homepage variant mockups for client choice`, purpose `Generate 3 diverse homepage variant mockups for client choice`, output `variant-01-[style].html` through `variant-03-[style].html`, input list gains a `client_direction` line; no `7-10` or `variant-07` on owned lines.
3. Blueprint touch points only: local-business ~335,743,745-748,752; national-brand ~329,754,756-759,765; ecommerce ~328,737,739-742,746. Phase triple and rest of Phase 4b/4e untouched.

## 3. Read-first list

- The 6 subroutine frontmatter blocks + the 3 blueprint Mockups sections (all small; the diff itself is the pattern)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- 6 files under `.claude/skills/design-create-mockup/subroutines/`: change only the mode line (`exactly_one`→`at_most_one`). Leave `description` lines byte-identical even though they say "exactly one" (design scopes one line; bodies belong to siblings).
- 3 files under `.claude/workspaces/website/blueprints/`: diagram count, purpose, input list + `- Client direction (\`client_direction\`, hard requirements plus softer guidance; "explore freely" is valid)`, output range. Match each blueprint's existing input-list wording for its own lines.
- Literal: `at_most_one`.

## 5. Do-not, reasons and exceptions

- Do not touch any second line in the 6 subroutine files: sibling-owned bodies. Exception: a revised brief from B.
- Do not touch blueprint phase triples or surrounding phases: sibling-owned. Exception: none.
- Do not touch `whole-skill-homepage-variants.md`: deleted by a sibling leaf. Exception: none.
- Do not widen scope on mismatch: return a mismatch with evidence to B. Exception: a revised brief from B.
- Reasons restated: sibling scope in all three cases; exceptions restated: B's revised brief for the first, none otherwise.

## 6. Ordered steps

1. Flip the 6 mode lines. (Files: 6 subroutines; criterion 1.)
2. Edit the 3 blueprint Mockups sections. (Files: 3 blueprints; criteria 2-3.)
3. `git diff --stat` + per-file one-line proof; grep `7-10|variant-07` on owned blueprint lines returns nothing; run section 7 command; paste all. (Criteria 1-3.)

Advisory size: about 9 tiny files, under 8 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted diff/grep/section-7 evidence. No end-to-end artifact. Note the stale "exactly one" description lines as a known limitation (accepted per design scope).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
