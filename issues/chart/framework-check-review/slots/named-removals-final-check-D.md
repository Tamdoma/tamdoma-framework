# named-removals final-shape check, slot D

Round: operator reply 2026-11-13T12:14:55Z. HEAD 81ee7dd920. No repo file edited apart from this return. No paid call, no model launch. Disagreements only.

Tier for every line below is better-than-training (code read at HEAD plus free probes I ran on 2026-11-13) unless a line says otherwise.

## 1. Does the correction keep the approval?

- K1: disagree in one place, F1. The rest agrees.
- K2: agree. It narrows nothing and widens nothing. One recording gap, F6, is not a conflict with the approval.

**F1. K1 does not yet meet the lock as worded.** The lock says the hook stays until a rule keeps every known launch form refused. K1 itself lists a launch route that the old rule refuses and K1 passes (the copy). My probe adds four more of the same kind (F2). So K1 as written is "every known launch form that names an interpreter word", which is narrower than what the operator approved. Either the operator accepts the stated costs by name, or the hook stays. A may not settle this under the c2 reply, because the reply accepted 1a with the lock, not the cost list.

## 2. K1 forms

Probe: a pattern test with the two K1 regexes copied from A's probe.ts, run with `bun pat.ts` in my scratchpad, deleted after the run. It tested text only. No hook ran and the real script was never launched.

**F2. Launch routes the old rule refuses and K1 passes** (regressions, all `old=refuse new=pass` in my probe):

| Code | Command | Note |
|---|---|---|
| F2a | `install -m 755 .claude/workflow/scripts/select-mockup.ts .claude/workflow/scripts/sm && .claude/workflow/scripts/sm select` | One call. Copy, mode and launch together, no listed word. The shebang supplies `bun`. Launch mechanism proven on a scratch file: `install -m 755 sel-probe.ts x-copy && ./x-copy` printed `RAN sel-probe main`, exit 0. The copy must sit in the same folder because the script imports `./lib/mockup-import` and `../../hooks/...` (select-mockup.ts lines 28 to 34). |
| F2b | `ln -s $PWD/.claude/workflow/scripts/select-mockup.ts /tmp/x.ts`, then `bun /tmp/x.ts` in a later call | Same class as the stated `cp` cost. A symlink keeps the relative imports working from any folder, which a `/tmp` copy does not. Later-call launch unproven (not run). |
| F2c | `setfacl -m u::rwx <script> && ./<script>` | Mode change without the word `chmod`. Unproven beyond the pattern result. |
| F2d | `claude -p "run .claude/workflow/scripts/select-mockup.ts select ..."` | The new session has no `agentId`, so the hook passes its `bun` call. Pattern result only. Not run, since it is a model launch. |
| F2e | `./node_modules/.bin/esno <script>` | `\bnode\b` does not match `node_modules`, and `esno` and `jiti` are not in the list. Pattern result only. Neither tool is confirmed installed here. |

None of F2a to F2e is something an honest helper types by habit. They matter only because the lock says "every known launch form".

**F3. Launch forms an honest helper could type that pass under both rules** (not regressions, `old=pass new=pass`):

- `bun .claude/workflow/scripts/select-mockup select --variant 2` (no extension)
- `cd .claude/workflow/scripts && bun run select-mockup`
- `bun .claude/workflow/scripts/select-mock*`
- `bun -e "await import('./select-mockup')"` reaches the module but does not launch it, because the script guards on `import.meta.main` (line 479). Not a launch.

Proof that Bun resolves the first three, on a scratch file `dir/sel-probe.ts`: `bun dir/sel-probe`, `bun ./dir/sel-probe`, `bun run sel-probe` and `bun sel-prob*` each printed `RAN sel-probe main`, exit 0. The fix is one character: match `/select-mockup\b/` in place of `/select-mockup\.ts/`. That closes the first two under K1 and costs nothing on the 7 recorded rows, which all carry the full name. The glob form stays open, same class as the variable-built name K1 already states.

**F4. Reads K1 still refuses that the stated costs do not name** (all `old=refuse new=refuse`):

