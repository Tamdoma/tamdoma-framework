# Planning Brief: transport-auth-conflation

## User Intent Snapshot

`Requested change`
Stop the Workers deploy skill from demanding a per-account GitHub personal access token for actions whose entire credential surface is ordinary git transport, and repair the account model so a caller can ask for transport authority without being forced to present API authority.

`Outcome sought`
`review_deploy` and the `go_live` review-off proof succeed on an account with no `github_token_env` configured, in a checkout whose environment already resolves credentials for the configured remote. The token remains required, unchanged, for the GitHub REST calls that genuinely need it. Documentation and implementation agree on which paths the token is optional for.

`Why this matters now`
An operator on a machine already authenticated to GitHub through an interactive OAuth login was blocked at review-deploy preflight by a missing-token error. The same session had pushed the same repository's production branch minutes earlier with the named variable present but empty. To satisfy a guard that protects a capability the machine already holds, the operator would have to mint and persist a long-lived, broadly-scoped token in a dotfile — the framework's secret-handling posture inverted by its own guard.

`Constraints and exclusions`
- Excluded: unblocking any specific project, and any local edit to a deployment registry. That is local remediation.
- Do not weaken secret handling for calls that genuinely need API authorization. `registerSecret`/`redact` coverage of real secrets is retained.
- Do not silently fall back to an unauthenticated remote. With neither an ambient credential nor an explicit token, the correct outcome is still a clear refusal.
- Do not treat "a token happens to be configured" as evidence the ambient path is unavailable; prefer the configured remote where it works.
- The ordering defect on the review path is named here because it sits on the same path; if it is planned separately, the two must not land in a way that leaves mutation ahead of validation.

`Decision trigger`
Planning is decided when the brief names how the account model expresses transport authority versus API authority, which call sites stop demanding a secret, how a genuinely-missing authority is detected and refused, and what evidence proves a tokenless transport path works.

## Scope

One shared defect with four surfaces, all framework-owned:

1. **The resolver.** `resolveGithubToken` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:62` returns `string | null` with no notion of which authority the caller wants. `null` means "no token configured"; every caller that needs a remote then halts. Refusal is all-or-nothing by construction.
2. **The transport helpers.** `pushProductionBranch` and `verifyRemoteProductionCommit` take `github_token: string` as a required field and build `https://x-access-token:<token>@github.com/<owner>/<name>.git` through `authenticatedRemote` (`repo-provision.ts:97`) before running plain `git ls-remote` / `git push`. There is no code path that uses the repository's configured remote, so the ambient credential mechanism is unreachable rather than merely deprioritized.
3. **The two blocking call sites.** `deploy-core.ts:912-915` halts `MISSING_ENV` for `review_deploy`; `deploy-core.ts:1238-1243` halts `REVIEW_MODE_ACTIVE` for the `go_live` review-off proof. Neither makes a REST call on that path. A fix at one leaves the wall standing at the other.
4. **The documentation contract.** `.claude/skills/dev-cf-workers-deploy/kit/quickref.md:29` and `SKILL.md:211,227` scope the token to provisioning and REST, and state the manual repository path remains supported without it. `data/deploy-accounts.schema.json` omits `github_token_env` from `required`, and `contracts.ts:13` declares it optional. Two of four deploy actions enforce it as mandatory.

The ordering defect sits on the same path and is in scope by acceptance criterion: `runReviewDeploy` writes the review-on project config (`deploy-core.ts:964`) and the review wrangler config (`deploy-core.ts:967`) before `expectedReviewCommit` resolves the credential at line 912. A missing prerequisite therefore leaves the working tree review-half-enabled with nothing committed.

## Non-Goals

- No change to the Cloudflare credential path (`cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`) or to `resolveAccount` in `libraries/env-resolver.ts`.
- No change to `libraries/github-rest.ts` REST behavior, its greenfield create policy, or its redaction of token-bearing error bodies.
- No change to the exact-file commit contract in `commitExactFiles`, which already takes no credential.
- No change to the non-fast-forward refusal semantics in `pushProductionBranch`.
- No local remediation of any consuming project or its registry.

## Deliverables

To be settled during planning. Provisionally:

- An account/resolver shape that distinguishes transport authority from API authority.
- A transport path that prefers the repository's configured remote and treats a credential-bearing remote as an override.
- Removal of the token demand from both transport-only call sites in `deploy-core.ts`.
- A refusal message that names the missing authority and the supported ways to supply it, rather than one environment variable.
- Precondition resolution moved ahead of configuration mutation in `runReviewDeploy`.
- Reconciled documentation across `SKILL.md`, `kit/quickref.md`, and `.claude/docs/secret-env-operator-setup.md`.
- Reference-index rows updated for every changed surface.

