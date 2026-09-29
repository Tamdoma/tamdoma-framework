# Implementation report: effort-failure-heal

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Head: `cb0dcf235d04028797a11c0b9ce8a0b53fb6b949`. Branch `effort-failure-heal`, tree clean. Three worker briefs (`implementation/brief-1.md` through `brief-3.md`) in two waves (U1, then U2+U3); worker returns folded below. One B one-line repair: checksum entry for the U2 test file.

## Changed files and reasons

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (U1): added `import { getSkillEffortPin } from '../../skill-registry'` and a pin filter after the mismatch filter keeping only failures where `getSkillEffortPin(failure.skill.toLowerCase()) !== null`. The filtered list feeds the existing rerun check and block message/payload (D1, D2, D3). `isEffortFailureRerun` untouched, no state or evidence writes.
- `.claude/hooks/tests/effort-failures.test.ts` (U2): `beforeAll` writes pinned `dev-a`/`dev-b`/`dev-c` fixtures (model + effort) and calls skill-registry `invalidateCache()`; existing blocking cases keep those names. New cases: unpinned-skill mismatch allows unrelated spawn with state/evidence bytes asserted unchanged (AC1, AC5), registry-absent-skill mismatch allows (AC2), pinned mismatch blocks with the current message plus same skill/phase/handoff rerun allowed (AC3), mixed pinned+unpinned blocks listing only the pinned skill (AC5).
- `.claude/hooks/tests/pretool-skill.test.ts` (U3): new e2e case spawning real `bun pretool-skill.ts` against a temp project whose hook state holds a `mismatch` for unpinned `test-heal-free`; asserts exit 0, saves stdout+exit to `<tempRoot>/effort-heal-e2e-output.txt` plus a durable copy, asserts the failure entry and `effort-evidence.jsonl` unchanged (AC4, AC5).
- `.claude/hooks/checksums.json` (U1 rule entry, U3 pretool test entry, B repair effort-failures test entry): three surgical single-entry hash updates; `_generated`, `_version`, and all other entries untouched.

No agent doc or human doc is affected (no doc outside the changed files mentions the effort-failure block).

## Commands run with pasted results

Worker red/green (fail-first for the bug):
- U2: rule reverted to base → 24 pass, 3 fail (exactly the unpinned-allow, deleted-allow, mixed-pinned-only cases); rule restored → 27 pass, 0 fail, 87 expects.
- U3: rule reverted to base → new e2e case fails, exit 2 `[tamdoma][BLOCK][effort-failure] Effort failure for test-heal-free (sess-heal:tu-heal): mismatch...`; rule restored → 25 pass, 0 fail, 129 expects.

Lane verification (B, after all picks, all worker worktrees removed):
- `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` → 27 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` → 25 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t 'unpinned'` → 1 pass, 0 fail (fresh artifact run at final head).
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` malformed-outputs warnings only).
- `bun run hooks:typecheck` → exit 0.
- `bun run hooks:verify` → exit 0 (full log `/tmp/hooks-verify-heal.log`).

E2E artifact (brief criterion 4): in-run path `<tempRoot>/effort-heal-e2e-output.txt` (deleted by the file's `afterAll`); durable copy `/tmp/effort-heal-e2e-MbyN8V/effort-heal-e2e-output.txt` holding `exit=0` plus hook stdout, produced at head `cb0dcf235`.

## Known limitations and unverified criteria

- Plan open limitation stands: ignored failures stay in hook state, so repinning a healed skill resurrects its old `mismatch` block until that skill/phase/handoff reruns.
- U3 note: `effort_failures` byte-identity in the e2e case is asserted at the entry level, not whole-file, because an allowed spawn legitimately records a declared-output window in the same `.hook-state.json`.
- No unverified criteria. AC1-AC6 all verified.
