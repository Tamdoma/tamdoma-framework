# Brief-3: skill-effort-pins live-table update (U3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inline-effort-unpin-u3`. All paths below are relative to that root. U1 (brief-1) has already landed on the lane; this worktree was created at the lane HEAD including the 8 unpinned SKILL.md files. Commit only your chunk on the detached HEAD when done.

## 1. Goal

Implement plan D5 in `.claude/hooks/tests/skill-effort-pins.test.ts`: the live pin table tolerates the 8 unpinned script-lane skills and asserts the exact new distribution (plan AC5 needs this file green under `hooks:verify`).

## 2. Numbered acceptance criteria

1. `EXPECTED_LOW` no longer contains `admin-project-status`, `admin-factory-update`, `admin-apply-framework-update`, `admin-schema-sync`. `EXPECTED_HIGH` is unchanged.
2. The scan tolerates a missing `effort:` line (currently `pinField` at :54 throws `missing effort line`): a skill without an effort line is recorded as unpinned rather than throwing. A missing `model:` line still throws.
3. The live-table test asserts 86 skills total with `{ high: 6, low: 6, medium: 66 }` plus exactly 8 unpinned, and asserts the unpinned name set equals exactly: `admin-factory-update`, `admin-project-status`, `admin-apply-framework-update`, `admin-schema-sync`, `admin-project-init`, `admin-select-blueprint`, `admin-select-extensions`, `dev-build-redirects`.
4. The other three tests in the file (wrong-pin fixture rejection, nested-SKILL.md scan, `make-batch-slots.sh` byte-identity) keep passing unmodified in intent; mechanical updates only if the scan shape forces them.
5. `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` passes fully (0 fail).
6. Fail-first evidence: the updated test file fails when run against the base tree (all 86 skills still pinned). Demonstrate by creating a scratch detached worktree at `AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53`, copying only your updated test file into it, running the test file there (expect the live-table test red), pasting the failure output, then removing the scratch worktree. Note: the test resolves `REPO_ROOT` from its own location (`import.meta.dir`), so it scans the scratch tree when copied there.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/skill-effort-pins.test.ts:1-110` (whole pin-table section; copy the `counts` + `toEqual` assertion pattern for the unpinned extension)
- `.claude/hooks/tests/skill-effort-pins.test.ts:111-160` (the three unaffected tests, to keep them passing)
- One unpinned sample: `.claude/skills/admin-project-status/SKILL.md:1-10` (has `model`, no `effort`, `lane: script`)

## 4. Change list and needed interfaces

Files owned: `.claude/hooks/tests/skill-effort-pins.test.ts` only.

- Remove the 4 names from `EXPECTED_LOW` (:18-29).
- Change `SkillPin.effort` to `string | null` (or equivalent): `pinField` returns `null` when the line is absent for `effort` only. Keep throwing for a missing `model` line.
- In `assertSkillPins`, skip the effort comparison for unpinned skills but keep the model check for every skill; return the pins so the live test can partition them.
- In the live test (`live pins match the design table`): assert total 86, `counts` equal `{ high: 6, low: 6, medium: 66 }` over pinned skills, and the sorted unpinned name list equal to the exact 8-name set from criterion 3.
- The wrong-pin fixture test uses forked `write-satellite-content` pinned `low`; it stays valid as-is.

Interfaces: `scanSkillPins(root)` scans `<root>/.claude/skills/*/SKILL.md` top level only; live test uses `REPO_ROOT` derived from `import.meta.dir`.

Prerequisite that has landed: U1 frontmatter (8 skills unpinned in this worktree). Shared resources: none. Paths owned: the one test file.

## 5. Do-not, reasons and exceptions

- Do not edit any SKILL.md. Reason: owned by landed U1; the live table is your fixed input. Exception: none.
- Do not edit `contracts-verify.ts` or `contracts-verify.test.ts`. Reason: owned by U1/U2; concurrent edits conflict at cherry-pick. Exception: none.
- Do not weaken the total (86), the per-level counts, or the exact unpinned set (e.g. asserting `>=` or a subset). Reason: exactness is what pins the table against drift. Exception: a revised brief from B.
- Do not change the nested-scan or `make-batch-slots.sh` tests beyond mechanical fixes the scan-shape change forces. Reason: out of scope. Exception: a revised brief from B.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: exclusions protect landed U1, U2 ownership, exact-count assertions, and out-of-scope tests; every one yields only to a revised brief from B, and anything conflicting comes back as a mismatch with evidence.

## 6. Ordered steps

1. Update `EXPECTED_LOW`, `pinField`/`SkillPin`, `assertSkillPins`, and the live-table test (criteria 1-4).
2. Run the test file for full green (criterion 5). Paste the tail output.
3. Run the scratch-base red demonstration and remove the scratch worktree (criterion 6). Paste the red output.
4. Run the section 7 command. Commit the one file.

Advisory size: about 1 file and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root after `bun install`:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted file for criteria 5-6: `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the section 7 command passes, and one commit holds exactly the test file. Paste the green output, the scratch-base red output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
