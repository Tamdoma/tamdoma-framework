# Implementation report: output-dirs-after-admission

Mode: serial-solo (one unit, A implemented with no workers).
Base: 4eb9edec683936980a17d0847b046959c891e41b (refresh: `git fetch origin` + rebase onto origin/main, branch already up to date, no movement).
Committed head: 29eed185638b0bea7a68effab3835100328048f4.

## Commits
- 84fab8097 test correction (Test-Change trailer). In criterion 3, the retry used a new session ID, and the session lease the failed attempt took refused it. The lease is taken before admission and stays unchanged under admission 1.2. Real output: `[tamdoma][BLOCK][session-lease] Session sess-out-mkdir-fail holds the orchestration lease` (implementation/check-criteria-1792159200955-1656715.log). The retry now reuses the session with a new tool use ID.
- 29eed1856 product change.

## Changed files
- `.claude/hooks/pretool/pretool-skill.ts`: `runAdmission`. Directory creation moved inside the `try`, after `openDeclaredOutputAuthority` and before `storeExpectedPin` (D1). A mkdir failure throws `Could not create declared output directory <target>: <error>` (D3). The catch calls `abandonDeclaredOutputWindow(windowKey)` when the window opened (D4, D5). The comment was updated (D9). The outside-repo skip is unchanged (D8).
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: new `abandonDeclaredOutputWindow`. It deletes the window and the `skill_dispatches` record for the key in one strict mutation (D4).
- `.claude/hooks/infrastructure/hook-state.ts`: re-export.
- `.claude/workflow/orchestrator.md:9`: Skill lane order now says the hook opens the window and then creates the directories. No other doc is affected.

## Proof (all on 29eed1856 unless noted)
| Criterion | Command | Result |
|---|---|---|
| 1, 2, 3, 4, 5 | `akrogon run-check --name criteria -- bun test --timeout=30000 ./.claude/hooks/tests/pretool-skill.test.ts` | exit 0, 44 pass (check criteria: 0 implementation/check-criteria-1792159244809-1666076.log) |
| 3 deliberate break (abandon call removed, working tree only, reverted) | `... pretool-skill.test.ts -t 'cannot be created'` | exit 1, `error: failed attempt leaves no declared-output window` (check red-break-abandon: 1 implementation/check-red-break-abandon-1792159226685-1663392.log) |
| regression | `akrogon run-check --name window-slot -- bun test --timeout=30000 ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts` | exit 0 (implementation/check-window-slot-1792159241885-1664766.log) |
| checks.cheap | `akrogon verify` | `verify leaf 29eed185638b0bea7a68effab3835100328048f4: green` (implementation/check-cheap-1792159273612-1667566.log), wall 27s |

Red evidence from plan.synthesis stays as recorded in plan.md.

## Limitations
- The session lease taken by a refused dispatch is unchanged, as admission 1.2 requires. A retry from a different session within the idle window is still refused by the lease, not by this leaf's state.
- The `overlap_roots` stamps from a failed attempt are not removed (plan D9 limitation).
- No criterion is unverified.

## 2026-10-16 check.fix (red merge, F2)
Prior reviewed base/head: 4eb9edec6 / 29eed1856 (B's check.repair added a94903351).
Rejected run: merge attempt 3f7a4e55, base 4eb9edec683936980a17d0847b046959c891e41b, head a94903351a06816491a1b3d5f45ebcf0a0fc059a. Recorded command: the configured `merge_checks.verify` (`bun run framework:verify` under flock/guard). Result: red (implementation/check-verify-1792159527722-1699374.log).
Refresh: fetched origin and rebased onto origin/main. No movement, base still 4eb9edec6.

- Reproducing command: `bun test --timeout=30000 ./.claude/hooks/tests/validate-handoff-schema.test.ts`. Red on a94903351: 327 pass, 1 fail, `pretool-skill creates declared output directories before enforcement` (check repro: 1 implementation/check-repro-1792159573074-1764859.log).
- Repair d61a8993b: deleted that case, with a Test-Change trailer. It required directories after a dispatch that handoff-schema refuses, and brief criterion 1 forbids that. `pretool-skill.test.ts` keeps the refusal case ("an enforcement-blocked dispatch creates no output directory ...") and the admitted case ("an admitted dispatch has its output directories inside the open window ...").
- Rerun on d61a8993b (base 4eb9edec6): the reproducing command exits 0 (check repro-rerun: 0 implementation/check-repro-rerun-1792159589401-1789001.log).
- Criteria rerun on d61a8993b exits 0 (check criteria: 0 implementation/check-criteria-1792159592985-1790965.log).
- `akrogon verify` on d61a8993b: `verify leaf d61a8993be0d427a3c850d85e05d8a7d521db09e: green` (implementation/check-cheap-1792159621506-1795004.log), wall 28s.
- Handed-off base/head: 4eb9edec6 / d61a8993b. The repair is a94903351 to d61a8993b.
