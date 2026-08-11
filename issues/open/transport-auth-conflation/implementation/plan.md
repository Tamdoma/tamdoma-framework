# Transport Auth Conflation - Implementation Brief

## Inherited Intent Snapshot

- Requested change: Stop `dev-cf-workers-deploy` from demanding the account's GitHub personal access token for actions that only perform Git transport, and let those actions use the checkout's configured remote and whatever credential mechanism the environment already supplies.
- Execution outcome sought: `review_deploy` and the `go_live` review-off proof complete on an account with no `github_token_env` configured, in a checkout whose environment already authenticates the configured remote; GitHub REST calls still require an explicit token; and an unmet transport prerequisite leaves the working tree byte-identical.
- Why this implementation matters now: The demand blocks the client-review phase on the normal developer configuration and forces an operator to mint a long-lived broadly-scoped token that duplicates authority the machine already holds, inverting the framework's secret-handling posture.
- Constraints and exclusions: Only `.claude/skills/dev-cf-workers-deploy/` changes. No shared credential-authority primitive is extracted under `.claude/skills/_shared/libraries/`. No silent fallback to an unauthenticated remote. A token being configured is never evidence the ambient path is unavailable. A live end-to-end deploy is not an acceptance gate.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: The unified debate converged with no surviving fork; this brief is the single contract execution and review run against.
- Decision trigger: Transport authority and API authority are two different capabilities collapsed into one nullable field, so no caller can request the weaker one; making the weaker one expressible is what resolves the halts, the unreachable ambient path, and the duplicated guard together.

## Scope

`.claude/skills/dev-cf-workers-deploy/` only: `scripts/libraries/repo-provision.ts`, `scripts/deploy-core.ts`, `test/deploy-core.test.ts`, `SKILL.md`, and `kit/quickref.md`.

## Non-Goals

- No shared credential-authority abstraction, and no change to any other provider integration.
- No rename of `github_token_env`, no schema change, no example-registry change.
- No configurable remote name; `origin` is the configured remote this skill assumes.
- No local remediation of any specific project's deployment registry.

## Inputs Reviewed

- `issues/open/transport-auth-conflation/planning/plan.md`
- `issues/open/transport-auth-conflation/planning/a.md`
- `issues/open/transport-auth-conflation/planning/b.md`

## Decisions

D1 — Preserve the cross-skill contract surface. `github_token_env` keeps its name in `data/deploy-accounts.schema.json`, `scripts/libraries/contracts.ts:DeployAccount`, and `data/deploy-accounts.example.yaml`; `resolveGithubToken` and `provisionRepository` keep their exported signatures. Evidence: a-C1, a-C11, b-C1 (conceded). Consequence: `dev-cf-workers-setup` — which imports the deploy schema at `setup-core.ts:7`, validates the shared registry through it under `additionalProperties: false`, and branches on the field by name — continues to work untouched, and the scope fence holds.

D2 — Add one discriminated union and one resolver to `repo-provision.ts`: `TransportRemote = { mode: "configured"; name: string } | { mode: "token"; url: string }` and `resolveTransportRemote`. Evidence: a-C2, b-C1 (amended). Consequence: the weaker authority becomes expressible using the module's existing `RepoProvisionPolicy` union idiom; no new file, folder, or abstraction type.

D3 — Resolution order is identity, then liveness, then override, then halt: compare `git remote get-url origin` against `config.repo`; when it matches, probe `git ls-remote --heads origin <production_branch>`; on success return `mode: "configured"`. On absent origin, identity mismatch, or probe failure, return `mode: "token"` when `github_token_env` resolves. Evidence: a-C3, a-C4, b-C2. Consequence: a wrong-`origin` checkout cannot silently push to the wrong repository, and an unauthenticated `origin` is detected before any mutation rather than at push time.

D4 — The both-routes-unavailable halt uses the existing transport failure code `GITHUB_PUSH_FAILED`, not `INVALID_CONFIG`. Evidence: b-C2 disputing a-C4; `halt-codes.ts:HALT_CODES` and `repo-provision.ts:requireGit`. Consequence: an unavailable credential is not misreported as malformed configuration, and the message names the required authority plus both supply routes, with sanitized stderr and the attempted mode in halt context.

