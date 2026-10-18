# Brief 1 — U1: launch-core preflight stops writing deploy.yaml

## 1. Goal

Plan D1. `runLaunchPreflight` in `.claude/skills/dev-build-emdash/scripts/launch-core.ts` keeps its checks and evidence but no longer writes `worker.runtime: emdash` or `review.mode: off` into deploy.yaml. Evidence reports the unchanged config.

## 2. Acceptance criteria

1. After a passing `runLaunchPreflight`, the deploy config file is byte-identical to before the call (both when a `review` block exists and when it is absent).
2. `preflight.json` keeps every existing field; `runtime` reports `config.worker.runtime ?? "static"` and `reviewMode` reports `config.review.mode`, omitted when there is no review block.
3. The import guard behavior is unchanged: verified `launch.json` + non-emdash runtime halts `LAUNCH_PREFLIGHT_FAILED`; `worker.runtime: emdash` in the config passes.
4. `subroutines/launch/launch-preflight.md` no longer claims preflight writes `worker.runtime: emdash` into the deploy config.

Planned tests already in the leaf diff (do not edit): `AC3 complete`, `AC3 review absent stays absent and reviewMode is omitted`, `conversion failing after a passing preflight leaves deploy.yaml byte-identical`, `AC1 import guard` in `test/launch-preflight.test.ts`, and `route-cli preflight writes preflight.json on success` in `test/route-cli.test.ts`. All were committed red on the leaf branch; your change turns them green.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `runLaunchPreflight` at ~:135-258; the write block at :231-239; the evidence object at :241-256; the file docstring at :1-26; the comment at :80-83.
- `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md` — line 49 claim to fix.
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` — the planned assertions.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`
- `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md`

Changes:
- Delete the `nextConfig` construction and `await writeFile(deployConfigPath, dumpYaml(...))` (currently ~:232-239) together with their `// Persist runtime + review mode...` comment. Check whether `dumpYaml` remains used in the file; if not, remove it from the js-yaml import at :33.
- In the `evidence` object: `runtime: "emdash"` becomes `config.worker.runtime ?? "static"`; the `reviewMode` conditional reads `config.review` instead of `nextConfig.review`.
- Update the file docstring (:17-19): preflight writes `preflight.json` only, never the deploy config.
- Update the comment at :80-83 (`preflight itself writes runtime before the emdash block lands`): the writer is now prep, so keep the same validation rationale but name prep.
- `launch-preflight.md:49`: replace the claim with the truth — the run writes `preflight.json` only; the deploy config is untouched and `preflight.json` reports the unchanged config's runtime and review mode.

Interfaces: `ProjectDeployConfig.worker.runtime?: "static" | "emdash"`, `ProjectDeployConfig.review?: { mode: "on" | "off"; wrapper_path: string; ... }` from `dev-cf-workers-deploy/scripts/libraries/contracts.ts`. `config` is already the validated pre-write config in scope.

Prerequisites landed: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `deploy-core.ts`, `contracts.ts`, `convert-fit.ts`, any test file, or any other doc — those are units 2 and 3's paths or locked tests; a planned test that is red or wrong is a mismatch returned to A, never a test edit.
- Do not add a config rollback or any new write; the brief's "not promised" list excludes it.
- Do not run `akrogon verify` or full suites; only the targeted commands in section 7.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: out-of-scope edits and test edits are forbidden because the wave runs three workers in parallel on disjoint paths and planned tests are committed; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
2. Edit `launch-core.ts` per section 4 (AC1, AC2).
3. Edit `launch-preflight.md:49` (AC4).
4. Run the section-7 commands (AC1-AC3 green).
5. Commit only the two files, message `feat(launch-preflight): stop writing deploy.yaml; evidence reports unchanged config` or similar.

Advisory size: ~2 files, under 15 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'u1-preflight' -- bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts`
- `akrogon run-check --name 'u1-route-cli' -- bun test ./.claude/skills/dev-build-emdash/test/route-cli.test.ts -t preflight`

## 8. Done-when, evidence and report

All section-7 commands exit 0 and the diff touches only the two owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
