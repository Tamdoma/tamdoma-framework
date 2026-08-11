# Position

Interview scan:
- scope - no material fuzz. The brief's exclusion locks edits to `.claude/skills/dev-cf-workers-deploy/` and forbids a `_shared/libraries/` extraction; C1 shows that lock is satisfiable without a compromise, so nothing is left open.
- decision triggers - no material fuzz. The brief fixes the direction (separate the authorities, configured remote preferred, token as override); the remaining choice is design shape, which is this debate's job, not the operator's.
- acceptance criteria - no material fuzz. Eight criteria, each with a named proof surface after the grill's automated-suite lock.
- non-goals - no material fuzz. Four constraints plus three exclusions, all consequence-bearing and none marked open.
- risk/rollout posture - no material fuzz. Operator-locked on record: "prefer the configured remote where it works" governs accounts that do have a token, and "do not silently fall back to an unauthenticated remote" governs the no-credential case.

The defect is one missing type distinction, not five bugs. `resolveGithubToken` answers "is there a token?" when every caller is actually asking one of two different questions — "may I talk to the API?" or "how do I reach the remote?" (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:resolveGithubToken`). Make the second question expressible and the halts, the unreachable ambient path, and the duplicated guard all resolve as consequences.

The strongest evidence that this is the right shape is that the correct pattern already exists in this codebase, in the one consumer that gets it right: `runProvisionHandoff` treats a null token as "use the manual `repo_id` path" rather than a failure (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:runProvisionHandoff`). That consumer is the genuine API caller. The two that halt are the transport-only ones. The classification is not ambiguous and needs no judgement call per call site.

## Numbered Claims

C1
- Recommendation: Leave `resolveGithubToken` byte-identical and add a transport resolver beside it; do not rename or re-signature the existing export.
- Evidence: `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` imports `resolveGithubToken` and `provisionRepository` across the skill boundary, and no entry in `package.json:skills:typecheck` or `package.json:test:migrate-deploy-workers:typecheck` covers `setup-core.ts`, so a signature change there fails silently at build time.
- Smallest safe change: add `resolveTransportRemote` to `repo-provision.ts`; touch no line of `resolveGithubToken`.
- Verify: `bun run test:cf-workers-deploy` passes and `git diff --stat` shows no file outside `.claude/skills/dev-cf-workers-deploy/`.

C2
- Recommendation: Model transport as a discriminated union, `TransportRemote = { mode: "configured"; name: string } | { mode: "token"; url: string }`, not a nullable token plus per-site conditionals.
- Evidence: `repo-provision.ts:RepoProvisionPolicy` is already a mode-discriminated union in this exact module, and `contracts.ts:HttpLivenessCheck` / `CustomDomainReadiness` use the same idiom, so this is the house pattern rather than a new abstraction type.
- Smallest safe change: export the type and the resolver from `repo-provision.ts`; no new file, no new folder.
- Verify: `bun run test:migrate-deploy-workers:typecheck` (it pulls `repo-provision.ts` in through `deploy-core.ts`).

C3
- Recommendation: `resolveTransportRemote` prefers the configured remote and proves it points at the configured repository before returning `mode: "configured"`.
- Evidence: `deploy-core.ts:expectedReviewCommit` already passes `config.repo.owner` and `config.repo.name` into the transport helpers, so the expected identity is in hand at the call site.
- Smallest safe change: run `git remote get-url origin` through the injected `GitCommandRunner` and compare host/owner/name against `config.repo`.
- Verify: a test whose fake git returns a mismatched origin URL does not silently push; assert on the halt or the token branch, never a bare success.

C4
- Recommendation: On origin mismatch or an absent origin, fall back to the token when one resolves; halt only when neither route exists.
- Evidence: today every transport call uses `authenticatedRemote(owner, name, token)` against `config.repo` regardless of origin (`repo-provision.ts:authenticatedRemote`), so token-fallback-on-mismatch is exactly the current behavior and introduces no regression for token-configured accounts.
- Smallest safe change: three-branch resolver — configured, then token, then halt `INVALID_CONFIG` naming both the required authority and the two supply routes.
- Verify: three tests, one per branch; the halt-branch test asserts the message names push/read authority for `<owner>/<name>` and mentions both the credential helper and `github_token_env`.