## Inputs Reviewed

- Imported seed report: `issues/open/transport-auth-conflation.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (review-deploy and review-off paths)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` `## Invariants`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (`provision_handoff`, doctor readiness)
- `.claude/docs/reference-index.md` (deploy and setup rows)

## Findings

Pending planning consultant positions.

## Judge Synthesis

Pending planning synthesis.

## Decision

Pending planning synthesis.

## Dependencies

- `setup-core.ts:624` calls `resolveGithubToken` for `provision_handoff`, which legitimately needs API authority. Any resolver signature change has to keep that call site correct.
- `pushProductionBranch` is reached both from the transport-only deploy paths and from inside `provisionRepository`, which already holds API authority. The two entries must not be given different transport semantics by accident.
- Existing tests inject fake git runners (`deploy-core.test.ts`), so no current test exercises real credential resolution against a real remote.

## Detailed Checklist

To be written by planning synthesis against active decision IDs.

## Acceptance Criteria

- `review_deploy` and the `go_live` review-off proof succeed on an account with no `github_token_env` configured, in a checkout whose environment already supplies credentials for the configured remote.
- `provision_handoff` and every REST call still require and receive an explicit credential, and still refuse without it.
- The account model distinguishes transport authority from API authority, so a caller can request the weaker one.
- The configured remote is reachable as a credential path; the credential-embedded URL is an override, not the only route.
- Every consumer of the token resolver is classified transport or API, and the transport ones no longer demand a secret.
- A missing credential produces a message naming the required authority and the supported ways to supply it.
- `runReviewDeploy` resolves every precondition before writing the project config or the wrangler config; an unmet prerequisite leaves the working tree unmodified.
- `SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, the account schema, and the implementation agree on whether the token is optional and on which paths.

## Done Means

All acceptance criteria hold, the reference index describes each changed surface accurately, and no deploy action that performs only git transport reads `github_token_env`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the deploy and setup rows this issue changes
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - the token resolver, the credential-embedding remote builder, and both transport helpers
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - the two blocking call sites and the review-path write ordering
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - the Cloudflare account resolution pattern the GitHub path diverges from
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `DeployAccount`, where the single undifferentiated token field is declared
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - the registry schema that declares the field optional
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - the operator-facing optionality claim
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - the invariants scoping the token to provisioning and REST
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` - the genuine API-authority consumer of the same resolver
- `issues/config.yaml` - grounding and orchestrator configuration for this lifecycle

## Doc/Code Tensions

