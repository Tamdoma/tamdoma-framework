# Review A: workers-subfolder-deploy

Base: 7e08439ca36c5556af144e1f16444f9591fad6b6
Reviewed head: dcd927469980cfeb822f6ee8d83d3c4b4a6d2827 (branch `workers-subfolder-deploy`, single commit `feat(dev-cf-workers-deploy): repo_subdirectory input for subfolder Workers Builds`)

## Scope

14 files, +178/−83. Diff inspected in full against plan D1–D9 and brief acceptance criteria 1–8. No AREA.md files in the diff; the AREA existence check does not apply. `debate: no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `grep -rn "root_directory\|configuredBuildRoot"` over `.claude/skills/dev-cf-workers-deploy`, `dev-cf-workers-setup`, `.claude/workspaces/website/blueprints`, `validate-handoff-schema.test.ts`: only `cf-rest.ts:36` (`BuildTriggerInput` wire field), the two trigger call sites (`deploy-core.ts:1465`, `:1481` passing `config.worker.repo_subdirectory`), and the new test assertion at `deploy-core.test.ts:1856`. `configuredBuildRoot` fully deleted.
- Remaining `"2.0.0"` literals are the evidence/log contract (`PrepEvidence`/`BringUpEvidence`/`GoLiveEvidence`, `deploy-log.schema.json`, go-live evidence emitters) — a different schema family, correctly untouched.
- `deploy-handoff.schema.json` prep branch: `root_directory` removed from required+properties, optional `repo_subdirectory` string added, `unevaluatedProperties: false` retained at :91 → `root_directory` rejected (AC1).
- `project-deploy.schema.json`: const `"3.0.0"`, worker required/properties swap `root_directory` → `repo_subdirectory` (AC2).
- `normalizeRepoSubdirectory` (deploy-core.ts:276): absent/`"."`/`"/"` → `"/"`; strips leading `"./"` and trailing `"/"`; halts `INVALID_CONFIG` at `validation/preflight` on empty-after-strip, absolute non-`/`, or `..` segments. Matches D4.
- `assetsDirectoryFor` (:287): `"/"` → verbatim `output_dir`; else `path.posix.relative`, empty → `"."`, `..`/absolute escape → `INVALID_CONFIG` naming both values. Matches D3. All three wrangler emitters (`wranglerConfigFromProject` :447, `wranglerGoLiveConfigFromProject` :462, `wranglerReviewConfigFromProject` via the former) route through it.
- `assertArtifactAuthority` (:423) anchors finalizer pair and package script to `handoff.inputs.project_root`; `writePublicHeaders`/`reviewWrapperPath`/`installReviewWrapper`/`reviewInstalledFiles`/`expectedReviewCommit`/`runReviewDeploy` all re-anchored to `project_root` (AC3).
- Both `createBuildTrigger` calls pass `root_directory: config.worker.repo_subdirectory` (AC5).
- `dev-cf-workers-setup`: `SmokeProjectInput.repo_subdirectory: string` required; `ProvisionProjectInput` inherits via `Omit`; `writePrepHandoff` emits the new key; smoke test asserts emitted `inputs.repo_subdirectory === "/"` (AC6).
- Blueprint seed carries `repo_subdirectory` + `"3.0.0"`; intake question reworded; quickref seed/version/semantics updated; `builds-wiring.md` line added; `emit-deploy-config.md` steps 1–2 re-anchored to `project_root`; SKILL.md manifest swap + invariant clause (AC6, D7–D8).
- New tests cover the required surface: subfolder prep (`assets.directory === "dist"`, wrapper at `projectRoot`), both trigger POST bodies `root_directory: "website"`, escape halt, invalid values (`""`, `"/abs"`, `"../x"`), omitted → `"/"`. Tests stub external boundaries (HTTP, wrangler), not the units under test (AC7).
- `build_command` parser untouched (AC8).
- Reported evidence: `test:cf-workers-deploy` 145/0 (red-then-green shown), setup-core 17/2 with the 2 `git ENOENT` failures reproduced on stashed base, `hooks:selftest` 1321/0, `test:migrate-deploy-workers:typecheck` clean, parity 13/0, `contracts:verify` ok. Evidence pasted and internally consistent; no rerun (no code change, no missing evidence, no specific concern).
- `docs/reference-index.md` names none of the changed surfaces — no stale index pointers.
- `.temp/dev-cf-workers-setup-tests/*` stale `root_directory` handoffs are untracked test artifacts, not in the diff.

## Findings

### Nits

- N1: `normalizeRepoSubdirectory` does not collapse interior `.` segments or doubled slashes (`"a/./b"`, `"a//b"` pass through unnormalized, and `"./"` halts rather than normalizing to `"/"`). Harmless: `path.posix.relative` resolves them correctly at use time; only the stored `deploy.yaml` value is non-canonical. Plan D4's normalization list does not require it.
- N2: `runPrep` can halt on `assetsDirectoryFor` escape after `installReviewWrapper` has already copied kit files, and `writePublicHeaders` mutates before `projectConfigFromPrep` normalizes `repo_subdirectory` — partial mutation before a config halt. Pre-existing ordering (the old code could likewise halt on malformed deploy.yaml after `_headers` writes); the new halt joins an existing pattern rather than creating it.

### Fixes

None.

## Verdict

ready

## Merge attempt (A, phase=merge)

Rebase onto `origin/main` `48f4dcf0ec3df895bda22a7b31f184a48cd7c6b9` conflicts in one file:

- `learnings/LESSONS.md` — same-line index conflict at the top of the list: upstream added `2026-09-13-fixture-shim-exec-bit` (HEAD side), this branch added `2026-09-13-bun-test-path-needs-dot-slash` (incoming side). Both entries are true; keep both lines and both history files. The incoming history file `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` is already staged (status `A`).

Resolved by A keeping both entries (same-line index rule): `akrogon phase` refuses a dirty worktree, so the conflict could not be handed to B mid-rebase. Rebase completed onto `48f4dcf0e`; branch head `693fc1329`.

Post-rebase checks (`AKROGON_BASE=48f4dcf0ec3df895bda22a7b31f184a48cd7c6b9`):

- `bun run hooks:parity` — 13 pass / 0 fail
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in test-audit-backlink-portfolio only)
- `bun run hooks:selftest` — 1327 pass / 0 fail

`test` and `test_changed` are the same parity+contracts pair; covered by the runs above.
