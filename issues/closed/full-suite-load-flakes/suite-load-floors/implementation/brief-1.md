# Brief 1: suite timeout floors (U1)

## 1. Goal
Give two package.json test scripts a measured `bun test --timeout` floor (plan D1-D3), so their slow subprocess-chaining cases stop timing out at bun's 5000 ms default under load.

## 2. Numbered acceptance criteria
1. `test:technical-page-inventory` reads exactly `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/`.
2. `test:homepage-design` has `--timeout=70000` inserted right after `--isolate`, with every path argument unchanged and in the same order.
3. No other line of package.json changes. package.json still parses as JSON.
A runs the throttled and unthrottled criterion proofs. You run none of them.

## 3. Read-first list
- `package.json` line 44 (`test:technical-page-inventory`) and line 200 (`test:homepage-design`).
- Pattern to copy: `package.json` line 53 `"test:form-delivery": "bun test --isolate --timeout=120000 ..."`.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
- `package.json`: the two script strings above. Nothing else.
- Owned paths: `package.json` (these two scripts only). Must land first: nothing. Shared test resource: none.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/suite-load-floors-u1`, created at commit `5dc02de2a`.

## 5. Do-not, reasons and exceptions
- Do not touch any other script or timeout. The operator foreclosed a global timeout raise. Exception: none.
- Do not edit any test file. Tests are locked after planning. A wrong test is a mismatch returned to A.
- Do not change the values 45000 and 70000. They come from measured runs in plan.md. If you think they are wrong, return a mismatch with evidence. Exception: a revised brief from A.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit, then before returning `git reset --soft 5dc02de2a` and make the unit's one commit.
- Never stop processes by command-line pattern (`pkill -f`, `killall`).
Reasons restated: the floors are operator-ruled per-suite values, tests are A's, and the stash is shared across worktrees. The only exception is a revised brief from A.

## 6. Ordered steps
1. Edit `package.json` for criteria 1 and 2.
2. Check criterion 3: `git --no-pager diff` shows exactly two changed lines, and `bun -e 'JSON.parse(await Bun.file("package.json").text())'` exits 0.
3. Commit once: `test(load): floor technical-page-inventory and homepage-design timeouts from throttled runs`. Use no co-author line.
Advisory size: 1 file, under 6 turns.

## 7. Commands
No targeted test command. Run only the JSON parse check in step 2.

## 8. Done-when, evidence and report
Done when the commit exists and step 2 holds. Return the commit ID and these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
