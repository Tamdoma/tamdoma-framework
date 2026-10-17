# Brief 1 — static bring-up source push and proof (plan U1, D1–D6)

Worktree: /home/ivan/.akrogon/worktrees/framework/bring-up-source-proof-u1

## 1. Goal

Make static `runBringUp` publish the project source to the configured remote production branch and prove the remote tip equals the captured HEAD before the first Cloudflare API call, R2 operation, or operational wrangler command. Plan decisions D1–D6. Bug behind it: Stopsol remote `main` was 14 commits behind with no site folder and bring-up built anyway (#178).

## 2. Acceptance criteria

- AC1: Given a clean committed `project_root` whose `origin`-equivalent remote is behind, `runBringUp` runs `git status`/`cat-file`/`rev-parse`, resolves transport, pushes `HEAD:<production_branch>`, verifies `ls-remote` tip == captured HEAD — all before any non-`--version` spawn and any CF request.
- AC2: `git status --porcelain -- .` non-empty → `SOURCE_COMMIT_FAILED`, context `{ reason: "dirty_source", project_root: <abs>, repo_subdirectory, dirty_paths }`.
- AC3: `git cat-file -t HEAD:./` non-zero or ≠ `tree` → `SOURCE_COMMIT_FAILED`, context `{ reason: "missing_tree", project_root, repo_subdirectory }`. A non-zero `git status` exit (non-git root) also halts `missing_tree` (D3).
- AC4: `dry_run: true` skips the whole block: zero git commands, no push, no remote read, no proof fields in evidence.
- AC5: Evidence gains `commit_sha` (string) and `remote_commit_verified` (true) only on the proven non-dry path; dry-run evidence omits both and stays schema-valid.
- AC6: `repo-provision.ts` `verifyRemoteProductionCommit` halt message reads "remote production branch does not carry the expected commit" — same code, same context fields.

The planned tests already exist and are committed (red on base). You write and edit no test; a planned test that stays red after correct code is a mismatch returned to me.

## 3. Read-first

- `scripts/deploy-core.ts`: `runBringUp` static branch (~:2787, after `assertUploadKitHeadBytes`, before `createWranglerRunner`), `localHeadSha` (:1641), `BringUpDependencies` (:2431), `halt` usage, `assertUploadKitHeadBytes` (:586) for the `HEAD:./` cwd form.
- `scripts/libraries/repo-provision.ts`: `resolveTransportRemote` (:131), `pushProductionBranch` (:225), `verifyRemoteProductionCommit` (:204, message :217).
- `scripts/libraries/contracts.ts`: `BringUpEvidence` (:468) — add optional `commit_sha?: string`, `remote_commit_verified?: true`.
- `data/deploy-log.schema.json`: static `bring_up` branch is `oneOf[3]`; add `"commit_sha": {"type":"string"}` and `"remote_commit_verified": {"const": true}` to `properties` (optional, not required).
- `test/deploy-core.test.ts` `describe("bring-up source proof")` (file end) — the assertions your code must satisfy.
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owned paths (yours alone this wave):

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

Inside `runBringUp`, after the `if (projectHasUploads(config)) { assertUploadKitWorkingBytes; assertUploadKitHeadBytes }` block and before `createWranglerRunner`, guarded `if (!dryRun)`:

1. Run `git status --porcelain -- .` via `Bun.spawn` with cwd `project_root` (same spawn pattern as `localHeadSha`). Exit non-zero → `SOURCE_COMMIT_FAILED` with `reason: "missing_tree"`, `project_root` (the resolved absolute path the rest of the function uses), `repo_subdirectory: config.worker.repo_subdirectory` (D3). Non-empty stdout → `SOURCE_COMMIT_FAILED` with `reason: "dirty_source"` plus `dirty_paths`: the porcelain path strings (line content after the 3-char status prefix), joined `, `.
2. `git cat-file -t HEAD:./`, cwd `project_root`; exit non-zero or trimmed stdout ≠ `tree` → `SOURCE_COMMIT_FAILED` with `reason: "missing_tree"` and the same context fields.
3. `const sourceCommitSha = await localHeadSha(handoff.inputs.project_root, "phases/bring-up")`.
4. `resolveTransportRemote` via `deps.resolveTransportRemote ?? resolveTransportRemote` with `{ account, owner: config.repo.owner, name: config.repo.name, project_root: handoff.inputs.project_root, production_branch: config.worker.production_branch }`.
5. `pushProductionBranch` via the deps seam, `dry_run: dryRun`.
6. `verifyRemoteProductionCommit` via the deps seam, `expected_commit: sourceCommitSha`, `dry_run: dryRun`.
7. In the evidence literal add conditional fields: `...(dryRun ? {} : { commit_sha: sourceCommitSha, remote_commit_verified: remoteCommitVerified === true ? true : undefined })` — simpler: only spread when verified true. The verify helper returns `true` or halts, so `{ commit_sha: sourceCommitSha, remote_commit_verified: true }` inside the `!dryRun` spread is enough.
8. In `repo-provision.ts` change the message string only; leave `firstRemoteTip`, fields, code untouched.

Declare `sourceCommitSha`/`remoteCommitVerified` inside the `if (!dryRun)` block and reference via spread in the evidence literal so the dry path compiles without them.

## 5. Do-not, reasons and exceptions

- Do not create a new halt code: D2 keeps `SOURCE_COMMIT_FAILED`. Reason: already registered and `shouldRestoreAfter` covers it; a new code adds three registrations for no new remedy.
- Do not commit, force-push, or create a repo: brief forbids; `pushProductionBranch` already refuses non-ff.
- Do not reorder the block after `createWranglerRunner`/client: on a rerun the production trigger can build from the push, and the first Cloudflare change must follow the proof.
- Do not run the source checks on dry run: dry fixtures are not git repositories.
- Do not write or edit tests; do not touch files outside the four owned paths. A planned test that stays red → return a mismatch naming the conflicting assertion and evidence.

Reasons and exceptions restated: scope is fixed; the exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. `repo-provision.ts`: edit the message (AC6).
2. `contracts.ts`: add the two optional fields (AC5).
3. `deploy-log.schema.json` `oneOf[3]`: add the two optional properties (AC5).
4. `deploy-core.ts`: insert the `!dryRun` block and evidence fields (AC1–AC5).
5. Run the targeted commands below; iterate.
6. Deliberate break for criterion 3: comment out the `cat-file` step, run the `missing_tree` test, confirm it goes red, restore. Record the run in your report.

Size: 4 files, ~30 turns.

## 7. Commands

In the worktree first: `bun install --frozen-lockfile --backend=copyfile` (needed once, deps already installed may suffice).

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "source proof"`
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "bring_up"`

Keep output you cite through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All `source proof` tests green except the deliberate-break step (which must be red and reverted); all `bring_up` tests green; commit on the worktree HEAD with message `feat(bring-up-source-proof): push and prove source commit before Cloudflare changes` (any close wording fine). If a planned test's expectation is wrong, return a mismatch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
