# Intake: script-lane-effort

## Scope
Shipped skills without an effort pin, which by the inline-effort-block lock run at orchestrator effort, dispatch through the Skill tool without effort-pin-missing.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#192
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#192
# Effort dispatch guard blocks admin-factory-update and other unpinned script-lane skills with effort-pin-missing

Source: Tamdoma/tamdoma-framework#192
URL: https://github.com/Tamdoma/tamdoma-framework/issues/192

Unverified intake.

## Observation
When `admin-factory-update --check` is invoked through the Skill tool, PreToolUse refuses it:

```
[tamdoma][BLOCK][effort-pin-missing] skill frontmatter has no model/effort pin — add model and effort frontmatter to the skill
```

The consumer's `.claude/skills/admin-factory-update/SKILL.md` is byte-identical to `tamdomasource/release`, and `git diff tamdomasource/release` on it is empty. Its frontmatter has `model: claude-opus-5-5` but no `effort:`. Release `e5d68f733f2bb1b9ba2237fd39251a073168dd2c`, which came after #104, removed `effort: low` from this file.

These framework skills also have no `effort:` pin in their frontmatter:
- `lane: script` and user-invocable: admin-factory-update, admin-project-init, admin-project-status, admin-select-blueprint, admin-select-extensions, admin-schema-sync, admin-apply-framework-update
- `lane: script`: dev-build-emdash, dev-build-redirects

The other 83 skills have pins. `.claude/hooks/infrastructure/effort-guard.ts` (`evaluateDispatch`) returns `effort-pin-missing` whenever the pin is null.

## Location
Consumer MDConsultingNY/mdconsultingny on framework release `3fd38a7e24ccb7110b0ccf0d85fbcd5c9a018ea2`. The block happens in the Skill-tool dispatch path at `.claude/hooks/pretool/pretool-skill.ts`, which calls the effort guard.

## Reproduction
1. Be on release `3fd38a7e24ccb7110b0ccf0d85fbcd5c9a018ea2`.
2. Invoke the `admin-factory-update` skill through the Skill tool with `--check`.
3. PreToolUse blocks it with `effort-pin-missing`. This happens every time.

## Expected behavior
Framework skills that are shipped unmodified, including the documented single entry point for framework updates, should be dispatchable through the Skill tool.

## Urgency
Operator-facing admin entry points can't be run as skills. Workaround: run the underlying command by hand (`bun run framework:update [--check]`). The update then works, but it bypasses the skill's dispatch and records.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
