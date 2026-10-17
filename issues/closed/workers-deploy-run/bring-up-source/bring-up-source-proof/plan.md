# Plan: bring-up-source-proof

Source: brief.md + design.md (locked). Debate off; direct synthesis. `Open for the plan:` answered in D5.

## Decisions

- D1 Block placement and order: inside `runBringUp`'s static branch (`deploy-core.ts:2787`), after the upload-kit assertions (`assertUploadKitWorkingBytes` / `assertUploadKitHeadBytes`) and before `createWranglerRunner` / `createCfRestClient`, guarded by `if (!dryRun)` in this order:
  1. `git status --porcelain -- .` with cwd `project_root` (the `repo_subdirectory` folder); non-empty output → `SOURCE_COMMIT_FAILED` with context `reason: "dirty_source"`, `project_root`, `repo_subdirectory`, `dirty_paths` (porcelain paths joined, strings only per `deploy-error.schema.json:86-95`).
  2. `git cat-file -t HEAD:./` with cwd `project_root`; exit non-zero or output ≠ `tree` → `SOURCE_COMMIT_FAILED` with `reason: "missing_tree"`, `project_root`, `repo_subdirectory`. Same `HEAD:./` cwd-relative form as `assertUploadKitHeadBytes` (`deploy-core.ts:591`). Covers `repo_subdirectory: "/"` (HEAD tree) and nested subdirectories without a path branch.
  3. Capture HEAD once via existing `localHeadSha` (`deploy-core.ts:1641`) into a single value used for the proof.
  4. `resolveTransportRemote` (deps seam) with `account`, `config.repo.owner`, `config.repo.name`, `project_root`, `config.worker.production_branch`.
  5. `pushProductionBranch` (deps seam) — never forced; the helper's ancestor check halts `GITHUB_PUSH_FAILED` on divergence.
  6. `verifyRemoteProductionCommit` (deps seam) with `expected_commit` = captured HEAD; equality, not ancestry.
- D2 Both source refusals reuse `SOURCE_COMMIT_FAILED` (already registered in `halt-codes.ts`, `deploy-error.schema.json`, `kit/quickref.md`; `shouldRestoreAfter` lists it at `deploy-core.ts:1353`). No new code. Held disagreement (C, `SOURCE_NOT_COMMITTED`) is noted and overridden per design.
- D3 A non-zero `git status` exit under `project_root` (including a non-git root on a non-dry run) halts `SOURCE_COMMIT_FAILED` with `reason: "missing_tree"`. No third reason value.
- D4 `dry_run: true` skips the whole block — no dirty check, tree check, HEAD capture, transport, push, or proof — and evidence carries no proof fields.
- D5 (answers `Open for the plan:`) Static bring-up evidence gains optional `commit_sha: string` and `remote_commit_verified: { "const": true }` on the `deploy-log.schema.json` `oneOf[3]` branch and the `BringUpEvidence` type; populated only on the proven non-dry path, reusing the review-deploy vocabulary. Dry run omits both.
- D6 `repo-provision.ts:217` message becomes "remote production branch does not carry the expected commit". Code and context fields unchanged.
- D7 Test plumbing (test file only):
  - Lift `installUploadSpawnStub` (`:8631`) to file scope — git commands pass through to `realSpawn`, everything else returns the wrangler-version/`"{}"` stub. Install it after `installLiveBringUpStubs` so it owns `Bun.spawn`.
  - New file-scope helper `commitFixtureRepo(fixture)` using `gitInProject`/`initProjectGit`: `git init` + config in `fixture.root`, `add -A`, commit; run after `runPrep`/`seedDeployConfig` so prep's outputs are committed. `materializeJoinRepo` is not used for this.
  - Real `pushProductionBranch`/`verifyRemoteProductionCommit` run against a bare local remote; `resolveTransportRemote` is faked to `{ mode: "configured", name: <barePath> }` (plain path is a valid git remote argument; the github-URL identity check belongs to transport resolution, already proven by P1).
- D8 Blueprint wording contract shared by U3 and the docs test: the Phase 6-prep hard gate must contain the phrase "publish the prepared outputs to the production branch"; no remaining sentence instructs the operator to push before bring-up.
- D9 The seed note at `local-business-website.md:1067` is rewritten: `repo_id` is resolved by `dev-cf-workers-setup` (provision-handoff, `repo_create_policy`), not by an operator push at deployment-prep.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runBringUp` `:2787`, upload-kit asserts `:570-590`, `localHeadSha` `:1641`, `BringUpDependencies` `:2431`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `resolveTransportRemote` `:131`, `verifyRemoteProductionCommit` `:204` (halt text `:217`), `pushProductionBranch` `:225`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — static `bring_up` branch `oneOf[3]` (additionalProperties: false).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `installLiveBringUpStubs` `:627`, `gitInProject` `:5922`, `initProjectGit` `:9526`, `seedDeployConfig` `:8609`, `installUploadSpawnStub` `:8631`.
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md`, `SKILL.md`, `subroutines/prep/{emit-deploy-config,resolve-deploy-target}.md`, `subroutines/validation/preflight.md`.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `:476`, `:1067`, `:1157-1177`, `:1667`, `:1740`.
- `learnings/LESSONS.md` — relevant: `bun test` needs `./` prefix; git-negative fixtures must not inherit parent repo discovery; scratch fixtures must not be inside a git checkout (fixture dirs are under `$TMPDIR`, fine).

## Interfaces

