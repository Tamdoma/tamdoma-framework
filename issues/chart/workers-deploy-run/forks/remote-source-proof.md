# Remote source proof

## Question
When static bring-up finds the source is not on the remote, does it stop with a repair step or push it, and does it reuse the verifyRemoteProductionCommit call EmDash bring-up runs?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)
- Operator wording in INTAKE: source proven on the remote before any Cloudflare change

## Findings
- verifyRemoteProductionCommit runs at deploy-core.ts:2093,2477,2759,2920; static bring-up has none and halts at :769 (C systems rebuttal R1)
- Pushing needs operator consent (A,B,C) [map-merged](../slots/map-merged.md)
- Exchange 2026-10-15 at 3bbc65b06: [brief B](../slots/remote-source-proof-brief-B.md), [B](../slots/remote-source-proof-B.md), [C](../slots/remote-source-proof-C.md), [merged](../slots/remote-source-proof-merged.md), [rebuttal B](../slots/remote-source-proof-rebuttal-B.md), [rebuttal C](../slots/remote-source-proof-rebuttal-C.md). B moved from halt-with-repair to push after the checkpoint commit-timing finding.
- better-than-training · `deploy-core.ts:2599-2728` at 3bbc65b06 · static bring-up never resolves a remote, pushes or verifies; first Cloudflare change is `wrangler deploy` at :2628; `live_commit_sha` is recorded from local HEAD after the build (:2681-2682) (A,B,C).
- better-than-training · `libraries/repo-provision.ts:204-244` · `verifyRemoteProductionCommit` compares the `ls-remote --heads` tip with the expected sha and halts `REMOTE_COMMIT_MISMATCH`; `pushProductionBranch` pushes only when the remote is absent or behind, halts `GITHUB_PUSH_FAILED` on divergence; both return false in dry run (A,B,C).
- better-than-training · `deploy-core.ts:2114-2139, 2504-2522, 2786-2811, 2947-2965` · review deploy, EmDash bring-up, review-off and EmDash go-live already commit, push and verify with no confirmation flag (A,C).
- better-than-training · `.claude/workspaces/website/blueprints/local-business-website.md:1153-1164` · prep is a checkpoint whose hard gate is "Operator confirms the repo push before deployment bring-up"; the intake's "nothing says a push is required" is stale (B).
- better-than-training · `.claude/hooks/infrastructure/hook-state-checkpoint.ts:440-460` · a checkpoint phase's step commit runs when the gate clears, after the operator's push, so prep's own outputs are not on the remote at bring-up in the normal flow (A; B agrees, "every run" is too strong when no outputs or an operator commit exist).
- better-than-training · https://developers.cloudflare.com/api/resources/workers_builds/subresources/builds/methods/get (read 2026-10-15) · the build record carries optional `build_trigger_metadata.commit_hash` and `build_trigger_source` (push, pull_request, manual, api) · Q2 rests on this field.
- better-than-training · recorded probe [emdash-cms deploy-runtime S8](../../emdash-cms/forks/deploy-runtime.md) (2026-09-30) · a push-triggered build's `commit_hash` equalled the pushed head. Limit: not proven for a build started by the API trigger call that static bring-up uses (`cf-rest.ts:440-449`), and not proven through the configured `origin` transport.
- better-than-training · `deploy-core.ts:2639-2650` · on a rerun the production trigger already exists, so the push itself can start a build; every check must run before the push (B R2).

## Taken
Operator 2026-10-15: "1a | 2a |"

Q1, 1a: static bring-up pushes the source itself, then proves it, before any Cloudflare change. Reason: the prep checkpoint's step commit lands after the operator's push (`hook-state-checkpoint.ts:440-460`), so a halt-and-repair would stop almost every new site, and the other three deploy actions already push with the same guarded helper. Binding:
- Order in the static branch of `runBringUp`, after config, registry and join dispatch and before `wrangler deploy`: refuse uncommitted tracked changes and untracked files under `repo_subdirectory`; check `git cat-file -t HEAD:<repo_subdirectory>` is `tree` (`HEAD^{tree}` for `/`); resolve transport with `resolveTransportRemote` (dry run takes the literal remote, as EmDash bring-up does); push with `pushProductionBranch`; prove with `verifyRemoteProductionCommit`, `expected_commit` = the captured local HEAD. Every check runs before the push, because on a rerun the existing production trigger can start a build from the push itself.
- "On the remote" means the configured repo's `refs/heads/<worker.production_branch>` tip equals the captured HEAD. Equality, not ancestry.
- Never force. Divergence halts `GITHUB_PUSH_FAILED` and a mismatch halts `REMOTE_COMMIT_MISMATCH`, both before any Cloudflare change. Bring-up commits nothing and creates no repository.
- Dry run pushes and proves nothing, and no evidence field claims a proof.
- The shared halt text at `repo-provision.ts:217` ("expected review commit") becomes neutral wording, same code and fields.
- Docs that describe an operator first push are rewritten: `builds-wiring.md:3` (the no-repo-creation half stays), `SKILL.md:198-199`, `subroutines/prep/emit-deploy-config.md:66-69`, and the prep gate in `.claude/workspaces/website/blueprints/local-business-website.md:1153-1164` becomes approval to publish the prepared outputs to the production branch, with no new prompt.
- Required probe before handoff (pending): `pushProductionBranch` and `verifyRemoteProductionCommit` through the configured `origin` transport on a throwaway repository, with checked cleanup.
- Foreclosed: halt with a repair step and keep the operator push (1b), ancestry or directory-only checks, bring-up committing source, creating the repo from bring-up.

Q2, 2a: bring-up confirms the first build compiled the pushed commit before recording it live. Reason: the live record must be true, and the build record already carries the commit. Binding:
- After `pollBuild` succeeds, read `build_trigger_metadata.commit_hash` of that build and halt with a typed code when it differs from the captured commit. `persistLiveCommit` records the captured commit only after the match.
- Required probe before handoff (pending): one build started through the trigger API call bring-up uses (`cf-rest.ts:440-449`) on a throwaway Worker, reading `commit_hash` back. If the field is empty for API-started builds, Q2 reopens with the operator.
- Foreclosed: accepting the race (2b).