C5
- Recommendation: A declared-but-empty `github_token_env` must not halt a transport caller.
- Evidence: `repo-provision.ts:resolveGithubToken` halts `MISSING_ENV` whenever the field is set and `readSecret` returns not-ok, and `_shared/libraries/secret-env/index.ts:readSecret` returns not-ok for an empty string — this is the operator's exact reported failure, not a hypothetical.
- Smallest safe change: the transport resolver calls `readSecret(...).ok` directly rather than routing through `resolveGithubToken`.
- Verify: a test with `github_token_env` declared and the variable unset reaches the configured-remote branch and raises no halt.

C6
- Recommendation: Change `PushProductionBranchInput.github_token: string` to `remote: TransportRemote`; keep `authenticatedRemote` as the token branch only.
- Evidence: `repo-provision.ts:pushProductionBranch` and `verifyRemoteProductionCommit` each call `registerSecret(github_token)` then `authenticatedRemote(...)` unconditionally, which is what makes the ambient path unreachable rather than merely secondary.
- Smallest safe change: move `registerSecret` inside the token branch so redaction still covers every real secret and nothing else.
- Verify: a configured-mode test asserts no git argument contains `x-access-token`; a token-mode test asserts `redact` still masks the token in captured stderr.

C7
- Recommendation: `provisionRepository` wraps its own token as `{ mode: "token" }` at both internal push sites.
- Evidence: `repo-provision.ts:provisionRepository` already holds a non-null token because `createGithubRestClient(github_token, dry_run)` requires it, so its transport legitimately has an explicit credential in hand.
- Smallest safe change: two call-site edits inside `provisionRepository`; its exported signature is unchanged, which is what keeps C1 true.
- Verify: `bun run test:cf-workers-deploy`; the setup provisioning path exercises this unchanged.

C8
- Recommendation: Replace both transport-only halts with transport-remote resolution.
- Evidence: `deploy-core.ts:expectedReviewCommit` halts `MISSING_ENV` and `deploy-core.ts:turnReviewModeOff` halts `REVIEW_MODE_ACTIVE`, both from the same `resolveGithubToken` result, and neither constructs a REST client anywhere on that path.
- Smallest safe change: thread `TransportRemote` through `persistReviewOffSource`, whose `githubToken: string` field is the only other place the value travels.
- Verify: two tests running `review_deploy` and the go-live review-off proof against an account with no `github_token_env`, both reaching their build step.

C9
- Recommendation: Resolve the transport remote immediately after `resolveAccount`, above both configuration writes.
- Evidence: `deploy-core.ts:runReviewDeploy` calls `writeYamlAtomic(handoff.inputs.project_config_path, reviewOnConfig, ...)` and `writeFile(wranglerConfigPath, ...)` before `expectedReviewCommit`, so today's credential halt lands after two on-disk mutations.
- Smallest safe change: hoist the resolution and pass the result down; do not restructure the rest of the function.
- Verify: a test whose resolver halts asserts the project config and wrangler config are byte-identical to their pre-run contents.

C10
- Recommendation: Correct the documentation to say the token is provisioning and REST only.
- Evidence: `SKILL.md` states the token gates repo provisioning and that REST calls use `github_token_env`, and `kit/quickref.md` states the field is optional with the manual `repo_id` path supported when absent — both already describe the target behavior, so this is a correction of scope wording, not a rewrite.
- Smallest safe change: add one sentence to each naming transport as ambient-first with the token as override; state that `review_deploy` and `go_live` never require it.
- Verify: inspect both files; no remaining sentence implies a remote-touching action requires the token.

