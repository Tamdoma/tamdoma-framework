# Brief 4: envelope readers through the export (plan U4, wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/envelope-one-path-u4` (detached at the leaf head). Run `bun install --frozen-lockfile --backend=copyfile` there first (fresh worktree, no node_modules).

## 1. Goal

Point the two remaining literal `08-review/repairs.json` readers at the one exported path so every reader derives the envelope location from `reviewEnvelopePath` (landed on this head: `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`). Plan decision: every reader derives from the same function (design "Readers derive from the one function").

## 2. Acceptance criteria

1. `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`: `readReviewEnvelope` (~180) resolves the path through `reviewEnvelopePath(networkRoot)` instead of the literal `join(networkRoot, '08-review', 'repairs.json')`.
2. `.claude/skills/admin-satellite-discard/scripts/discard-update.ts`: the envelope `rm` (~133) uses `reviewEnvelopePath(networkRoot)`; `networkArtifactRoot` is already imported there — add `reviewEnvelopePath` to that same import.
3. `.claude/skills/admin-satellite-discard/SKILL.md` step 4 (line ~38): wording stays truthful — the script deletes the envelope at `08-review/repairs.json`; keep the sentence accurate (no literal-path requirement; adjust only if the line becomes stale).
4. No behavior change: both files keep their existing semantics (status reads only when the file exists; discard force-removes it).

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` ~178–185.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` ~8–20 (imports), ~130–135 (rm).
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — landed export.
- `.claude/skills/admin-satellite-discard/SKILL.md` ~36–40.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Must land first: U1 (already on this head).

Owned paths (this unit only):
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts`
- `.claude/skills/admin-satellite-discard/SKILL.md` (only if the step-4 line is stale after the change)

Shared test resource: none.

Match each file's existing import style: `gather-network-state.ts` already imports from `workspaces/seo/satellite-network/lib/...` or `_shared/libraries/...` — add `reviewEnvelopePath` to the `network-paths` import (create it matching style if absent). `discard-update.ts` already imports `networkArtifactRoot` from `../../../workspaces/seo/satellite-network/lib/network-paths` — add `reviewEnvelopePath` to that clause.

## 5. Do-not, reasons and exceptions

- No other literal `08-review/repairs.json` rewrites: fixtures that *plant* the envelope (`resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `satellite-review-records.test.ts`, `admin-satellite-discard/test/fixture.ts`, `cast-satellite-status-report/test/run-fixtures.ts`, `client-voice-spine.test.ts`) are writers of test state, not readers — leave them (plan D14).
- Do not touch `advance-phase.ts`, `batch-lane.ts`, `resolve-gate.ts`, `check-satellite-live-replay.ts`, `satellite-trial-ledger.ts`, `verify-rendered-review.ts`, `gate-repairs.ts` — owned elsewhere or unchanged by design.
- Edit no test file; return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `gather-network-state.ts` and `discard-update.ts`; check SKILL.md step 4 wording.
3. Run section 7 commands.
4. Commit as one commit.

Advisory size: 2–3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name status-report -- bun run test:cast-satellite-status-report`
- `akrogon run-check --name discard -- bun run test:satellite-update-discard`
- `akrogon run-check --name typecheck -- bun run hooks:typecheck`

Cite the printed `check <label>: <exit> <path>` lines. If a command fails for a cause outside your diff, record the failure and reason in the report; do not repair foreign code.

## 8. Done-when, evidence and report

AC1–AC4 met, both targeted commands and typecheck green. Commit ID in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
