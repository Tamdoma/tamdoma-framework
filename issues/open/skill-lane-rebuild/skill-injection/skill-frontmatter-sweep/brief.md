# Brief: skill-frontmatter-sweep

## What
Every skill's frontmatter matches the resolved defaults: `disable-model-invocation` removed everywhere, `model: claude-opus-4-8` and `effort: medium` wherever the default was opus-5, `lane: script` on the 8 non-forked admin skills and on one-script verify and quality skills, `allowed-tools` per the resolved rule, and a `context_loading` table on the 48 skills that only carry a flat `libraries.required` list.

## Why
All 69 skills carry the flag that makes the harness refuse Skill-tool calls before any hook runs. 58 skills pin claude-opus-5. Without a `context_loading` table a skill injects its whole library set. The `lane` field does not exist yet.

## Done-criteria
1. `grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md` returns nothing.
2. No file under `.claude/skills/`, `.claude/agents/_template/agent.md` or `.claude/skills/meta-create-skill/kit/` names `claude-opus-5` as a default; every skill that pins a model pins `claude-opus-4-8` with `effort: medium` unless the leaf log records a deliberate exception.
3. `lane: script` is documented in `_template` and `skill-shape-contract.md` and set on admin-factory-update, admin-fetchmerge, admin-select-extensions, admin-pre-update-check, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, and on every skill whose subroutines are each one runnable script (audit list recorded in the leaf log, test-content-quality and test-verify examined first).
4. Every skill with a `libraries` list carries a `context_loading` table with `always` and per-subroutine entries. A script check (added to contracts:verify or a hooks test) fails on any skill with libraries and no table.
5. `allowed-tools` on parent skills stays as is. The rule for batch skills (writers and compositions Read and Write; extraction and assembly add Bash) is written into `_template` for the batch-skills leaf to follow.
6. A script check asserts frontmatter parses for all skills and the fields above are present.
7. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
