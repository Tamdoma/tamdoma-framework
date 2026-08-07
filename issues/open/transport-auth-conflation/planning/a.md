# Position

Interview scan:
- Scope: `asked` (batch 1, Q1 account-model shape; Q3 ordering-defect scope)
- Decision triggers: `asked` (batch 1, Q2 ambient detection and refusal mechanics)
- Acceptance criteria: `asked` (batch 1, Q4 evidence standard for the tokenless transport path)
- Non-goals: `no material fuzz` — the seed states five explicit exclusions, and the surfaces this issue must not touch (Cloudflare credential resolution, `github-rest.ts` REST behavior, `commitExactFiles`, non-fast-forward refusal, local project remediation) all resolve to concrete live files with no contested boundary.
- Risk/rollout posture: `asked` (batch 1, Q2 covers the refusal-versus-fallback decision, which is the only unstated rollout risk in the brief)

Operator answers, batch 1: Q1-B authority-aware resolver over one field; Q2-B probe the configured remote first, then choose; Q3-A fix the ordering defect in this issue; Q4-A injected-runner assertions plus one recorded manual smoke.

## What the code actually does today

The defect is smaller and more mechanical than the seed's framing suggests, and that is good news. Three functions and two call sites carry all of it.

`resolveGithubToken` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:62`) has exactly one behavior worth naming: it distinguishes *field absent* (returns `null`) from *field named but unresolvable* (halts `MISSING_ENV`). That distinction is already correct. What is missing is any way for the caller to say which authority it wanted, so every caller that receives `null` must decide for itself, and both transport callers decided "halt".

The two transport helpers do not merely prefer the credential-embedded URL — they construct it unconditionally. `pushProductionBranch:177` and `verifyRemoteProductionCommit:154` both call `authenticatedRemote(owner, name, token)` (`repo-provision.ts:97`) and pass the resulting string as git's remote argument. `git` never sees a remote *name*, only a URL with a token in it. There is no branch to add a preference to; the ambient path has to be built, not enabled.

The commit step is already clean. `commitExactFiles` (`repo-provision.ts:121`) runs `status`, `add`, `commit`, `rev-parse` and takes no credential at all. It should not be touched.

## The one thing nobody has named yet, and it is the real risk

"Use the repository's configured remote" is underspecified in a way that matters for safety.

`ProjectDeployConfig` records `repo.owner`, `repo.name`, and `repo.id` (`data/project-deploy.schema.json:9-18`) and nothing about git remotes. There is no `remote_name` field anywhere in the deploy contracts. So "the configured remote" has to be resolved at runtime, and the obvious resolution — `origin` — is the wrong one to trust blindly.

Today's behavior has an accidental safety property: because the remote is built from `config.repo.owner` and `config.repo.name`, the push is guaranteed to target the repository the deploy config names. A consumer project whose `origin` points somewhere else — a fork, a mirror, a template it was cloned from, a monorepo host — cannot currently be pushed to by mistake. If we switch to "just use `origin`", we trade a credential problem for a wrong-repository problem, and the failure mode is a production branch force-updated on a repo nobody intended. That is strictly worse than the bug we are fixing.

The fix is to resolve the remote **by identity, not by name**: enumerate `git remote -v`, normalize each URL to `<host>/<owner>/<name>`, and select the remote whose identity equals `config.repo.owner` / `config.repo.name`. If exactly one matches, that is the configured remote. If none matches, there is no ambient path for *this* repository regardless of what credentials exist, and we fall back to the token or refuse. This preserves the safety property we have today while unlocking the ambient credential, and it costs one cheap local git call.

This also makes Q2-B's probe well-defined: probe the remote we identified, not whatever `origin` happens to be.

## Where authority resolution belongs

Q1-B says the resolver becomes authority-aware. The smallest shape that satisfies it without inventing an abstraction type is two named functions replacing one, in the same file, over the same `readSecret` primitive:

- `requireGithubApiToken(account): string` — halts `MISSING_ENV` when `github_token_env` is undefined or unresolvable. This is today's behavior for the one caller that genuinely needs it, `setup-core.ts:624`.
- `resolveGithubTransportToken(account): string | null` — returns `null` when the field is absent, meaning "no explicit override; use the ambient path".

Two functions with authority in their names beat one function with an authority parameter, because the API caller's return type stops being nullable. `setup-core.ts:624` currently receives `string | null` and immediately branches on it; with `requireGithubApiToken` that branch disappears at the type level. That is the framework's own "make illegal states unrepresentable" posture, applied to the exact field that violated it.

There is a subtlety the operator's own evidence exposes. `readSecret` (`.claude/skills/_shared/libraries/secret-env/index.ts:47`) treats a present-but-empty variable as `ok: false`. The operator's machine had exactly that: the variable existing and empty. Under strict parity with `env-resolver.ts:9`'s treatment of `build_token_uuid_env`, a named-but-empty transport token would still halt — reproducing this issue for the next operator who provisioned the variable and then cleared it. My position is that transport should degrade a named-but-unresolvable token to `null` with a warning, because transport has a working fallback and strictness only earns its keep where there is none. This is a deliberate divergence from the `env-resolver.ts` precedent and I am flagging it as the most likely place slot B disagrees.

## Where the ordering fix actually goes

Q3-A. The mutation-before-validation window in `runReviewDeploy` is wider than the credential:

- `deploy-core.ts:955` `assertReviewWrapperMatchesKit` — already before the writes. Correct today.
- `deploy-core.ts:964` writes the review-on project config. First mutation.
- `deploy-core.ts:967` writes the review `wrangler.jsonc`. Second mutation.
- `deploy-core.ts:968` → `expectedReviewCommit` → `resolveGithubToken` at `:912`. **Post-mutation.**
- `deploy-core.ts:969-970` `production_trigger_uuid` presence check, halting `BUILDS_TRIGGER_FAILED`. **Also post-mutation**, and the seed does not mention it.

So there are two post-mutation preconditions, not one. Both are pure reads of already-loaded state and both can be hoisted above `:957` with no behavior change. The commit itself cannot move — `commitExactFiles` has to run after the files exist — which means `expectedReviewCommit` should be split: authority resolution moves out and above the writes, and the commit/push/verify sequence stays where it is, receiving the already-resolved transport decision as a parameter.

Fixing only the credential ordering and leaving the build-trigger check where it is would satisfy the seed's letter and miss the acceptance criterion's intent ("resolves every precondition before writing"). Both should move.

## Evidence

Q4-A. The existing suite already has the right shape for this. `deploy-core.test.ts` overrides `commitExactFiles`/`pushProductionBranch`/`verifyRemoteProductionCommit` at the pipeline level (`deploy-core.test.ts:523-531`) and separately drives the real helpers with a fake `git` runner (`deploy-core.test.ts:2550-2700`). The transport decision is exactly the kind of thing a fake git runner proves well: assert on the argv.

The assertions that matter are negative ones. A test that proves the ambient path works is weak; a test that proves no argv on the ambient path contains `x-access-token` is the one that would have caught this bug's inverse. Note that `deploy-core.test.ts:2681-2697` already uses a `unique-git-output-token` fixture to prove redaction — those cases must stay pinned to the token path, since ambient mode has no secret to redact and would trivially "pass" a redaction test for the wrong reason.

# Recommended Direction

Six decisions, ordered by dependency.

**Rec-1 — Split the resolver by authority.** Replace `resolveGithubToken` with `requireGithubApiToken(account): string` and `resolveGithubTransportToken(account): string | null` in `repo-provision.ts`. Point `setup-core.ts:624` at the API form and drop its now-dead null branch. No new file, no new abstraction type, same `readSecret`/`halt` primitives.

**Rec-2 — Resolve the transport remote by repository identity, not by name.** Add a pure resolver that parses `git remote -v` output, normalizes each URL (SSH and HTTPS, with and without `.git`) to `<owner>/<name>`, and returns the remote name matching `config.repo`. Zero matches means no ambient path for this repository. This is the safety-preserving half of the change and must not be skipped for convenience.

**Rec-3 — Decide the transport route once per action, then pass it down.** Introduce a small discriminated result — ambient remote name, or token-bearing URL — produced by one function that: (a) resolves the identity-matched remote per Rec-2; (b) if found, probes it with the `git ls-remote --heads <remote> <branch>` call the helpers *already make* (`repo-provision.ts:155,179`), so the probe is a relocated existing call rather than added network traffic; (c) on probe success, returns ambient; (d) on probe failure with a transport token present, returns the credential URL; (e) on probe failure with no token, refuses. `pushProductionBranch` and `verifyRemoteProductionCommit` then take the resolved route instead of `github_token: string`. One decision, two consumers, no chance of the two helpers disagreeing mid-action.

**Rec-4 — Refuse by authority, with a new halt code.** `MISSING_ENV` is the wrong code once the requirement is no longer an environment variable. Add `GITHUB_TRANSPORT_UNAUTHENTICATED` to `HALT_CODES` (`libraries/halt-codes.ts`) **and** to the `error_code` enum in `data/deploy-error.schema.json` — the list is duplicated across those two files and an evidence write with an unlisted code would fail schema validation. Context should carry the identity-matched remote or its absence, `repo.owner`/`repo.name`, whether a transport token env is configured, and the supported ways to supply authority. Delete both `resolveGithubToken`-then-halt blocks at `deploy-core.ts:912-915` and `:1238-1243`.

**Rec-5 — Hoist both preconditions above the first write in `runReviewDeploy`.** Move transport-route resolution and the `production_trigger_uuid` presence check above `deploy-core.ts:957`. Split `expectedReviewCommit` so it receives the resolved route rather than resolving it. Verify by running the action with no ambient credential and no token and confirming `git status` is clean afterward.

**Rec-6 — Reconcile every document that states the token's scope.** `SKILL.md:211,227`, `kit/quickref.md:29`, `.claude/docs/secret-env-operator-setup.md:68,74,85,89`, and the doctor `next_command` text at `setup-core.ts:223`. The corrected sentence is the same everywhere: the token is required for GitHub REST calls (`provision_handoff`, repo resolve/create) and is an optional transport override elsewhere. Update the `repo-provision.ts` reference-index row (`.claude/docs/reference-index.md:190`), which describes the file accurately today but will stop being accurate once transport and API separate.

# Risks

Severity-ordered.

1. **Pushing to the wrong repository.** The highest-severity risk in this issue is introduced by the fix, not present in the bug. Today the remote is derived from `config.repo`, so a mis-configured `origin` cannot be pushed to. Naive "use the configured remote" removes that guarantee, and the blast radius is a force-updated production branch on an unintended repo. Smallest safe fix: Rec-2's identity match, plus a test with a fake `git remote -v` whose `origin` points at a different owner, asserting the resolver refuses rather than selecting it. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

2. **Named-but-empty transport token halting anyway.** `readSecret` treats an empty variable as unresolved. If transport inherits `env-resolver.ts`'s strictness, the exact machine state that produced this issue still halts. Smallest safe fix: degrade to `null` with a warning on the transport path only; keep `requireGithubApiToken` strict. Verify: a fixture with `github_token_env` named and `process.env` value `""` reaching the ambient path.

3. **`provisionRepository`'s internal push is a different case and can regress silently.** `provisionRepository:203,210` calls `pushProductionBranch` right after `client.getRepo`/`client.createRepo`. In the greenfield create path the repository was created seconds earlier, so the local checkout will usually have no remote matching it and the ambient probe will legitimately fail. The token is always present on that path, so the fallback must engage cleanly rather than refusing. Smallest safe fix: no special-casing — Rec-3's route resolution already falls back to the token when one is supplied — but it needs an explicit test, because a refusal here would break `dev-cf-workers-setup provision_handoff`, a skill this issue is not otherwise touching. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.

4. **Halt-code duplication across two files.** `HALT_CODES` in `halt-codes.ts` and the `error_code` enum in `deploy-error.schema.json` are hand-synchronized. A new code added to one and not the other produces a runtime schema failure at the moment of error reporting — the worst possible time. Verify: a test asserting the two lists are equal, which would be a small permanent improvement beyond this issue.

5. **Probe ambiguity on a repository whose production branch does not exist yet.** `git ls-remote --heads <remote> <branch>` exits 0 with empty output for a missing branch and non-zero for auth failure, and `firstRemoteTip` (`repo-provision.ts:100`) already relies on that distinction. The distinction holds, but it is load-bearing in a way it was not before, and an empty repository with read-but-not-write permission would probe clean and then fail at push. Accepted residual: the push failure is loud and already handled by `requireGit`'s `GITHUB_PUSH_FAILED`.

6. **Redaction tests passing for the wrong reason.** `deploy-core.test.ts:2681-2697` proves token redaction in captured git output. On the ambient path there is no token, so those assertions become vacuous if they are allowed to run against the new default. Smallest safe fix: pin them explicitly to the token route.

# Simpler Alternative

Keep one resolver and one code path; add a two-branch conditional inside `pushProductionBranch` and `verifyRemoteProductionCommit` that uses `origin` when no token is configured and the credential URL when one is.

This is materially cheaper — no resolver split, no identity matching, no route type, roughly a dozen lines — and it unblocks the operator today. Two of the eight acceptance criteria would still fail: the account model would not distinguish the two authorities, and "prefer the configured remote where it works" would be inverted into "use the configured remote only when no token exists", which the seed's constraints exclude by name. It also carries the wrong-repository risk from Risk 1 with no mitigation.

I do not recommend it. It is worth recording as the fallback if Rec-2's URL normalization proves messier than expected across SSH, HTTPS, and `.git`-suffixed forms, and it is a legitimate emergency unblock if this issue has to wait.

# Checklist

**Workstream 1 — Authority-aware resolution**
- [ ] Replace `resolveGithubToken` with `requireGithubApiToken` and `resolveGithubTransportToken` in `repo-provision.ts`. Verify: `bun run hooks:typecheck`.
- [ ] Point `setup-core.ts:624` at `requireGithubApiToken` and remove the null branch at `:626`. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.
- [ ] Transport resolution degrades a named-but-unresolvable token to `null` with a warning; API resolution stays strict. Verify: fixtures for field-absent, field-named-and-empty, field-named-and-populated.

**Workstream 2 — Identity-matched transport route**
- [ ] Add the pure remote-identity resolver: parse `git remote -v`, normalize SSH/HTTPS/`.git` forms, match against `config.repo.owner`/`name`. Verify: unit cases for `git@github.com:o/n.git`, `https://github.com/o/n.git`, `https://github.com/o/n`, a non-matching owner, and multiple remotes.
- [ ] Add the route resolver implementing probe → ambient / token / refuse, reusing the existing `ls-remote` call rather than adding one. Verify: argv assertions on a fake git runner.
- [ ] Change `pushProductionBranch` and `verifyRemoteProductionCommit` to take the resolved route instead of `github_token: string`. Verify: `bun run hooks:typecheck` and the existing helper tests.
- [ ] Assert no argv on the ambient path contains `x-access-token`. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Keep `registerSecret` on the token route and pin the existing redaction cases to it. Verify: `deploy-core.test.ts` `unique-git-output-token` cases still assert redaction.

