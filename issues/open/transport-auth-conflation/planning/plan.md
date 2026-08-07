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
- The ordering defect on the review path is in scope by operator lock and lands inside this issue.

`Decision trigger`
Planning is decided when the brief names how the account model expresses transport authority versus API authority, which call sites stop demanding a secret, how a genuinely-missing authority is detected and refused, and what evidence proves a tokenless transport path works. All four are settled in `## Decision`.

## Scope

One shared defect with four surfaces, all framework-owned:

1. **The resolver.** `resolveGithubToken` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts:62`) returns `string | null` with no notion of which authority the caller wants. `null` means "field absent"; a named-but-unresolvable variable halts `MISSING_ENV`. Every caller that needs a remote then halts. Refusal is all-or-nothing by construction.
2. **The transport helpers.** `pushProductionBranch` (`:166`) and `verifyRemoteProductionCommit` (`:142`) take `github_token: string` as a required field and build `https://x-access-token:<token>@github.com/<owner>/<name>.git` through `authenticatedRemote` (`:97`) before running plain `git ls-remote` / `git push`. There is no code path that uses the repository's configured remote, so the ambient credential mechanism is unreachable rather than merely deprioritized.
3. **The two blocking call sites.** `deploy-core.ts:912-915` halts `MISSING_ENV` for `review_deploy`; `deploy-core.ts:1238-1243` halts `REVIEW_MODE_ACTIVE` for the `go_live` review-off proof. Neither makes a REST call on that path. A fix at one leaves the wall standing at the other.
4. **The documentation contract.** `kit/quickref.md:29` and `SKILL.md:211,227` scope the token to provisioning and REST and state the manual repository path remains supported without it. `data/deploy-accounts.schema.json` omits `github_token_env` from `required`, and `contracts.ts:13` declares it optional. Two of four deploy actions enforce it as mandatory.

The ordering defect sits on the same path and is in scope: `runReviewDeploy` writes the review-on project config (`deploy-core.ts:964`) and the review wrangler config (`deploy-core.ts:967`) before `expectedReviewCommit` resolves the credential at line 912, and before the `production_trigger_uuid` check at lines 969-970. A missing prerequisite therefore leaves the working tree review-half-enabled with nothing committed.

## Non-Goals

- No change to the Cloudflare credential path (`cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`) or to `resolveAccount` in `libraries/env-resolver.ts`.
- No change to `libraries/github-rest.ts` REST behavior, its greenfield create policy, or its redaction of token-bearing error bodies.
- No change to the exact-file commit contract in `commitExactFiles`, which already takes no credential.
- No change to the non-fast-forward refusal semantics in `pushProductionBranch`.
- No second registry credential field, no account migration, no registry schema change.
- No live-credential CI integration test.
- No local remediation of any consuming project or its registry.
- No change to `wranglerReviewConfigFromProject` or the review-config rendering shape; that surface belongs to `render-behavior-unverified`.

## Deliverables

- Two authority-named resolvers replacing one ambiguous nullable resolver in `repo-provision.ts`.
- A discriminated transport route produced once per action, carrying the git remote argument and absorbing the `dry_run` flag.
- A remote-identity qualifier that refuses to treat any remote as ambient unless every one of its fetch and push URLs resolves to `config.repo.owner/name`.
- Both transport-only call sites in `deploy-core.ts` freed of the token demand.
- A new `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` halt code carried across the three synchronized halt surfaces, with context that names the missing authority and both supported ways to supply it.
- Precondition resolution moved ahead of configuration mutation in `runReviewDeploy`; the equivalent property preserved in `turnReviewModeOff`.
- A bounded, named D14 type-check exception that keeps excluded imported files byte-unchanged and does not pretend the changed deploy/setup scripts have isolated strict coverage.
- Reconciled documentation across `SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, the setup doctor `next_command`, and the reference-index row.

## Inputs Reviewed

- Imported seed report: `issues/open/transport-auth-conflation.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` (whole file)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`expectedReviewCommit`, `runReviewDeploy`, `persistReviewOffSource`, `turnReviewModeOff`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`, `data/project-deploy.schema.json`, `data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`, `SKILL.md` `## Invariants`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (`runProvisionHandoff`, `githubTokenItem`)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`readSecret`, `registerSecret`, `redact`)
- `package.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`
- `.claude/docs/reference-index.md`, `.claude/docs/secret-env-operator-setup.md`
- Planning positions and round-1 rebuttals in `planning/a.md` and `planning/b.md`

## Findings

**The defect is mechanical and small.** Three functions and two call sites carry all of it. `resolveGithubToken` already distinguishes field-absent from named-but-unresolvable; what it cannot express is which authority the caller wanted, so both transport callers convert `null` into a halt.

**The ambient path is unreachable, not deprioritized.** `pushProductionBranch:177` and `verifyRemoteProductionCommit:154` call `authenticatedRemote` unconditionally and hand git a URL, never a remote name. There is no branch to add a preference to; the ambient route has to be built.

**The fix introduces the issue's highest-severity risk.** Today the push destination is derived from `config.repo.owner`/`name`, so a checkout whose `origin` points at a fork, mirror, or template cannot be pushed to by accident. Naive "use the configured remote" would trade a credential problem for a force-updated production branch on an unintended repository. Both slots identified this independently; it governs the design.

