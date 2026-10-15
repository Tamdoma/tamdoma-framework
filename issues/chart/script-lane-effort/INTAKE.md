# Intake: script-lane-effort

## Scope
Shipped skills without an effort pin, which by the inline-effort-block lock run at orchestrator effort, dispatch through the Skill tool without effort-pin-missing.

Grouping approved by operator 2026-10-10 ("1a").

Fold-in approved by operator 2026-10-15 ("1a | 2a |"): #256, the same defect reported on release 54fb57865, and the admin-project-status effort-pin-missing side note from #240, whose completion owner is walk-resume.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#192
- GitHub: Tamdoma/tamdoma-framework#256
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".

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

## Source: Tamdoma/tamdoma-framework#256
# Effort guard blocks script-lane skills called via the Skill tool (effort-pin-missing) and suggests a fix the contract check rejects

Source: Tamdoma/tamdoma-framework#256
URL: https://github.com/Tamdoma/tamdoma-framework/issues/256

Unverified intake.

## Observation
Calling `admin-select-blueprint` through the `Skill` tool during a technical-seo-audit blueprint run was blocked with `effort-pin-missing`.

Reporter-cited code on release `54fb57865`:
- `pretool-skill.ts:225-232` runs `evaluateDispatch` for every known skill dispatched via `Skill`.
- `getSkillEffortPin` (`skill-registry.ts:450-458`) returns null unless both `model` and `effort` are in frontmatter.
- `effort-guard.ts:97-98` blocks on a null pin.
- The block's fix line (`pretool-skill.ts:71`) says to add `model` and `effort` frontmatter, but `contracts-verify.ts:386-387` rejects `effort` on any skill without `context: fork` (since commit `e00fd7e46`, inline-effort-unpin).

Affected skills (all `model: claude-opus-5-5`, `lane: script`, no `effort`, no `context`):
admin-apply-framework-update, admin-factory-update, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions, dev-build-redirects, dev-build-emdash.

These skills are `user-invocable: true`, appear in the skill list, and `orchestrator.md:130` lists them as `/admin-select-blueprint`-style commands, so agents call them via `Skill`. `issues/closed/inline-effort-block/inline-effort-unpin/plan.md:63` records that a manual `Skill` dispatch of an unpinned script-lane skill hits this block and assumes the live path does not. Intended route per `skill-shape-contract.md:75` and `orchestrator/invoke-contract.md:133` is running the script via Bash. Not OS-specific.

## Location
`pretool-skill.ts` effort guard, `Skill` tool dispatch of script-lane skills, blueprint selection in the orchestrator workflow.

## Reproduction
1. On release 54fb57865, invoke `admin-select-blueprint` (or any of the 9 skills above) through the `Skill` tool.
2. The pretool hook blocks with `effort-pin-missing`.

Happens on every such dispatch.

## Expected behavior
Script-lane skills invoked via `Skill` either run or are redirected with guidance that matches the contract (run the script via Bash), and the block never suggests adding `effort` frontmatter that `contracts-verify` rejects.

## Urgency
Blocks blueprint selection and other admin commands when an agent uses the listed slash-command route. Workaround: run the skill's script directly via Bash.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #256 (A,B,C): same defect as #192. `pretool-skill.ts:228` calls the effort guard, `effort-guard.ts:97-98` rejects a null pin, `skill-registry.ts:451-457` returns null without both fields, and `contracts-verify.ts:386-387` rejects effort without context:fork (B). The repair hint at `pretool-skill.ts:71` tells the operator to add the pin the contract check rejects (B,C).
- #240 side note (B,C): admin-project-status is blocked with effort-pin-missing, same cause.
