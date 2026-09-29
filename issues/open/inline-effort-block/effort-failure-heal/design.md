# Design: effort-failure-heal

## Binding decisions, verbatim
### inline-effort-block / stuck-failures
2026-09-29 operator: "1a"
The effort-failure block ignores a failure whose skill no longer carries an `effort` pin in the current skill registry, including a skill that no longer exists. Stuck installs heal on update with no operator step. `effort-evidence.jsonl` records stay. Reason: no migration code, and a failure cannot outlive its pin. Foreclosed: one-time cleanup in the framework update, manual hook-state edits.

### inline-effort-block / inline-effort-cause
2026-09-29 operator: "1a"
Inline pinned skills run at session effort on real hosts, so the fix goes into how pinned skills run, not how evidence is read. Reason: 12 measured runs across hosts 2.1.263 to 2.1.278 plus #104 on 2.1.282. Foreclosed: a fresh 2.1.284 probe before choosing, and an evidence-reading fix.

Excluded: fix-mechanism (owned by inline-effort-unpin). Only its consequence applies here: after that leaf, the 8 script-lane skills have no pin.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

Interpretation: auth and secret rules do not apply. The hook state and registry are real files in a temp project, not mocks of the block rule. Negative and edge cases are mandatory: unpinned skill (allowed), deleted skill (allowed), pinned skill (blocked), pinned rerun (allowed), mixed failures where one is still pinned (blocked, message lists only the pinned one). The non-browser end-to-end check is a real `pretool-skill` invocation with its output saved as the artifact. No operator step.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`: filter `entries` (:51) to failures whose `failure.skill` still resolves through `getSkillEffortPin` (`.claude/hooks/infrastructure/skill-registry.ts:445`) to a non-null pin. Skill name matching follows the existing case-insensitive rule used by `isEffortFailureRerun`. The block message and payload list only the filtered entries.
- Hook tests next to `effort-failures.test.ts` and `pretool-skill.test.ts`, plus the enforcement parity test if the rule table changes.

Interface: `getSkillEffortPin(skillName: string): { model: string; effort: string } | null` is the only registry read. No new state, no migration, no write to hook state.

Exclusions: skill frontmatter and contracts-verify (owned by inline-effort-unpin). `skill-completion.ts` set/clear logic stays unchanged. Tests use fixture skills, so this leaf does not depend on inline-effort-unpin.
