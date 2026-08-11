# Position

Interview scan:
- scope — no material fuzz: the brief confines edits to `.claude/skills/dev-cf-workers-deploy/` and excludes a shared credential abstraction.
- decision triggers — no material fuzz: transport must work through the configured Git remote without requiring a personal access token, while GitHub REST remains explicitly token-authorized.
- acceptance criteria — no material fuzz: the existing injectable `GitCommandRunner` supplies deterministic proof; a live deploy is only a sanity check.
- non-goals — no material fuzz: no other provider integration, project-local registry repair, or operator-machine end-to-end deploy enters the sign-off contract.
- risk/rollout posture — no material fuzz: both review-on and review-off transport paths change together, API secret handling remains strict, and preflight must precede source/config mutation.

### C1
Recommendation: Model the distinction at function boundaries, not by adding a transport credential to `DeployAccount`: transport inputs name a configured Git remote, while the optional account secret is renamed and resolved only as GitHub API authorization.
Evidence: `DeployAccount` currently exposes one optional `github_token_env`, while `resolveGithubToken` returns a nullable secret with no requested capability and transport input types require that secret. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:DeployAccount` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:resolveGithubToken` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:PushProductionBranchInput`
Smallest safe change: Rename the field and resolver to API-specific vocabulary across the type, schema, example, fixtures, skill contract, and quick reference; remove token/owner/name from transport-only inputs and use the checkout's `origin` remote.
Verify: Schema fixtures accept the API-specific optional field, reject the retired ambiguous field, and TypeScript leaves no transport caller able to pass a token.

### C2
Recommendation: Resolve transport authority before any review configuration write or commit, preferring `origin` and consulting the explicit API token only as the brief's requested credential-bearing override after ambient transport fails.
Evidence: `runReviewDeploy` writes the project config and `wrangler.jsonc` before `expectedReviewCommit`; that function then resolves the token and can halt, while both Git transport helpers always construct a token-bearing URL. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:runReviewDeploy` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:expectedReviewCommit` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:authenticatedRemote`
Smallest safe change: Add one non-mutating transport preflight that runs `git ls-remote --heads origin <production_branch>`, lazily resolves the API token and retries with the redacted credential URL only when the ambient attempt fails, and returns the selected remote for the later push/verification sequence.
Verify: Injected-runner tests prove origin is first, token resolution is unnecessary on ambient success, both failures halt before either config file or the index/worktree changes, and any token-bearing stderr is redacted.

### C3
Recommendation: Make review-on and review-off consume the same preflight-selected transport primitive and remove both token-presence guards.
Evidence: `expectedReviewCommit` halts without the account token before commit/push/remote verification, and `turnReviewModeOff` repeats the same guard before `persistReviewOffSource`; both paths call the same push and remote-tip helpers. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:expectedReviewCommit` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:turnReviewModeOff` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:persistReviewOffSource`
Smallest safe change: Thread the selected remote through `expectedReviewCommit` and `persistReviewOffSource`, preserving exact-file commit, fast-forward refusal, exact remote-head verification, build triggering, and review-widget proof.
Verify: Review-deploy and go-live fixtures with no token configured complete transport through `origin`; divergence and review-off proof failures retain their current halt behavior.

### C4
Recommendation: Keep GitHub REST authorization explicit and non-nullable; do not weaken provisioning merely because transport becomes ambient-first.
Evidence: `provisionRepository` constructs a GitHub REST client from a required token and uses it to resolve or create the repository before pushing, while the skill contract states GitHub REST calls use the configured token and never persist its value. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:provisionRepository` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts:createGithubRestClient` `.claude/skills/dev-cf-workers-deploy/SKILL.md:Invariants`
Smallest safe change: Keep the API token required on `ProvisionRepositoryInput` and for `createGithubRestClient`; only decouple its nested push from the token by passing the selected/configured remote transport.
Verify: Existing repository resolve/create tests still fail without API authority, API requests still receive the token, and provisioning transport tests assert remote selection separately from REST authorization.

### C5
Recommendation: Update documentation and tests as contract changes, not as cleanup after code lands.
Evidence: The skill says the token is optional when the operator uses the manual repository path and separately scopes it to GitHub REST, but the runtime review paths currently require it; the existing missing-token review test codifies the defect by expecting `MISSING_ENV` after review mode has already been persisted. `.claude/skills/dev-cf-workers-deploy/SKILL.md:Invariants` `.claude/skills/dev-cf-workers-deploy/kit/quickref.md:Required Shared Config` `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:review_deploy rejects missing GitHub credentials before committing`
Smallest safe change: Rewrite the docs around API versus transport authority and replace the defect-preserving test with ambient-success, override-success, total-auth-failure/no-mutation, and API-token-required cases.
Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bun run hooks:typecheck`, and `bun run hooks:verify` pass.