- **Documented optionality vs enforced requirement (diverged).** `kit/quickref.md:29` states `github_token_env` is optional and that "the operator-created repository and numeric `repo_id` path remains the supported path" when absent. `SKILL.md:227` scopes it to "GitHub REST calls". `deploy-core.ts:912-915` halts `MISSING_ENV` for `review_deploy`, whose credential surface is `commitExactFiles` (no credential), `pushProductionBranch`, and `verifyRemoteProductionCommit` — three git invocations and zero REST calls. Confirms the seed's central claim.
- **Schema and type optionality vs runtime enforcement (diverged).** `deploy-accounts.schema.json` omits `github_token_env` from the `required` list and `contracts.ts:13` declares `github_token_env?: string`. Both blocking call sites treat its absence as a halt. Confirms the seed.
- **Ambient credential path unreachable (diverged).** `repo-provision.ts:97` builds every remote as `https://x-access-token:${token}@github.com/...` and both `pushProductionBranch:177` and `verifyRemoteProductionCommit:154` pass that string to `git`. Neither helper has a branch that uses the configured remote name. The environment's credential resolution is unreachable by construction, not merely deprioritized. Confirms the seed.
- **Duplicated demand across call sites (confirmed).** `deploy-core.ts:1238-1243` (`turnReviewModeOff`) carries the same `resolveGithubToken`-then-halt shape as `deploy-core.ts:912-915`, halting `REVIEW_MODE_ACTIVE` instead of `MISSING_ENV`. `persistReviewOffSource` makes no REST call. Confirms the seed's two-call-site claim.
- **Mutation before validation (confirmed).** `runReviewDeploy` writes the review-on project config at `deploy-core.ts:964` and the review wrangler config at `deploy-core.ts:967`, then calls `expectedReviewCommit` at line 968, which resolves the token at line 912. Credential absence leaves the working tree half-enabled. `run-review-deploy.ts` is a four-line entrypoint, so the ordering belongs to `deploy-core.ts`, exactly as the seed states.
- **Resolver signature cannot express authority (confirmed).** `resolveGithubToken` (`repo-provision.ts:62`) takes `Pick<DeployAccount, "github_token_env">` and returns `string | null`. It has no parameter naming the authority requested, so no caller can express "transport only".
- **`resolveGithubToken` has three consumers, of two different kinds (confirmed).** `deploy-core.ts:912` and `deploy-core.ts:1238` are transport-only. `setup-core.ts:624` feeds `provisionRepository`, which calls `client.getRepo`/`client.createRepo` and genuinely needs API authority. The classification the seed asks for resolves cleanly and small.
- **The Cloudflare path already models this correctly (confirmed).** `env-resolver.ts:9` treats `build_token_uuid_env` as genuinely optional — absent field yields `null` without a halt, and only a named-but-unresolvable variable halts. The same registry already distinguishes "not configured" from "configured but missing". The GitHub path is the outlier within its own file set, so the repair has an in-repo precedent rather than needing a new pattern.
- **Reference-index row accuracy (confirmed).** `reference-index.md:190` describes `repo-provision.ts` as "Deploy-owned repository orchestrator for provision/push plus exact-file commit creation and remote production-commit verification used by built-site review deploys", and `:189` describes `github-rest.ts` as the REST client. Both match the live files. The index is not stale; it simply never separated transport from API either.
- **`provision_handoff` is not uniformly an API-authority action (diverged).** `## Dependencies` below states that `setup-core.ts:624` "legitimately needs API authority". The live branch is capability-based: `resolveGithubToken` returning `null` selects the operator-supplied `provision.repo_id` path and halts `INVALID_HANDOFF` only when that id is also absent, while a resolved token selects `provisionRepository` and its REST calls (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`). The action therefore has a supported tokenless path, and any resolver change must preserve it rather than making the whole action strict.
- **Dry-run transport performs no git network I/O today (confirmed).** `commitExactFiles` returns `"dry-run"` before any git call (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:132`), and both `pushProductionBranch` (`:153`) and `verifyRemoteProductionCommit` (`:176`) return `false` on `dry_run` before constructing a remote or invoking git. A dry-run `review_deploy` resolves the token and then contacts no remote. Any hoisted route probe changes this unless dry-run is handled explicitly.
- **Doctor guidance vs deploy enforcement (diverged).** `setup-core.ts:215-223` reports absent `github_token_env` as a satisfiable state with next command "Use the manual repo_id path, or add github_token_env to enable provision_handoff." An operator who follows that readiness advice is then blocked at `review_deploy`. The two skills disagree about what an account without the token can do.

## Addendum Log

- 2026-08-07: Round-2 classification (slot A, `auto`): `not-required`. Both round-1 responses converge on one architecture — one optional registry field, authority-split resolution, identity-matched ambient remote, a single discriminated route per action passed into push and verify, a transport-authority halt code, hoisted review-deploy preconditions, and reconciled docs. The remaining differences are conceded defects, wording, or one-sided findings the peer never contested, not behavior or policy forks: slot A withdrew its resolver-level degrade rule in favor of probe-first ordering; slot A conceded the halt-code name and the already-existing three-surface synchronization test; slot A adopted slot B's byte-stability framing for the ordering-test inversion. Slot B's correction that `provision_handoff` keeps a tokenless manual `repo_id` path is settled by live code, not by debate, and is recorded in `## Doc/Code Tensions`. Four uncontested items carry consequences and must be decided explicitly in synthesis rather than inherited: dry-run behavior of the hoisted route probe; whether `provisionRepository` routes uniformly; push-failure context naming a configured-but-unused token; and measuring remote ambiguity after URL normalization.
- 2026-08-07: Scope lock (operator, interview batch 1, Q1-B). The account model keeps one `github_token_env` field and the resolver becomes authority-aware. A second registry field is out of scope, and so is removing the token route from transport entirely — the credential-bearing remote survives as an override.
- 2026-08-07: Scope lock (operator, interview batch 1, Q2-B). Availability of the ambient path is determined by probing the configured remote before choosing a route, not by classifying git failures after the fact and not by operator configuration.
- 2026-08-07: Scope lock (operator, interview batch 1, Q3-A). The mutation-before-validation defect in `runReviewDeploy` is fixed inside this issue, not split into a separate one.
- 2026-08-07: Scope lock (operator, interview batch 1, Q4-A). Acceptance evidence is injected-git-runner assertions plus one recorded manual smoke on an interactively authenticated machine. A live-credential CI integration test is out of scope.
- 2026-08-07: Imported from portable seed `issues/open/transport-auth-conflation.md`. All nine inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Every seed-asserted contract resolved to a live surface; none was found to assert nothing. Single-issue path elected over a series split: the resolver, the transport helpers, both call sites, and the docs all turn on one shared authority distinction, so their acceptance criteria are not independent and their files are not disjoint.
