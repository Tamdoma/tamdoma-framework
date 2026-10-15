# Slot B: remote source proof

## 1. Pick, reason and cost

**Stop with a typed repair step when remote source proof fails. Reuse `verifyRemoteProductionCommit`, before the first Cloudflare mutation. Keep the push at the existing deployment-prep checkpoint.** This preserves the declared division of responsibility and fixes the late partial deployment without adding repository publishing to static bring-up. Cost: the operator still owns one push at the checkpoint. It does not deliver a fully unattended first deployment.

“On the remote” must mean the configured GitHub repository (`config.repo.owner/name`), whose exact `refs/heads/<config.worker.production_branch>` tip equals the local candidate commit captured from `HEAD`, with `worker.repo_subdirectory` present as a tree in that commit. An ancestor somewhere in remote history, a cached `origin/main`, another branch, or a directory present only in the working tree does not qualify.

Use `resolveTransportRemote` for repository identity and transport, then `verifyRemoteProductionCommit({project_root, production_branch, remote, expected_commit: candidateSha, dry_run})`. The current helper uses `ls-remote --heads` and compares the returned tip with the expected SHA. Prefer a fully qualified branch ref and exact matching record rather than relying on the first result of an unqualified Git ref pattern.

The helper alone does not prove the directory. From the Git top-level, check `git cat-file -t <candidateSha>:<repo_subdirectory>` returns `tree`. For the configured `/` root, check `<candidateSha>^{tree}`. Resolve the physical project directory against that Git root so local deployment and the configured remote build root describe the same project. These are proposed checks, not existing behavior. A local tree check plus exact remote SHA equality proves the directory exists remotely without downloading the same commit again.

Capture the candidate after prep's source/config changes are committed. Refuse uncommitted deployment inputs: proving HEAD says nothing about modified or untracked source that the initial local Wrangler deployment could publish. Build outputs need their existing build proof, not a requirement to commit ignored output folders.

## 2. Rejected options

- **Automatic push inside static bring-up:** viable only as an explicit change in ownership. `review_deploy` and go-live already commit declared files, push and verify, so pushing is technically supported. That does not authorize a new action in a route that currently explicitly forbids the first push. It also publishes all commits reachable from HEAD, not just the files the route owns. The existing checkpoint is the simpler place to approve and perform this operation.
- **Check only directory presence or commit ancestry:** accepts a different production tip, so the first build can publish different content from the local preview and recorded candidate.
- **Trust checkpoint confirmation without checking:** repeats #178 when the push went to another branch, omitted the newest commit, or never happened.
- **Copy the EmDash sequence wholesale:** its verification follows resource allocation, deployment, config generation, commit and push. Reuse its verification function, not its timing. Static source already exists before bring-up and must be checked first under Taken 4a.

## 3. Evidence

Read 2026-10-15. Repository paths below are relative to the framework root.

- **operator:** `issues/chart/workers-deploy-run/INTAKE.md`, Scope and Source #178. The reported remote main lacked `website/`, while local main was 14 commits ahead. The requested outcome is proof before Cloudflare changes. This makes branch-tip and committed-directory proof necessary.
- **operator:** `issues/chart/shared-contracts/forks/systemic-structure.md`, Taken 4a. Existing outside inputs are checked before real changes. Static source is such an input, unlike EmDash's generated resource IDs and config.
- **better-than-training:** `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:204-228`. The shared verifier checks exact remote-tip equality, returns false for dry-run and halts `REMOTE_COMMIT_MISMATCH`. It does not check directories or working-tree state.
- **better-than-training:** same file, `resolveTransportRemote`, `commitExactFiles`, `pushProductionBranch`. Identity is checked for configured origin, exact-file commits exist, and push refuses divergence. These mechanisms make an approved automated-push alternative possible without inventing another transport.
- **better-than-training:** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2599-2683`. Static bring-up performs Wrangler deployment before Builds setup and records local HEAD after the build. It currently has no remote commit verification in that path.
- **better-than-training:** same file, `expectedReviewCommit`, `persistReviewOffSource`, and EmDash bring-up around 2460-2523. Review and go-live own source edits and push verification. EmDash verifies its generated config commit after deployment.
- **better-than-training:** `.claude/workspaces/website/blueprints/local-business-website.md:1153-1164` and `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md`. Prep explicitly pauses for operator review/push and confirmation. Builds wiring explicitly prohibits repository creation and first push. The intake's claim that no checkpoint says a push is required is stale against this inspected blueprint.

## 4. Pitfalls and their removal

- **Late failure leaves a Worker behind:** complete source, registry, environment and other existing-input checks before `wrangler deploy`. Assert zero Cloudflare mutations for missing branch, wrong tip or missing committed directory.
- **Push went to the wrong place:** verify the configured repository and exact production ref. Typed failure includes branch, expected SHA, observed SHA or absence, and the repair instruction to push that candidate to that destination. Never force-push or automatically merge divergence.
- **Local files differ from the proven source:** commit prep outputs before checkpoint approval and reject dirty deployment inputs. Record the captured candidate, rather than reading a potentially changed HEAD after build completion.
- **Remote moves during setup:** the initial proof establishes the precondition, not a permanent lock. Verify the build's actual source SHA against the captured candidate before declaring success or persisting it as live. This is the step-output check required by Taken 4a.
- **Dry-run looks like proof:** keep the helper's skipped/false result explicit. Dry-run cannot satisfy real remote-source proof.

End-to-end blueprint: build steps produce and locally commit site source, prep emits its owned config/header outputs, and the blueprint's commit step commits those declared outputs. At the existing checkpoint the operator reviews the candidate and pushes it to the configured production branch, then approves continuation. Bring-up reads and proves that exact candidate and directory before changing Cloudflare, runs deployment/Builds, checks the built commit and liveness, then records evidence. Later review deploys commit their declared changes, push and verify through their existing route. Go-live retains its own existing confirmation and source-update behavior.

If the operator instead chooses automated first push, change the prep checkpoint to approve publishing this candidate to this repository/branch and make bring-up perform the non-forced push followed by verification. That explicit approval can cover the operation once. A second prompt inside the route is unnecessary. Existing review/go-live capabilities alone do not provide that approval.

## 5. Question missing from the fork

Must first deployment be unattended after prep, or may the existing operator push checkpoint remain? The intake's “without a halt, crash or hand edit” and the live blueprint's deliberate operator-push checkpoint need an explicit interpretation. My pick preserves the checkpoint and eliminates unexpected late deployment failure. If the intended outcome removes manual pushing too, choose approved automatic push and update that checkpoint's ownership as part of this fork.