C11
- Recommendation: Keep `github_token_env` in the account schema, the type, and the example registry.
- Evidence: `data/deploy-accounts.schema.json` and `contracts.ts:DeployAccount` both declare it optional already, and `_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` collects deploy-account `*_env` names for `.env.example` coverage, so removing the field would break an unrelated verifier.
- Smallest safe change: none — this is a preservation constraint, recorded so no pass "cleans up" the field.
- Verify: `bun run validators:verify-secret-env-index`.

# Recommended Direction

Add one type and one resolver to `repo-provision.ts`, then let the type propagate. `TransportRemote` makes the weaker authority expressible; `resolveTransportRemote` answers it configured-first, token-second, halt-third. Every other change in this issue is a consequence of threading that type: the two transport helpers take `remote` instead of `github_token`, `provisionRepository` wraps its token, the two deploy actions stop asking the wrong question, and the ordering fix becomes a two-line hoist rather than a restructure.

This is deliberately not a shared primitive and not a new module. The brief excludes the `_shared/libraries/` extraction, and the evidence agrees with the exclusion: one confirmed instance is not enough to shape an abstraction two skills must live with.

Keep `resolveGithubToken` untouched. That single restraint is what makes the scope lock honest rather than nominal, because `setup-core.ts` imports it and no typecheck script covers that file.

# Risks

- The configured-remote branch is untestable end-to-end without a real credential helper. Mitigation is the injected `GitCommandRunner` the module already accepts (`repo-provision.ts:GitCommandRunner`), which the grill locked as the acceptance surface; the residual risk is that a fake git proves argument shape, not real authentication.
- Origin-URL comparison is string parsing over a URL a developer controls. SSH remotes, a trailing `.git`, and host aliases all parse differently; a sloppy comparison silently routes to the token branch and the bug looks fixed while the ambient path stays unreachable. The mismatch branch must be tested explicitly, not inferred from a passing suite.
- `registerSecret` moving into the token branch is the one change that can weaken redaction. If any path still handles a real token outside that branch, its value stops being masked in halt context. This is the highest-severity regression surface in the issue and deserves its own test.
- `pushProductionBranch` refuses non-fast-forward pushes by comparing `ls-remote` output to local HEAD (`repo-provision.ts:pushProductionBranch`). Under `mode: "configured"` that comparison now runs against origin rather than the configured repo; if the two ever differ, the divergence guard is evaluating the wrong branch tip.

# Simpler Alternative

Add a boolean `transport_only` parameter to `resolveGithubToken` that returns null instead of halting, and leave the helpers taking a nullable `github_token`, using the configured remote whenever it is null.

Smaller diff, and it removes both halts. Rejected because it re-creates the original defect in a new place: a nullable token still cannot say *why* it is null, so `pushProductionBranch` must re-derive "no token means use origin" at every call, and the origin-identity check from C3 has no natural home. It also adds a mode flag to a function, which the brief's own complexity posture and this module's discriminated-union idiom both argue against. Worth reconsidering only if the debate finds the origin-identity check is not wanted, since that check is most of what the union buys.

# Checklist

## Workstream 1 - transport authority type

- [ ] Add `export type TransportRemote` to `repo-provision.ts` beside `RepoProvisionPolicy`. Basis: C2. Verify: `bun run test:migrate-deploy-workers:typecheck`.
- [ ] Add `resolveTransportRemote({ account, owner, name, project_root, git })` returning `TransportRemote`: configured branch when `git remote get-url origin` resolves and its host/owner/name match; token branch when `account.github_token_env` is set and `readSecret(...).ok`; otherwise halt `INVALID_CONFIG`. Basis: C3, C4, C5. Verify: three unit tests, one per branch.
- [ ] Halt message names the authority ("push and remote-read access to `<owner>/<repo>`") and both supply routes (environment credential helper / interactive login, or `github_token_env`). Basis: C4. Verify: test asserts all three substrings.
- [ ] Leave `resolveGithubToken` unmodified. Basis: C1. Verify: `git diff .claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` shows no change inside that function body.

## Workstream 2 - thread the type through transport

