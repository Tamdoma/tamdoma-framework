# Brief 3 (U3): Completion-judgment rule text and doc alignment

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/placeholder-binding-scope-u3`
Base commit: `09f8b8047c826a5cc98d1d02b925427b3afcc062` (AKROGON_BASE)

## 1. Goal

Plan D8: `test-audit-deliverable` is the single statement of the completion judgment — authored content left unfinished is a finding; quoted client copy such as `"Coming Soon"` or `"[Name]"` inside a quotation is not; a narrow runtime-record list (state, logs, receipts, captured evidence) is outside that content review. Update the rule text at all three sites in that skill, then update the four human docs that still describe the removed lexical gate.

## 2. Acceptance criteria

1. `.claude/skills/test-audit-deliverable/SKILL.md:235` (Phase-2 completeness bullet), `:448` (report checklist), and `subroutines/checks/universal.md:112` all state the same judgment in substance: a finding requires authored content left unfinished; quoted client copy is not a finding; framework runtime records are out of scope. The three statements must agree (same rule, adapted to each list's grammar — not identical strings).
2. `.claude/docs/validation.md:83` no longer lists "placeholder text is not present in canonical deliverables" as a hook check (deterministic verification keeps existence checks; placeholder wording is now the audit skill's judgment — say that).
3. `.claude/docs/concepts.md:7` deterministic-verification row drops "placeholder" (name what hooks still check post-skill: existence/resolution of outputs).
4. `.claude/docs/troubleshooting.md` "Validation is blocking my file" (~:33-38) no longer instructs replacing `[TODO]`/`[name]` placeholders — replace with the actual current blockers (invalid YAML frontmatter, unmatched required fields).
5. `.claude/guides/creating-skills.md:31` checklist line reflects the authored-completion judgment (agent review), not a lexical `[TODO]` scan.
6. No other file under `.claude/` gains or keeps a claim that hooks block on placeholder wording: `grep -rn "placeholder" .claude/docs/ .claude/guides/ .claude/skills/test-audit-deliverable/` after editing shows only statements consistent with the new rule.

## 3. Read-first

- `.claude/skills/test-audit-deliverable/SKILL.md` (full file; the three rule sites ~:225-250, :440-455)
- `.claude/skills/test-audit-deliverable/subroutines/checks/universal.md` (:100-120)
- `.claude/docs/validation.md`, `.claude/docs/concepts.md`, `.claude/docs/troubleshooting.md`, `.claude/guides/creating-skills.md` — the sections named above
- Brief context: `issues/open/placeholder-scope/placeholder-binding-scope/brief.md` and `design.md` (leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/placeholder-scope/placeholder-binding-scope/`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-deliverable/subroutines/checks/universal.md`
- `.claude/docs/validation.md`
- `.claude/docs/concepts.md`
- `.claude/docs/troubleshooting.md`
- `.claude/guides/creating-skills.md`

Suggested replacement for the completeness bullet (adapt to each site's grammar):
`Unfinished authored content is a finding (e.g., a published body section left as "[Client Name] provides [service]"). Quoted client copy — "Coming Soon", "[Name]" inside a quotation — is not a finding. Framework runtime records (state, logs, receipts, captured evidence) are outside this content review.`

No code interfaces; docs only.

## 5. Do-not

- Do not edit any hook code or other skills.
- Do not add the rule to scripts — instruction text only, no duplication (design: no script copy survives).
- Do not rewrite unrelated doc sections; one-line-scope edits only.
- Scope conflicts return as mismatch with evidence.

## 6. Ordered steps

1. Read the four doc sites and the three skill sites.
2. Edit the three test-audit-deliverable rule sites to the shared judgment.
3. Edit the four docs.
4. Run the greps in criterion 6 and paste output.
5. Run the section-7 command (should pass; if it fails on pre-existing issues, record exact failure).
6. Commit on the leaf branch. No test files change, so no `Test-Change:` trailer.

Advisory size: 6 files, under 24 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when

All criteria green, grep output pasted, commit SHA reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
