# Position

Interview scan:
- Scope — no material fuzz. The operator has already locked one optional `github_token_env` field, an authority-aware resolver, ambient-first transport, and the in-scope review-deploy ordering repair.
- Decision triggers — no material fuzz. Planning must select the authority model, the transport route-selection rule, both affected deploy call sites, the refusal contract, and proof for tokenless transport.
- Acceptance criteria — no material fuzz. The brief requires tokenless `review_deploy` and review-off success with ambient credentials, continued strict API authentication, pre-mutation prerequisite checks, injected-runner coverage, and one manual smoke.
- Non-goals — no material fuzz. Cloudflare credentials, GitHub REST behavior, exact-file commit semantics, non-fast-forward refusal, and consumer-registry remediation remain excluded.
- Risk/rollout posture — no material fuzz. This is a framework code-and-contract repair with offline regression coverage plus an operator-recorded credential smoke; it does not migrate account data or silently attempt unauthenticated transport.

The root cause is not that the account schema forgot to require a token. The schema and `DeployAccount` deliberately make `github_token_env` optional. The conflation occurs after that boundary: `resolveGithubToken` returns `null` only when the field is absent, but a named empty or unavailable variable becomes `MISSING_ENV`; transport callers then require the resulting string even though their only external operation is `git`. (`.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::DeployAccount`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::resolveGithubToken`; `.claude/skills/_shared/libraries/secret-env/index.ts::readSecret`)

The current transport API makes that policy unavoidable. `pushProductionBranch` and `verifyRemoteProductionCommit` accept `github_token: string`, register it as a secret, construct an `x-access-token` URL, and pass that URL to `git`; neither function can represent a repository remote using the caller's ambient credential helper. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::verifyRemoteProductionCommit`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::authenticatedRemote`)

The API requirement is nevertheless real for setup provisioning. `runProvisionHandoff` uses the token to enter `provisionRepository`, whose REST client resolves or creates the GitHub repository before any push; the manual `repo_id` branch is the existing tokenless API alternative. (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`; `.claude/skills/dev-cf-workers-setup/subroutines/prep/provision-handoff.md`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::provisionRepository`)

Planning should therefore model two products, not two registry secrets:

1. **API authority** is a required token string. A resolver such as `requireGithubApiToken` returns `string` or halts `MISSING_ENV`; setup provisioning uses it before REST work.
2. **Transport authority** is a discriminated route, for example `{ kind: "ambient"; remote: string } | { kind: "token"; remote: string; token: string }`. Review deploy, review-off, `pushProductionBranch`, and `verifyRemoteProductionCommit` consume this route and cannot accidentally demand API authority.

This preserves the one-field operator lock while making illegal combinations unrepresentable at call sites. The account continues to name an optional token environment variable; authority-specific resolvers decide whether absence is legal. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::DeployAccount`; `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`)

The ambient route must also preserve repository identity. The project deploy contract records `repo.owner`, `repo.name`, and `repo.id`, but no remote name, and the bounded deploy/setup surfaces contain no existing remote-selection primitive. Treating the literal name `origin` as trustworthy would allow a checkout cloned from a fork or template to push the production branch to the wrong repository. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::ProjectDeployConfig`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`)

The safe rule is: enumerate configured git remotes, normalize their GitHub fetch/push URLs to repository identity, select the unique remote matching `config.repo.owner/name`, and probe that remote with `git ls-remote --heads`. Exit code zero means the ambient route is usable even if the branch has no tip yet. Only if that probe cannot establish the route may the resolver read and use the optional token as the credential-bearing URL override. If neither route is usable, halt with an authority-specific refusal; never continue with an unverified remote. The existing helper already distinguishes an empty branch result from command failure after `ls-remote`, so the probe can reuse established semantics rather than inventing an HTTP check. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::firstRemoteTip`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`)