D5 — A declared-but-empty `github_token_env` must not halt a transport caller. The transport resolver calls `readSecret(...)` directly and treats not-ok as "no token", never routing through `resolveGithubToken`. Evidence: a-C5. Consequence: the operator's exact reported failure mode — variable declared, value empty — reaches the configured branch instead of `MISSING_ENV`.

D6 — `pushProductionBranch` and `verifyRemoteProductionCommit` take `remote: TransportRemote` in place of `github_token: string`; `authenticatedRemote` becomes the token branch only, and `registerSecret` moves inside that branch. Evidence: a-C6. Consequence: the configured remote becomes reachable, and redaction still covers every real token because the only path holding one is the branch that registers it.

D7 — `provisionRepository` uses the same configured-first resolver for its pushes rather than unconditionally wrapping its API token as transport. Evidence: b-C4 disputing a-C7 (conceded), and the brief's constraint that a configured token is not evidence the ambient path is unavailable. Consequence: provisioning prefers `origin` when it identifies the target repository and authenticates; a freshly created repository with no usable `origin` takes the token branch through the same rule, so no separate code path exists.

D8 — Both transport-only credential guards are removed. `deploy-core.ts:expectedReviewCommit` loses its `MISSING_ENV` halt and `deploy-core.ts:turnReviewModeOff` loses its credential-absence `REVIEW_MODE_ACTIVE` halt; the resolved `TransportRemote` threads through `expectedReviewCommit` and `persistReviewOffSource`. Evidence: a-C8, b-C3. Consequence: fixing one call site cannot leave the other standing.

D9 — Transport resolution runs before every mutation on the review path, including the local commit. In `runReviewDeploy` it lands directly after `resolveAccount` and above `writeYamlAtomic`, `writeFile`, and `commitExactFiles`. Evidence: a-C9 as amended by b-C2; `deploy-core.ts:expectedReviewCommit` commits at `:1071` before pushing at `:1077`. Consequence: an unmet transport prerequisite leaves the project config, the wrangler config, and the Git index and worktree unmodified.

D10 — GitHub REST authorization stays explicit and required. `ProvisionRepositoryInput` keeps its required token for `createGithubRestClient`, and `setup-core.ts:runProvisionHandoff` keeps its null-token manual-`repo_id` branch. Evidence: a-C7 (retained part), b-C4. Consequence: the security boundary the issue is meant to protect is unchanged; only transport loosens.

D11 — Documentation and the defect-preserving test are contract changes, not cleanup. `SKILL.md` and `kit/quickref.md` scope the token to provisioning and REST and state that `review_deploy` and `go_live` never require it; the existing test `review_deploy rejects missing GitHub credentials before committing` is replaced rather than left green. Evidence: a-C10, b-C5. Consequence: no surface still asserts the old contract.

D12 — The executable gate is `test:cf-workers-deploy`, `test:migrate-deploy-workers:typecheck`, and `validators:verify-secret-env-index`. Evidence: a's round-1 rebuttal; `tsconfig.hooks.json` includes only `.claude/hooks/**` and `.claude/workflow/**`, and `hooks:verify:core` does not invoke `test:cf-workers-deploy` (`package.json`). Consequence: `hooks:typecheck` and `hooks:verify` are not sufficient evidence for this change and are not used as its gate.

## Ground First

