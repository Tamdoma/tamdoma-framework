# Brief 2 — Unit 2: design-prep lane (design-prep.ts, replay readers, runbook row)

Worktree: `/home/ivan/.akrogon/worktrees/framework/leftover-pairs-reach-gate-u2`
Worker worktree creation commit: `04217cad5a` (detached HEAD).

## 1. Goal

Implement plan decisions D3, D4 and D5 of leaf `leftover-pairs-reach-gate` in the design-prep lane. Outcome: the design prep drops the blocked-row machinery entirely — no `blocked` key in `00-network/homepage-design-prep.json`, no reads or writes of `00-network/homepage-design-blocked.json`, redesign `gate_reasons` built from `operator_reasons` and live review reasons only. A packaged site whose repair is refused because its allowance is already spent this walk takes no repair unit, no consumption and no state file; prep prints one stdout line `design repair ignored for <site>: allowance already spent this walk` and exits 0 as before. The two replay readers drop the `blocked` field from their `DesignPrep` interfaces and their length checks, and the runbook's design row is rewritten.

## 2. Numbered acceptance criteria

1. `design-prep.ts` contains no reference to `homepage-design-blocked.json`, `BlockedVarietyRow`, `BLOCKED_VARIETY_ROWS_SCHEMA`, `mergeBlockedVarietyRows`, `blockedVarietyPath`, `writeBlockedRows`, `blockedRows` or `savedBlockedRows` — imports, constants, functions and call sites all deleted.
2. The written prep record holds only `needs_display_copy`, `needs_photo_gate`, `design_handoffs`, `network_plan_handoff`, `display_copy_handoffs` — no `blocked` key, ever.
3. The redesign `gate_reasons` assembly is `[...new Set([...(live review reasons)...])]` — the `savedBlockedRows` spread is gone; `operator_reason` stays unchanged in its own key.
4. The allowance re-check branch (`repair` possible but `holdsDesignRepairAllowance` false, non-rebind) prints exactly `design repair ignored for <site>: allowance already spent this walk\n` to stdout and continues to the next site — no `prep.blocked` push, no blockedRows push, no repair unit, no request consumption for that site.
5. `.claude/workflow/scripts/record-homepage-chain.ts`: `blocked: string[]` deleted from the `DesignPrep` interface (around line 425) and the `prep.blocked.length > 0` / `prepBind.blocked.length > 0` clauses deleted from the two emitted-prep validations (around lines 669 and 1033). `.claude/workflow/scripts/run-satellite-live-replay.ts`: `blocked: string[]` deleted from its `DesignPrep` interface (around line 1026) — it has no other use.
6. `.claude/workspaces/seo/satellite-network/runbook.md` line ~75 (`Homepage design or variety defects` row): delete `(site in 00-network/homepage-design-blocked.json)` — rephrase the trigger as exhausted design repair without naming the deleted file.
7. Type-level check: `bun run hooks:typecheck` (or the repo's typecheck) shows no new errors referencing `blocked` in the edited files.

Planned tests proving this unit (already in the branch — you write no test):

- `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the full file: refusal cases now assert the stdout ignore line; the new test `no blocked surface: the prep ledger drops the blocked key, redesign gate_reasons are live reasons only, and a spent site's request prints the ignore line` asserts all three of criteria 2–4 against a real prep run; F2/round-2 blocked-row cases are deleted; redesign `gate_reasons` expectations hold live review reasons only.
- `bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` — `blocked` is gone from the `Prep` interface and assertions.
- `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t rebind` — the rebind leg asserts stdout holds the ignore line.
- `bun test ./.claude/skills/dev-render-satellite/test/text-gate.test.ts -t 'ignores the repair request'` — same ignore-line assertion.

If a planned test is wrong or stays red once your product code is correct, return it as a mismatch — never edit a test.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the blocked machinery: imports at lines 84–86, `blockedVarietyPath`/`writeBlockedRows` at 218–228, `prep` literal at ~459, `blockedRows` at ~461, the `emitPlanOnly` `writeBlockedRows` call at ~501, `savedBlockedRows` at ~657, the allowance re-check branch at ~795–802, the `gate_reasons` assembly at ~836–846, the final `writeBlockedRows` call at ~1072 with its `servedRepairSites` comment block.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the exact new expectations, especially the `no blocked surface` test and the refusal cases' stdout assertions.
- `.claude/workflow/scripts/record-homepage-chain.ts` lines 419–445, 660–675, 1025–1045.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` lines 1018–1030.
- `.claude/workspaces/seo/satellite-network/runbook.md` line ~75.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`
- `.claude/workflow/scripts/record-homepage-chain.ts`
- `.claude/workflow/scripts/run-satellite-live-replay.ts`
- `.claude/workspaces/seo/satellite-network/runbook.md`

Chunks that must land first: none (wave 1). Parallel workers own `verify-rendered-review.ts` (unit 1) and `gather-network-state.ts` (unit 3) — do not touch those files. Interface note: unit 1 deletes `mergeBlockedVarietyRows`, `BLOCKED_VARIETY_ROWS_SCHEMA` and `BlockedVarietyRow` from `verify-rendered-review.ts` in the same wave; your deletion of the imports is exactly what makes the wave compatible. You consume no output of another unit.

Exact edits in `design-prep.ts`:

1. Delete the three blocked imports from `verify-rendered-review.js` (lines 84–86).
2. Delete the `blockedVarietyPath` constant, the `writeBlockedRows` function and its comment block (lines 218–228).
3. Delete `blocked: [] as string[],` from the `prep` literal and the `blockedRows` declaration.
4. Delete `await writeBlockedRows(blockedRows);` in `emitPlanOnly` — the prep write and exit stay.
5. Delete the `savedBlockedRows` declaration.
6. In the allowance re-check branch: replace `prep.blocked.push(siteId); blockedRows.push({...}); continue;` with `process.stdout.write('design repair ignored for ' + siteId + ': allowance already spent this walk\n');` followed by `continue;` (keep the existing comment truthfully updated — the bound is now an ignore, not a row).
7. In the redesign `gate_reasons`: drop the `...savedBlockedRows.filter(...).flatMap(...)` spread and update the comment above `redesign:` (gate_reasons are the pending review reasons still alive — nothing else).
8. Delete the final `servedRepairSites` computation and the `await writeBlockedRows(blockedRows, servedRepairSites);` call; the final `writeJson(... homepage-design-prep.json ...)` stays.
9. Sweep the file for any remaining `blocked` mention tied to this machinery and update stale comments.

Exact edits in the replay readers and runbook: per criteria 5 and 6. In `record-homepage-chain.ts` the validations keep their other clauses (`design_handoffs`, `needs_display_copy`, `needs_photo_gate`) — only the `blocked` clause drops out, with surrounding operators (`||`) kept syntactically valid.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. Planned tests red or wrong once your code is correct are a mismatch returned to A — the exception is a revised brief from A authorizing the change. Reason: tests are the planner's locked proof.
- Do not touch `verify-rendered-review.ts` even though you delete imports from it — unit 1 deletes those exports in parallel; your job is only the import lines in your own files. Do not touch `gather-network-state.ts`, the verify docs, or any file outside your four owned paths. Exception: none.
- Do not change the repair-redesign emission itself, the rebind path, `operator_named_sites` handling or the allowance check `holdsDesignRepairAllowance` — only the spent-allowance outcome changes (ignore line instead of blocked row). Exception: none.
- Do not leave a `blocked` key in the written prep JSON "for compatibility" — criterion 2 is exact. Exception: none.
- Do not run `git stash` in any form — every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior, create a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 04217cad5a` and make the unit's single returned commit, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, write no poll or sleep loop, run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, your own read/edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch, not a workaround. No human answers a seat's command and you read only your brief, so this rule reaches you only here; there is no exception.
- Stop no process by command-line pattern (`pkill -f`, `killall`); the pattern matches sibling workers' runs. Use `akrogon stop-run <run-id>` with the id the run line printed; report a run you cannot stop as stuck.

## 6. Ordered steps

1. Read `design-prep.ts` blocked machinery regions and the new expectations in `design-prep.test.ts` (criteria 1–4).
2. Apply the design-prep edits (criteria 1–4, step list above).
3. Apply the replay-reader and runbook edits (criteria 5–6).
4. Install dependencies in your worktree (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), then run `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — green required. Then `bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts`.
5. Run `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t rebind` and `bun test ./.claude/skills/dev-render-satellite/test/text-gate.test.ts -t 'ignores the repair request'` — green required. These can take minutes (render legs); run them in the foreground with generous timeouts.
6. Run `bun run hooks:typecheck` and confirm no errors reference your edited files (criterion 7).
7. Commit once on the detached HEAD, e.g. `feat(leftover-pairs-reach-gate): design-prep drops the blocked record and ignores spent-allowance repairs`. You change no test file — no `Test-Change:` trailer.

Advisory size: about 4 files and under 30 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```
bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
bun test ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t rebind
bun test ./.claude/skills/dev-render-satellite/test/text-gate.test.ts -t 'ignores the repair request'
bun run hooks:typecheck
```

Run them as written from your worktree root. You never run `akrogon verify` or the full changed-tests command — those belong to A.

## 8. Done-when, evidence and report

Done when: every acceptance criterion is met, the commands of section 7 pass (paste exit codes and summary lines), and one commit exists on the detached HEAD containing the whole unit. Report through `hc send t4qy` with your worker name in the subject, including the commit id, the report contents below, and any mismatch. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. At most a short excerpt is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
