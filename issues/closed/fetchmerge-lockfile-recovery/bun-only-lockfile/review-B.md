# Review B: bun-only-lockfile

Base: e83d6a7a3b5254ae4724f999edb124c6690ee545
Reviewed head: e2d76b2dc

## Verification evidence

- `bun run test:fetchmerge-root-artifacts` → 125 assertions passed (observed in worker report; fixture diff inspected directly).
- `bun run hooks:parity` → 35 pass, 0 fail. `bun run contracts:verify` → contracts: ok. `bun run hooks:selftest` → 1454 pass, 0 fail.
- `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` → no matches; `package-lock.json` deleted from root.
- `PROTECTED_ROOT_ARTIFACTS` = five entries; `LOCKFILE_COMMANDS` = bun only; `CommandRequest` narrowed to `bun.lock`/`bun`.
- New fixtures verified in diff: failing-bun stub-PATH fixture asserts non-zero exit, `LockfileCommandError`, `bun.lock` halted, HEAD unchanged; clean-commit fixture asserts `git diff --name-only HEAD^ HEAD` is a non-empty subset of the five protected paths.
- `terminalApply` stub-PATH fix is correct: `PATH: dirname(git)` no longer hid `bun` (both in /usr/bin); git-only stub dir restores the intended launch-failure scenario.
- SKILL.md: five-artifact list, step 8 names `git reset --hard <pre_merge_sha>` with the sha from section 2 step 1, no `merge --abort` restore claim.
- No AREA.md files in the diff; AREA check vacuous.

## Findings

- F1 (Fix): `.claude/docs/commands.md:73` still reads "failures remain abortable with `git merge --abort`". This is the same false recovery claim the leaf exists to remove — design Q2 records that `git merge --abort` does not restore the tree once the connector has written manifests, and done-criterion 5 removes that claim from the skill doc. The user-facing commands doc now contradicts the corrected SKILL.md step 8 and the locked design. Repair: update line 73 to name `git reset --hard <pre_merge_sha>` consistent with SKILL.md step 8.

## Verdict

fix
