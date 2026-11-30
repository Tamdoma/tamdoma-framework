# Worker brief U2: launch-core recovery registry + spine + doc, wave 2

Worktree: `/home/ivan/.akrogon/worktrees/framework/gate-token-proof-u2` (detached at creation commit `c5ad4158aa`).

## 1. Goal

Implement plan decisions D5 (launch-core half), D6 and D7 of the gate-token-proof leaf, in `dev-build-emdash` only. Wave 1 (U1) has landed: `proveGate` now has the signature `(record, credentials, recordPath, deps?)` and writes the record on success; it is in your worktree already.

## 2. Numbered acceptance criteria

1. `LaunchDeps.proveGate` type gains `recordPath: string` as the third parameter (after `credentials`, before the optional deps object).
2. In `runLaunch`, the call `deps.proveGate(record, credentials, ...)` passes `recordPath` (already computed one line up in that function) as the third argument.
3. `--recover-gate-close` requires `--registry`: in `parseArgs`, the recover-mode branch refuses a missing `--registry` the same way it refuses a missing `--deploy-config`/`--evidence-dir` (CodedError USAGE, so the subprocess exits 2). Update the USAGE string in that branch to name `--registry <path>` as required.
4. In `cliMain`'s recover path: the default `recoverClientFactory` drops the `discoverSiblingRegistry(deployConfigAbs)` lookup — the registry is `registryOpt` directly (it is never null now, since parse refuses its absence; adjust the typing accordingly with the simplest correct code). The `discoverSiblingRegistry` function and the `REGISTRY_SIBLING_NAMES` constant are deleted entirely. In `defaultDeployPlaceholder`, the `?? deployConfigPath` fallback and its `discoverSiblingRegistry` use are deleted: `registryPath` comes from `input.registryPath` (always passed by cliMain; it stays optional in the input type, but there is no fallback — if absent, that is a programming error you may surface with the existing `validateRegistry`/`CodedError` path in the simplest way, e.g. reading `input.registryPath` as a required value; choose the fewest-lines correct form).
5. `spine.ts`'s `proveGate` replay stub accepts the third `recordPath` parameter in its signature (behavior unchanged: it still only sets `record.proofs.prove` and returns the recorded proof).
6. `dev-build-emdash/subroutines/launch/gate-close-recovery.md` gains a `registry_path` entry in `inputs.required` (type `path`, description in the style of `launch.md`'s registry_path: deploy accounts registry locating the gate credentials/account) and its command line becomes `bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --recover-gate-close --project <project_root> --registry <registry_path> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir>`.
7. The planned test file `.claude/skills/dev-build-emdash/test/route-cli.test.ts` passes fully through the command in section 7, including "route-cli recover-gate-close without --registry exits 2 naming the flag" and "route-cli recover-gate-close placeholder deploy reads the --registry registry". You write and edit NO test: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — the file you edit; the CLI section is near the end (`parseArgs`, `cliMain`, `defaultDeployPlaceholder`, `discoverSiblingRegistry`, `REGISTRY_SIBLING_NAMES`), the `LaunchDeps` type and `runLaunch`'s prove call are mid-file.
- `.claude/skills/dev-build-emdash/scripts/spine.ts` — the replay stub around line 421.
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` — the planned tests, your acceptance oracle; read what they expect, change nothing in it.
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` and `launch.md` (for the registry_path input style).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`
- `.claude/skills/dev-build-emdash/scripts/spine.ts`
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md`

Concrete changes:

a. `LaunchDeps.proveGate` signature: `(record: GateRecord, credentials: AccessCredentials, recordPath: string, deps?: {...}) => Promise<GateProof>`. The same shape already exists in `run-upgrade.ts` (U3's file — do not copy from or edit it, just mirror the type shape).

b. `runLaunch`: `const proof: GateProof = await deps.proveGate(record, credentials, recordPath, { fetch: fetchImpl, sleep: sleepImpl });` — `recordPath` is in scope already.

c. `parseArgs` recover branch: add `if (args.registry === "")` to the required-input refusal, update the USAGE string text to `required: --recover-gate-close --registry <path> --deploy-config <path> --evidence-dir <dir>` (keep the existing style), and update the `--recover-gate-close takes only ...` line to drop "optional" wording for `--registry` since it is now required.

d. `cliMain` recover path: `createCfRestClient` default becomes a direct read of `registryOpt` (rename/retype so the null case is impossible — parse guarantees it; simplest correct form, e.g. assert with the existing style or capture `registryOpt` after a guard). Delete `discoverSiblingRegistry` and `REGISTRY_SIBLING_NAMES`.

e. `defaultDeployPlaceholder`: `const registryPath: string = input.registryPath ?? <no fallback>` — since cliMain always passes it, the fewest-lines correct form is to make `registryPath` required in the input type of this module-private function and drop both fallbacks. Check no other caller passes it without a registryPath first (grep).

f. `spine.ts` line ~421: `proveGate: async (record: GateRecord, _credentials: AccessCredentials, _recordPath: string) => {` keeping the body unchanged.

Prerequisite chunks that must land first: U1 (already in your worktree). A parallel worker U3 edits `run-upgrade.ts` and `upgrade.test.ts` — you touch neither.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The planned tests are A's; a red or wrong one is a mismatch you return with evidence, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not touch `run-upgrade.ts`, `upgrade.test.ts`, anything under `dev-cf-workers-deploy/`, or any other subroutine doc. Reason: other units own them or they are out of scope. Exception: none.
- Do not keep any sibling-registry discovery anywhere: the decision is no fallback. Reason: the old discovery never matches the real registry path (#904). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft c5ad4158aa` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception.
- Restated: tests are locked, other units' files are off-limits, no fallback survives, no stash, no human-waiting commands, mismatches come back to A with evidence — the only exception to any of these is a revised brief from A.

## 6. Ordered steps

1. Read the CLI section of `launch-core.ts` (last ~250 lines), the `LaunchDeps` type, and `runLaunch`'s prove call; read the route-cli test file's recovery tests; read the subroutine docs.
2. Edit `launch-core.ts` per section 4 a-e (criteria 1-4).
3. Edit `spine.ts` per section 4 f (criterion 5).
4. Edit `gate-close-recovery.md` per section 4 criterion 6.
5. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (fresh worktree has no node_modules), then run the section 7 command; all tests pass. A red test after correct code is a mismatch return, not a test edit.
6. Commit your chunk as ONE commit on top of `c5ad4158aa` with message `feat(gate-token-proof): recovery requires --registry, prove call passes record path` and return the commit id. If you made intermediate WIP commits, `git reset --soft c5ad4158aa` first and commit once.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Targeted test command (run inside your worktree, from its root):

```
akrogon run-check --name u2-route-cli -- bun test --isolate --timeout=60000 ./.claude/skills/dev-build-emdash/test/route-cli.test.ts
```

Run it after your edits; all tests must pass (23+ tests, ~15 s). Keep output through that run-check invocation and cite the printed `check u2-route-cli: <exit> <path>` line in your report. You may also run `akrogon run-check --name u2-launch-suites -- bun test --isolate --timeout=60000 ./.claude/skills/dev-build-emdash/test/launch-recovery.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` to confirm the launch suites stay green with the new signature.

## 8. Done-when, evidence and report

Done when: criteria 1-7 hold, the targeted command is green, and the one commit exists. Report with pasted command results and the `check` line citations; link each criterion to its evidence. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