- [ ] Change `PushProductionBranchInput.github_token: string` to `remote: TransportRemote`. Basis: C6. Verify: typecheck.
- [ ] In `pushProductionBranch` and `verifyRemoteProductionCommit`, derive the git remote argument from `remote` — the remote name for configured mode, `authenticatedRemote(...)` for token mode. Basis: C6. Verify: configured-mode test asserts no git argument contains `x-access-token`.
- [ ] Move `registerSecret` into the token branch of both helpers. Basis: C6. Verify: token-mode test asserts `redact` masks the token in captured stderr; configured-mode test asserts `registerSecret` was not reached.
- [ ] Wrap `provisionRepository`'s two `pushProductionBranch` calls as `{ mode: "token", url: authenticatedRemote(...) }`; leave its exported signature alone. Basis: C7. Verify: `bun run test:cf-workers-deploy`.

## Workstream 3 - remove the transport-only demands

- [ ] In `expectedReviewCommit`, replace `resolveGithubToken` with the resolved `TransportRemote` passed in from the caller; delete the `MISSING_ENV` halt. Basis: C8. Verify: `review_deploy` test on a tokenless account reaches its build step.
- [ ] In `runReviewDeploy`, resolve the transport remote directly after `resolveAccount` and before `writeYamlAtomic`/`writeFile`; pass it into `expectedReviewCommit`. Basis: C9. Verify: halting-resolver test asserts both config files are unmodified.
- [ ] In `turnReviewModeOff`, replace `resolveGithubToken` with transport resolution and delete the `REVIEW_MODE_ACTIVE` halt on credential absence; keep every other `REVIEW_MODE_ACTIVE` halt intact. Basis: C8. Verify: go-live review-off test on a tokenless account reaches its proof step, and the existing review-mode-active refusals still fire.
- [ ] Change `persistReviewOffSource`'s `githubToken: string` field to carry `TransportRemote`. Basis: C8. Verify: typecheck.

## Workstream 4 - documentation and preservation

- [ ] Amend `SKILL.md` and `kit/quickref.md` to scope the token to provisioning and REST, and state that `review_deploy` and `go_live` never require it. Basis: C10. Verify: read both; no sentence implies a remote-touching action requires the token.
- [ ] Preserve `github_token_env` in `data/deploy-accounts.schema.json`, `contracts.ts:DeployAccount`, and `data/deploy-accounts.example.yaml`. Basis: C11. Verify: `bun run validators:verify-secret-env-index`.
- [ ] Preservation constraint: the API path still refuses without a credential. `setup-core.ts:runProvisionHandoff` keeps its null-token manual-`repo_id` branch, and `provisionRepository` keeps requiring a real token. Basis: C1, C7. Verify: existing provisioning tests unchanged and passing.
- [ ] Preservation constraint: no file outside `.claude/skills/dev-cf-workers-deploy/` changes. Basis: C1. Verify: `git diff --name-only` lists only paths under that directory.

## Regression sub-checklist

- [ ] Non-fast-forward refusal still fires under configured mode. Verify: fake git returns a diverged remote tip; assert `GITHUB_PUSH_FAILED`.
- [ ] `REMOTE_COMMIT_MISMATCH` still fires under configured mode. Verify: fake `ls-remote` returns a tip other than the expected commit.
- [ ] Dry-run short-circuits are unchanged in both helpers. Verify: dry-run tests assert no git invocation.
- [ ] Full gate. Verify: `bun run test:cf-workers-deploy && bun run validators:verify-secret-env-index && bun run test:migrate-deploy-workers:typecheck`.

## Rebuttal Addendum

### Rebuttal Round 1