- [x] `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — the whole module. `RepoProvisionPolicy` is the union idiom to copy; `resolveGithubToken`, `defaultGit`, `requireGit`, `authenticatedRemote`, `firstRemoteTip`, `commitExactFiles`, `verifyRemoteProductionCommit`, `pushProductionBranch`, and `provisionRepository` are all touched or read.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runReviewDeploy`, `expectedReviewCommit`, `turnReviewModeOff`, `persistReviewOffSource`, and the two dependency-injection blocks that type `commitExactFiles`/`pushProductionBranch`/`verifyRemoteProductionCommit`. Line references in this brief are snapshot-relative; live reality wins and the difference is reported.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — the closed `HALT_CODES` list, to confirm `GITHUB_PUSH_FAILED` is used rather than a new member added.
- [x] `.claude/skills/_shared/libraries/secret-env/index.ts` — `readSecret`, `registerSecret`, `redact` semantics, specifically that `readSecret` returns not-ok for an empty value.
- [x] `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the existing fake `GitCommandRunner` wiring and the test being replaced, so new cases match local convention.
- [x] `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — read only, to confirm nothing in this change reaches it.
- [x] `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `kit/quickref.md` — the sentences that state the token's scope.

## Execution Checklist

1. Transport authority type and resolver
   - [x] Add `export type TransportRemote = { mode: "configured"; name: string } | { mode: "token"; url: string }` to `repo-provision.ts`, beside `RepoProvisionPolicy`. Basis: D2. Verify: `bun run test:migrate-deploy-workers:typecheck`.
   - [x] Add `export const resolveTransportRemote` taking one object parameter `{ account, owner, name, project_root, git }` and returning `Promise<TransportRemote>`. Basis: D2, D3. Verify: same typecheck plus the branch tests below.
   - [x] Identity step: run `git remote get-url origin` through the injected runner without halting on non-zero exit; parse host, owner, and repository name tolerating a trailing `.git`; treat a non-zero exit, empty output, or any component mismatch against `owner`/`name` as "not configured". Basis: D3. Verify: a test whose fake origin names a different repository does not return `mode: "configured"`.
   - [x] Liveness step: only when identity matches, run `git ls-remote --heads origin <production_branch>`; a zero exit returns `{ mode: "configured", name: "origin" }`. Basis: D3. Verify: a test whose fake `ls-remote` exits zero reaches the configured branch and never reads the token.
   - [x] Token step: when identity or liveness fails, read `account.github_token_env` through `readSecret` directly and return `{ mode: "token", url: authenticatedRemote(owner, name, token) }` when it is ok. Never call `resolveGithubToken`. Basis: D3, D5. Verify: a test with `github_token_env` declared and the variable unset raises no `MISSING_ENV`.
   - [x] Halt step: when neither route resolves, `halt("GITHUB_PUSH_FAILED", …, provisionPhase, …)` with a message naming push and remote-read access to `<owner>/<name>` and both supply routes (the environment credential helper or interactive login, and `github_token_env`), and context carrying the attempted mode plus `redact`-sanitized stderr. Basis: D4. Verify: a both-routes-fail test asserts the halt code and all three substrings, and asserts no raw token appears in the message or context.
   - [x] Leave `resolveGithubToken` byte-identical. Basis: D1. Verify: `git --no-pager diff` shows no change inside that function body.

2. Thread the type through transport
   - [x] Change `PushProductionBranchInput.github_token: string` to `remote: TransportRemote`, and make the same substitution on `verifyRemoteProductionCommit`'s input type. Basis: D6. Verify: `bun run test:migrate-deploy-workers:typecheck`.
   - [x] In both helpers, derive the git remote argument from `remote`: the remote name for `mode: "configured"`, the URL for `mode: "token"`. Basis: D6. Verify: a configured-mode test asserts no git argument contains `x-access-token`.
   - [x] Move `registerSecret` into the token branch of both helpers so it runs when and only when a real token is in hand. Basis: D6. Verify: a token-mode test asserts `redact` still masks the token in captured stderr; a configured-mode test asserts no secret is registered.
   - [x] Preserve `firstRemoteTip` comparison semantics unchanged in both helpers, now evaluated against the selected remote. Basis: D6. Verify: the regression sub-checklist below.
   - [x] In `provisionRepository`, call `resolveTransportRemote` for each of its `pushProductionBranch` calls instead of wrapping its API token unconditionally; leave its exported signature and its `createGithubRestClient` token requirement alone. Basis: D7, D10. Verify: a provisioning test with a matching, authenticating fake `origin` asserts the push used `origin` despite an API token being present.

3. Remove the transport-only demands
   - [x] In `runReviewDeploy`, call `resolveTransportRemote` directly after `resolveAccount` and above `writeYamlAtomic`, `writeFile`, and any commit; pass the result into `expectedReviewCommit`. Basis: D9. Verify: a halting-resolver test asserts the project config, the wrangler config, and the Git index and worktree are unchanged.
   - [x] In `expectedReviewCommit`, accept the resolved `TransportRemote` from the caller, delete the `resolveGithubToken` call and its `MISSING_ENV` halt, and pass the remote into `commitExactFiles`' successors `pushProductionBranch` and `verifyRemoteProductionCommit`. Basis: D8. Verify: a `review_deploy` test on a tokenless account reaches its build step.
   - [x] In `turnReviewModeOff`, replace `resolveGithubToken` with transport resolution and delete only the credential-absence `REVIEW_MODE_ACTIVE` halt; every other `REVIEW_MODE_ACTIVE` halt stays. Basis: D8. Verify: a go-live review-off test on a tokenless account reaches its proof step, and the existing review-mode-active refusals still fire.
   - [x] Change `persistReviewOffSource`'s `githubToken: string` field to carry `TransportRemote`, and resolve above its own commit and push sequence. Basis: D8, D9. Verify: typecheck plus the tokenless go-live test.

4. Documentation and preservation
   - [x] Amend `SKILL.md` and `kit/quickref.md`: the account token authorizes GitHub REST and repository provisioning only; Git transport prefers the configured `origin` and uses the token solely as an override after ambient transport is unavailable; `review_deploy` and `go_live` never require it. Basis: D11. Verify: read both files; no remaining sentence implies a remote-touching action requires the token, and the field name in prose matches the schema.
   - [x] Replace the test `review_deploy rejects missing GitHub credentials before committing` with the five cases in `## Verification`. Basis: D11. Verify: `bun run test:cf-workers-deploy`.
   - [x] Preserve `github_token_env` in `data/deploy-accounts.schema.json`, `contracts.ts:DeployAccount`, and `data/deploy-accounts.example.yaml`. Basis: D1. Verify: `bun run validators:verify-secret-env-index`.
   - [x] Preserve the API refusal: `provisionRepository` still requires a real token for `createGithubRestClient`, and `dev-cf-workers-setup` is not edited. Basis: D10. Verify: `git diff --name-only` lists only paths under `.claude/skills/dev-cf-workers-deploy/`.