**Workstream 3 — Call sites and refusal**
- [ ] Delete the `resolveGithubToken`-then-halt block at `deploy-core.ts:912-915`.
- [ ] Delete the equivalent block at `deploy-core.ts:1238-1243` and route `turnReviewModeOff` through the resolved route.
- [ ] Add `GITHUB_TRANSPORT_UNAUTHENTICATED` to `libraries/halt-codes.ts` and to `data/deploy-error.schema.json`. Verify: a test asserting the two lists are identical.
- [ ] Refusal context names the required authority, the identity-matched remote or its absence, and every supported way to supply authority. Verify: inspect the emitted error object in the refusal test; it must name at least the credential-helper path and the token-env path.

**Workstream 4 — Ordering**
- [ ] Hoist transport-route resolution and the `production_trigger_uuid` check above `deploy-core.ts:957`.
- [ ] Split `expectedReviewCommit` so it receives the resolved route rather than resolving it.
- [ ] Verify: run `review_deploy` with neither ambient credentials nor a token and confirm `git status --porcelain` is empty afterward and neither the project config nor `wrangler.jsonc` changed.

**Workstream 5 — Documentation**
- [ ] Correct `SKILL.md:211,227`, `kit/quickref.md:29`, `.claude/docs/secret-env-operator-setup.md:68,74,85,89`, and the doctor `next_command` at `setup-core.ts:223` to the single reconciled sentence.
- [ ] Update the `repo-provision.ts` row in `.claude/docs/reference-index.md:190` to state the transport/API separation. Verify: reference-index drift audit reports no drift.

