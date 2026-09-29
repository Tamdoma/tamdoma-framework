# Intake: inline-effort-block

## Scope
Running a pinned-effort inline skill never leaves a failure that blocks unrelated skill dispatch.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#104
- Operator: 2026-09-29 "ok, let's chart them out and cover them."

## Source: Tamdoma/tamdoma-framework#104
# Inline skill with pinned effort (admin-factory-update, effort: low) leaves an effort-failure that blocks all dispatch and cannot be cleared by re-running

Source: Tamdoma/tamdoma-framework#104
URL: https://github.com/Tamdoma/tamdoma-framework/issues/104

Unverified intake.

## Observation
`admin-factory-update` pins `effort: low` in its SKILL.md frontmatter, and it runs inline because it is not `context: fork`. Invoked from a session running at medium effort (`/admin-factory-update --check`, read-only), it completed normally. The effort guard then recorded an inline-reconcile evidence record with:

- `expected: {model: claude-opus-5-5, effort: low}`
- `observed.efforts: ["medium", ...]` (15 messages)
- `status: mismatch`, `reason: effort-mismatch`
- `handoff_path: "--check"`

From then on, EVERY Skill dispatch in the workspace was blocked:

```
[tamdoma][BLOCK][effort-failure] Effort failure for admin-factory-update (<session>:toolu_01S34SWt9grXHTwj6Vfqrfzr): mismatch. Re-run skill "admin-factory-update" phase "direct-mode" to clear.
```

Re-running `/admin-factory-update --check`, as the message instructs, does not clear it. The re-run is allowed through, but it also runs inline at the session's medium effort, so it records another mismatch. `skill-completion.ts` `recordEffortEvidence` clears a failure only on a `verified` record, and an inline run can only be verified if the session's effort equals the skill's pin. The session cannot change its own effort, so the block loops until the operator switches the session effort by hand and re-runs the skill.

The operator's expectation: the framework should automatically run such maintenance skills at their pinned (low) effort, or at least not block unrelated work because an inline read-only check ran at a higher effort.

## Location
- `.claude/skills/admin-factory-update/SKILL.md` (`effort: low`, inline)
- `.claude/hooks/posttool/skill-completion.ts` (`recordEffortEvidence`, `clearMatchingEffortFailures`)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (`effort-failure` block)

Consumer install on release 8e771b17 (Claude Code host 2.1.282, model claude-opus-5-5, session effort medium).

## Reproduction
1. Run a session at medium (or high) effort.
2. Invoke `/admin-factory-update --check`.
3. Invoke any other skill, e.g. `dev-lens-connector` with a handoff: it is blocked with `effort-failure`.
4. Re-run `/admin-factory-update --check`, then retry step 3: it is still blocked.

This happens every time the session effort differs from an inline skill's pinned effort.

## Expected behavior
Running a pinned-effort inline skill does not leave a failure that blocks unrelated dispatch, or the skill runs at its pinned effort automatically, e.g. as a fork. The suggested "re-run to clear" remedy should actually clear the failure without manual effort switching.

## Urgency
Blocks all workspace Skill dispatch after a routine read-only update check. In this case it blocked applying client review feedback.

Known workaround: the operator switches the session to low effort, re-runs `/admin-factory-update --check`, then switches back. The guard offers no other clearing path short of editing hook state by hand.

## Source: operator 2026-09-29
ok, let's chart them out and cover them.

## Agent findings
Territory map 2026-09-29, single slot (A), inspected code.
- Pin source: `skill-registry.ts:445-453` reads frontmatter `effort`. `pretool-skill.ts:171-187` stores `dispatch.expected_pin`.
- Classification: `effort-guard.ts:140-153` marks `mismatch` when any assistant message effort differs from the pin. Inline runs read the main transcript interval (`effort-evidence.ts:341-365`).
- Failure: `.claude/hooks/posttool/skill-completion.ts:296-306` sets a failure on `mismatch`, clears only on `verified` via `clearMatchingEffortFailures` (:215-229).
- Block: `verification-gate-failure.ts:49-68` blocks every Skill spawn while a mismatch failure exists, exempting only a same skill/phase/handoff rerun (:73-91). The inline rerun records another mismatch, so it loops.
- Inline pinned skills (no `context: fork`): admin-factory-update (low), admin-project-status (low), admin-apply-framework-update (low, retired notice), admin-schema-sync (low, retired notice), admin-project-init (medium), admin-select-blueprint (medium), admin-select-extensions (medium), dev-build-redirects (medium). All are `lane: script`. Only admin-select-blueprint mentions asking the operator. About 79 other pinned skills already fork.
- Conflict: closed `opus-effort-tiers/chart/forks/slot-execution.md:9` cites code.claude.com/docs/en/skills (read 2026-09-23): effort overrides session effort while the skill is active, inline or forked. #104 observed medium on all 15 inline messages on host 2.1.282. Unmeasured which side is wrong.
- Locks: opus-effort-tiers N3-A (confirmed mismatch fails, unverified never passes). effort-guard-false-blocks destination: a finished skill run leaves no flag that blocks unrelated dispatches. #104 violates that destination.
