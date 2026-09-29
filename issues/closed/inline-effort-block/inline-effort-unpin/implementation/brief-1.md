# Brief-1: verifier fork-gating + unpin 8 skills (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inline-effort-unpin-u1`. All paths below are relative to that root. Commit only your chunk on the detached HEAD when done.

## 1. Goal

Land plan D1 + D2 + D3 atomically: delete the `effort:` line from the 8 script-lane SKILL.md files plus 2 nested library SKILL.md files flagged by the same rule (see section 4), make `contracts-verify.ts` reject `effort` without `context: fork` and skip effort checks for inline skills, and drop the 4 unpinned names from both oracle tables.

## 2. Numbered acceptance criteria

1. `grep -c '^effort:'` prints `0` for each of the 8 skills (`admin-factory-update`, `admin-project-status`, `admin-apply-framework-update`, `admin-schema-sync`, `admin-project-init`, `admin-select-blueprint`, `admin-select-extensions`, `dev-build-redirects`) and each of the 2 nested library files (`.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`, `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`). Every other frontmatter line in those files is unchanged (`model`, `lane: script` stay).
2. `bun run contracts:verify` exits 0 in this worktree.
3. `EFFORT_ORACLE` and `OPERATOR_2026_09_23` in `.claude/workflow/scripts/contracts-verify.ts` contain none of `admin-project-status`, `admin-factory-update`, `admin-apply-framework-update`, `admin-schema-sync`. The `SCRIPT_LANE_SKILLS` set keeps all 8 names.
4. Red-then-green: with the new verifier in place but frontmatter still pinned, `bun run contracts:verify` exits 1 and lists 10 `effort pinned without context: fork` findings (8 script-lane + 2 nested library files; paste output). After the frontmatter edits, criterion 2 holds. This is the fail-first evidence for the rejected class.
5. Every `context: fork` skill keeps its current `effort` value (verify with `git diff --stat` showing only the 11 owned files, and a grep that no forked SKILL.md lost its effort line).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/contracts-verify.ts:289-329` (`checkSkillFrontmatter`; copy the existing `model pinned without effort` push at :323-325 as the pattern for the new finding, including the final `.sort()`)
- `.claude/workflow/scripts/contracts-verify.ts:343-384` (oracle tables; delete exactly the 4 entries from each)
- `.claude/workflow/scripts/contracts-verify.ts:385-432` (`collectEffortOracleFindings`; add `forked: fm['context'] === 'fork'` to the skill record at :401-407 and gate the effort findings at :418-429)
- One frontmatter sample: `.claude/skills/admin-project-status/SKILL.md:1-10`

## 4. Change list and needed interfaces

Files owned by this unit (11 total, no other unit touches them):

- `.claude/workflow/scripts/contracts-verify.ts`:
  - In `checkSkillFrontmatter`, after the libraries block: push `` `${rel}: effort pinned without context: fork` `` when `fm['effort'] !== undefined && fm['context'] !== 'fork'`. Change the existing model finding to fire only when `fm['context'] === 'fork'`.
  - In `collectEffortOracleFindings`: add `forked` to the skill record type and push; wrap the `missing-effort` / `effort-mismatch` / `non-medium-without-basis` block so it runs only when `skill.forked` is true. Leave `missing-model` / `model-mismatch` applying to every skill. Keep the function signature unchanged.
  - Delete the 4 entries from `EFFORT_ORACLE` and the same 4 from `OPERATOR_2026_09_23`.
- The 8 SKILL.md files listed in criterion 1: delete the single `effort:` line in each.
- The 2 nested library SKILL.md files from criterion 1: delete the single `effort:` line in each. Reason: the frontmatter walker scans every SKILL.md except `_template`, so the locked D2 rule flags their `effort: low` pins (stale `model: claude-opus-4-8`, never-dispatched reference docs, same unenforceable class). Deleting the lines keeps D2 universal with no exemption; an exemption would contradict D2 as written. (`impeccable-design-contract/SKILL.md` also contains an `effort:` line but under a second frontmatter block the parser never reads — leave it untouched.)

Interfaces: `extractFrontmatter(content)` returns parsed frontmatter where `fm['model']`, `fm['effort']`, `fm['context']` are plain values; inline skills have no `context` key. `toExitCode` already returns 1 on any `skillFrontmatter` entry.

Prerequisites: none (first unit). Shared resources: none.

## 5. Do-not, reasons and exceptions

- Do not touch the effort guard, effort evidence, or pretool/posttool skill files (`effort-guard.ts`, `effort-evidence.ts`, `pretool-skill.ts`, `skill-completion.ts`, etc.). Reason: sibling leaf `effort-failure-heal` owns them; crossing over causes merge conflicts. Exception: none.
- Do not change `context`, `lane`, `model`, or any non-`effort` line in the 8 SKILL.md files. Reason: D1 fixes the edit to one line; anything more breaks AC1/AC5. Exception: none.
- Do not edit either test file (`contracts-verify.test.ts`, `skill-effort-pins.test.ts`). Reason: owned by U2/U3; concurrent edits conflict at cherry-pick. Exception: none, not even to "fix" a red pins test (it goes red until U3 lands; that is expected and out of your scope).
- Do not change any function signature in `contracts-verify.ts`. Reason: tests call `verifyContracts`/`collectEffortOracleFindings` with the current shapes. Exception: a revised brief from B authorizing the change.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: exclusions protect the sibling leaf, the one-line D1 edit, U2/U3 file ownership, and stable signatures; every one yields only to a revised brief from B, and anything conflicting comes back as a mismatch with evidence.

## 6. Ordered steps

1. In `.claude/workflow/scripts/contracts-verify.ts`, implement the D2 findings and D3 oracle/fork changes (criteria 2, 3).
2. Run `bun run contracts:verify`; confirm exit 1 with 8 `effort pinned without context: fork` findings (criterion 4, red evidence). Paste the output.
3. Delete the `effort:` line in each of the 10 SKILL.md files (criterion 1).
4. Rerun `bun run contracts:verify` for exit 0 (criterion 2, green evidence). Run the criterion 1 grep loop and the criterion 5 `git diff --stat` + forked-effort grep.
5. Run the section 7 command. Commit all 11 files in one commit.

Advisory size: about 11 files (10 one-liners) and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root after `bun install`:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the section 7 command passes, and one commit holds exactly the 11 files. Paste the red output, the green output, the grep outputs, `git diff --stat` against the base commit, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
