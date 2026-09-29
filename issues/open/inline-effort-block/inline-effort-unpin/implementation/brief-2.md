# Brief-2: contracts-verify fork/inline tests (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inline-effort-unpin-u2`. All paths below are relative to that root. U1 (brief-1) has already landed on the lane; this worktree was created at the lane HEAD including it. Commit only your chunk on the detached HEAD when done.

## 1. Goal

Implement plan D4 in `.claude/hooks/tests/contracts-verify.test.ts`: existing T30-T44 effort fixtures run as forked skills, and new inline cases prove the D2/D3 behavior (plan AC3).

## 2. Numbered acceptance criteria

1. The `skillFile` helper (currently :371) emits a `context:` line, defaulting to `fork`, so every existing T30-T44 fixture tests forked behavior with no per-test change beyond what the helper needs.
2. New test: a skill with `model` + `effort` and no `context: fork` produces the finding `effort pinned without context: fork` and exit 1.
3. New test: an inline skill (no `context`) with `model` and no `effort` exits 0 with no findings (proves D2 model-gating + D3 oracle skip; use an empty oracle/operatorList override like the existing `effortFixture` calls).
4. Existing T32 (fork, no effort) still fires `missing-effort` and existing T43 (fork, medium effort) still exits 0 — no changes to their assertions beyond what the helper requires.
5. `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts` passes fully (45 existing + new tests, 0 fail).
6. Fail-first evidence: the new tests from criteria 2-3 fail when run against the base verifier. Demonstrate by creating a scratch detached worktree at `AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53`, copying only your updated test file into it, running the test file there (expect the new tests red, pre-existing tests green), pasting the failure output, then removing the scratch worktree.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/contracts-verify.test.ts:371-405` (`skillFile`, `effortFixture`, `expectSkillFinding` helpers; copy the `expectSkillFinding(report, '...')` + `effortFixture` pattern for the new tests)
- `.claude/hooks/tests/contracts-verify.test.ts:406-545` (T30-T44 to confirm forked expectations)
- `.claude/workflow/scripts/contracts-verify.ts:289-329` (landed D2 findings; use the exact finding strings)

## 4. Change list and needed interfaces

Files owned: `.claude/hooks/tests/contracts-verify.test.ts` only.

- `skillFile(name, model?, effort?, extraLines?)`: add an optional `context` parameter defaulting to `'fork'`; emit `context: <value>` after the effort line when the value is not `undefined`. Pass `undefined` from the new inline tests to omit the line (inline skills have no `context` key).
- Add the criterion 2 and 3 tests after T44, following the existing `effortFixture` + `expectSkillFinding` shape. For criterion 3 assert exit 0 and empty `skillFrontmatter` (mirror the T43 assertion style).
- T30-T44 bodies stay as-is unless the helper signature forces a mechanical update.

Interfaces: `effortFixture(skills, oracle, operatorList, extra)` builds a fixture tree and returns `verifyContracts(root, overrides)`; `expectSkillFinding(report, named)` asserts exit 1 plus a `skillFrontmatter` entry ending in `: <named>`.

Prerequisite that has landed: U1 verifier (D2 finding strings, D3 fork gating). Shared resources: none. Paths owned: the one test file.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/workflow/scripts/contracts-verify.ts`. Reason: owned by landed U1; changing the verifier here would desync the lane. Exception: a revised brief from B.
- Do not edit any SKILL.md or `skill-effort-pins.test.ts`. Reason: owned by U1/U3; concurrent edits conflict at cherry-pick. Exception: none.
- Do not weaken any T30-T44 assertion (e.g. dropping a finding expectation to force green). Reason: they pin forked behavior the plan keeps. Exception: a revised brief from B.
- Do not invent new finding strings; use the exact landed strings from the verifier. Reason: the test must pin the real contract. Exception: a revised brief from B.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: exclusions protect landed U1, U3 ownership, unweakened assertions, and exact finding strings; every one yields only to a revised brief from B, and anything conflicting comes back as a mismatch with evidence.

## 6. Ordered steps

1. Update the `skillFile` helper with the `context` parameter (criterion 1).
2. Add the criterion 2 rejection test and criterion 3 acceptance test (criteria 2, 3, 4).
3. Run the test file for full green (criterion 5). Paste the tail output.
4. Run the scratch-base red demonstration and remove the scratch worktree (criterion 6). Paste the red output.
5. Run the section 7 command. Commit the one file.

Advisory size: about 1 file and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root after `bun install`:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted file for criteria 5-6: `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the section 7 command passes, and one commit holds exactly the test file. Paste the green output, the scratch-base red output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
