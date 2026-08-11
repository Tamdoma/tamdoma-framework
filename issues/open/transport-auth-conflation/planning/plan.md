# Transport Auth Conflation - Planning Brief

## User Intent Snapshot

An operator reached the built-site client-review phase of a website workspace on a machine already authenticated to the code host through an interactive OAuth login. The phase refused to start, demanding a per-account personal access token be named in the shared deploy registry and populated in the environment. The operator's position was that no such token is needed, because the session is already logged in and the credential the phase actually requires is already present. Investigation confirmed the operator was right: the demanded token performs no function the ambient credential does not already perform.

## Observed Symptom

The review-deploy action halts at preflight with a missing-environment error naming the account's token variable, before doing any work.

Tracing that action's entire use of the token shows three operations: a purely local commit that takes no credential at all, a branch push, and a remote-tip read. The latter two use the token for exactly one purpose — interpolating it into a credential-bearing HTTPS URL of the form `https://x-access-token:<token>@<host>/<owner>/<repo>.git` — and then invoke the ordinary version-control CLI against that URL. There are no API calls anywhere on this path.

The repository's already-configured default remote is that same URL without embedded credentials, and the environment's credential helper resolves authentication for it automatically. In the very session that halted, an ordinary push to the production branch of that same repository succeeded, with no token configured and the named variable present but empty. The capability the phase refuses to proceed without had already been exercised minutes earlier.

The same demand gates the go-live action's proof that review mode is off, so two of the four deploy actions are blocked by a requirement that is functionally a no-op.

## Expected Behavior

An operation that is plain version-control transport should use the repository's configured remote and whatever credential mechanism the environment already provides — credential helper, OS keyring, interactive login, or ambient agent — and should not require a skill-managed secret at all.

A skill-managed secret should be demanded only where the code makes an authenticated API call that genuinely cannot be satisfied by the ambient mechanism, and the demand should be scoped to that call rather than to the account as a whole.

Where a token is genuinely optional, the code must honour that optionality on every path the documentation says is supported.

## Violated Intent

The framework's secret-handling posture exists to keep credentials scarce, scoped, and deliberately granted. This defect inverts it. To satisfy a phase that only needs a push, the operator must mint and persist a long-lived, broadly-scoped personal access token in a dotfile, duplicating authority the machine already holds behind an interactive login in an OS keyring. The framework's own machinery must then register, redact, and protect a credential that never needed to exist.

The safer ambient path is refused; the riskier explicit path is mandated. A guard meant to ensure authority is present instead manufactures a second, weaker copy of authority that is already present.

There is a documentation-level violation too. The skill's own guidance scopes the token to the provisioning path and states explicitly that the manual repository-creation route remains supported when the token is absent. An operator who follows that documented, supported route is then blocked by an action that does no provisioning. The contract promises optionality the implementation does not honour.

## Why This Is Systemic

The root cause is a category error encoded in the account model, not a missing conditional:

- One per-account token field is treated as conferring a single undifferentiated authority over the code host, when two materially different authorities are in play: transport authentication for push and remote-read, and API authorization for creating repositories or resolving identifiers.
- Transport authority is ambient in any normally-configured checkout and needs no skill-managed secret. API authority is not ambient and genuinely does. Collapsing them into one field forces every consumer of either to demand the stricter one.
- The token resolver returns a single nullable value with no notion of which authority is being requested, so no caller can express "I need transport only." Refusal is therefore all-or-nothing by construction.
- Because helper functions embed credentials directly in the remote URL rather than using the configured remote, the ambient path is not merely unpreferred — it is unreachable. There is no code path that would use the credential the environment already supplies.
- The guard is duplicated at more than one action, so a fix at one call site leaves the same block standing elsewhere.

Any skill that talks to a code host over both transport and API will inherit this shape unless the distinction is modelled. The pattern generalizes beyond one deploy skill to any provider integration where a CLI-level credential and an API-level credential are conflated into one required secret. That generalization is recorded here as an observation only: `dev-cf-workers-deploy` is the sole confirmed instance, and this issue fixes that skill rather than extracting a shared credential-authority primitive from a single example.

A related ordering defect sits on the same path and compounds it, and is in scope for this issue: the review-deploy action writes its review-enabled configuration files *before* resolving the credential, so running it without the token does not merely fail — it leaves the working tree with review half-enabled and nothing committed. Precondition validation runs after mutation. The credential fix rewrites the same control flow in the same function, so the two land together as one reviewable change.

## Broken Systemic Contract

The contract as documented: "this token is optional; when it is absent, the manual repository path remains supported."

