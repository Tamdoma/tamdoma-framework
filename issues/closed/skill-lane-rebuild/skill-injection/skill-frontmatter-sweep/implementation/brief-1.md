# Implementation brief 1: flag and model sweep

## 1. Goal

Plan D1 + D2: remove `disable-model-invocation` from every skill frontmatter and flip every `claude-opus-5` default pin to `claude-opus-4-8`. Pure mechanical sweep; no other frontmatter field changes.

## 2. Numbered acceptance criteria

1. `grep -rl 'disable-model-invocation' .claude/skills/` returns only these non-SKILL.md doc files, which this brief also edits (see step list): none may remain mentioning the flag except `.claude/skills/_shared/libraries/impeccable-design-contract/two-pass-audit.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md`, `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`, `.claude/skills/write-network-link-plan/kit/handoff-fieldmap.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md` — those five are brief-3's job, leave them.
2. `grep -rl 'claude-opus-5' .claude/` returns nothing.
3. Every SKILL.md that pinned `model: claude-opus-5` now pins `model: claude-opus-4-8` with its `effort` line unchanged.
4. `bun run contracts:verify` still exits 0 (no check changes yet).

## 3. Read-first

- `.claude/skills/_template/SKILL.md` (lines 1-56)
- `.claude/skills/admin-factory-update/SKILL.md` (lines 1-10, typical flag placement)
- `.claude/skills/meta-create-skill/kit/skill-template.md` and `partitioned-skill-template.md` (lines 1-20)
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (lines 125-140, embedded frontmatter example)
- `.claude/agents/_template/agent.md` (lines 1-12)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Delete the line `disable-model-invocation: true` from: every `.claude/skills/*/SKILL.md` (69 files), `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`, `.claude/skills/_template/SKILL.md`, both `meta-create-skill/kit/*-template.md` files, and the embedded frontmatter example at `meta-create-skill/subroutines/phases/whole-skill-default.md` line ~136.
- `model: claude-opus-5` → `model: claude-opus-4-8` in: all SKILL.md files carrying it (57 under `.claude/skills/*/`, 4 under `.claude/skills/_shared/libraries/`), `.claude/agents/_template/agent.md`, both kit templates. Keep each file's existing `effort` value (`medium` on skills, `low` on shared libs, agent template, kit templates).
- `_template/SKILL.md`: `model: sonnet` → `model: claude-opus-4-8` and add `effort: medium` on the next line; update the trailing comment to note this is the pinned default.
- `whole-skill-default.md` embedded example: `model: sonnet  # opus|sonnet|haiku` → `model: claude-opus-4-8` and add `effort: medium` below it, matching the new template default.
- Leave all 11 `claude-fable-5-1` pins untouched.

## 5. Do-not, reasons and exceptions

- Do not touch `lane`, `context`, `allowed-tools`, `user-invocable`, `argument-hint` — brief-2 owns those.
- Do not touch the five doc files listed in criterion 1 — brief-3 owns them; editing twice risks conflicts.
- Do not touch `.claude/hooks/` test files or `orchestrator*.md` docs — brief-3 / sibling leaf.
- Do not edit anything under `issues/` — artifacts live in the registered checkout.
- A file whose frontmatter does not match these patterns (e.g. flag spelled differently) returns as a mismatch with evidence, not a workaround.

## 6. Ordered steps

1. Scripted sweep: for each `.claude/skills/*/SKILL.md` and `_shared/libraries/*/SKILL.md`, delete the `disable-model-invocation:` line and replace `model: claude-opus-5` with `model: claude-opus-4-8`. Verify counts: 70 flag lines removed total (69 skills + humanizer-validator), 61 model flips (57 + 4 shared).
2. `_template/SKILL.md`: delete flag line, flip `model: sonnet` → `model: claude-opus-4-8`, add `effort: medium`.
3. Kit templates ×2: delete flag line, flip model, keep `effort: low`.
4. `agent.md` template: flip model, keep `effort: low`.
5. `whole-skill-default.md` embedded example: delete flag line, flip model, add `effort: medium`.
6. Run the greps in section 2 and the commands in section 7; paste output.

Advisory size: ~78 files, under 15 turns. A small bun script over the files is appropriate; delete the script after use.

## 7. Commands

```text
export AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md
grep -rl 'claude-opus-5' .claude/
```

## 8. Done-when, evidence and report

All greps empty except the five brief-3 doc files; contracts:verify green; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
