# Plan: inline-effort-unpin

Direct synthesis (debate: no). Source: brief.md + design.md + live surface. No brief/design conflict.

## Read-first

- `.claude/workflow/scripts/contracts-verify.ts` — `checkSkillFrontmatter` (:280-325), `EFFORT_ORACLE` / `OPERATOR_2026_09_23`, `collectEffortOracleFindings` (:376+)
- `.claude/hooks/tests/contracts-verify.test.ts` — `skillFile` helper + T30-T44 effort fixtures
- `.claude/hooks/tests/skill-effort-pins.test.ts` — `EXPECTED_LOW`, `pinField`, live-count test
- `.claude/workflow/skill-shape-contract.md:75` — lane paragraph (script = no Skill call, no worker)
- `.claude/schemas/skill.schema.yaml` — confirms `effort` is not a required field

## Decisions

- D1: The 8 SKILL.md edits delete the `effort:` line only. `model`, `lane: script`, and all other keys stay byte-identical.
- D2: In `checkSkillFrontmatter`, add finding `<rel>: effort pinned without context: fork` when `effort` is present and `context !== 'fork'`. Gate the existing `<rel>: model pinned without effort` finding to `context === 'fork'` only, since the 8 inline skills keep `model`.
- D3: In `collectEffortOracleFindings`, record `forked: fm['context'] === 'fork'` per skill. `missing-effort`, `effort-mismatch`, and `non-medium-without-basis` fire only for forked skills; inline skills skip all three. `missing-model` / `model-mismatch` still apply to every skill. Remove `admin-project-status`, `admin-factory-update`, `admin-apply-framework-update`, `admin-schema-sync` from both `EFFORT_ORACLE` and `OPERATOR_2026_09_23`. No signature change; stale/paired-check oracle-entry checks unchanged.
- D4: In `contracts-verify.test.ts`, extend the `skillFile` helper with a `context` line (default `fork` for existing T30-T44 fixtures so they keep testing forked behavior). Add inline cases: effort without fork rejected with the D2 finding, inline model-without-effort accepted (exit 0), fork-without-effort still `missing-effort` (covered by T32 with fork context), fork-with-effort accepted (covered by T43 with fork context).
- D5: In `skill-effort-pins.test.ts`, remove the 4 unpinned names from `EXPECTED_LOW`, make the scan tolerate a missing `effort` line, and assert the live table as 86 skills = 6 high + 6 low + 66 medium + 8 unpinned, with the unpinned set exactly the 8 script-lane skills. This file is the "table stating an effort for the 8 skills" the design names; without this update `hooks:verify` stays red.
- D6: No agent or human doc is edited: grep shows no doc outside SKILL.md / contracts-verify / skill-effort-pins states an effort for the 8 skills, and the shape contract already defines script-lane as workerless.
- D7: Guard-side behavior is untouched (sibling-owned by effort-failure-heal): `getSkillEffortPin`, `evaluateDispatch`, effort evidence, and the failure block rule are out of scope.

## Needed interfaces

- `extractFrontmatter(content)` returns `fm['model']`, `fm['effort']`, `fm['context']` as parsed YAML values; inline skills have no `context` key.
- `collectEffortOracleFindings(root, oracle, operatorList)` keeps its signature; fork tracking is internal per-skill state.
- `verifyContracts` aggregates `collectSkillFrontmatterFindings` + `collectEffortOracleFindings` into `skillFrontmatter`; `toExitCode` is already 1 on any entry.

## Acceptance criteria

- AC1 (brief 1): `grep -c '^effort:'` returns 0 in each of the 8 SKILL.md files; every `context: fork` skill keeps its current `effort` value.
- AC2 (brief 2): `bun run contracts:verify` exits 0 on the repo.
- AC3 (brief 3): contracts-verify tests prove effort-without-fork rejected, fork-with-effort clean, fork-without-effort still `missing-effort`.
- AC4 (brief 4): `EFFORT_ORACLE` and `OPERATOR_2026_09_23` contain none of the 4 names; no `missing-effort` fires for a skill without `context: fork`.
- AC5 (brief 5): `bun run hooks:verify` exits 0.

