# Plan: no-auto-install

## Decisions

- D1: Root `bunfig.toml` gains one table appended after the existing `[test]` preload table: `[install]` on its own line then `auto = "disable"`. The file holds nothing else. (Locked decision 1; key, location and value proven in readiness `root-install` P-root-1 and C probe.)
- D2: `.claude/settings.json` `hooks.PreToolUse`: the `Write` entry object and the `Edit` entry object each gain `"onFailure": "block"` after `"timeout": 5`, matching the Skill/Agent/browser shape. The `Bash`, `Read|Grep|Glob` and all PostToolUse/SubagentStart/SubagentStop/PostToolUseFailure entries stay byte-identical. (Locked decision 2.)
- D3: `.claude/docs/commands.md` `## Update Commands` `/admin-factory-update` section gains two facts: (a) the update path's reinstall runs only at the end of an applied update, not on the "Already at" no-op exit, on `--check`, or on the exit-2 local-edit stop; (b) a checkout with no root `node_modules` installs with `bun install --frozen-lockfile` run at the root. Attached to the line-23 paragraph ("The single framework-update command. ..."), which is the entry's reinstall claim. The Flags paragraph and the Transition paragraph stay. (Locked decision 3.)
- D4: Proof boundary: criteria 1 and 2 are observed from a scratch copy of the leaf head's committed files — `package.json`, `bun.lock`, `bunfig.toml`, plus `.claude/hooks` and `.claude/skills/_shared` for criterion 2 — with no `node_modules`, `cwd` = the scratch root for every `bun` run. This mirrors the charting probes (`issues/chart/consumer-tooling/forks/root-install.md`, P-root-1 and the hook-entry probe), which produced the expected error on Bun 1.4.5.
- D5: Criterion 3's preload-dependent file is `.claude/hooks/tests/block-ledger.test.ts`. Its C5 case asserts a spawned `pretool-bash-lease` ledger line carries `test_run: 'bun-test'`, which only exists because `spec-sandbox-preload.ts` sets `process.env.TAMDOMA_TEST_RUN ??= 'bun-test'`; without the preload that line reads `test_run: null` and C5 and C5-adjacent assertions (lines ~219, ~287, ~309) fail. It is inside `hooks:selftest` (`bun test ./.claude/hooks/tests`).
- D6: No new test files are written. Criterion 1: the plan's proof is "one real invocation recorded in the implementation report" — a direct product invocation, exempt from the new-test rule. Criterion 2: same form. Criterion 3: an existing test file proves it (D5). No `checks` command or existing test covers the Write/Edit `onFailure` flag itself; the design records that no test pins these entries' shape and the host-side refusal is cut (paid launch denied, row N5), so the flag's landed state is verified by reading the file, not by a run.

## Read-first paths

- `bunfig.toml` (worktree root)
- `.claude/settings.json`
- `.claude/docs/commands.md` (`## Update Commands`, lines ~20–30)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (what the `[test] preload` supplies)
- `.claude/hooks/tests/block-ledger.test.ts` (criterion-3 file)
- `.claude/hooks/infrastructure/block-ledger.ts` (`TEST_RUN_ENV`, `test_run` field)
- `package.json` (`hooks:selftest`, `framework:verify` script shapes; `sharp` dependency line ~266)
- `issues/chart/consumer-tooling/forks/root-install.md` (probe evidence, recorded limits)
- `issues/open/consumer-tooling/tool-installs/no-auto-install/readiness.yaml` (three charting proofs)

## Needed interfaces