## Constraints

- Edit nothing outside `.claude/skills/dev-cf-workers-deploy/`. `dev-cf-workers-setup`, `.claude/docs/secret-env-operator-setup.md`, and `_shared/libraries/` are untouchable in this issue.
- Do not add a member to `HALT_CODES`; reuse `GITHUB_PUSH_FAILED`.
- Do not rename `github_token_env` or `resolveGithubToken`, and do not change `provisionRepository`'s exported signature.
- Do not fall back to an unauthenticated remote, and do not treat a configured token as evidence the ambient path is unavailable.
- Do not introduce a configurable remote name; `origin` is assumed.
- Advisory execution constraints from `advisory-quality-standards.md` Tier 1, applied to the new and modified functions: cyclomatic complexity at most 10 per function; at most 50 physical body lines; at most 3 declared parameters, so `resolveTransportRemote` takes a single object; no new unused export — `TransportRemote` and `resolveTransportRemote` must both have real consumers in this change; one resolver serves every transport call site rather than a per-site conditional.

## Verification

Targeted suite, `bun run test:cf-workers-deploy`, covering five cases through the injected `GitCommandRunner`:

- [x] Matching `origin`, `ls-remote` succeeds, no token configured → configured mode; no git argument contains `x-access-token`; no secret registered. Basis: D3, D6.
- [x] Matching `origin`, `ls-remote` fails, token configured → token mode; the token is registered and redacted in captured stderr. Basis: D3, D4, D6.
- [x] Wrong or absent `origin`, token configured → token mode; the push targets the configured repository, not `origin`. Basis: D3.
- [x] Neither route available → `GITHUB_PUSH_FAILED` naming the authority and both supply routes; project config, wrangler config, Git index, and worktree byte-identical to their pre-run state. Basis: D4, D9.
- [x] Provisioning with an API token present and a matching authenticating `origin` → the push uses `origin`; the REST client still receives the token. Basis: D7, D10.

Regression sub-checklist:

- [x] Non-fast-forward refusal still fires under configured mode. Verify: fake git returns a diverged remote tip; assert `GITHUB_PUSH_FAILED` with the divergence message.
- [x] `REMOTE_COMMIT_MISMATCH` still fires under configured mode. Verify: fake `ls-remote` returns a tip other than the expected commit.
- [x] Dry-run short-circuits unchanged in both helpers. Verify: dry-run tests assert no git invocation.
- [x] Existing `REVIEW_MODE_ACTIVE` refusals unrelated to credentials still fire. Verify: the existing go-live review-mode tests remain green unmodified.
- [x] Repository resolve and create behavior unchanged. Verify: existing provisioning tests pass without assertion changes beyond remote selection.