This ordering is important for the reported named-but-empty case: transport must probe ambient authority before a missing optional token can become fatal. API resolution remains strict. (`.claude/skills/_shared/libraries/secret-env/index.ts::readSecret`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::resolveGithubToken`)

# Recommended Direction

1. **Split resolution by authority while retaining one registry field.** Replace the ambiguous nullable resolver with a strict API-token resolver and an ambient-first transport-route resolver. Keep `github_token_env` optional in both TypeScript and JSON Schema; no account migration or second credential field is warranted. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::DeployAccount`; `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::resolveGithubToken`)

2. **Resolve an identity-checked route once per action.** Match local remote URLs against the configured GitHub owner/name, probe the match, then choose ambient, token override, or refusal. Pass the resulting discriminated route through push and verification so both operations target the same repository through the same authority. The provisioning path should use the same route semantics: an existing matching remote remains preferred, while a newly created repository naturally reaches the already-held token override. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::provisionRepository`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::verifyRemoteProductionCommit`)

3. **Remove token preflights from both transport-only call sites.** `expectedReviewCommit` and `turnReviewModeOff` should resolve transport authority, not call the API-token resolver. `runProvisionHandoff` remains the strict API consumer. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::expectedReviewCommit`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::turnReviewModeOff`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`)

4. **Hoist review-deploy prerequisites before the first write.** Resolve the transport route and require `production_trigger_uuid` before `writeYamlAtomic` changes review mode or `writeFile` renders `wrangler.jsonc`; then pass the settled route into the commit/push/verify sequence. For review-off, preserve the same property by resolving the route before `persistReviewOffSource` writes the static config. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runReviewDeploy`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::expectedReviewCommit`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::persistReviewOffSource`)

5. **Use a transport-authority halt, not an environment-variable halt.** Add one typed halt code such as `GITHUB_TRANSPORT_AUTH_UNAVAILABLE`, carry it through the runtime list, deploy-error schema, and quick reference, and make its message name the expected repository plus the two supported authority sources: an authenticated matching git remote or the optional token env override. The repository already verifies that runtime halt codes, schema values, and quick-reference entries stay synchronized. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts::HALT_CODES`; `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts::deploy error schema halt enum matches runtime halt codes`)

6. **Reconcile the operator contract.** State consistently that `github_token_env` is required for GitHub REST repository resolve/create, optional as a git transport override, and unnecessary when the identity-matched configured remote succeeds with ambient credentials. Update setup doctor wording and the focused reference-index rows with the same distinction. (`.claude/skills/dev-cf-workers-deploy/SKILL.md::Invariants`; `.claude/skills/dev-cf-workers-deploy/kit/quickref.md::Required Shared Config`; `.claude/docs/secret-env-operator-setup.md`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/docs/reference-index.md` deploy/setup rows)

# Risks

1. **Wrong-repository push — highest severity.** An ambient-first patch that blindly uses `origin` can mutate a fork, mirror, or template repository. Require normalized owner/name identity matching before any probe or push, and test mismatched and ambiguous remote sets. (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::authenticatedRemote`)

2. **Read access mistaken for write access.** `ls-remote` proves the remote is reachable and readable, not that push permission exists. Accept push refusal as the definitive write check; preserve `GITHUB_PUSH_FAILED`, redacted stderr/stdout, and non-fast-forward refusal rather than falling through to the token after a selected ambient push fails. Route selection happens once, so a failed mutation is not retried through a second credential path. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::requireGit`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`)

3. **API strictness weakened accidentally.** A shared optional-token helper could let `provision_handoff` enter REST work without a token. Give API resolution a non-null return type and pin the existing manual-`repo_id` behavior with setup tests. (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`; `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts::provision_handoff preserves manual repo_id when github_token_env is absent`)

4. **Preflight still leaves mutations.** The current review-deploy test checks that commit was not reached but already observes review mode written `on`; that test must be inverted to assert byte-stable project and Wrangler configs for missing transport authority and missing trigger UUID. (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts::review_deploy rejects missing GitHub credentials before committing`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runReviewDeploy`)