The contract as implemented: "this token is mandatory for any action that touches the remote, regardless of whether that action provisions anything or makes any API call."

Beneath that, the deeper broken contract is the framework's requirement that a demanded secret correspond to a capability the environment cannot otherwise supply. Here the demanded secret duplicates an ambient capability, so the guard tests for the presence of a credential rather than for the presence of the authority it stands for.

## Scope Of The Problem

- Every action that performs remote transport but no API call, on any account configured without the optional token.
- Every operator working from an interactively authenticated session or a credential-helper-backed checkout — the normal developer configuration.
- The account model itself, which cannot express transport-only versus API authority.
- The credential-embedding remote helpers, which make the ambient path unreachable rather than merely secondary.
- Documentation asserting the token is optional while code treats it as mandatory.
- The ordering defect on the review path, where configuration is mutated before preconditions are validated.

## Recommended Direction

Separate the two authorities in the account model rather than adding conditionals at call sites. Let transport-only operations use the repository's configured remote and the environment's own credential resolution, and reserve the skill-managed secret for calls that genuinely require API authorization. Confine the change to `.claude/skills/dev-cf-workers-deploy/`: its account contract, its token resolver, its transport helpers, its two blocking call sites, and its documentation. No shared credential-authority primitive is extracted under `.claude/skills/_shared/libraries/` in this issue.

Where a credential-bearing remote is still wanted for non-interactive contexts, make it an override rather than the sole path: prefer the configured remote, fall back to an explicit token when one is supplied and the ambient mechanism is unavailable. Fail with a message that names the missing *authority* and the ways it can be supplied, rather than naming one environment variable as though it were the only option.

Audit every consumer of the token resolver for whether it performs transport or API work, and remove the demand from the transport-only ones. Fix them together; a single-call-site fix leaves the same wall standing at the next action.

Move precondition resolution ahead of configuration mutation on the review path, so a missing prerequisite cannot leave a half-enabled state on disk. This lands in the same change as the credential fix, not a follow-up.

Reconcile the documentation and the implementation in whichever direction is chosen, so the stated optionality and the enforced requirement agree.

## Acceptance Criteria

- An action that performs only transport succeeds on an account with no token configured, in a checkout whose environment already supplies credentials. Proof is automated: tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, using the existing injectable `GitCommandRunner`, assert that the transport paths target the configured remote, construct no token-bearing URL when no token is configured, and raise no missing-credential halt. A live token-free review-deploy is a sanity check, not a sign-off gate.
- Actions that genuinely make API calls still require and receive an explicit credential, and still refuse to proceed without it, proven by the same automated suite.
- The account model distinguishes transport authority from API authority, so a caller can request the weaker one.
- The configured remote is reachable as a credential path; the credential-embedded URL is an override, not the only route.
- Every consumer of the token resolver has been classified transport or API, and the transport ones no longer demand a secret.
- A missing credential produces a message naming the required authority and the supported ways to supply it.
- Preconditions on the review path resolve before any configuration file is written; an unmet prerequisite leaves the working tree unmodified.
- Documentation and implementation agree on whether the token is optional, and on which paths.

## Constraints And Exclusions

- Do not weaken the secret-handling posture for calls that genuinely need API authorization; registration and redaction of real secrets is retained.
- Do not silently fall back to an unauthenticated remote. Absent both ambient credentials and an explicit token, the correct outcome is still a clear refusal.
- Do not treat "a token happens to be configured" as evidence the ambient path is unavailable; prefer the configured remote where it works.
- Any specific project's unblocking, and any local edit to a deployment registry, are local remediation and out of scope.
- The ordering defect is in scope and lands with the credential fix in the same change; splitting them is excluded, because a partial landing would leave mutation ahead of validation on the review path.
- Extracting a shared credential-authority primitive under `.claude/skills/_shared/libraries/` is out of scope. Only `.claude/skills/dev-cf-workers-deploy/` changes; other provider integrations are untouched and no cross-skill abstraction is introduced.
- A live end-to-end deploy against a real repository and Cloudflare account is not an acceptance gate. Sign-off rests on the skill's automated suite; requiring an operator-machine deploy is excluded.

## Sanitized Evidence Summary

A workspace dispatched the first step of its built-site review phase. The step refused at preflight, reporting that the action requires the account's code-host token environment variable. The shared account registry declared no such variable, and the variable the operator had previously provisioned existed but was empty.

Reading the action's implementation showed its complete credential surface to be three operations: a local commit requiring no credential, a branch push, and a remote-tip read. The push and the read use the token solely to interpolate it into a credential-bearing HTTPS remote URL, after which both run the ordinary version-control CLI. No API call occurs anywhere on the path. The repository's configured default remote is the same URL without embedded credentials, and the environment resolves authentication for it through a credential helper backed by an interactive OAuth login whose granted scope includes repository write.