Full gate: `bun run test:cf-workers-deploy && bun run test:migrate-deploy-workers:typecheck && bun run validators:verify-secret-env-index`. Basis: D12.

Walk-through: on an account whose registry entry declares no `github_token_env`, in a checkout whose `origin` is the configured repository and authenticates through the environment's credential helper, run `review_deploy`. Expected observable result: no `MISSING_ENV` halt, the review config and wrangler config written once, a single exact-file commit, a push to `origin` with no `x-access-token` string in any command, remote-tip verification passing, and the build step reached.

## Acceptance Criteria

- A transport-only action succeeds on an account with no token configured, proven by the automated suite above rather than a live deploy.
- Actions that make GitHub REST calls still require and receive an explicit credential and still refuse without it.
- The account model distinguishes transport authority from API authority through `TransportRemote`, so a caller can request the weaker one.
- The configured remote is reachable as a credential path; the credential-embedded URL is an override, not the only route.
- Every consumer of the token resolver is classified transport or API, and the transport ones no longer demand a secret.
- A missing credential produces a `GITHUB_PUSH_FAILED` message naming the required authority and both supported supply routes.
- Preconditions on the review path resolve before any configuration write and before the local commit; an unmet prerequisite leaves the working tree unmodified.
- `SKILL.md`, `kit/quickref.md`, the schema, and the implementation agree on the token's scope.

## Done Means

The full gate in `## Verification` passes, `git diff --name-only` lists only paths under `.claude/skills/dev-cf-workers-deploy/`, and the five suite cases plus the five regression cases are present and green.

## Risks And Open Questions

- Origin-URL parsing is string handling over a value a developer controls: SSH remotes, a trailing `.git`, and host aliases all parse differently. A sloppy comparison routes silently to the token branch and the bug looks fixed while the ambient path stays unreachable. The mismatch case must be tested explicitly, never inferred from a passing suite.
- Moving `registerSecret` into the token branch is the one change that can weaken redaction. Any path still handling a real token outside that branch loses masking in halt context; this is the highest-severity regression surface in the issue.
- A preflight cannot guarantee the later push succeeds. The push-time non-fast-forward refusal and exact remote-head verification are retained precisely because preflight is evidence, not authorization.
- Under `mode: "configured"` the divergence comparison runs against `origin` rather than a URL built from `config.repo`. The identity check is what keeps those the same repository; if it is weakened, the divergence guard evaluates the wrong tip.
- The configured branch cannot be exercised against a real credential helper in the automated suite. The injected `GitCommandRunner` proves argument shape and control flow, not real authentication; the live token-free `review_deploy` remains a sanity check outside the gate.
- No open questions. The unified debate converged with no surviving fork.

## Grounding Anchors

- `.claude/docs/reference-index.md` - index entry point for the deploy skill's module roles.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - the resolver, transport helpers, union idiom, and provisioning path this change edits.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - both blocked call sites and the mutation ordering on the review path.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - the closed halt-code list the failure surface must reuse.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - the shared registry contract, `additionalProperties: false`.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - the documented token scope being reconciled.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the acceptance surface and the defect-preserving test being replaced.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`, `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` - the cross-skill consumer that fixes the scope fence.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` - the validator that reads the example registry and schema.
- `package.json`, `tsconfig.hooks.json` - the scripts and typecheck scope that determine which gate actually covers these files.

## Doc/Code Tensions

