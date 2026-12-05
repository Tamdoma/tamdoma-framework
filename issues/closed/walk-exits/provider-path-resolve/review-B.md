# Review B: provider-path-resolve

Initial check.review, 2026-12-03. Verdict: **fix**.

Base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`.
Reviewed head: `6b376f86477146e7abd1a1ca7615ed59d81e3df8`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-path-resolve`.

Read the brief, design, plan, implementation report, standing design, review references, grounding index, affected scripts, shared resolver, tests and affected documentation. Reviewed the whole initial diff independently. No branch files changed or commits made.

## Fixes

### F1 — Preserve external absolute paths when their first segment exists in the repo

Location: `.claude/skills/arch-discover-providers/scripts/path-args.ts:19`.

The helper recognizes absolute inputs at line 12 but still passes them to `resolveRepoPathField`. That resolver intentionally supports artifact-field conventions: when the first segment of an absolute input also exists under the repository root, it prefixes the repository root. Its reserved `/.spec`, `/.claude` and `/.temp` forms also receive repository/spec-root treatment. Those conventions violate this CLI's explicit absolute-path contract.

**Source and consequence:** brief criterion 3 explicitly names absolute paths outside the repo. Exercise that scenario through the real `build-providers.ts --check` CLI with the existing, readable fixture config at its absolute `/home/ivan/.../config-two-review-cities.json` path and a temporary project root containing a `home/` directory. The config must remain external and be read successfully, producing exit 3 for missing observations. Instead, the command exits 1 with `HALT: PROVIDERS_SCHEMA_INVALID: input file not found: <temporary-root>/home/ivan/.../config-two-review-cities.json`. This is a leaf-caused red criterion scenario, not an unrelated check failure. Every changed script shares this helper, so the same redirection applies to their input and output path flags.

**Required repair:** preserve external absolute CLI paths without changing the excluded shared resolver. Add the absolute-path collision case to the criterion-3 proof and show it red before repair and green afterward. The existing absolute-path case passes because its temporary root has no directory matching the external path's first segment, so it does not catch this failure.

**Kept reproduction:** `check ppr-review-absolute: 1 implementation/check-ppr-review-absolute-1796295917611-665760.log`, read back with `akrogon log`. Its result records expected status 3, actual status 1 and the redirected config path. All temporary directories were removed in `finally`.

Exact reproduction from the worktree:

```sh
akrogon run-check --name ppr-review-absolute -- bun -e 'import { mkdtempSync, mkdirSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, resolve } from "node:path"; import { spawnSync } from "node:child_process"; const root = mkdtempSync(join(tmpdir(), "ppr-review-absolute-")); const config = resolve(".claude/skills/arch-discover-providers/test/fixtures/config-two-review-cities.json"); const script = resolve(".claude/skills/arch-discover-providers/scripts/build-providers.ts"); try { mkdirSync(join(root, config.split("/")[1])); const result = spawnSync(process.execPath, [script, "--check", "--network-config", config, "--output-dir", join(root, "new-output")], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" }); console.log(JSON.stringify({ config, expectedStatus: 3, actualStatus: result.status, stdout: result.stdout, stderr: result.stderr })); process.exitCode = result.status === 3 ? 0 : 1; } finally { rmSync(root, { recursive: true, force: true }); }'
```

## Verification

- C1: implementation's current-head `wave1-after-u2` run proves unreadable config halts before MISSING with observations absent and present. The planning red run shows the original failure.
- C2: current-head missing-output-directory case passes in that run. `ppr-existing-missing` separately passes the unchanged explicit-observations case. The planning `ppr-c2-violation` log shows the missing-output-directory assertion going red under the deliberate refusal injection.
- C3: current-head same-cwd-result cases pass for all four scripts and the simple absolute case passes. F1 demonstrates the uncovered absolute-path collision fails this criterion.
- C4: current-head 17-flag refusal matrix and leading `./../` case pass. Diff inspection confirms all path flags use the common helper. `--recording` is inline JSON in `readRecording`, so the plan's documented correction properly leaves it untouched.
- C5: both documentation scans pass. The nine documentation changes consistently replace skill-directory instructions and command paths with repo-root forms. Read SKILL.md, quickref and discovery/finalize pages against the affected CLI contracts. No AREA.md changed and no changed index pointers require a path listing.

Read back these kept logs with `akrogon log`:

- `implementation/check-wave1-after-u2-1796295366614-589068.log`: 16 pass, 0 fail, all planned new test files and cases.
- `implementation/check-ppr-existing-missing-1796295398940-597002.log`: 1 pass, 0 fail, the filter is exactly the planned command.
- `implementation/check-ppr-criteria-red-1796293863707-313952.log`: 4 pass, 12 fail before product changes.
- `implementation/check-ppr-c2-violation-1796293903982-315733.log`: expected deliberate-break failure.
- `implementation/check-cheap-1796295427358-597654.log`: configured cheap check's recorded current-head evidence, consistent with the report's green `akrogon verify` receipt.
- `implementation/check-ppr-review-absolute-1796295917611-665760.log`: F1 reproduced on the reviewed head.