The decisive evidence was already on record: earlier in the same session, that same repository's production branch had been pushed successfully with no token configured and the named variable empty. A dry-run push confirmed clean, prompt-free authentication. The capability the phase refused to proceed without had already been exercised against the same remote minutes before the refusal.

The identical demand was found gating the go-live action's review-off proof, confirming the defect is not isolated to one call site. Separately, the review path was found to write its review-enabled configuration files before resolving the credential, so an unmet prerequisite leaves a half-enabled working tree rather than an untouched one.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/dev-cf-workers-deploy/SKILL.md
- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts
- .claude/skills/dev-cf-workers-deploy/scripts/run-review-deploy.ts
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts
- .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json
- .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml
- .claude/skills/dev-cf-workers-deploy/kit/quickref.md

## Doc/Code Tensions

- The skill's guidance states the token is used for code-host REST calls, and separately that it is optional with the manual repository path supported in its absence; the review-deploy action makes no REST call on its credential path yet hard-halts without the token, so documented optionality is contradicted by enforced requirement (diverged).
- The account schema declares the token field optional, while two of the four deploy actions treat it as mandatory whenever they touch the remote; schema optionality and runtime enforcement disagree (diverged).
- The transport helpers construct a credential-bearing remote URL rather than using the repository's configured remote, so the environment's own credential resolution — which the same session demonstrably used to push successfully — is unreachable by design rather than merely deprioritized (diverged).
- The go-live review-off proof carries the same token demand as review-deploy, so the defect is duplicated across call sites and cannot be resolved at one of them alone (confirmed).
- The review-deploy action writes review-enabled deployment config and wrangler config before resolving the credential, so credential absence yields a half-mutated working tree rather than a clean refusal; the wrapper script is a thin entrypoint and the ordering belongs to the core routine, not the script (confirmed).

Import-time anchor re-resolution against live surfaces (all nine seed anchors resolved; none dangling):

- `dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:resolveGithubToken` returns `string | null` from the single `github_token_env` field, with no authority discriminator — the seed's "all-or-nothing by construction" claim holds (confirmed).
- `repo-provision.ts:authenticatedRemote` is the only remote constructor, and `pushProductionBranch` / `verifyRemoteProductionCommit` both call it; no code path uses the configured remote — ambient path unreachable (confirmed).
- `deploy-core.ts:expectedReviewCommit` halts `MISSING_ENV` "review_deploy requires the account github_token_env" before a purely transport sequence (`commitExactFiles`, `pushProductionBranch`, `verifyRemoteProductionCommit`); no REST client is constructed on that path (confirmed).
- `deploy-core.ts:runReviewDeploy` writes `project_config_path` via `writeYamlAtomic` and the wrangler config via `writeFile` immediately before calling `expectedReviewCommit`, so the credential halt lands after both mutations (confirmed).
- `deploy-core.ts:turnReviewModeOff` (the go-live review-off path) halts `REVIEW_MODE_ACTIVE` "go_live cannot prove review-off without the account github_token_env" from the same `resolveGithubToken` result — second call site confirmed (confirmed).
- `data/deploy-accounts.schema.json` declares `github_token_env` as a plain optional string property, and `scripts/libraries/contracts.ts` types it `github_token_env?: string` — schema-level optionality confirmed against runtime enforcement (diverged, as the seed states).
- `kit/quickref.md` states `github_token_env` is optional and that "the operator-created repository and numeric `repo_id` path remains the supported path" when absent; `SKILL.md` scopes the token to provisioning and REST calls only — documented optionality confirmed as diverging from enforced requirement (diverged).
- `.claude/docs/reference-index.md` describes `repo-provision.ts` as the "orchestrator for provision/push plus exact-file commit creation and remote production-commit verification used by built-site review deploys" — the index row matches live reality; no index drift (confirmed).
- `scripts/run-review-deploy.ts` is a five-line CLI entry delegating to `deploy-core.ts`, matching the seed's "thin entrypoint" characterization (confirmed).

## Addendum Log

- 2026-08-11 - Imported from portable seed report `issues/open/transport-auth-conflation.md`; all thirteen report sections moved verbatim, nine grounding anchors re-resolved against live surfaces with results recorded above.
- 2026-08-11 - Brief grill: scope confined to `dev-cf-workers-deploy` with no shared primitive extraction; ordering defect kept in scope with the credential fix; acceptance proof set to the skill's automated suite rather than a live deploy.