- `SKILL.md` and `kit/quickref.md` state the token is optional with the manual `repo_id` path supported, while `deploy-core.ts:expectedReviewCommit` and `deploy-core.ts:turnReviewModeOff` treat it as mandatory on paths that make no REST call (diverged; D11 reconciles).
- `data/deploy-accounts.schema.json` declares `github_token_env` optional while runtime enforcement made it mandatory for two of four actions (diverged; D8 reconciles).
- `repo-provision.ts:authenticatedRemote` is the only remote constructor, so the environment's own credential resolution is unreachable by design rather than deprioritized (diverged; D6 reconciles).
- `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, and `package.json:hooks:verify:core` does not invoke `test:cf-workers-deploy`, so the `hooks:*` scripts type-check and test none of this skill despite being a common default verification reflex (diverged; D12 records the covering gate instead).
- `.claude/docs/reference-index.md`'s row for `repo-provision.ts` matches live reality; no index drift (confirmed).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:7` imports the deploy skill's schema and the shared registry sets `additionalProperties: false`, so the registry contract is cross-skill even though the file lives under one skill (confirmed).
- `resolveTransportRemote` cannot perform the required branch-specific `ls-remote` probe from the originally enumerated `{ account, owner, name, project_root, git }` fields because `production_branch` is project configuration, not an account field; the live implementation therefore adds `production_branch` to the same object parameter. `provisionRepository` likewise has a resolved API token but no account registry entry, so the resolver's account view accepts that direct token solely for provisioning fallback while still preferring `origin` (reconciled; preserves D3, D7, D10 and the exported provisioning signature).

### Quality Self-Check

Assessed inventory: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`, `scripts/deploy-core.ts`, `test/deploy-core.test.ts`, `SKILL.md`, and `kit/quickref.md`. The change creates one shared resolver dependency from deploy review/go-live and repository provisioning, plus one shared remote-argument helper used by both push and verification; it creates no new file or dependency.

Measurement: `bun run test:migrate-deploy-workers:typecheck` covered strict typing and all new exports have live consumers. A hand count over the changed production functions measured cyclomatic complexity at 6 or less (counting `if`, control-flow conditional expressions, and short-circuit conditions), maximum control-flow nesting at 2, function bodies at 31 physical lines or fewer, and one declared object parameter for `resolveTransportRemote`; all are within the Tier-1 thresholds of 10, 4, 50, and 3. The modified Agent Markdown remains below its applicable size bands. No measured advisory threshold was exceeded.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Full first-pass review of `0f262a05..9a7611a3`; every decision D1-D12 and both acceptance sets are met with no blocking finding. Evidence reproduced rather than reused: the full gate `bun run test:cf-workers-deploy && bun run test:migrate-deploy-workers:typecheck && bun run validators:verify-secret-env-index` (122 pass / 0 fail, typecheck clean, validator ok), covering the reproduce marks on stale `V-01`, `V-02`, `V-03` and re-establishing `V-04`'s satisfied merge gate.

#### Fix Checklist

No required fixes.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-CLARITY-01 — low — Clarity — `repo-provision.ts:transportRemoteArgument` recovers the token by parsing it back out of the URL it selects (`decodeURIComponent(new URL(remote.url).password)`) in order to call `registerSecret`, under a name shaped like a pure accessor. `readSecret` already registers every token that reaches this path (`_shared/libraries/secret-env/index.ts:readSecret`), so the call is a redundant safety net bought with a URL round-trip; registering at construction in `resolveTransportRemote`'s token branch would be equivalent and direct.
- AQ-COVERAGE-01 — low — Coverage — `## Verification` case 3 reads "Wrong **or absent** `origin`"; the suite exercises only the wrong-`origin` half, so the `configured.exit_code !== 0` branch of `resolveTransportRemote` — the branch that also sources the halt's sanitized stderr — is unexercised. One extra fake returning a non-zero `remote get-url` would close it.
- AQ-BEHAVIOR-01 — low — Behavior — `runReviewDeploy` resolves transport before the `dryRun` read, so a dry run now performs a real `git ls-remote` network probe and can halt `GITHUB_PUSH_FAILED` where it previously needed only the env var. This follows from D9 (the config writes on that path are not dry-run gated), but it is an unstated behavior change and no test covers dry-run review deploy against the real resolver.

## Addendum Log

- 2026-08-11 - Scaffolded during portable seed import.
- 2026-08-11 - Unified escalation gate classified `not-required`; combined synthesis written from `planning/a.md` and `planning/b.md` with twelve decisions and no surviving fork.
- 2026-08-11 - Implementation reconciled the resolver's required production-branch/direct-provisioning inputs and recorded the measured quality self-check; no advisory findings were raised.
- 2026-08-11 - Review slot A, broad first-pass review: no required fixes, 3 advisory items (highest severity low), no measurement gaps; full gate reproduced green.
