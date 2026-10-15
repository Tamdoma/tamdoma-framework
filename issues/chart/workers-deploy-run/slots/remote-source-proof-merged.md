# Remote source proof, merged notes (A, B, C)

Sources: A (seat A code read, Explore return spot-checked), [B](remote-source-proof-B.md), [C](remote-source-proof-C.md). Code at main 3bbc65b06, read 2026-10-15.

## Options
- O1. Bring-up pushes, then verifies, before any Cloudflare change (A,C). Order: refuse a dirty tree, resolve transport (`resolveTransportRemote`), fast-forward push (`pushProductionBranch`), verify tip equals local HEAD (`verifyRemoteProductionCommit`), then today's `wrangler deploy` onward. Reason: in a blueprint run the remote is behind by construction, so a halt fires on every first run (A,C). The push helper is fast-forward only, a no-op when equal, refuses divergence, creates no repo (A,B,C). Cost: static bring-up needs git transport for the first time (C). Docs that forbid the bring-up push change: `builds-wiring.md:3`, `SKILL.md:198-199`, `emit-deploy-config.md:66-69`, blueprint prep gate `local-business-website.md:1153-1164` (A,B,C).
- O2. Bring-up verifies only and halts with a typed repair step; the operator keeps the push at the prep checkpoint (B). Reason: keeps the declared split of who publishes, the existing checkpoint is the approval point (B). Cost: one manual push per project (B), and by A's finding below it halts on every blueprint run even when the operator pushed as told (A,C).
- Rejected by all: ancestry or directory-only check (accepts a different tip, A,B,C); trust the checkpoint without checking (repeats #178, B); bring-up commits dirty source like review does (C, B agrees by refusing dirty inputs); check at prep instead (stale by consumption time, C); create the repo from bring-up via `provisionRepository` (new credential and consent class, C).

## Agreed shape, either option (A,B,C)
- "On the remote" = the configured repo's `refs/heads/<worker.production_branch>` tip equals the local HEAD commit. Equality, not ancestry.
- The check runs before `wrangler deploy` (`deploy-core.ts:2628`), the first Cloudflare change. Satisfies systemic-structure Taken 4a.
- Reuse `verifyRemoteProductionCommit` (`repo-provision.ts:204-223`) with `expected_commit` = local HEAD. Do not copy EmDash's timing, which pushes after allocation and deploy (`deploy-core.ts:2467-2522`) (B,C).
- Dry run proves nothing: both helpers return false; no evidence field claims a proof (B,C).
- Never force. Divergence halts `GITHUB_PUSH_FAILED` with no Cloudflare change (A,B,C).

## Evidence
- operator · INTAKE #178 · remote main 14 commits behind, no `website/`; Worker and triggers created, then `BUILD_POLL_FAILED` (A,B,C).
- better-than-training · `deploy-core.ts:2599-2728` · static bring-up never resolves a remote, pushes or verifies; first mutation `wrangler deploy` at :2628; persists `live_commit_sha` from local HEAD after the build (:2681-2682) (A,B,C).
- better-than-training · `repo-provision.ts:204-244` · verify compares the `ls-remote --heads` tip with the expected sha; push is fast-forward only and halts on divergence (A,B,C).
- better-than-training · `deploy-core.ts:2114-2139, 2504-2522, 2786-2811, 2947-2965` · review deploy, EmDash bring-up, review-off and EmDash go-live already commit, push and verify with no confirmation flag (A,C). `confirm_cutover` guards DNS only (C).
- better-than-training · `local-business-website.md:1153-1164` · prep is a checkpoint: "Operator reviews the generated config and pushes the repository", hard gate "Operator confirms the repo push before deployment bring-up". The intake's "nothing says a push is required" is stale (B).
- better-than-training · `.claude/hooks/infrastructure/hook-state-checkpoint.ts:440-460` · a checkpoint phase's step commit runs when the gate clears, after the operator's push. So prep's own outputs (`wrangler.jsonc`, `deploy.yaml`) are committed after the push and the remote lacks them at bring-up even when the operator followed the gate (A).
- No outside practitioner source applies: the question is this repo's own sequencing. Workers Builds builds the branch tip it is triggered on (C, from `triggerBuild(trigger, production_branch)` at `deploy-core.ts:2677`).

## Pitfalls and what removes them
- P1. Tip equals HEAD but the tree is dirty, so local `wrangler deploy` ships different files than Builds compiles. Removed by refusing uncommitted tracked changes and untracked files under `repo_subdirectory`, typed halt before any push or Cloudflare call (B,C).
- P2. `repo_subdirectory` was never committed, so tip equality proves nothing about it. Removed by a local `git cat-file -t <HEAD>:<repo_subdirectory>` = `tree` check, `^{tree}` for `/` (B).
- P3. Someone pushes between verify and `triggerBuild`, so Builds compiles a newer tip. C: accept, same race as review deploy, seconds on a one-operator repo. B: check the build's source sha against the candidate before recording it live. Needs a probe of whether the Builds API returns the built commit (open).
- P4. Shared halt text says "expected review commit" (`repo-provision.ts:217`), misleading for bring-up. Removed by neutral wording, same code and fields (C).
- P5. Static bring-up now needs git credentials. Removed as far as possible by `resolveTransportRemote` unchanged: configured origin first, token second, typed halt naming both before any Cloudflare call (C).
- P6. On a rerun with triggers present, the push can start a branch build before bring-up triggers its own. Harmless double build, same as review deploy; the first run has no triggers yet (C).
- P7. Under O1 the prep checkpoint text still tells the operator to push. Removed by rewriting the gate to "approve publishing this commit to the production branch", which is the explicit approval B asks for, with no new prompt (A,B).

## Open questions
- Q-a. Must the first deploy be unattended after prep, or does the operator keep a push step? (B). This is the fork's main choice.
- Q-b. One remote-tip helper and halt vocabulary for join (GitHub API), EmDash and static? (C). Not needed for #178.
- Q-c. Should prep later create the repo via `provisionRepository` so the manual first push disappears entirely? (C). Off route for this chart.

## Where slots differ
- Push (A,C) vs halt with repair (B).
- Build source sha check after the build (B) vs accept the race (C).
- Explicit subdirectory tree check (B) vs implied by tip equality (C). A sides with B: equality does not prove the directory was ever committed.