5. **Secret-redaction regression on the override path.** Ambient tests contain no secret and cannot prove token redaction. Keep dedicated token-route cases using a unique marker and assert the marker never appears in thrown text or captured git output. (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts::repo provisioning redacts token-bearing spawned git output`; `.claude/skills/_shared/libraries/secret-env/index.ts::registerSecret`)

# Simpler Alternative

The smallest textual patch is to try `git ls-remote origin` in the two deploy call sites, then reuse the current token URL when that command fails. It avoids changing helper input types, but it is not acceptable: the deploy contract does not declare `origin`, it would duplicate route choice across review and review-off, and it could push a production branch to a remote whose repository identity differs from `config.repo`. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts::ProjectDeployConfig`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::expectedReviewCommit`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::turnReviewModeOff`)

The recommended discriminated route is slightly more code but is the smallest design that removes the conflation without weakening repository identity, API authentication, or transport verification.

# Checklist

## Authority model

- [ ] Keep the single optional `github_token_env` registry field and schema shape.
- [ ] Replace ambiguous nullable token resolution with strict API authority and ambient-first transport authority entry points.
- [ ] Give transport resolution a discriminated ambient/token result and make push plus remote verification consume it.
- [ ] Keep setup `provision_handoff` strict for REST work and preserve its manual `repo_id` branch.

## Remote selection and transport

- [ ] Add one shared parser/normalizer for configured GitHub remote URLs used by every transport caller.
- [ ] Match the normalized remote identity to `ProjectDeployConfig.repo.owner/name`; refuse no-match and ambiguous-match states unless the token override is available.
- [ ] Probe the identity-matched remote before considering the token, including when `github_token_env` is configured but empty.
- [ ] Reuse the selected route for `ls-remote`, push, and exact remote-commit verification.
- [ ] Preserve no-force and non-fast-forward refusal behavior.
- [ ] Preserve secret registration and redaction only where a real token enters the route.

## Call sites and ordering

- [ ] Remove `resolveGithubToken` token demands from `expectedReviewCommit` and `turnReviewModeOff`.
- [ ] Resolve review-deploy transport authority and `production_trigger_uuid` before either project-config or Wrangler-config write.
- [ ] Resolve review-off transport authority before writing static review-off source.
- [ ] Pass the settled route into commit/push/verify rather than re-resolving inside helpers.

## Refusal and documentation

- [ ] Add the transport-authority halt to `halt-codes.ts`, `deploy-error.schema.json`, and `kit/quickref.md`.
- [ ] Ensure refusal evidence names the expected repository and both supported authority sources without exposing credentials.
- [ ] Reconcile `SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, setup doctor guidance, and the deploy/setup reference-index rows.

## Verification

- [ ] Add fake-git cases for SSH and HTTPS remote normalization, matching, no match, and ambiguous matches.
- [ ] Prove ambient success with no `github_token_env`, and with a named-but-empty token env.
- [ ] Prove a token override is selected only after the ambient probe fails.
- [ ] Prove no token-bearing URL appears in ambient argv.
- [ ] Prove push and verify receive the same selected route.
- [ ] Prove missing transport authority and missing build trigger leave the project config and `wrangler.jsonc` byte-unchanged.
- [ ] Preserve API-token refusal, manual `repo_id`, redaction, remote-commit mismatch, and non-fast-forward regression cases.
- [ ] Run `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Run `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.
- [ ] Record one manual `review_deploy` smoke from an interactively authenticated checkout with no configured token field.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A and slot B converge on the main repair: preserve one optional registry field; separate API and transport authority; identity-check the ambient remote; decide one ambient-or-token route per action; pass that route through push and verification; add an authority-specific halt; hoist review-deploy preconditions; and retain dedicated token-redaction tests. Those points fit the current code and should form the synthesis baseline. (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::resolveGithubToken`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runReviewDeploy`)

Four corrections are needed.

**1. Do not delete setup's manual `repo_id` branch.** Slot A's Rec-1 says to point `runProvisionHandoff` directly at `requireGithubApiToken` and remove its null branch. That would make the entire `provision_handoff` action require API authority even when it performs no GitHub REST call, deleting the currently supported path where an absent `github_token_env` plus an operator-supplied `repo_id` emits the prep handoff. The live setup test and quick reference both lock that behavior. (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`; `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts::provision_handoff preserves manual repo_id when github_token_env is absent`; `.claude/skills/dev-cf-workers-deploy/kit/quickref.md::Required Shared Config`)