- Bun `bunfig.toml` `[install] auto = "disable"`, read from the working directory only (recorded limit).
- Host `onFailure: "block"` semantics on PreToolUse hook entries; requires host ≥ 2.1.295 (recorded limit, existing Skill-entry contract #337).
- `akrogon run-check --name <label> -- <cmd>` for every kept proof command.

## Units and waves

Every wave holds exactly one unit: the run is serial-solo; A implements the plan itself with no workers.

- Wave 1 — U1: Edit `bunfig.toml` (D1), `.claude/settings.json` (D2), `.claude/docs/commands.md` (D3). Owned paths: those three files. No shared test resource, no prerequisite.
- Wave 2 — U2: Proof and report. Run criterion-1, criterion-2 and criterion-3 proofs in that order (each needs U1's committed `bunfig.toml`: criteria 1–2 copy the committed file, criterion 3 runs the worktree root `bun test`), then write `implementation/report.md` sections for all three. No owned product paths; uses the scratch-copy fixture in `/tmp` (own creation, deleted after).

## Done-criteria, verification and condition checks

### Criterion 1

Observation: real boundary is `bun` run from a checkout root holding this leaf's `package.json`, `bun.lock`, `bunfig.toml`, no `node_modules`. Before: missing package silently auto-installs from Bun's cache (sharp wasm hang, #803). After: `error: Cannot find package 'sharp'`, exit non-zero at once. Catches: the product failure — silent 33-minute cache install — plus a wrong-table/misnamed-key edit silently no-op'ing under `bun test`.

- Proof command (run from the scratch root after copying `package.json`, `bun.lock`, `bunfig.toml` from the committed head, no `node_modules`): write `script.ts` holding `import sharp from 'sharp';` then `akrogon run-check --name crit1-sharp-refuse -- bun script.ts`; record command, `bun --version` output, stderr naming `'sharp'` and non-zero exit in `implementation/report.md`.
- Size: seconds. Rerun trigger: none standing — the proof is a recorded invocation, not a kept test; it reruns only if the criterion's result is challenged with a new head.
- Condition checks: D1's only reachable break points are (a) `[install]` written under the wrong table or wrong key — caught by this same run returning a non-zero exit that names the package, since a no-op edit would let sharp load from the cache and hang or pass the import; (b) Bun not reading the file because the command ran from a subdirectory — excluded by D4 (cwd is the scratch root, the recorded limit is named in the report). No separate deliberate-break case is needed: the proof is itself the negative observation, and a false-green version of it (setting absent) is the charting probe's 60-second timeout already recorded in `root-install.md`.

### Criterion 2

Observation: same checkout kind plus `.claude/hooks` and `.claude/skills/_shared`. Before: the Write/Edit hook command exits non-zero but `onFailure` defaults to allow, so a Write proceeds off a failed hook. After: `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/index.ts"` run from the scratch root exits non-zero naming the missing package (`Cannot find package 'js-yaml'` per the C probe), and the settings entries carry `"onFailure": "block"` so a conforming host blocks the tool call.

- Proof command: copy `package.json`, `bun.lock`, `bunfig.toml`, `.claude/hooks`, `.claude/skills/_shared` from the committed head into scratch (no `node_modules`), then from the scratch root `CLAUDE_PROJECT_DIR=<scratch> akrogon run-check --name crit2-hook-refuse -- bun "$CLAUDE_PROJECT_DIR/.claude/hooks/index.ts"`; record command, Bun version, exit status and the output naming the missing package in `implementation/report.md`.
- Size: seconds. Rerun trigger: none standing, same form as criterion 1.
- Condition checks: the criterion's named result is the hook command's non-zero exit; D2's flag is what a host does with that exit, and the host refusal itself stays unproven (cut, recorded limit) — the report states this. The reachable break is the same as criterion 1's (a) plus the hook's own path: the hook entry imports `js-yaml` before `index.ts` can run its allow/block paths, so the run failing with a different error (e.g. `MODULE_NOT_FOUND` on a script path) would not name the package — the proof requires output naming a package, which pins the failure to the install step, not the hook internals.

### Criterion 3

Observation: root `bunfig.toml` holding both `[test] preload` and `[install]` still loads the preload. Boundary: `bun test` on `.claude/hooks/tests/block-ledger.test.ts` from the worktree root. Before (without `[install]`): file passes (existing green). After: file still passes — the new table neither breaks bunfig parsing nor stops the preload.

- Proof command: `akrogon run-check --name crit3-preload -- bun test ./.claude/hooks/tests/block-ledger.test.ts` from the worktree root.
- Size: seconds-to-minutes (subprocess-heavy file; C5's 'bun-test' assertion is the load-bearing preload dependency, D5). Rerun trigger: none standing; the file stays inside `hooks:selftest`, so every `framework:verify` re-observes it.
- Condition checks: the file asserts preload-supplied state (`test_run: 'bun-test'`, `TAMDOMA_TEST_RUN`), so a parse break in the new bunfig or a preload that stops loading fails the file; the "still loads" condition is checked by the pass itself plus the preload-dependency named in D5 (the assertion fails without the preload's env). No earlier wave unit can reachably break this file — U2 owns no product paths.

## Docs and agents affected

- `.claude/docs/commands.md` — one line each on update-path install timing and the manual `bun install --frozen-lockfile` step (U1).
- No agent file, SKILL.md, or other doc is affected: the only other `node_modules` mention found (`dev-cf-workers-deploy/SKILL.md`) describes its own runtime pin, not install policy.

## Recorded limits (carried from the design, stated in the report)

- Bun reads `bunfig.toml` from the working directory only; runs started from a subfolder keep the default and are outside this leaf's effect.
- The Write/Edit `onFailure: "block"` refusal relies on hosts ≥ 2.1.295; the host-side block is not observed by this leaf (paid launch denied at charting).
- A consumer with local edits in `bunfig.toml` meets the updater's local-edit stop on this release (pre-existing ownership, unchanged).
- Open worktrees of this repository without `node_modules` refuse Write, Edit and Skill until `setup` (`bun install --frozen-lockfile --backend=copyfile`) runs there; `implementation/report.md` names the step.

## Implementation notes

None yet.