## Checklist

Ordering: item 1 lands before item 3 so the tree never sits in a red-verifier state; verification (item 5) runs last.

1. `.claude/workflow/scripts/contracts-verify.ts` — D2 frontmatter findings + D3 oracle removal and fork gating. Serves AC2, AC3, AC4.
2. `.claude/hooks/tests/contracts-verify.test.ts` — D4 fixture helper + inline cases. Serves AC3.
3. The 8 SKILL.md frontmatters (`admin-factory-update`, `admin-project-status`, `admin-apply-framework-update`, `admin-schema-sync`, `admin-project-init`, `admin-select-blueprint`, `admin-select-extensions`, `dev-build-redirects`) — D1 one-line deletion each. Serves AC1, AC4.
4. `.claude/hooks/tests/skill-effort-pins.test.ts` — D5 expected-set and count update. Serves AC5.
5. Verification runs — `bun run contracts:verify` (AC2), `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts` (AC3), `bun run hooks:verify` (AC5), plus the AC1 grep and an oracle-name grep. Serves AC1-AC5.

No agent doc or human doc is affected.

## Concrete verification

```bash
bun run contracts:verify  # exit 0
bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts
bun run hooks:verify  # exit 0
for s in admin-factory-update admin-project-status admin-apply-framework-update admin-schema-sync admin-project-init admin-select-blueprint admin-select-extensions dev-build-redirects; do grep -c '^effort:' .claude/skills/$s/SKILL.md; done  # all 0
grep -rn "admin-project-status\|admin-factory-update\|admin-apply-framework-update\|admin-schema-sync" .claude/workflow/scripts/contracts-verify.ts  # 4 names gone from oracle tables (SCRIPT_LANE_SKILLS set keeps all 8)
```

Concrete scenario: `admin-project-status` after the edit has `model`, `lane: script`, no `effort`, no `context`. The D2 check emits nothing (no effort to reject, model-without-effort gated to forks), the D3 oracle emits nothing (not forked), and the D5 pins test counts it among the 8 unpinned.

## Open limitation

A manual `Skill` dispatch of an unpinned script-lane skill now hits the guard's `effort-pin-missing` block (`getSkillEffortPin` returns null without `effort`). The live path is unaffected because script-lane skills never dispatch via `Skill` (shape contract :75), and any guard-side handling belongs to effort-failure-heal.

## Credentials

None. The brief names no credentials and the design names no variables, so no env check ran.

## Implementation notes (2026-09-29)

- Checklist items 1 (verifier) and 3 (frontmatter) land as one atomic unit (brief-1). The plan's "item 1 before item 3 keeps the tree green" does not hold: a D2 verifier over still-pinned skills reports 8 findings (red), and unpinned frontmatter under the old verifier reports missing-effort (red). Atomic landing keeps every lane commit green. This refines sequencing only; D1-D3 are unchanged.
- Units and waves: U1 = verifier + 8 SKILL.md; U2 = contracts-verify.test.ts; U3 = skill-effort-pins.test.ts. Wave 1 is U1 alone. Wave 2 is U2 + U3, whose only prerequisite is landed U1 and whose files and verification are independent.
- Each worker runs the resolved test_changed command plus the targeted test file for its touched tests, since test_changed (parity + contracts:verify) does not execute hook test files.
- U1 scope refined during wave 1 (2026-09-29): the frontmatter walker scans every SKILL.md except `_template`, so the locked D2 rule also flags `effort: low` in 2 nested library files (`.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`, `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`; stale `model: claude-opus-4-8`, never dispatched). U1 deletes those 2 lines too (11 files total). This keeps D2 universal as written; exempting `_shared` would contradict D2 and weaken the Q2 "class cannot return" rule. Recorded for review.