The corrected split is capability-based inside the action: absent token field selects the existing manual `repo_id` path without calling an API resolver; a configured token field selects the REST provisioning path and resolves strictly before `provisionRepository`. `requireGithubApiToken` should therefore replace token resolution only inside the branch that will make GitHub REST calls, not erase the non-REST branch. This keeps API authority non-null where required while preserving the documented tokenless setup contract. (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::provisionRepository`)

**2. Remote identity must cover the effective push URL, not merely any matching `git remote -v` row.** A remote can have different fetch and push URLs. Selecting a remote because its fetch row matches `config.repo.owner/name` can still send `git push <remote>` to a different repository. The planned resolver should inspect the effective fetch and push targets, require every target used by probe/push/verification to normalize to the configured owner/name, and return one settled remote argument. A mismatched or ambiguous push target is not an ambient route and may proceed only through the explicit token URL override. The current project contract contains repository identity but no remote-name guarantee, while current token transport derives the destination directly from that identity. (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json::repo`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::authenticatedRemote`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::pushProductionBranch`)

Add fixtures for: matching fetch and push URLs; matching fetch with mismatched push; multiple same-identity remotes; SSH/HTTPS forms; and no identity match. The safety invariant is not merely "find a matching row" but "the selected route cannot push outside `config.repo`."

**3. A named-but-empty optional token should be lazy, not a success-path warning.** Slot A is correct that an empty optional token must not block a working ambient route: `readSecret` classifies an empty value as unavailable, and eagerly applying the current resolver would recreate the reported defect. However, the operator locked probe-first selection. Resolve and probe the identity-checked ambient route before reading the optional transport override. When ambient succeeds, the action has authority and should neither halt nor warn about an unused optional override. When ambient fails, read the override; if it is absent or unresolved, emit the new transport-authority halt with structured route and remediation context. (`.claude/skills/_shared/libraries/secret-env/index.ts::readSecret`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts::resolveGithubToken`)

This ordering is clearer than a standalone `resolveGithubTransportToken(account): string | null` called before route selection, because the authority resolver owns the complete ambient → token → refusal decision and does not manufacture a warning-shaped problem on a successful path.

**4. Reuse existing verification instead of adding parallel checks.** Slot A calls the halt-list synchronization test a possible new improvement, but the suite already compares `deploy-error.schema.json` against `HALT_CODES` and checks every runtime code appears in `kit/quickref.md`. Extend that test with the new code; do not create a duplicate parity test. (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts::deploy error schema halt enum matches runtime halt codes`)

For the mutation-ordering regression, compare pre-run and post-failure bytes for the project config and `wrangler.jsonc` rather than requiring a globally clean `git status`. The acceptance contract concerns files mutated by `runReviewDeploy`; a global cleanliness assertion would add an unrelated upstream-worktree precondition. The live function currently writes both target files before transport and build-trigger validation, so byte-stability directly tests the defect. (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts::runReviewDeploy`)

With these corrections, no operator decision remains in Slot B's view. The named-empty behavior is not a real policy fork once the probe-first lock is applied: ambient success wins without consulting the override; only failure proceeds to optional-token resolution and authority refusal.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07: Slot B completed an independent planning position after an all-clean five-surface interview scan.
- 2026-08-07: Slot B completed planning rebuttal round 1, accepting the shared authority/route design while preserving manual `repo_id`, tightening push-URL identity, and making optional-token resolution lazy.
