# U3 brief: verify-network deployed remedy names the swap command

## 1. Goal

Implement plan decision D10: in `.claude/skills/write-satellite-content/scripts/verify-network.ts`, the remedy for a deployed site's uncovered withdrawn-dilutor row names the swap command, same as a never-deployed row. The `'publish cadence'` text and the deployed/never-deployed ternary go away.

## 2. Numbered acceptance criteria

1. The `VERIFY_WITHDRAWN_DILUTOR_LINK` halt remedy (around line 2755) emits `'<site> run predeploy-dilutor-swap.ts <networkId> <url>'` for every row regardless of `row.deployed` — the deployed/never-deployed ternary collapses to the single never-deployed form.
2. The `dilutor_withdrawn:` log line (around line 2877) likewise always prints `run predeploy-dilutor-swap.ts <networkId> <url>`; `'publish cadence'` disappears from the file.
3. The comment above the halt (around line 2747-2749) is updated to say the remedy names the predeploy opener on never-deployed and deployed sites alike.
4. `.claude/workspaces/seo/satellite-network/runbook.md` line 49 (`verify-network` paragraph): the remedy sentence is updated — currently ends `predeploy-dilutor-swap.ts <network_id> <url>` on a never-deployed site, publish cadence on a deployed one` — it must name the command for deployed rows too (e.g. `the same command on a deployed one`). Do not touch the `predeploy_dilutor_swap` paragraph (line 47) or the `rebalance_dilutors` paragraph (line 51); another unit owns them.
5. No other changes. `row.deployed` may stop being read at those two emit sites; if `deployed` is still used elsewhere in the row object, leave the field.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` lines ~2740-2770 and ~2870-2885 — both emit sites.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the `withdrawn link halt` describe (~line 6500); the updated test expects `'predeploy-dilutor-swap.ts verify-test-2026-01 https://dead.example/withdrawn'` in stderr and asserts `'publish cadence'` is absent.
- `.claude/workspaces/seo/satellite-network/runbook.md` line 49.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading before editing.

## 4. Change list and needed interfaces

- Own: `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/workspaces/seo/satellite-network/runbook.md` line 49 only.
- No interface changes; text-only change to two emit sites plus one comment plus one doc sentence.

## 5. Do-not, reasons and exceptions

- Do not touch tests — the planned test update is already committed on the branch. Exception: none.
- Do not touch `row.deployed` computation or any other logic — only the two emit strings and the comment. Exception: none.
- Do not touch runbook lines 47 or 51 — owned by unit U2 (wider conflict). Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory: 2 files, under 8 turns.

1. Edit the two emit sites to drop the ternary; update the comment.
2. Edit runbook line 49's remedy sentence.
3. Run the command in section 7; the criterion-1 test must go green, the rest of the withdrawn-link-halt describe and file stay green.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — fully green.

## 8. Done-when, evidence and report

Done when the verify-network test file is fully green on your worktree HEAD commit and `'publish cadence'` no longer appears in `verify-network.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