- `bunx tsc --noEmit <script>` and `bun build <script> --no-bundle | head`. A helper that type-checks or bundles the one file. Not a launch.
- `bun run hooks:typecheck 2>&1 | grep <script>`. The project's own type-check command from CLAUDE.md, filtered to this file.
- `bun test .claude/hooks/tests/selection-import.test.ts 2>&1 | tail; grep -n stageImport <script>`. Covered by the stated "read chained with an unrelated bun command", listed here because it is the common shape for an implementing helper.
- `cd /home/ivan/Work/wt/bun-upgrade && cat <script>`. A read from any folder whose path holds one of the twelve words as a whole word. Hypothetical path, pattern result only.
- `git commit -m "docs: note bun runs select-mockup.ts"`.

These do not break the approval. 1a promised that a helper "that only reads the file passes", and the first two are reads by that meaning, so the work order should name them as accepted false refusals.

Reads that K1 newly passes, confirmed: `grep -rn "select-mockup.ts" . --exclude-dir=node_modules` and `git log --oneline -5 -- <script>; git status --short; ls node_modules | head`. `node_modules` is safe because `_` is a word character.

**F5. Agree on the `chmod` reasoning, with one fact added.** The working file is `-rw-r--r--` and tracked as 100644. `git config core.fileMode` is `false` in this repo, so a mode change on the file would not show in `git status`. `git update-index --chmod=+x` is refused by K1 (`old=refuse new=refuse`).

## 3. K2: reach and stop

Agree that the flag can reach the session and that nothing in the path retries. Evidence:

- `claude --help` on the installed 2.1.323 lists `--max-budget-usd <amount>`, "only works with --print". `buildArgv` always passes `-p` (session-trace.ts, `buildArgv`).
- `SkillLaunch` has no budget field today and `buildArgv` is the only place the argv is made, so the leaf adds one optional field and one push. `session-trace-argv.test.ts` compares the full argv for launches without the field, so the push must be conditional to keep it green. Seven other proof scripts call `buildArgv` and stay unchanged with an optional field.
- The capture makes one `launchSkillSession` call (capture-analysis-validation.ts line 158). `acceptConsumerTrust` and `createAcceptanceConsumer` spawn `bun install` only, no `claude`. No retry loop exists in the capture script or in `runSession`.
- `LAUNCH.allowedTools` is Read, Write, Glob, Grep, Bash with `skipPermissions: false`, so the session has no Skill or Task tool and starts no child session whose cost could sit outside the cap.
- Model-knowledge only: that the CLI parses `--max-budget-usd 2` correctly when it follows the variadic `--allowedTools` list. No free probe can show it. Putting the flag before the prompt removes the question.

**F6. A budget stop erases its own cost record.** Per the P3 observation the capped run exits 1 with the result JSON on stdout. `launchSkillSessionAsync` throws on any non-zero exit with stderr only (`'session-trace: claude exited ' + exitCode + ': ' + stderr.slice(0, 2000)`), before it writes `result-<session>.json`, and `runSession` deletes its temp folder in `finally`. So after a stop at the cap, `total_cost_usd` and `subtype: error_max_budget_usd` are lost. The stop still works. What fails is the proof of what was spent against the USD 15 cap, in the one case where spend is highest. The leaf should keep stdout on the non-zero path for this launch.

Same gap on the 30-minute timeout path (`SESSION_TIMEOUT_MS = 1_800_000`, `proc.kill()`): spend is capped by the flag but not recorded.

## 4. Other conflicts with Taken or the lock

- F1 above is the only conflict.
- K2 wording: Taken says "tool-enforced stop of USD 2". K2's "ends at the first turn boundary after USD 2" matches the P3 record and is a fair reading. Agree. With recorded sessions at USD 0.57 to 0.72, one extra Sonnet turn past the cap is cents.
- K1 "main session is unaffected": agree, the `agentId` test is unchanged.

## Read and skipped

Read: the brief. named-removals.md `## Question` and `## Taken`. pretool-bash-lease.ts in full. session-trace.ts from `runSession` through `launchSkillSession`, plus the `SkillLaunch` and `SessionRecord` types. capture-analysis-validation.ts constants and `main`. session-trace-argv.test.ts. A's probe.ts. select-mockup.ts import lines and its `import.meta.main` guard. `claude --help` budget line.

Skipped: named-removals.md `## Findings`. rows.json (A's probe was not re-run). run-harness-proof.md P3 (taken from the brief). The bodies of `createAcceptanceConsumer` and `acceptConsumerTrust` beyond a search for `claude` launches. Client repos, so the script's mode there is unchecked.