**Remote identity must cover the effective push URL.** A single remote can carry different fetch and push URLs. Matching a remote because its fetch row resolves to the configured repository still permits `git push <remote>` to reach a different one. Qualification therefore runs per remote name over every URL that name carries.

**Probe-first ordering dissolves the named-but-empty case.** `readSecret` treats an undefined or empty variable as `ok: false` (`.claude/skills/_shared/libraries/secret-env/index.ts::readSecret`). If transport reads the optional token before probing, the exact machine state that produced this issue — variable present and empty — still halts. Resolving and probing the identity-qualified remote before the token is read removes the question without inventing a rule that diverges from `env-resolver.ts`'s treatment of `build_token_uuid_env`.

**`provision_handoff` is not uniformly an API-authority action.** `runProvisionHandoff` selects the operator-supplied `provision.repo_id` path when the token resolver returns `null`, and only reaches `provisionRepository` and its REST calls when a token resolves (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`). A resolver change that makes the whole action strict would delete a documented, test-locked path.

**Dry-run transport currently performs no git network calls.** `commitExactFiles` returns `"dry-run"` before any git invocation (`repo-provision.ts:132`), and both transport helpers return `false` on `dry_run` before constructing a remote (`:153`, `:176`). Hoisting a route probe above the config writes would give dry runs network I/O they have never had. This is a behavior change that must be chosen, not inherited.

**The existing suite already pins the ordering defect.** `review_deploy rejects missing GitHub credentials before committing` deletes `GITHUB_REPO_TOKEN`, expects the `MISSING_ENV` throw, and then asserts `config.review` equals `{ mode: "on", wrapper_path: "lens-review-worker.mjs" }` — it asserts that the half-enabled state survives the failure. The repair is a test-inverting change. The sibling helper `expectReviewDeployFailureKeepsModeOn` is legitimately different: `REMOTE_COMMIT_MISMATCH` and `REVIEW_WIDGET_PROBE_FAILED` happen after the writes by design.

**Halt-code synchronization is already guarded, across three surfaces.** `deploy error schema halt enum matches runtime halt codes` compares `deploy-error.schema.json`'s enum to `HALT_CODES` and asserts every runtime code appears in `kit/quickref.md`. No new parity test is needed; the existing one must simply stay green.

**No isolated strict type-check target covers the files this issue changes.** `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`. `skills:typecheck` is an explicit file list naming no deploy or setup script. `test:migrate-deploy-workers:typecheck` names `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` and nothing else from this issue's surfaces. Directly rooting `repo-provision.ts`, `deploy-core.ts`, and `setup-core.ts` follows their imports and exposes existing strict diagnostics in planning-excluded `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` as well as unrelated diagnostics in the rooted orchestration files. The operator declined that scope expansion. D14 therefore records a bounded coverage exception instead of adding roots or fabricating a strict pass.

**Review-off already validates before it mutates.** `turnReviewModeOff` resolves the token at `deploy-core.ts:1238`, before `persistReviewOffSource` writes `wrangler.jsonc` at `:1155`. That property is correct today and must survive the route swap rather than being introduced.

## Judge Synthesis

Both slots reached the same architecture independently, from opposite roles: one optional registry field, resolution split by authority, an identity-matched ambient remote, one discriminated route decided per action and threaded through push and verification, a transport-authority halt code, hoisted review-deploy preconditions, and reconciled documentation. Round-2 classification found no behavior or policy fork. The synthesis therefore adopts that shared spine and resolves the residue on evidence.

Four differences were settled by live code rather than argument. Slot B is right that `runProvisionHandoff` keeps a tokenless `repo_id` path, so slot A's "drop the now-dead null branch" is withdrawn; the branch is preserved and keyed on field presence, which reproduces today's behavior exactly, including the `MISSING_ENV` halt for a named-but-empty variable on the setup path. Slot A withdrew its resolver-level "degrade a named-but-empty token with a warning" rule in favor of slot B's probe-first ordering. Slot A conceded slot B's halt-code name and the already-existing three-surface synchronization guard. Slot A adopted slot B's byte-stability framing for the ordering-test inversion over its own global `git status` check, which would have added an unrelated worktree precondition.

Two items are merged rather than chosen. On remote ambiguity, slot B wanted to refuse ambiguous matches and slot A wanted ambiguity measured after normalization so two names pointing at the same repository are not a gratuitous failure. Both are protecting the same invariant — the selected route cannot push outside `config.repo` — and that invariant is fully enforced by qualifying each remote name over all of its fetch and push URLs. Once qualification is per-name and total, multiple qualifying names are harmless by construction, so the refusal case reduces to "no remote qualifies" and the ambiguity rule disappears. On provisioning, slot A asked that uniform routing be a written decision rather than an emergent property, because a successful `provision_handoff` stops incidentally proving the token can push; slot B's uniform routing is adopted and that narrowed proof is recorded explicitly.

Three decisions were new in the original synthesis. Dry-run behavior was raised by slot A and never contested; it is decided here as local identity resolution with no network probe and no secret read, which keeps dry runs offline while still catching a misconfigured remote. The review-off refusal keeps `review_mode_active: true` in its context under the new halt code, so the operator-facing "review is still on" signal survives the code change; no consumer branches on `REVIEW_MODE_ACTIVE` from the token path. D14 originally added strict roots for the changed files, but execution proved that root set crosses planning-excluded imports; the operator-directed amendment below preserves the exclusions and names the resulting coverage boundary honestly.

Host-codebase fit governed three shape choices. The route type absorbs the `dry_run` flag instead of sitting beside it, because the framework's own posture is to make illegal states unrepresentable and a nullable route plus a boolean flag is redundant state. `registerSecret` moves to route construction and the explicit calls in the two helpers are deleted, because `readSecret` already registers on success, so the current calls are the only thing that makes a token-shaped parameter necessary at that layer. And the new halt code enters through the existing three-surface list rather than a new mechanism, because the repository already enforces that list.

## Decision

Fifteen decisions, ordered by dependency. Every implementation item cites these IDs.

- **D1 — The registry shape does not change.** One optional `github_token_env` in `data/deploy-accounts.schema.json` and `contracts.ts::DeployAccount`. No second credential field, no account migration, no schema change. Operator lock, batch 1 Q1-B.

- **D2 — Replace `resolveGithubToken` with two authority-named resolvers in `repo-provision.ts`.** `requireGithubApiToken(account): string` halts `MISSING_ENV` when the named variable does not resolve, reproducing today's strict behavior for REST consumers with a non-nullable return. Transport no longer has a token resolver of its own; it has the route resolver in D6, which reads the optional variable lazily and never halts `MISSING_ENV`.

- **D3 — `runProvisionHandoff` keeps its tokenless path, branching on field presence.** `account.github_token_env === undefined` selects the existing operator-supplied `provision.repo_id` route; otherwise `requireGithubApiToken` resolves strictly before `provisionRepository`. Keying the branch on field presence rather than on a resolver's nullable return reproduces current behavior exactly, including the `MISSING_ENV` halt when the variable is named but empty on the setup path.

- **D4 — Transport authority is a discriminated route that absorbs `dry_run`.** Suggested shape, in `repo-provision.ts` beside the helpers that consume it:

  ```ts
  export type GithubTransportRoute =
    | { kind: "ambient"; remote: string; token_configured: boolean }
    | { kind: "token"; remote: string }
    | { kind: "dry-run" };
  ```

  `remote` is the argument handed to git: a remote name for `ambient`, the credential-embedded URL for `token`. `token_configured` records whether the account names a token variable, derived from field presence with no secret read, and exists only for D11's diagnostics. `pushProductionBranch` and `verifyRemoteProductionCommit` drop their `dry_run: boolean` and `github_token: string` fields; the route is the single source of truth for both.

- **D5 — A remote qualifies as ambient only when every URL it carries resolves to the configured repository.** Enumerate remotes with `git remote -v`, which lists fetch and push rows per name. Normalize GitHub URLs to `<owner>/<name>` across SSH (`git@github.com:o/n[.git]`), HTTPS (`https://github.com/o/n[.git]`), and optional userinfo forms. A remote name qualifies only when every one of its rows normalizes to `config.repo.owner`/`config.repo.name`; a name with an unparseable, non-`github.com`, or mismatched row is disqualified, not fatal. Among qualifying names prefer `origin`, else the lexicographically first, so selection is deterministic. Multiple qualifying names need no refusal rule: by construction none of them can push outside `config.repo`.

- **D6 — Route selection is probe-first and reads the optional token lazily.** In order: qualify a remote per D5; if one qualifies, probe it with `git ls-remote --heads <remote> <branch>` — exit code zero selects `ambient` even when the branch has no tip yet, since `firstRemoteTip` already distinguishes empty output from command failure. Only when no remote qualifies, or the probe exits non-zero, read the optional variable named by `github_token_env`; a resolved value selects `token` with the `authenticatedRemote` URL. Field absent or `readSecret` not `ok` selects refusal per D10 — never `MISSING_ENV`, because the operator's remedy is "supply either authority", not "set this one variable". Route selection happens once per action; a push that fails on the selected route is not retried through the other one.

- **D7 — Dry-run resolves identity locally, contacts no remote, and reads no secret.** `git remote -v` is a local read and is exactly the misconfiguration a dry run should surface, so D5 qualification runs. The D6 probe does not, and the optional variable is not read. Dry-run refuses with D10 only when no remote qualifies **and** `github_token_env` is absent; otherwise it returns `{ kind: "dry-run" }`. This preserves the current property that a dry-run `review_deploy` performs no git network I/O, while keeping a dry run able to catch a wrong-repository checkout.

- **D8 — The two transport helpers consume the route; credential handling moves to construction.** `pushProductionBranch` and `verifyRemoteProductionCommit` take `route: GithubTransportRoute` and return `false` immediately on `kind === "dry-run"`. `authenticatedRemote` becomes internal to route construction. The explicit `registerSecret(github_token)` calls at `repo-provision.ts:152` and `:175` are deleted: `readSecret` already registers a resolved value, so registration is complete before any route reaches a helper. Non-fast-forward refusal and the `GITHUB_PUSH_FAILED` path are unchanged.

- **D9 — `provisionRepository` routes through the same resolver, with its already-held token as the override candidate.** It keeps `github_token: string` for the REST client and passes that value into route resolution as the fallback credential, so no second `readSecret` occurs and the greenfield-create path — where the repository was created seconds earlier and no local remote can qualify — reaches the token route cleanly. Recorded consequence: a successful `provision_handoff` no longer incidentally proves the token can push, because the push leg may travel the operator's ambient credentials. API authority is still validated by `client.getRepo`/`client.createRepo` before any push, so this narrows an uncontracted proof rather than weakening a contracted one. Setup doctor wording must not claim more than that.

- **D10 — Refuse with `GITHUB_TRANSPORT_AUTH_UNAVAILABLE`, carried across all three synchronized surfaces.** Add the code to `HALT_CODES` in `libraries/halt-codes.ts`, to the `error_code` enum in `data/deploy-error.schema.json`, and to the halt list in `kit/quickref.md`; the existing `deploy error schema halt enum matches runtime halt codes` test enforces all three. Context carries `owner`, `name`, whether a remote qualified, the probe exit code when a probe ran, whether `github_token_env` is configured (the variable name only, never a value), and both supported ways to supply authority. Delete the `resolveGithubToken`-then-halt blocks at `deploy-core.ts:912-915` and `:1238-1243`. On the review-off path the refusal must include `review_mode_active: true` in context so the operator-facing signal that review is still enabled survives the code change; no consumer branches on `REVIEW_MODE_ACTIVE` from this path.

- **D11 — Transport failure context names the selected route and any unused token.** Because D6 forbids retrying a failed mutation through a second credential, an operator with read-only ambient credentials and a working configured token would otherwise see `GITHUB_PUSH_FAILED` with no hint that a usable token sat unused. `requireGit`'s halt carries only `exit_code`, so the push and verify call sites must add the route kind and, for an ambient route with `token_configured: true`, an explicit statement that a configured token was available and deliberately not used. Diagnostic only; no behavioral fallback.

- **D12 — Hoist both review-deploy preconditions above the first write; preserve review-off's existing order.** Move route resolution and the `production_trigger_uuid` presence check above `deploy-core.ts:957`, ahead of the project-config write at `:964` and the wrangler write at `:967`. Split `expectedReviewCommit` so it receives the resolved route and the settled trigger UUID instead of resolving them. In `turnReviewModeOff`, resolve the route before `persistReviewOffSource` writes `wrangler.jsonc`, preserving the property that already holds today. An unmet precondition leaves both target files byte-unchanged.

- **D13 — The test contract inverts one existing case and adds negative coverage; it adds no parallel parity test.** Invert `review_deploy rejects missing GitHub credentials before committing` to assert byte-stable project config and `wrangler.jsonc` after the refusal, comparing pre-run and post-failure bytes for those two files rather than asserting a globally clean `git status`, which would impose an unrelated worktree precondition. Add the same byte-stability assertion for a missing `production_trigger_uuid`. Leave the `expectReviewDeployFailureKeepsModeOn` cases unchanged. Add fake-git cases for SSH/HTTPS/`.git` normalization, a mismatched owner, a remote whose fetch matches but whose push URL does not, and multiple qualifying names. Assert that no argv on an ambient route contains `x-access-token`, and pin the existing `unique-git-output-token` redaction cases to the token route so they cannot pass vacuously. Extend the existing halt-synchronization test rather than adding a second one.

- **D14 — Preserve the planning exclusions through the named `transport-auth-strict-root` coverage exception.** Do not add `repo-provision.ts`, `deploy-core.ts`, or `setup-core.ts` as roots of `test:migrate-deploy-workers:typecheck` under this issue, because TypeScript follows those roots into `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts`, whose repair the operator has not authorized. Keep those three imported files byte-unchanged and keep the existing family type-check command as a zero-exit regression gate over its existing roots. The deploy and setup suites are the unconditional executable gates for this issue's changed resolver, route, call-site, ordering, redaction, and preservation behavior. Record the missing isolated strict coverage explicitly as `transport-auth-strict-root: bounded exception`; do not claim the changed files were strictly type-checked, and do not evade the boundary with `--noResolve`, compiler weakening, shims, baselines, diagnostic suppression, or declaration redirection. This refines D14 in place; D1-D13 and D15 are unchanged.

- **D15 — Reconcile every document that states the token's scope to one sentence.** The token is required for GitHub REST repository resolve/create, is an optional git transport override, and is unnecessary when an identity-qualified configured remote succeeds with ambient credentials. Apply it to `SKILL.md:211` and `:227`, `kit/quickref.md:29`, `.claude/docs/secret-env-operator-setup.md:68,74,85,89`, the doctor `next_command` in `setup-core.ts::githubTokenItem`, and the `repo-provision.ts` row in `.claude/docs/reference-index.md:190`, which describes the file accurately today but stops being accurate once transport and API separate.

## Dependencies

- **`render-behavior-unverified` overlaps this issue in `deploy-core.ts` and may independently alter the family type-check roots.** This issue neither adds nor removes that sibling's roots. If the sibling lands first, preserve its command text and treat any diagnostics introduced by its root choice as that issue's integration obligation; do not broaden this issue into the planning-excluded imports. The shared `expectedReviewCommit` and `runReviewDeploy` edits still require a rebase rather than overwrite.
- `setup-core.ts::runProvisionHandoff` is the only genuine API-authority consumer of the old resolver, and it also owns the tokenless `repo_id` path D3 preserves.
- `pushProductionBranch` is reached from the transport-only deploy paths and from inside `provisionRepository`, which already holds API authority. D9 gives both entries the same route semantics deliberately.
- Existing tests inject fake git runners, so no current test exercises real credential resolution against a real remote. The manual smoke in the checklist is the only live-credential evidence, by operator lock.
- `readSecret` registers a resolved value as a secret, which D8 relies on when deleting the explicit `registerSecret` calls.

## Detailed Checklist

**Workstream 1 — Authority-aware resolution**

- [ ] Replace `resolveGithubToken` with `requireGithubApiToken(account): string` in `repo-provision.ts`, halting `MISSING_ENV` on an unresolvable named variable. Basis: D2. Verify: the deploy/setup suites cover the resolved and missing API-token branches, and a targeted source search finds no remaining import or call of `resolveGithubToken`.
- [ ] Point `runProvisionHandoff` at a field-presence branch: `github_token_env === undefined` selects `provision.repo_id`; otherwise `requireGithubApiToken` then `provisionRepository`. Basis: D2, D3. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — `provision_handoff preserves manual repo_id when github_token_env is absent` still passes unchanged.
- [ ] Add a setup case for a named-but-empty `github_token_env` reaching `MISSING_ENV` rather than the `repo_id` path. Basis: D3. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.

**Workstream 2 — Identity-qualified transport route**

- [ ] Add the `GithubTransportRoute` union to `repo-provision.ts` with the `ambient` / `token` / `dry-run` variants. Basis: D4. Verify: the deploy suite exercises all three variants and targeted source inspection finds no route-consuming call site that also passes `github_token` or `dry_run`.
- [ ] Add the pure URL normalizer mapping SSH, HTTPS, userinfo, and `.git`-suffixed GitHub URLs to `<owner>/<name>`, returning no identity for unparseable or non-`github.com` URLs. Basis: D5. Verify: unit cases for `git@github.com:o/n.git`, `https://github.com/o/n.git`, `https://github.com/o/n`, `https://user@github.com/o/n.git`, a non-GitHub host, and a malformed string.
- [ ] Add the remote qualifier that parses `git remote -v` and qualifies a name only when every fetch and push row normalizes to `config.repo.owner`/`name`, preferring `origin` then lexicographic order among qualifying names. Basis: D5. Verify: fake-git cases for a single matching remote, a mismatched owner, matching fetch with mismatched push, two qualifying names, and no remotes at all.
- [ ] Add the route resolver implementing qualify → probe → ambient, else lazy token, else refuse, reusing the existing `ls-remote --heads` invocation shape. Basis: D6. Verify: argv assertions on a fake git runner prove the probe precedes any secret read and that `x-access-token` appears in no ambient argv.
- [ ] Implement the dry-run branch: qualification runs, the probe does not, the secret is not read, and refusal fires only when nothing qualifies and no token field is configured. Basis: D7. Verify: a dry-run `review_deploy` fake-git runner records only `remote -v` and no network subcommand.
- [ ] Change `pushProductionBranch` and `verifyRemoteProductionCommit` to take `route` and drop `github_token` and `dry_run`; move `authenticatedRemote` into route construction and delete both explicit `registerSecret` calls. Basis: D4, D8. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the `unique-git-output-token` redaction cases still assert redaction on the token route.
- [ ] Route `provisionRepository` through the resolver with its held token as the override candidate. Basis: D9. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` plus a deploy case proving the greenfield-create path selects the token route when no remote qualifies.

**Workstream 3 — Call sites, refusal, and diagnostics**

- [ ] Delete the `resolveGithubToken`-then-halt block at `deploy-core.ts:912-915` and route `expectedReviewCommit` through the resolved route. Basis: D6, D10. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Delete the equivalent block at `deploy-core.ts:1238-1243` and route `turnReviewModeOff` through the resolved route. Basis: D6, D10. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the review-off widget-failure case still throws `REVIEW_MODE_ACTIVE`.
- [ ] Add `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` to `halt-codes.ts`, `data/deploy-error.schema.json`, and `kit/quickref.md`. Basis: D10. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `deploy error schema halt enum matches runtime halt codes` passes without modification to its assertions.
- [ ] Populate the refusal context with owner, name, whether a remote qualified, the probe exit code when probed, the configured variable name when present, and both supported authority sources. Basis: D10. Verify: inspect the thrown `DeployHalt.context` in the refusal test; it names the credential-helper path and the token-env path and contains no secret value.
- [ ] Include `review_mode_active: true` in the review-off refusal context. Basis: D10. Verify: the review-off refusal test asserts that field is present alongside the new code.
- [ ] Thread route kind and unused-token status into the push and verify failure context. Basis: D11. Verify: a fake-git case where the ambient push exits non-zero with `token_configured: true` produces a halt context stating a configured token was not used.

**Workstream 4 — Ordering**

- [ ] Hoist route resolution and the `production_trigger_uuid` check above `deploy-core.ts:957`. Basis: D12. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Split `expectedReviewCommit` so it receives the resolved route and trigger UUID rather than resolving them. Basis: D12. Verify: the deploy suite exercises the refactored path and source inspection confirms the helper performs no token or trigger lookup.
- [ ] Confirm `turnReviewModeOff` still resolves the route before `persistReviewOffSource` writes `wrangler.jsonc`. Basis: D12. Verify: inspect the call order in `deploy-core.ts::turnReviewModeOff`; route resolution precedes `persistReviewOffSource` and the refusal test finds `wrangler.jsonc` byte-unchanged.

**Workstream 5 — Test contract**

- [ ] Invert `review_deploy rejects missing GitHub credentials before committing` to expect `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` and assert the project config and `wrangler.jsonc` are byte-identical to their pre-run contents. Basis: D12, D13. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Add the same byte-stability case for a missing `production_trigger_uuid`. Basis: D12, D13. Verify: same command.
- [ ] Leave `expectReviewDeployFailureKeepsModeOn` and its `REMOTE_COMMIT_MISMATCH` and `REVIEW_WIDGET_PROBE_FAILED` cases unchanged. Basis: D13. Verify: `git --no-pager diff` on the test file shows no edit to that helper or those two cases.
- [ ] Add the ambient-success case with no `github_token_env`, and the ambient-success case with the variable named and empty. Basis: D6, D13. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Add the token-override case proving the token is selected only after a failed probe, and prove push and verify receive the same route instance. Basis: D6, D8, D13. Verify: same command.

**Workstream 6 — Verification wiring and documentation**

- [ ] Apply the named `transport-auth-strict-root` bounded exception: add none of `repo-provision.ts`, `deploy-core.ts`, or `setup-core.ts` as type-check roots under this issue; do not remove roots owned by already-merged work; and record that these changed files lack isolated strict coverage because their dependency closure reaches excluded files. Basis: D14. Verify: this issue's `package.json` diff adds none of the three roots, the implementation evidence contains the exact exception name and rationale, and `bun run test:migrate-deploy-workers:typecheck` exits zero over the roots present at execution time.
- [ ] Apply the single reconciled sentence to `SKILL.md:211,227`, `kit/quickref.md:29`, `.claude/docs/secret-env-operator-setup.md:68,74,85,89`, and the doctor `next_command` in `setup-core.ts::githubTokenItem`. Basis: D15. Verify: no remaining sentence in those surfaces claims the token is needed for a git-only deploy path.
- [ ] State the D9 consequence in the doctor readiness wording: a configured token proves REST authority, not push authority. Basis: D9, D15. Verify: inspect `githubTokenItem`'s `ask_reason` and `next_command`; neither claims the token demonstrates push capability.
- [ ] Update the `repo-provision.ts` row in `.claude/docs/reference-index.md:190` to describe the transport/API separation. Basis: D15. Verify: `bun run docs:audit-drift` exits zero and the row names both authority kinds.

**Preservation constraints**

- [ ] `commitExactFiles` is unchanged and still takes no credential. Verify: `git --no-pager diff` shows no edit to that function.
- [ ] Non-fast-forward refusal in `pushProductionBranch` is unchanged. Verify: the existing divergence case still halts `GITHUB_PUSH_FAILED`.
- [ ] `registerSecret`/`redact` coverage of real tokens is unchanged on the token route. Verify: the `unique-git-output-token` cases still assert the marker never appears in thrown text or captured git output.
- [ ] `provision_handoff` still refuses REST work without an API token and still supports the manual `repo_id` path. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.
- [ ] Cloudflare credential resolution in `env-resolver.ts` is untouched. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` is empty.
- [ ] `github-rest.ts` REST behavior and its greenfield create policy are untouched. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` is empty.
- [ ] Cloudflare setup transport in `cf-setup.ts` is untouched. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` is empty.
- [ ] The deploy still cannot push to a repository other than the one `config.repo` names. Verify: the mismatched-owner and mismatched-push-URL cases refuse rather than selecting the remote.
- [ ] A dry-run `review_deploy` still performs no git network call. Verify: the dry-run fake-git runner records no `ls-remote` or `push`.

**Manual smoke (operator lock, batch 1 Q4-A)**

- [ ] On a machine with an interactive GitHub login and no token configured, run `review_deploy` end to end and record the outcome in this issue as operator evidence. Verify: the recorded run reaches a successful build trigger with no `github_token_env` set.

**Full-suite gate**

- [ ] Run the deploy and setup suites plus the unchanged family typecheck. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts && bun run test:migrate-deploy-workers:typecheck` all exit zero; report `transport-auth-strict-root: bounded exception` separately rather than describing the changed scripts as strictly checked.

## Acceptance Criteria

- `review_deploy` and the `go_live` review-off proof succeed on an account with no `github_token_env` configured, in a checkout whose environment already supplies credentials for an identity-qualified configured remote.
- `provision_handoff` still resolves API authority strictly when a token variable is configured, still refuses REST work without it, and still supports the manual `repo_id` path when the field is absent.
- The account model distinguishes transport authority from API authority through two authority-named resolvers over one unchanged registry field.
- The configured remote is reachable as a credential path, and the credential-embedded URL is an override reached only after the ambient probe fails.
- Every consumer of the old resolver is classified transport or API, and no transport consumer reads a secret before probing.
- A missing transport authority produces `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` naming the expected repository and both supported ways to supply authority, and never `MISSING_ENV`.
- No selected route can push to a repository other than the one `config.repo` names, including when a remote's fetch and push URLs differ.
- `runReviewDeploy` resolves the transport route and the production trigger UUID before writing the project config or `wrangler.jsonc`; an unmet prerequisite leaves both files byte-unchanged.
- A dry-run `review_deploy` performs no git network call and still refuses a checkout with neither a qualifying remote nor a configured token field.
- The deploy and setup suites cover the changed resolver, route, and call-site behavior; the absence of isolated strict coverage is recorded under the bounded `transport-auth-strict-root` exception, with no compiler workaround and no edit to the excluded imported files.
- `SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, the setup doctor wording, the account schema, and the implementation agree on whether the token is optional and on which paths.

## Done Means

All acceptance criteria hold, the deploy and setup suites and the existing family typecheck pass, the `transport-auth-strict-root` bounded exception is reported honestly, `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` remain byte-unchanged, the reference index describes each changed surface accurately, the operator smoke is recorded, and no deploy action that performs only git transport reads `github_token_env` before probing the configured remote.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the deploy and setup rows this issue changes
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - the token resolver, the credential-embedding remote builder, both transport helpers, and the dry-run early returns
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - the two blocking call sites, the review-path write ordering, and the review-off validation order
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - the Cloudflare account resolution pattern the GitHub path diverges from
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `DeployAccount` and `ProjectDeployConfig`, where repository identity is declared and the single undifferentiated token field lives
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - `HALT_CODES`, the runtime half of the three-surface halt list
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - the registry schema that declares the field optional
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - repository identity with no remote-name field
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - the `error_code` enum half of the three-surface halt list
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the ordering-defect test to invert, the redaction cases to pin, and the halt-synchronization guard to extend
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - the operator-facing optionality claim and the quick-reference half of the three-surface halt list
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - the invariants scoping the token to provisioning and REST
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` - `runProvisionHandoff`'s dual path and the doctor readiness wording
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` - excluded imported strict-diagnostic owner kept byte-unchanged by amended D14
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` - the test locking the manual `repo_id` path
- `.claude/skills/_shared/libraries/secret-env/index.ts` - `readSecret`'s empty-is-unavailable rule and its automatic `registerSecret`
- `.claude/docs/secret-env-operator-setup.md` - the operator credential contract for `github_token_env`
- `package.json`, `tsconfig.hooks.json`, `tsconfig.skills.json` - current type-check boundaries and the basis for amended D14's bounded exception
- `issues/config.yaml` - grounding and orchestrator configuration for this lifecycle

## Doc/Code Tensions

- **Documented optionality vs enforced requirement (diverged).** `kit/quickref.md:29` states `github_token_env` is optional and that "the operator-created repository and numeric `repo_id` path remains the supported path" when absent. `SKILL.md:227` scopes it to "GitHub REST calls". `deploy-core.ts:912-915` halts `MISSING_ENV` for `review_deploy`, whose credential surface is `commitExactFiles` (no credential), `pushProductionBranch`, and `verifyRemoteProductionCommit` — three git invocations and zero REST calls.
- **Schema and type optionality vs runtime enforcement (diverged).** `deploy-accounts.schema.json` omits `github_token_env` from `required` and `contracts.ts:13` declares `github_token_env?: string`. Both blocking call sites treat its absence as a halt.
- **Ambient credential path unreachable (diverged).** `repo-provision.ts:97` builds every remote as `https://x-access-token:${token}@github.com/...` and both `pushProductionBranch:177` and `verifyRemoteProductionCommit:154` pass that string to git. Neither helper has a branch that uses the configured remote name.
- **Duplicated demand across call sites (confirmed).** `deploy-core.ts:1238-1243` (`turnReviewModeOff`) carries the same resolve-then-halt shape as `:912-915`, halting `REVIEW_MODE_ACTIVE`. `persistReviewOffSource` makes no REST call.
- **Mutation before validation (confirmed).** `runReviewDeploy` writes the review-on project config at `deploy-core.ts:964` and the review wrangler config at `:967`, then calls `expectedReviewCommit` at `:968` and the `production_trigger_uuid` check at `:969-970`. Two preconditions sit after the first mutation, not one.
- **Review-off already validates before mutating (confirmed).** `turnReviewModeOff` resolves the credential at `deploy-core.ts:1238`, before `persistReviewOffSource` writes `wrangler.jsonc` at `:1155`. This property must be preserved by the route swap, not introduced.
- **Resolver signature cannot express authority (confirmed).** `resolveGithubToken` (`repo-provision.ts:62`) takes `Pick<DeployAccount, "github_token_env">` and returns `string | null` with no parameter naming the requested authority.
- **`provision_handoff` is not uniformly an API-authority action (diverged).** The live branch is capability-based: `resolveGithubToken` returning `null` selects the operator-supplied `provision.repo_id` path and halts `INVALID_HANDOFF` only when that id is also absent, while a resolved token selects `provisionRepository` and its REST calls (`.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts::runProvisionHandoff`). Any resolver change must preserve the tokenless path.
- **Dry-run transport performs no git network I/O today (confirmed).** `commitExactFiles` returns `"dry-run"` before any git call (`repo-provision.ts:132`), and both `pushProductionBranch` (`:153`) and `verifyRemoteProductionCommit` (`:176`) return `false` on `dry_run` before constructing a remote. Any hoisted route probe changes this unless dry-run is handled explicitly; D7 handles it.
- **The Cloudflare path already models optional credentials correctly (confirmed).** `env-resolver.ts:9` treats `build_token_uuid_env` as genuinely optional — an absent field yields `null` without a halt, and only a named-but-unresolvable variable halts. The GitHub path is the outlier within its own file set.
- **Halt-code synchronization is guarded across three surfaces, not two (confirmed).** `deploy error schema halt enum matches runtime halt codes` in `test/deploy-core.test.ts` compares `deploy-error.schema.json`'s `error_code` enum to `HALT_CODES` and asserts every runtime code appears in `kit/quickref.md`.
- **No isolated strict type-check target covers the changed scripts (bounded exception).** `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`; `skills:typecheck` is an explicit file list naming no deploy or setup script; and the current `test:migrate-deploy-workers:typecheck` does not root this issue's changed scripts. Directly adding the three roots follows imports into planning-excluded `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` and exposes unrelated strict diagnostics. Amended D14 records `transport-auth-strict-root: bounded exception`, keeps those files byte-unchanged, leaves issue behavior to the focused deploy/setup suites, and forbids compiler workarounds or a fabricated strict-pass claim.
- **Reference-index row accuracy (confirmed, will diverge).** `reference-index.md:190` describes `repo-provision.ts` as a "Deploy-owned repository orchestrator for provision/push plus exact-file commit creation and remote production-commit verification". Accurate today; stale once transport and API separate, which is why D15 updates it.
- **Doctor guidance vs deploy enforcement (diverged).** `setup-core.ts::githubTokenItem` reports absent `github_token_env` as satisfiable with next command "Use the manual repo_id path, or add github_token_env to enable provision_handoff." An operator who follows that readiness advice is then blocked at `review_deploy`.

## Addendum Log

- 2026-08-07: Operator-directed D14 planning amendment after fidelity audit attempt 3. The operator selected the bounded-baseline precedent over expanding scope into planning-pinned imports. D14 keeps its ID and now names `transport-auth-strict-root: bounded exception`: this issue adds none of `repo-provision.ts`, `deploy-core.ts`, or `setup-core.ts` as strict roots, keeps `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` byte-unchanged, requires the focused deploy/setup suites and existing family typecheck to exit zero, and forbids `--noResolve`, weakening, shims, baselines, suppression, or a fabricated strict-pass claim. The D14 checklist, preservation checks, acceptance criterion, `## Done Means`, grounding/tension record, and overlap note were updated consistently. This planning amendment invalidates the implementation join and every earlier fidelity verdict until slot B re-synthesizes the implementation plan and slot A performs a fresh fidelity audit; D1-D13 and D15 are unchanged.
- 2026-08-07: Planning synthesis, slot A. D1-D15 assigned. Slot B's field-presence branch preserving the manual `repo_id` path, probe-first lazy token resolution, `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` naming, byte-stability test inversion, extension of the existing halt-synchronization test, and effective-push-URL identity checking adopted over slot A's null-branch deletion, resolver-level degrade-with-warning rule, `GITHUB_TRANSPORT_UNAUTHENTICATED` naming, global `git status` check, and proposed new parity test. Slot A's second post-mutation precondition (`production_trigger_uuid`), route-aware push-failure diagnostics, and dry-run regression finding adopted; slot A's remote-ambiguity refinement merged with slot B's ambiguity refusal into per-name total qualification (D5), which dissolves the ambiguity rule rather than picking a side. New in synthesis: D7 dry-run policy, the `review_mode_active: true` context preservation in D10, and D14 type-check wiring — the last because both positions verified a signature change with a command that does not read the changed files.
- 2026-08-07: Round-2 classification (slot A, `auto`): `not-required`. Both round-1 responses converge on one architecture — one optional registry field, authority-split resolution, identity-matched ambient remote, a single discriminated route per action passed into push and verify, a transport-authority halt code, hoisted review-deploy preconditions, and reconciled docs. The remaining differences are conceded defects, wording, or one-sided findings the peer never contested, not behavior or policy forks.
- 2026-08-07: Scope lock (operator, interview batch 1, Q1-B). The account model keeps one `github_token_env` field and the resolver becomes authority-aware. A second registry field is out of scope, and so is removing the token route from transport entirely — the credential-bearing remote survives as an override.
- 2026-08-07: Scope lock (operator, interview batch 1, Q2-B). Availability of the ambient path is determined by probing the configured remote before choosing a route, not by classifying git failures after the fact and not by operator configuration.
- 2026-08-07: Scope lock (operator, interview batch 1, Q3-A). The mutation-before-validation defect in `runReviewDeploy` is fixed inside this issue, not split into a separate one.
- 2026-08-07: Scope lock (operator, interview batch 1, Q4-A). Acceptance evidence is injected-git-runner assertions plus one recorded manual smoke on an interactively authenticated machine. A live-credential CI integration test is out of scope.
- 2026-08-07: Imported from portable seed `issues/open/transport-auth-conflation.md`. All nine inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Every seed-asserted contract resolved to a live surface; none was found to assert nothing. Single-issue path elected over a series split: the resolver, the transport helpers, both call sites, and the docs all turn on one shared authority distinction, so their acceptance criteria are not independent and their files are not disjoint.