Review setup ran through the required installation lock before the CLI proof: `check ppr-review-setup: 0 implementation/check-ppr-review-setup-1796295909056-665514.log`.

The planned test files were committed in `c04295a93a` and neither changed afterward. The implementation proof runs follow both product commits. No planned test or runner was skipped, disabled or changed after its cited proof. No proof-command correction was needed. Existing green evidence was reused, with one additional run for F1. No full check set or merge checks were rerun. No paid, live or network operation ran.

## Test-Change trailers

Listed from `8db219ee4b6b06c4abc6b573b2a798843cde317f..HEAD`, all on `c04295a93a288db5fc2b2c88560c1b7d3c7bd781`:

```text
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths.test.ts provider-path-resolve brief criteria 1, 2, 4, 5: child-process cases for the config-first check order, missing output-dir MISSING verdict, per-script leading-.. refusal matrix, non-path and doc scans, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts provider-path-resolve brief criterion 3: child-process same-result cases from repo root and skill directory over the pilot-trials snapshot plus absolute-path passthrough, no existing expectation changed
```

Both files match `src/test-files.ts`'s test-path rule. These are new tests, with no changed or deleted existing expectation. Their cited brief outcomes match their cases, subject to F1's missing collision case. The other two commits touch no test-classified files and require no trailers.

## Nits and operator actions

None. No reusable Nit or lesson recorded. No operator action is needed.

## check.repair — 2026-12-03

Read both initial reviews, the current brief, design, plan, implementation report and skill references. HEAD remains `6b376f86477146e7abd1a1ca7615ed59d81e3df8`, with a clean worktree and no diff since the reviewed head. A records no Fixes. B's F1 is the only blocking finding.

### Handed to A

- **F1:** needs both the absolute-path code repair and a regression case for the first-segment collision. The unchanged planned absolute-path test passes on the broken head and does not cover that collision. The red ad-hoc probe was written by B in this leaf, so it cannot independently accept B's own code repair. Under the check.repair routing rule, the code-and-proof pair goes to A before any edit. A must commit the regression test red on the reviewed head, repair the helper without changing the excluded shared resolver, and record the green criterion proofs on the repaired head. B will review the repair diff and its evidence afterward.

No product or test edits, commits, or proof reruns were made in this pass. The existing red reproduction remains the evidence for F1. No operator actions or missing proof machinery block A. No `akrogon verify` run is required for the handoff to `check.fix`.

## check.review after check.fix round 1 — 2026-12-03

Verdict: **fix**. F1 is partially repaired and remains open.

