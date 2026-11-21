# Brief 2: site-design-chain tests 1-3 on chainTest (U2)

## 1. Goal
Move site-design-chain tests 1-3 from bare `test()` to the existing `chainTest` helper with measured limits (plan D4). A timeout then kills the nested run's whole process tree instead of leaving a dangling child.

## 2. Numbered acceptance criteria
1. In `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`, these three tests call `chainTest(import.meta.path, '<same name>', async () => { <same body> }, <limit>)`:
   - `the two stages run in order and pass on the committed packages`, limit `35_000`
   - `a broken fixture package halts the chain at chain-per-site-design-check`, limit `25_000`
   - `a missing copied package fails at the real save-check stage`, limit `30_000`
2. The test names and bodies are byte-identical to before. Only the call head and the closing `});` change, to `}, <limit>);`.
3. Above each limit, add one short comment in test 4's style giving the measured duration and the rule, for example `// Measured 17.0 s under a 15% CPUQuota throttle; limit 2x, rounded up to 5 s.` Measured durations: test 1 17.0 s, test 2 12.5 s, test 3 14.5 s.
4. `test` is removed from the `bun:test` import, since nothing else in the file uses it. `describe` and `expect` stay.
5. Test 4 (`the site-render stage ...`) and its 12_000 limit are untouched.

## 3. Read-first list
- `.claude/workspaces/seo/satellite-network/test/chain-test.ts`, the helper with signature `chainTest(file: string, name: string, run: () => Promise<void>, limitMs: number): void`.
- `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`, especially test 4 (line 95 onward) as the pattern to copy, including its trailing comment and limit.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
- Only `site-design-chain.test.ts`.
- Owned paths: that file. Must land first: nothing. Shared test resource: none.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/suite-load-floors-u2`, created at commit `5dc02de2a`.

## 5. Do-not, reasons and exceptions
- Do not change any test name, body or assertion. Tests are locked. This is a test-file edit, which A authorized in the plan as product scope (D4). Changing an expectation is a mismatch returned to A.
- Do not change `chain-test.ts` or any other limit. Other limits are out of scope (plan D6). Exception: none.
- Do not change the limit values. They come from measured runs. If wrong, return a mismatch with evidence.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit, then before returning `git reset --soft 5dc02de2a` and make the unit's one commit.
- Never stop processes by command-line pattern (`pkill -f`, `killall`).
Reasons restated: scope is plan D4 only, values are measured, and the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps
1. Run the setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit the file for criteria 1-5.
3. Run the targeted command in section 7. Expect exit 0 with 4 pass.
4. Commit once. The message must end with this trailer block, with no co-author line:
   `test(satellite-network): run site-design-chain tests 1-3 through chainTest with measured limits`
   blank line, then
   `Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts tests 1-3 moved to chainTest with limits from throttled runs (plan D4); names, bodies and expectations unchanged`
Advisory size: 1 file, under 8 turns.

## 7. Commands
`akrogon run-check --name u2-sdc -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`
Cite the printed `check u2-sdc: <exit> <path>` line. Read the log with `akrogon log <path>`.

## 8. Done-when, evidence and report
Done when the commit exists and the section 7 command is green. Return the commit ID and these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