# Recommended Direction

Adopt C1-C5 as one bounded change. The key design is capability-specific signatures: Git transport receives a remote selected by a non-mutating preflight; GitHub REST receives an explicit API token. This makes transport-only callers incapable of demanding a secret while preserving the brief's explicit override and the existing API security boundary.

Do not introduce a general authority framework or a second account-level transport field. Absence of a transport secret is the model: `origin` plus Git's configured credential mechanism is the normal authority source. The optional API field should be named for the only capability it grants.

# Risks

- Automatic override must be narrow: attempt it only after a failed ambient `ls-remote`, preserve both sanitized failure contexts, and never infer ambient failure merely because a token is configured.
- A preflight cannot guarantee a later push will succeed; retain the push-time error and exact remote-head verification rather than treating preflight as authorization forever.
- Renaming the registry field is a schema contract change. Update every in-repo fixture and example atomically; do not accept both names indefinitely because that restores the conflated state.
- `origin` is the configured remote assumed by this skill. Adding configurable remote names would exceed the reported use case and should not be introduced without evidence.
- Provisioning a newly created repository may need its transport remote established before the first push; preserve that path's tests and fail explicitly if the checkout lacks the required remote.

# Simpler Alternative

Remove token parameters from review transport and always use `origin`, with no credential-bearing override. This is smaller and matches the triggering operator case, but it does not satisfy the brief's accepted non-interactive override contract and would regress environments intentionally lacking ambient Git credentials. I do not recommend it for this issue.

# Checklist

- [ ] C1 — Update `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `data/deploy-accounts.schema.json`, and `data/deploy-accounts.example.yaml` to use API-specific token vocabulary; update all registry fixtures. Verify: schema tests reject the ambiguous retired field and accept token-absent manual-path accounts.
- [ ] C1/C4 — Refactor `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` so REST inputs retain a required API token while push/remote-verification inputs carry a selected remote and no credential field. Verify: TypeScript and focused Git runner tests.
- [ ] C2 — Add a non-mutating transport selection/preflight primitive using `ls-remote --heads origin <branch>` before mutation, with a lazy explicit-token override and full redacted failure context. Verify: ordered command assertions cover ambient success, override success, and both-fail behavior.
- [ ] C2/C3 — Move review-deploy preflight ahead of `writeYamlAtomic`, `writeFile`, and `commitExactFiles`; snapshot project config, `wrangler.jsonc`, Git status/index, and command events in the failure fixture. Verify: all snapshots remain unchanged when authority cannot be established.
- [ ] C3 — Thread the selected remote through `expectedReviewCommit`, `persistReviewOffSource`, `pushProductionBranch`, and `verifyRemoteProductionCommit`; delete both call-site token guards. Verify: token-free review-on and review-off tests reach push, exact-tip verification, build, and probe in the existing order.
- [ ] C3/C4 — Preserve non-fast-forward refusal, exact remote commit comparison, dry-run behavior, and provisioning resolve/create behavior. Verify: existing regression cases remain green with command expectations updated from credential URLs to selected remotes.
- [ ] C4 — Keep GitHub REST client construction and repository create/resolve tests explicitly token-backed. Verify: missing API authority still halts before an API call and registered secrets remain redacted.
- [ ] C5 — Reconcile `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `kit/quickref.md`: ambient Git transport is primary, the optional account secret authorizes GitHub REST, and the override is attempted only after ambient preflight failure. Verify: prose and schema/example field names agree.
- [ ] C5 — Run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bun run hooks:typecheck`, and `bun run hooks:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