Prior reviewed base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`.
Prior reviewed head and repair-diff base: `6b376f86477146e7abd1a1ca7615ed59d81e3df8`.
Reviewed repair head: `a756b7e3737530195a1c1836af7e66923f3bcd43`.
The report records no branch refresh during check.fix. Reviewed only the two repair commits and their two changed files. Worktree clean, no branch edits or commits by B.

### F1 — Absolute marker paths still redirect into the repo

The ordinary first-segment collision is fixed, with a valid red-first regression case in `46b6e4388d` and product repair in `a756b7e373`. However, `path-args.ts:20` explicitly excludes `REPO_ROOT_MARKERS` from the absolute-path bypass. Single-slash `/.spec/...`, `/.claude/...` and `/.temp/...` inputs still reach `resolveRepoPathField` and become repo/spec-root paths. These were already named in F1's initial finding. This is the unresolved part of F1, not a new unrelated finding.

**Criterion and consequence:** criterion 3 requires external absolute paths to pass through unchanged, without a marker exception. The design correction preserves relative `.spec/...` inputs through the spec base, which does not require reinterpreting absolute `/.spec/...` inputs. Criterion 2 permits a nonexistent output directory. With a valid config and `--output-dir /.temp/<unique-name>`, whose observations do not exist, the preflight must return exit 3 `MISSING provider-observations.json`. If the repo's `.temp/<unique-name>` contains observations, the repaired head reads that different directory and instead returns exit 4 `MISSING providers.json`, routing to the build rather than research. The same incorrect read occurs for the other two markers.

**Current-head evidence:** `check ppr-recheck-f1-markers: 1 implementation/check-ppr-recheck-f1-markers-1796297797233-1234531.log`, read back with `akrogon log`. All three cases record `externalObservationsExist: false`, expected status 3, actual status 4 and stdout `MISSING providers.json`. No files outside the temporary project root were written, and its tree was removed in `finally`.

**Required remaining repair:** preserve absolute CLI inputs for all first segments while retaining relative `.spec/...` resolution and leading-`..` refusal. Extend the regression proof to cover the marker branch. The current report's deliberate preservation of slashed marker forms contradicts criterion 3. The excluded shared resolver can remain unchanged.

Reproduction from the worktree:

```sh
akrogon run-check --name ppr-recheck-f1-markers -- bun -e 'import { mkdtempSync, mkdirSync, rmSync, copyFileSync, existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, resolve } from "node:path"; import { spawnSync } from "node:child_process"; const root = mkdtempSync(join(tmpdir(), "ppr-recheck-markers-")); const script = resolve(".claude/skills/arch-discover-providers/scripts/build-providers.ts"); const fixtures = resolve(".claude/skills/arch-discover-providers/test/fixtures"); try { for (const marker of [".spec", ".claude", ".temp"]) { const externalOutput = "/" + marker + "/provider-path-resolve-review-" + process.pid; const redirectedOutput = join(root, marker, "provider-path-resolve-review-" + process.pid); mkdirSync(redirectedOutput, { recursive: true }); copyFileSync(join(fixtures, "observations-two-cities.json"), join(redirectedOutput, "provider-observations.json")); const result = spawnSync(process.execPath, [script, "--check", "--network-config", join(fixtures, "config-two-review-cities.json"), "--output-dir", externalOutput], { cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: join(root, ".spec") }, encoding: "utf8" }); console.log(JSON.stringify({ outputDir: externalOutput, externalObservationsExist: existsSync(join(externalOutput, "provider-observations.json")), expectedStatus: 3, actualStatus: result.status, stdout: result.stdout, stderr: result.stderr })); if (result.status !== 3 || result.stdout !== "MISSING provider-observations.json\n") process.exitCode = 1; } } finally { rmSync(root, { recursive: true, force: true }); }'
```

### Repair evidence and trailers

Read back with `akrogon log`:

- `implementation/check-ppr-fix-f1-red-1796297269622-1184381.log`: original five cwd cases pass, new collision case fails on the unrepaired product. The test commit precedes the product repair and the test did not change afterward.
- `implementation/check-f1-lane-cwd-1796297677705-1216654.log`: all six cwd cases pass on the repair.
- `implementation/check-f1-lane-flags-1796297679890-1217048.log`: all eleven path/refusal/doc cases pass on the repair.
- `implementation/check-ppr-fix-existing-missing-1796297440813-1210546.log`: existing missing-observations case passes. These runs cover all the planned cases without skips or disabled assertions, although the two criterion files ran as separate commands.

The report records a green `akrogon verify` on `a756b7e373`. That check receipt does not override the red F1 scenario. No full check set or merge checks were rerun by B.

Repair-range trailer, on `46b6e4388dd24352a568ebe92d7a46b28b1b5b0d`:

```text
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts provider-path-resolve review F1: collision case for an absolute path whose first segment exists under the project root, existing expectations unchanged
```

The trailer matches its new regression case and cited F1. Existing assertions and fixtures were not altered. The product commit touches no test-classified path. The earlier two trailers remain as listed above.

Opened the unchanged build-providers finalize page describing handoff paths and preflight behavior. No documented behavior, AREA.md or index pointer changed in this repair. No new Nits, operator actions or lesson writes.

Before the additional dependency-using proof, setup ran through the required installation lock: `check ppr-recheck-setup: 0 implementation/check-ppr-recheck-setup-1796297785788-1234307.log`, also read back. No paid, live or network operation ran. F1's red is caused by the helper under review, so no unrelated-red retry or known-red disposition applies.

## check.repair after round 1 re-check — 2026-12-03

Read the latest B re-check, current brief, design, plan, implementation report and skill references. HEAD remains `a756b7e3737530195a1c1836af7e66923f3bcd43`, the worktree is clean, and nothing changed since the red marker-path proof. F1 is the only open Fix.

The earlier repair missed because it retained the artifact-field marker exception while fixing only ordinary first-segment collisions. Searched the skill's scripts for `REPO_ROOT_MARKERS` and `resolveRepoPathArg`: the exception occurs once, in `scripts/path-args.ts:20`, and all four affected CLIs call that helper. The root repair belongs there, with the shared resolver excluded as before.

### Handed to A

- **F1, remaining marker branch:** needs both a code change removing absolute-path redirection for marker inputs and a regression proof covering that branch. Neither unchanged absolute-path test catches it, and B wrote the marker probe in this leaf, so it cannot accept B's own code change. The check.repair code-and-proof exception therefore routes the pair to A. Keep relative `.spec/...` resolution and leading-`..` refusal intact. Add a red-first regression covering the recorded marker failures, repair the common helper, and record passing current-head criterion proofs. Explain in the implementation report why the previous repair retained the defect and how the common repair covers all four callers.

Reused `implementation/check-ppr-recheck-f1-markers-1796297797233-1234531.log`: all three absolute marker scenarios are red on this unchanged head. No rerun was needed. No product/test edits, commits, verification run, paid activity or external writes occurred in this pass. No operator actions or missing machinery block the handoff. Destination: `check.fix`, with B to review A's repair afterward.

## check.review after check.fix round 2 — 2026-12-03

Verdict: **ready**. F1 is resolved, including the marker branch. No open Fixes, Nits or operator actions.

Prior reviewed base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`.
Prior reviewed head: `a756b7e3737530195a1c1836af7e66923f3bcd43`.
Handed-off base: `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b`.
Reviewed head: `b4ed2738b1670cf716d98c28799923878d476b9b`.

