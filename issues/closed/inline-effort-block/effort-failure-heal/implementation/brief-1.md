# Brief 1: effort-failure pin filter in the block rule

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-failure-heal-u1`. Run all commands from the worktree root.

## 1. Goal

Implement plan D1, D2, D3, D7: the `verification-gate-failure` rule ignores a recorded `mismatch` failure whose skill no longer resolves through `getSkillEffortPin` to a non-null pin (unpinned or deleted skill). Pinned failures block exactly as today.

## 2. Numbered acceptance criteria

- AC1.1 After the mismatch filter, `entries` is filtered to failures where `getSkillEffortPin(failure.skill.toLowerCase())` is non-null. The filtered list feeds the existing rerun check and the block message/payload.
- AC1.2 The block message and payload list only the filtered entries. The rerun-vs-message shape is unchanged: all-filtered-reruns allow, otherwise block listing all filtered.
- AC1.3 `isEffortFailureRerun` logic is byte-identical apart from no change at all; no hook-state or evidence write is added.
- AC1.4 `checksums.json` differs from base in exactly one `files` entry (`infrastructure/enforcement/rules/verification-gate-failure.ts`); `_generated`, `_version`, and all other entries are untouched.
- AC1.5 `bun run hooks:typecheck` exits 0. Fail-first proof for the bug is owned by briefs 2 and 3 (new allow-cases red on the old rule, green on this rule).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D1, D2, D3, D7 and `design.md` Leaf architecture
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (the 8-line mismatch block, :49-68)
- `.claude/hooks/infrastructure/skill-registry.ts:445` (`getSkillEffortPin` signature and null cases)
- `.claude/hooks/scripts/generate-checksums.ts` (exported `generateChecksum`, surgical use only)
- Pattern to copy: the existing `import { getPendingVerificationGate, listEffortFailures } from '../../hook-state'` line for the new registry import style.

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`: add `import { getSkillEffortPin } from '../../skill-registry'` (path depth: rules/ -> infrastructure/ is `../../skill-registry`), insert the pin filter after the mismatch filter. No new function, no new state.
- `.claude/hooks/checksums.json`: surgical single-entry hash update via the exported `generateChecksum`.
- Chunks that must land first: none. This unit is the prerequisite for briefs 2 and 3.
- Paths this unit owns: the two files above. Shared test resource: none; briefs 2 and 3 own all test files.
- Needed interfaces: `getSkillEffortPin(skillName: string): { model: string; effort: string } | null` (null for unpinned or missing skill); `EffortFailure { skill, phase, handoff_path, status, record_id }`; `rule.run(invocation, { phase: 'pre', sessionId })` returns `RuleResult` with `blocks[0].message`.

## 5. Do-not, reasons and exceptions

- Do not touch `skill-completion.ts`; its set/clear logic is explicitly excluded and a change there reintroduces the stuck-failure write path. Exception: none.
- Do not touch any test file; briefs 2 and 3 own them and parallel edits would conflict on cherry-pick. Exception: none.
- Do not touch skill frontmatter or `contracts-verify.ts`; sibling leaf `inline-effort-unpin` owns them. Exception: none.
- Do not run the full checksum generator; on a drifted base it rewrites every entry and commits upstream drift. Exception: none.
- Do not change `isEffortFailureRerun` or the gate-block branch above; pinned behavior must stay exactly as today. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: completion-path, test-ownership, sibling-ownership, checksum-drift, and pinned-parity boundaries stay intact unless B revises this brief.

## 6. Ordered steps

1. Read the rule file and `getSkillEffortPin`; confirm the import path resolves (AC1.1).
2. Add the import and the pin filter (AC1.1, AC1.2, AC1.3).
3. Run `bun run hooks:typecheck` green (AC1.5).
4. Surgical checksum update: compute the new hash with the exported `generateChecksum` and replace only that one `files` entry, leaving `_generated`/`_version`/others byte-identical; verify with `git diff --stat` plus `git diff` on `checksums.json` (AC1.4).
5. Run the section 7 command (AC1.5 notes: existing `effort-failures.test.ts` blocking cases use registry-absent names and will fail until brief 2 lands; that red is expected and not this unit's to fix).

Advisory size: about 2 files and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1.1-AC1.5 hold: rule diff pasted, `git diff` on `checksums.json` shows one entry, typecheck green, section 7 output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