- **Concede a-C1, a-C2, a-C5, a-C6, a-C8, a-C10, and a-C11; amend b-C1/b-C5.** Slot A found the cross-skill `setup-core.ts` consumer that my independent pass missed: it imports `resolveGithubToken` and `provisionRepository`, and uses a null result to select the manual `repo_id` path. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:runProvisionHandoff` Keep `github_token_env`, `resolveGithubToken`, the registry schema, and the provisioning signature stable. The capability distinction should instead be the peer's `TransportRemote` union plus a transport-only resolver inside `repo-provision.ts`; this supersedes my proposed schema/field rename.

- **Concede a-C3 in part; retain b-C2 as an additional required check.** Verifying that `origin` identifies the configured owner/repository closes a real wrong-remote risk. But `git remote get-url origin` is local configuration lookup, not proof that the credential helper can read or push that remote; the first authenticated operation remains `ls-remote` inside `pushProductionBranch`, after review config writes and `commitExactFiles`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:pushProductionBranch` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:runReviewDeploy` The resolver must perform configured-first `ls-remote --heads origin <branch>` before mutation, not stop after URL identity validation.

- **Dispute a-C4's terminal classification.** When `origin` matches but `ls-remote` cannot authenticate, the repository config is not necessarily invalid; `INVALID_CONFIG` misstates an unavailable transport authority as malformed configuration. Use the existing transport failure surface, preserve sanitized stderr plus the selected remote mode in context, and name both supported authority routes in the message. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:requireGit` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:HALT_CODES`

- **Dispute a-C7's unconditional token transport for provisioning; retain b-C4.** Possessing an API token does not prove ambient transport is unavailable, and the brief explicitly requires configured-remote preference even when a token exists. `provisionRepository` currently needs the token for `createGithubRestClient`, but its subsequent push is still a transport operation. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:provisionRepository` It should use the same configured-first resolver, falling back to `{ mode: "token" }` only after configured transport fails; a newly created repository with no usable `origin` naturally takes that override branch.

- **Dispute a-C9 as insufficient unless amended by the prior two points.** Hoisting a resolver that checks only remote presence/identity prevents mutation for missing or mismatched `origin`, but it does not meet the acceptance criterion that *unavailable credentials* leave the working tree unchanged. The preflight must complete a non-mutating authenticated remote read and choose the usable `TransportRemote` before either `writeYamlAtomic`, `writeFile`, or commit runs. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:runReviewDeploy` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:commitExactFiles`

- **Resulting amendment.** Adopt Slot A's preservation-safe union and identity check, merged with Slot B's authenticated preflight and configured-first provisioning rule. Required tests are: matching-origin/auth-success without token; matching-origin/auth-failure then token success; wrong/missing origin then token success; both routes unavailable with byte-identical config/worktree; and provisioning preferring origin despite holding an API token. The focused deploy suite is the executable gate; `package.json` confirms `test:cf-workers-deploy` owns it while the broad `skills:typecheck` script does not cover these modules. `package.json:scripts.test:cf-workers-deploy` `package.json:scripts.skills:typecheck`

## Addendum Log

- 2026-08-11 - Scaffolded during portable seed import.
- 2026-08-11 - Slot B authored the independent unified position.
- 2026-08-11 - Slot B completed unified rebuttal round 1, conceding the schema rename and retaining authenticated preflight as required before mutation.