### Rebase and repair scope

Computed the required range-diff independently:

```sh
akrogon run-check --name ppr-recheck-round2-range -- git range-diff 8db219ee4b6b06c4abc6b573b2a798843cde317f..a756b7e3737530195a1c1836af7e66923f3bcd43 126cf6472368c7c5df61c38ebf89bf26ae1f2e5b..b4ed2738b1670cf716d98c28799923878d476b9b
```

`check ppr-recheck-round2-range: 0 implementation/check-ppr-recheck-round2-range-1796298407403-1284368.log`, read back with `akrogon log`, shows all five prior commits unchanged (`=`). Only `10ca068ac6` and `b4ed2738b1` were added. Reviewed those two commits as the repair, excluding main's changes. No conflict resolution changed a previously reviewed commit.

### F1 resolution

`scripts/path-args.ts` removes the marker exception entirely. Every absolute input now takes the plain `resolve(value)` branch. Relative `.spec/...` inputs still reach `resolveRepoPathField`, and the leading-`..` refusal is unchanged. The excluded shared resolver is untouched. All four scripts already call this helper for every path flag, so the repair fixes the common cause without per-caller patches.

The new child-process case stages observations in the redirected repo locations and requires the actual external absolute output locations to remain absent. It exercises all three marker forms and expects exit 3 `MISSING provider-observations.json`, catching the incorrect exit-4 build route. Existing tests and expectations remain intact. The implementation report explains why round 1 retained the defect and why this common repair covers all four callers.

### Verification evidence

Read back with `akrogon log`:

- `implementation/check-ppr-fix-f1m-red-1796298019006-1250968.log`: six existing cwd cases pass, new marker case fails before the code repair, expected exit 3 versus actual exit 4. Test commit `10ca068ac6` precedes the product commit, and the test did not change afterward.
- `implementation/check-f1m-lane-cwd-1796298336031-1266378.log`: seven cwd cases pass on the rebased final head, covering ordinary collision, all three markers and the four scripts' repo-relative reads.
- `implementation/check-f1m-lane-flags-1796298338409-1266887.log`: eleven cases pass on the rebased final head, covering config-first routing, missing output directory, refusal flags and docs.
- `implementation/check-ppr-fix-f1m-existing-missing-1796298191661-1257269.log`: the unchanged explicit-observations missing-file case passes.

All planned cases run with no skips, removed assertions or runner changes. The two criterion files run separately, as in round 1, with the same cases and inputs. Current-head lane runs occur after both repair commits. The report records green `akrogon verify` on `b4ed2738b1`; its kept cheap output is `implementation/check-cheap-1796298362019-1267729.log`. Reused that current-head evidence rather than rerunning tests or the configured check set. No merge checks were run by B.

### Test-Change trailers on the handed-off branch

The complete `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b..HEAD` set is:

```text
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths.test.ts provider-path-resolve brief criteria 1, 2, 4, 5: child-process cases for the config-first check order, missing output-dir MISSING verdict, per-script leading-.. refusal matrix, non-path and doc scans, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts provider-path-resolve brief criterion 3: child-process same-result cases from repo root and skill directory over the pilot-trials snapshot plus absolute-path passthrough, no existing expectation changed
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts provider-path-resolve review F1: collision case for an absolute path whose first segment exists under the project root, existing expectations unchanged
Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts provider-path-resolve review F1 marker branch: pass-through cases for slashed '/.spec', '/.claude' and '/.temp' absolute inputs, existing expectations unchanged
```

The first two belong to rebased `57710c756c`, the collision trailer to rebased `9989f4dab4`, and the marker trailer to `10ca068ac6`. Each matches its cited criterion or F1 reproduction. No existing expectation, fixture or recorded output was changed. The other four commits touch no test-classified files.

Opened the unchanged build-providers finalize page describing handoff paths and preflight routing. No documented behavior, AREA.md or index pointer changed in this repair. No reusable Nit remains and no lesson write is required. Worktree clean at the reviewed head, no product changes or commits by B, and no paid, live or network operation ran. Requesting `merge` with verdict `ready`.