- `BringUpDependencies` already carries all three seams; no new seam.
- `BringUpEvidence` + `deploy-log.schema.json` `oneOf[3]`: optional `commit_sha`, `remote_commit_verified` (D5).
- `SOURCE_COMMIT_FAILED` context keys: `reason`, `project_root`, `repo_subdirectory`, `dirty_paths` (string only).

## Checklist (waves)

Wave 1 — three disjoint units, no shared paths, no shared test resource beyond `deploy-core.test.ts` (already committed by A during synthesis):

- U1 `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `data/deploy-log.schema.json`, `scripts/libraries/repo-provision.ts` — D1 block, D5 evidence fields, D6 message.
- U2 `.claude/skills/dev-cf-workers-deploy/{SKILL.md, subroutines/connectors/builds-wiring.md, subroutines/prep/emit-deploy-config.md, subroutines/prep/resolve-deploy-target.md, subroutines/validation/preflight.md}` — drop "already pushed by the operator" / "after the operator push" claims; builds-wiring keeps "do not create the repository".
- U3 `.claude/workspaces/website/blueprints/local-business-website.md` — Phase 6-prep purpose/action-3/hard gate → approval to publish the prepared outputs (D8 phrase, no new prompt); Phase 6-bringup action 3; overview line `:476`; checkpoint `:1667`; deployment summary `:1740`; seed note `:1067` per D9.

## Doc checklist

Affected docs: the five files in U2+U3. No agent definitions affected. No other doc describes a pre-bring-up operator push (grep confirms: SKILL.md:198-199 rows, emit-deploy-config.md:66-69 inputs, builds-wiring.md:3, blueprint sites above).

## Criterion → observation map

| # | Observation (boundary, before→after, failure caught) | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `runBringUp` on a fixture git repo with a bare remote; spawned commands + CF request list. Before: block absent, first Cloudflare op runs with remote behind. After: `git status`/`cat-file`/`rev-parse`/`ls-remote`/`push` all precede every non-`--version` spawn and all CF requests; bare tip == captured HEAD. Catches #178 (root-directory-missing first build). Uploads variant adds R2 bucket ops after push. | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "pushes and proves"` (two tests) | minutes | any change to runBringUp static branch |
| 2a | Bare remote seeded with a divergent commit; push attempted. Before/after: `GITHUB_PUSH_FAILED` halt, remote tip unchanged, zero CF requests. Catches silent non-ff force. | `-t "diverged"` | seconds | push helper or order change |
| 2b | Fake `pushProductionBranch` pushes a newer commit after the real push; real `verifyRemoteProductionCommit` halts. Asserts message lacks "review commit". | `-t "mismatch"` | seconds | halt text or verify helper |
| 3 | Dirty tracked / untracked file under `project_root`, and `project_root` absent from HEAD (`.gitignore`d dir) → `SOURCE_COMMIT_FAILED` with matching `reason`; dirty file outside `repo_subdirectory` does not halt. Deliberate break: removing the `cat-file` check turns the `missing_tree` case red. | `-t "SOURCE_COMMIT_FAILED"` + `-t "outside repo_subdirectory"` | seconds | block order or status/cat-file call |
| 4 | Second `runBringUp` with remote tip == HEAD: push helper returns false, no `git push` spawned, run completes. Dry run on non-git `project_root`: zero git commands spawned, no push, no remote read, evidence lacks `commit_sha`. | `-t "rerun"` + `-t "dry run.*no git"` | seconds | block guard change |
| 5 | Doc assertions: `builds-wiring.md` retains repo-creation denial; no U2/U3 file contains an operator-push-before-bring-up instruction; blueprint gate contains D8 phrase. | `-t "docs"` | seconds | doc edits to those files |

## Tests written by A (this pass), shown red on base

New `describe("bring-up source proof")` block at the end of `deploy-core.test.ts`. Red evidence recorded through `akrogon run-check` on base 7190ac4b6:

- `check criterion-1-order` log `implementation/check-criterion-1-order-1792132317647-682946.log` — both "pushes and proves" tests fail: remote tip never equals HEAD (no push block) and no `git push` spawned.
- `check criterion-rest` log `implementation/check-criterion-rest-1792132343599-695256.log` — diverged test fails on "expected diverged push halt" (no push attempted); dirty and missing_tree tests fail on missing halts; outside-subdirectory and rerun tests fail because the remote tip is never populated; docs test fails on surviving "already pushed by the operator" claims. The dry-run non-git test passes on base by construction (the dry path runs zero git commands today) and stays as the regression guard.

Deliberate-break note for criterion 3: removing the `cat-file` tree check during implementation turns the `missing_tree` case red while the dirty cases stay green — record that run in the implementation.

Existing non-dry `runBringUp` tests migrate to `commitFixtureProject` + lifted `installUploadSpawnStub` + `bringUpRemoteDeps(bareRemoteFor(fixture))` (Test-Change trailer per rule).

## Notes / limitations

- `transportRemoteArgument` is not exercised for the token mode here; P1 covered `origin`-transport push/verify live.
- `persistLiveCommit` still re-reads HEAD after the first build; pinned-builds consumes the captured HEAD and removes that late read — unchanged here.
- On a rerun the existing production trigger may start a build from the push itself; that is why the checks precede the push.

## Implementation notes

- 2026-10-16: wave regrouping — U2 and U3 share one test resource (the "docs stop" test reads files from both units), so they merge into a single docs unit U2. Final waves: W1 = [U1 code, U2 docs], two disjoint units.
- 2026-10-16: Record separate deliberate-break red and restored-green proofs for criteria 2 and 4 using the existing source-proof tests and runner, as required by design.md Standing design: "Criteria 2 to 4 are new behaviour with one deliberate break each."
