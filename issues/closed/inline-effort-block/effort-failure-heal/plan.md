# Plan: effort-failure-heal

Direct synthesis (debate: no). Source: brief.md + design.md + live surface. No brief/design conflict.

## Read-first

- `.claude/hooks/AREA.md` — hook commands, parity/selftest entry points, sandbox preload rule
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:49-68` — mismatch filter, rerun check, block message shape
- `.claude/hooks/infrastructure/skill-registry.ts:445` — `getSkillEffortPin`, the only registry read; null for unpinned or missing skill
- `.claude/hooks/posttool/skill-completion.ts:recordEffortEvidence` — set/clear logic, unchanged by this leaf
- `.claude/hooks/tests/effort-failures.test.ts` — rule unit harness, `skillInvocation` helper, existing dev-a/dev-b/dev-c cases
- `.claude/hooks/tests/pretool-skill.test.ts` — `runGuardedSkill` spawn pattern, `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` + `TAMDOMA_TEST_MODE`
- `.claude/hooks/tests/harness/temp-project-root.ts` — temp root env binding, first registry read must follow fixture writes
- `docs/reference-index.md` + `.claude/hooks/AREA.md` — grounding entry points

## Decisions

- D1: In `verification-gate-failure.ts` after the mismatch filter (:51), filter `entries` to failures whose `failure.skill` still resolves through `getSkillEffortPin` to a non-null pin. The filtered list feeds the existing rerun check and the block message/payload. No other logic moves.
- D2: Pin lookup is case-insensitive by lowercasing `failure.skill` before `getSkillEffortPin`, matching the `isEffortFailureRerun` case rule. Canonical names are lowercase (`SKILL_NAME_PATTERN`), so `toLowerCase` resolves recorded-case drift. Missing skill returns null and is ignored, which heals deleted skills.
- D3: The block message and payload list the pin-filtered entries, preserving the existing rerun-vs-message shape: all filtered reruns allow, otherwise block listing all filtered. Pinned behavior stays exactly as today per the brief.
- D4: `effort-failures.test.ts` is edited in place because its `dev-a`/`dev-b`/`dev-c` blocking cases use registry-absent names that now allow. Add pinned fixture skills (model + effort) in `beforeAll` and move every blocking-expectation case onto them. Reuse the existing unpinned `test-effort-worker` for the unpinned-allow case, use a registry-absent name for the deleted-allow case, and add a mixed case (one pinned + one unpinned) that blocks with the message containing only the pinned skill.
- D5: Fixture writes happen in `beforeAll` before the first `rule.run`; call skill-registry `invalidateCache()` after writes. Tests run with `bun test --isolate` from the repo root with a `./` prefix per the shared-process and path-prefix lessons.
- D6: The end-to-end case follows the `pretool-skill.test.ts` spawn pattern: temp project with an unpinned fixture skill, hook-state mismatch failure for that skill, valid resume-state/handoff; spawn `bun .claude/hooks/pretool/pretool-skill.ts` with `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE`; assert exit 0; save stdout plus exit code to a file under the test temp dir for the report path. The case also asserts hook-state entries and `effort-evidence.jsonl` are untouched.
- D7: `checksums.json` is updated surgically for `verification-gate-failure.ts` only via the exported `generateChecksum`; no full regen on a drifted base.
- D8: Exclusions hold: no change to `skill-completion.ts`, no frontmatter edits, no `contracts:verify`, no hook-state or evidence writes, no migration. No dependency on `inline-effort-unpin`; fixture skills carry the pins.

## Needed interfaces

- `getSkillEffortPin(skillName: string): { model: string; effort: string } | null` — null for unpinned or missing skill; the only registry read.
- `listEffortFailures(): Record<string, EffortFailure>` with `EffortFailure { skill, phase, handoff_path, status, record_id }`.
- `rule.run(invocation, { phase: 'pre', sessionId }): RuleResult` with `blocks[0].message` holding the `effort-failure` text.
- `isEffortFailureRerun` stays unchanged: case-insensitive skill match plus same phase plus same normalized handoff path when both sides carry one.

## Acceptance criteria

- AC1 (brief 1): recorded `mismatch` for a fixture skill with no `effort` pin allows an unrelated Skill spawn.
- AC2 (brief 2): recorded `mismatch` for a skill absent from the registry allows the spawn.
- AC3 (brief 3): recorded `mismatch` for a fixture skill with a pin blocks with the current `effort-failure` message, and a same skill/phase/handoff rerun is allowed.
- AC4 (brief 4): a real `pretool-skill.ts` invocation against a temp project whose hook state holds a mismatch for an unpinned skill exits 0; stdout and exit code are saved under the test temp dir and the report names that path.
- AC5 (brief 5 + standing mixed case): `effort-evidence.jsonl` and hook-state entries are not deleted or rewritten; mixed failures (one pinned, one unpinned) block with the message listing only the pinned skill.
- AC6 (brief 6): `bun run hooks:verify` exits 0.

## Checklist

Ordering: rule change first, then unit tests (existing cases go red until fixtures land), then e2e, then checksums, verification last.

1. `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — D1 pin filter plus `getSkillEffortPin` import, D2 lowercase lookup, D3 filtered message/payload. Serves AC1, AC2, AC3, AC5.
2. `.claude/hooks/tests/effort-failures.test.ts` — D4 pinned fixtures plus updated blocking cases, D5 cache handling; new cases for unpinned-allow, deleted-allow, pinned-block, pinned-rerun-allow, mixed-pinned-only-message, state/evidence untouched. Serves AC1, AC2, AC3, AC5.
3. `.claude/hooks/tests/pretool-skill.test.ts` (or a new file next to it reusing the same spawn pattern if `resetFixture` conflicts) — D6 real-invocation e2e with saved stdout/exit artifact. Serves AC4, AC5.
4. `.claude/hooks/checksums.json` — D7 surgical hash for the rule file only. Serves AC6.
5. Verification runs — file-scoped `bun test --isolate` for the two touched test files, `bun run hooks:parity` (rule table unchanged, no fixture update), then `bun run hooks:verify`. Serves AC1-AC6.

No agent doc or human doc is affected.

## Concrete verification

```bash
bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts
bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts
bun run hooks:parity
bun run hooks:verify  # exit 0
```

Concrete scenario: temp project holds pinned `test-heal-pinned` (model + effort) and unpinned `test-heal-free` (no effort key). Hook state holds a `mismatch` for each. An unrelated spawn blocks with a message naming only `test-heal-pinned`; deleting the pinned failure (or rerunning its skill/phase/handoff) allows the same spawn while both failure records remain in hook state.

## Open limitation

Ignored failures stay in hook state by design, so repinning a healed skill resurrects its old `mismatch` block until that skill/phase/handoff reruns. The fix ignores failures without pins; it never clears them.

## Credentials

None. The brief names no credentials and the design names no variables, so no env check ran.