b-C1 — disputed, retained disagreement. Renaming `github_token_env` is not a fixture edit; it is an operator-file contract break that also leaves the scope fence. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:7` imports `dev-cf-workers-deploy/data/deploy-accounts.schema.json` and validates the same registry through it at `setup-core.ts:81`, `:548`, and `:551`, and that schema sets `additionalProperties: false` (`data/deploy-accounts.schema.json`). A rename therefore makes every existing operator registry carrying the old key fail validation in the setup skill, not just in this one. Even if the key were tolerated, `setup-core.ts:215-244` and `:626` branch on `account.github_token_env` by name, so the field would read as absent and `provision_handoff` would fall to the manual `repo_id` requirement — a silent capability loss on the one consumer that already handles the token correctly. Repairing that requires editing `dev-cf-workers-setup`, `.claude/docs/secret-env-operator-setup.md`, and that skill's fixtures, all outside the brief's exclusion. a-C11 stands unchanged: keep the field name, the schema entry, and the example registry.

b-C2 — accepted in part; amends a-C3, a-C4, a-C9. B is right that identity comparison alone is not a sufficient precondition, and I concede the gap: `deploy-core.ts:expectedReviewCommit` calls `commitExactFiles` at `deploy-core.ts:1071` before `pushProductionBranch` at `:1077`, so a resolver that returns `mode: "configured"` on a name match without proving the credential works leaves a commit in the repository when authentication later fails. That violates the brief's own "unmet prerequisite leaves the working tree unmodified" criterion at the second mutation rather than the first, and a-C9's hoist does not catch it. Amendment: `resolveTransportRemote` performs both checks before returning — compare `git remote get-url origin` against `config.repo`, then probe `git ls-remote --heads <remote> <production_branch>` through the injected `GitCommandRunner`. Both run above every write and every commit.

b-C2 — disputed in part. B's selection rule is the probe alone, with the token consulted "only when the ambient attempt fails". Dropping the identity comparison converts a wrong-`origin` checkout from a halt into a successful push to the wrong repository, because a reachable and authenticated `origin` satisfies the probe regardless of which repository it names, and today's code cannot make that mistake — `repo-provision.ts:authenticatedRemote` builds the URL from `config.repo` every time. Retained: identity first, then liveness; fall back to the token on absent origin, identity mismatch, or probe failure, and halt only when the token branch is also unavailable. B's residual concern that a probe cannot guarantee the later push is correct and is already covered — a-C6 keeps `pushProductionBranch`'s non-fast-forward refusal and `verifyRemoteProductionCommit`'s exact-tip check untouched.

b-C3 — accepted, no amendment. Identical to a-C8, including threading the selected remote through `persistReviewOffSource`. Live surfaces agree: `deploy-core.ts:1337-1351` is a second commit/push/verify sequence, so both mutation paths take the same resolved remote.

b-C4 — accepted, no amendment. Matches a-C7: `ProvisionRepositoryInput` keeps its required token for `createGithubRestClient`, and only its nested push takes a `TransportRemote`.

b-C5 — accepted in part; amends a-C8's checklist. B names a surface I missed: the existing test `review_deploy rejects missing GitHub credentials before committing` (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`) asserts the defect, so it must be rewritten rather than left green. Amendment: workstream 3 replaces that case with ambient-success, token-override-success, and both-routes-fail-with-no-mutation cases.

b-C5 — disputed in part. The verification commands do not cover the changed files. `hooks:typecheck` runs `tsc -p tsconfig.hooks.json`, whose `include` is `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts` only, so it type-checks nothing in this skill; and `hooks:verify` expands through `hooks:verify:core`, which does not invoke `test:cf-workers-deploy` (`package.json`). The covering gate is the one a-C-checklist already names: `test:cf-workers-deploy`, `test:migrate-deploy-workers:typecheck` (it lists `dev-cf-workers-deploy/scripts/deploy-core.ts` explicitly), and `validators:verify-secret-env-index`. Retained.

Net amendments to my position: a-C3 and a-C4 gain the `ls-remote` liveness probe alongside the identity comparison; a-C9's hoist now covers the commit as well as the two config writes; workstream 3 gains the rewrite of the defect-preserving test. a-C1, a-C2, a-C5, a-C6, a-C7, a-C8, a-C10, and a-C11 are unchanged.

## Addendum Log

- 2026-08-11 - Scaffolded during portable seed import.
- 2026-08-11 - Slot A combined position written; interview scan clean on all five surfaces.
- 2026-08-11 - Slot A unified rebuttal round 1 written; three claims amended, b-C1 and two partial disputes retained.