**Preservation constraints**
- [ ] `commitExactFiles` is unchanged and still takes no credential.
- [ ] Non-fast-forward refusal in `pushProductionBranch:185` is unchanged.
- [ ] `registerSecret`/`redact` coverage of real tokens is unchanged on the token route.
- [ ] `provision_handoff` still refuses without an API token.
- [ ] Cloudflare credential resolution in `env-resolver.ts` is untouched.
- [ ] The deploy still cannot push to a repository other than the one `config.repo` names.

**Manual smoke (Q4-A)**
- [ ] On a machine with an interactive login and no token configured, run `review_deploy` end to end and record the result in the issue as operator evidence.

# Open Questions For Synthesis

- Named-but-empty transport token: degrade with a warning (my position) or halt for parity with `env-resolver.ts:9`. This is the most likely genuine fork.
- New `GITHUB_TRANSPORT_UNAUTHENTICATED` code versus reusing `MISSING_ENV` with a better message. I favor the new code because the failure is no longer about an environment variable, but it costs a change in two hand-synchronized lists.
- Whether `provisionRepository`'s internal push should go through the same route resolution or stay pinned to the token it already holds. Routing it uniformly is simpler; pinning it is more predictable for the greenfield-create path.

## Rebuttal Addendum

Pending rebuttal round 1 for slot a.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07: Initial independent planning position, slot A. Interview batch 1 delivered and answered (1-B, 2-B, 3-A, 4-A). Position adds two findings the seed did not carry: the wrong-repository hazard created by naive configured-remote use, and a second post-mutation precondition (`production_trigger_uuid`) on the same review path.
