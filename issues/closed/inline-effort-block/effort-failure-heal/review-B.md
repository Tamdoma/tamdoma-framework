# Review B: effort-failure-heal

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Reviewed head: `cb0dcf235d04028797a11c0b9ce8a0b53fb6b949`. Branch tree clean, 4 files changed, all under `.claude/` (no `issues/` artifacts on the branch).

## Diff vs plan and design

- Rule (`verification-gate-failure.ts`): import plus pin filter after the mismatch filter matches D1/D2/D3 exactly. `isEffortFailureRerun` and the gate branch untouched; no state or evidence writes. Pinned behavior preserved.
- `effort-failures.test.ts`: pinned `dev-a`/`dev-b`/`dev-c` fixtures (valid `dev-*` names) plus `invalidateCache()` in `beforeAll` per D4/D5; new cases cover AC1, AC2, AC3, and the AC5 mixed-message case.
- `pretool-skill.test.ts`: real `bun pretool-skill.ts` spawn per D6, exit 0 asserted, stdout+exit saved under the test temp dir.
- `checksums.json`: three surgical single-entry updates (`_generated`/`_version`/others untouched). Plan D7 names only the rule file, but the test files are also checksummed and AC6 requires them current; the extension serves the plan's own criteria, not new scope.
- Design exclusions hold: `skill-completion.ts`, frontmatter, and `contracts-verify` untouched; `getSkillEffortPin` is the only registry read; no migration.

## Checks

- No `AREA.md` in the diff, so no path-list audit applies.
- No documented behavior changed: no doc page describes the effort-failure block (grep over `.claude/` and `docs/` finds no mention), and the heal is operator-invisible by design.
- Tests use real files and a real hook spawn; no mocks of the unit under test. The `listEffortFailures()` untouched-state assertion is genuine (`readHookState(true)` re-reads from disk per call), and the e2e entry-level comparison is justified by the declared-output window write.
- Verification evidence: reviewer recomputed all three committed checksum hashes (all match) and confirmed the durable e2e artifact `/tmp/effort-heal-e2e-MbyN8V/effort-heal-e2e-output.txt` exists holding `exit=0`. The report's `hooks:verify` exit 0 at this same head stands; no check rerun needed.

## Findings

None. No Fix, no Nit.

## Verdict

`ready`
