# Implementation Brief: transport-auth-conflation

## Inherited Intent Snapshot

`Requested change`
Stop Workers deploy actions that use only ordinary git transport from requiring a per-account GitHub token, while keeping GitHub REST authorization strict where repository lookup or creation genuinely needs it.

`Execution outcome sought`
`review_deploy` and the `go_live` review-off proof use an identity-qualified configured remote with ambient credentials when it works, use the configured token only as a transport override after the ambient probe fails, and refuse clearly when neither authority is available. The setup path, documentation, schemas, tests, and type-check wiring agree with that split.

`Why this implementation matters now`
The current review path rejects a machine that can already push through its configured remote, and it performs that rejection after writing review-on configuration. The fix must remove the false token requirement without weakening destination identity, redaction, non-fast-forward refusal, or real REST authorization.

`Constraints and exclusions`
- Preserve the single optional `github_token_env` registry field; no migration or second credential field.
- Preserve strict token resolution for GitHub REST repository lookup/create when that path is selected.
- Preserve the operator-supplied `repo_id` path when `github_token_env` is absent.
- Preserve exact-file commit behavior, non-fast-forward refusal, Cloudflare credential resolution, GitHub REST behavior, and review rendering.
- Do not retry a failed push through a second authority after one route is selected.
- Do not add live-credential CI, project-specific remediation, or unrelated deploy refactors.

`Complexity posture`
Prefer the lowest net complexity change that satisfies the issue. Reuse the deploy-owned repository primitive, existing injected dependency style, existing halt synchronization test, existing setup/deploy suites, and existing type-check command instead of adding parallel modules or verification lanes.

`Execution trigger`
Execution begins only after the non-synthesizing peer records a fresh `faithful` fidelity audit and lifecycle advances this issue to `I-ready`.

## Scope

### In scope

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`: authority-specific resolvers, remote parsing/qualification, route selection, route-aware push/verification, redaction, and failure context.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: injectable route resolution, review-deploy precondition ordering, review-off route plumbing, and route propagation.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: field-presence API branch and corrected doctor wording.
- Existing deploy/setup tests, halt code surfaces, documentation, reference index, and `test:migrate-deploy-workers:typecheck` wiring named below.

### Out of scope

- Registry/schema migration, Cloudflare auth changes, GitHub REST client changes, force-push behavior, review wrapper/rendering changes, or a new shared transport library.
- Any consuming-project registry edit or live-credential CI fixture.
- Any fallback from a selected ambient route to a token after push or verification begins.

## Deliverables

- Authority-specific `requireGithubApiToken` and `resolveGithubTransportRoute` entry points in `repo-provision.ts`.
- A discriminated `GithubTransportRoute` with `ambient`, `token`, and `dry-run` variants.
- Pure GitHub URL normalization and deterministic total remote qualification over fetch and push rows.
- An ambient-first route resolver with injected git, lazy token resolution, direct-token registration, typed refusal-context extension, and dry-run behavior.
- Route-consuming push and verification helpers plus uniform provisioning routing.
- Deploy-core resolver injection and mutation-safe precondition ordering for review enable and review disable.
- Preserved setup `repo_id` behavior and strict named-token API behavior.
- `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` synchronized across runtime, schema, and quickref.
- Regression coverage for route selection, destination identity, redaction, byte stability, no fallback, and existing preservation contracts.
- Extended type-check coverage and reconciled operator/developer documentation.
- An implementation quality self-check applying the relevant TypeScript and Agent Markdown advisory standards to changed surfaces.

## Inputs Reviewed

- `issues/open/transport-auth-conflation/planning/plan.md`
- `issues/open/transport-auth-conflation/implementation/a.md`
- `issues/open/transport-auth-conflation/implementation/b.md`
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/docs/secret-env-operator-setup.md`
- `package.json`
- `consult-issue` `advisory-quality-standards.md`

## Findings

1. **The architecture is settled.** Both positions and both round-one responses converge on one optional registry field, strict API authority, identity-qualified ambient transport, one route per action, lazy token fallback before mutation, synchronized refusal, and unchanged push safety.

2. **No automatic round-two fork remains.** The residual differences concern an unused helper parameter, optional versus required internal context plumbing, structurally constructible test routes, and how to prove secret-read ordering. None changes observable behavior or policy. Round two is classified `not-required`.

3. **Hoisted route resolution needs two injection levels.** `deploy-core.ts` needs `resolveGithubTransportRoute?: typeof resolveGithubTransportRoute` in both dependency types so its tests do not consult host git. The resolver itself keeps `git?: GitCommandRunner` so transport behavior is tested with fake argv/results at the library layer.

4. **Discovery and mutation use different failure semantics.** `git remote -v` and the ambient `ls-remote` probe must use the raw injected runner because non-zero is route-selection data. After selection, push and verification remain strict through `requireGit` and never select another route.

5. **Direct held tokens need explicit registration.** Environment-backed tokens are registered by `readSecret`; D9's already-held `github_token` is not. The token-route construction branch must call `registerSecret` for either source before embedding the token in a remote URL.

6. **D12 is refined without changing its behavior.** Bind the route and `productionTriggerUuid` in `runReviewDeploy` before the first write. Pass the route to `expectedReviewCommit`, but keep the trigger UUID in `runReviewDeploy`, where `client.triggerBuild` consumes it. The trigger parameter named by planning D12 is intentionally omitted because it would be unused; the before-mutation property remains mandatory.

7. **Identity comparison is case-normalized, output is not.** Compare lowercase owner/name keys so spelling differences do not disqualify the same GitHub repository. Preserve the configured spelling in authenticated URLs and operator-facing context.

8. **The existing preservation test dictates optional failure context.** Add an optional trailing scalar context to `requireGit` and pass it only from route-consuming operations. This leaves `commitExactFiles` byte-unchanged while satisfying D11.

9. **The strongest no-secret-read proof is partly structural.** A fake git runner can prove command order and absence of credential URLs, while a named-but-empty environment case proves the incident behavior. Because `readSecret` has no observer seam, code-order inspection supplies the stronger “no read before probe” proof; no new secret-reader injection is justified.

10. **Raw tolerant-path output still crosses the redaction boundary.** Redact raw discovery/probe stdout and stderr before any text is retained in diagnostics, including when the injected runner itself does not redact.

11. **Existing verification surfaces are sufficient but incomplete.** The deploy and setup suites contain the right fixtures, the halt synchronization test already spans three surfaces, and the existing skill-family type-check command is the correct lane once the three changed TypeScript files are added.

## Judge Synthesis

The implementation should proceed in six bottom-up workstreams: pure identity helpers; authority and route resolution; transport consumers; setup/deploy call sites; tests and halt surfaces; then verification wiring, documentation, and quality evidence. This order isolates pure parsing from side effects, establishes route and redaction invariants before changing callers, and keeps deploy-core tests at the orchestration layer.

The synthesis adopts Slot A's resolver injection, raw-runner discovery, direct-token registration, optional `requireGit` context, review-off early-return placement, preservation-test boundaries, and positive ambient-route assertion. It adopts Slot B's D12 refinement, comparison-key case normalization, centralized refusal context, raw tolerant-path redaction, no-secret-reader-injection test strategy, and explicit no-post-selection-fallback wording.

No opaque/branded route type is added. Production token routes are created only by `resolveGithubTransportRoute`; orchestration tests may inject route literals, but every redaction assertion must obtain its token route through the resolver. No new module, dependency, schema field, or verification script is created.

Applicable advisory quality constraints are execution requirements for the changed surfaces:

- **TypeScript structure:** changed/new functions target cyclomatic complexity at most 10, nesting at most 4, function bodies at most 50 physical lines, and no more than 3 declared parameters; use typed input objects where route resolution would otherwise exceed the signature-width band.
- **Readability and maintainability:** cognitive complexity is measured with an installed compatible analyzer or recorded `not measured`; maintainability index is recorded only if its required inputs are computed. No proxy values.
- **DRY, dead code, and comments:** changed-line duplication stays below 3%; every clone family of at least 100 tokens and 10 lines is reported; new exports and route variants must have consumers; no re-inlined single-source constants, single-use abstraction without a named need, or information-free comment.
- **Elegance:** apply Beck's simple-design rules and an Ousterhout red-flag scan to the new union, resolver, and pure helpers; the result must pass tests, reveal intent, avoid duplication, use the fewest elements that satisfy the decisions, and report zero red flags or the smallest remedy for each finding.
- **Execution speed:** no unbounded nested-loop or repeated I/O path is introduced; route enumeration and probe occur once per action. With no declared timing budget, record that fact rather than inventing a performance verdict.
- **Agent Markdown:** preserve machine-parsed halt identifiers and path text, use valid heading order, avoid contradictory duplicated detail, and keep each edited document scoped to its existing authority. Measure edited Markdown line counts; keep skill bodies under 500 lines and always-loaded context under 200 lines, and require a short table of contents for any edited reference over roughly 100 lines.

## Decision

Planning decisions D1-D15 remain active. Their implementation interpretation is:

- **D1:** Do not edit `DeployAccount` or `deploy-accounts.schema.json`; `github_token_env` stays one optional field.
- **D2-D3:** Add non-nullable `requireGithubApiToken`; branch setup on field presence so absent selects manual `repo_id` and named-but-empty still halts `MISSING_ENV` on the API path.
- **D4:** Add one structurally typed route union. Production code constructs token routes only through `resolveGithubTransportRoute`; test literals are permitted outside redaction assertions.
- **D5:** Parse all `git remote -v` rows, compare case-normalized GitHub owner/name keys, qualify a name only when every row matches, prefer `origin`, then lexical order, and preserve configured spelling outside comparison.
- **D6:** Resolve once per action: qualify, probe ambient, else lazily read/use token, else halt. Discovery/probe use raw results as data; mutation does not fall back.
- **D7:** Dry-run performs local `remote -v` only, no probe and no secret read. It refuses only when no remote qualifies and no token field is configured.
- **D8-D9:** Route-consuming helpers drop token/dry-run inputs; route construction registers both environment and held-token candidates; provisioning supplies its held API token as fallback.
- **D10:** The resolver owns base `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` context and accepts typed scalar context additions; review-off adds only `review_mode_active: true`.
- **D11:** `requireGit` accepts optional additional context; only push/verification pass route kind and configured-but-unused token diagnostics. Exact-file calls remain byte-unchanged.
- **D12:** Resolve route and bind trigger UUID before review-deploy writes. `expectedReviewCommit` receives only the route; the trigger remains in `runReviewDeploy`. Review-off resolves after the already-off return and before `persistReviewOffSource`.
- **D13:** Invert only prerequisite-failure tests to byte-stability. Preserve post-mutation review-on tests, add the route matrix and non-vacuous positive assertions, and use resolver-produced token routes for redaction tests.
- **D14:** Extend the existing type-check command in place, preserving concurrent additions.
- **D15:** Reconcile all named docs and doctor wording; state that dry-run validates route shape but does not prove the configured token currently resolves.

## Dependencies And Integration Order

- `render-behavior-unverified` overlaps `deploy-core.ts` and the `test:migrate-deploy-workers:typecheck` command. Rebase on the live file state and append rather than replace existing type-check roots; never resolve either overlap by overwriting the other issue's behavior.
- `runProvisionHandoff` is the only setup consumer of the API resolver and must retain its manual branch.
- `provisionRepository`, review deploy, and review-off all consume the same route semantics; only provisioning supplies an already-held fallback token.
- The operator-owned interactive smoke runs after automated verification and cannot be replaced by CI.

## Detailed Checklist

### Workstream 1 — Pure identity and remote qualification

- [ ] Add a pure GitHub URL normalizer in `repo-provision.ts` for SSH, HTTPS, optional userinfo, and optional `.git`; return no identity for malformed or non-`github.com` input. Normalize owner/name only for comparison and retain configured spelling elsewhere. Basis: D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes table cases for SSH, HTTPS, userinfo, `.git`, mixed case, malformed input, and another host.
- [ ] Add a pure parser/qualifier for `git remote -v` rows. A remote qualifies only when every fetch/push row normalizes to the configured repository; select `origin`, else lexical order. Basis: D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes matching, mismatched owner, matching fetch/mismatched push, multiple qualifying names, and no-remote cases.
- [ ] Keep the pure helpers in `repo-provision.ts`; do not add a new module or dependency. Basis: D5, D14. Verify: `git --no-pager diff --name-only` contains no new transport module and `package.json` contains no new dependency.

### Workstream 2 — Authority and route resolution

- [ ] Replace `resolveGithubToken` with `requireGithubApiToken(account): string`, retaining strict `MISSING_ENV` behavior for a configured but unresolved API token. Basis: D2. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and no import or call of `resolveGithubToken` remains.
- [ ] Add `GithubTransportRoute` with `ambient`, `token`, and `dry-run` variants, absorbing the former helper-level `dry_run` flag. Basis: D4. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and route-consuming call sites pass neither `github_token` nor `dry_run`.
- [ ] Add `resolveGithubTransportRoute` with one typed input object, optional held-token candidate, `git?: GitCommandRunner`, and typed scalar refusal-context additions. Basis: D4, D6, D10. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and deploy-core can inject `typeof resolveGithubTransportRoute`.
- [ ] Implement qualify → ambient probe → ambient route; otherwise lazy environment token or held token → token route; otherwise `GITHUB_TRANSPORT_AUTH_UNAVAILABLE`. Basis: D6, D10. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` proves ambient success, failed-probe token selection, and refusal with both remedies.
- [ ] Use the raw injected runner for `remote -v` and the ambient probe; redact raw stdout/stderr before retaining diagnostic text. Do not use `requireGit` for those two calls. Basis: D6, D8, D10. Verify: the deploy suite passes non-zero discovery/probe cases without premature `GITHUB_PUSH_FAILED`, and a marker returned by an injected runner is redacted in retained failure text.
- [ ] Implement D7 dry-run: local qualification only, no `ls-remote`, no secret read, and refusal only when both a qualified remote and configured token field are absent. Basis: D7. Verify: a fake runner records only `remote -v`; named-token-field/no-remote and qualified-remote/no-token cases return `dry-run`.
- [ ] Register every token candidate in the token-route branch before building the authenticated URL, including D9's held token. Basis: D8, D9. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` keeps the direct `unique-git-output-token` redaction assertions non-vacuous and green.

### Workstream 3 — Route-consuming transport and provisioning

- [ ] Change `pushProductionBranch` and `verifyRemoteProductionCommit` to take `route: GithubTransportRoute`, return `false` for `dry-run`, and use `route.remote` otherwise. Basis: D4, D8. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and the deploy suite passes.
- [ ] Keep the non-fast-forward branch and `REMOTE_COMMIT_MISMATCH` behavior unchanged apart from route/context plumbing. Basis: D8, D13. Verify: the existing divergence and remote-mismatch tests still halt with `GITHUB_PUSH_FAILED` and `REMOTE_COMMIT_MISMATCH` respectively.
- [ ] Extend `requireGit` with an optional trailing scalar context merged into `{ exit_code }`; pass route diagnostics only from push and verification. Basis: D11. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` shows `commitExactFiles` and its five `requireGit` calls byte-unchanged.
- [ ] Route `provisionRepository` through `resolveGithubTransportRoute` with its already-held API token and injected git runner. Basis: D9. Verify: the deploy suite proves an existing/created repository can use ambient transport and a no-qualified-remote case uses the held-token route.
- [ ] Ensure one resolved route object is passed to both push and remote verification for each deploy action; never resolve twice or retry after selection. Basis: D4, D6, D11. Verify: deploy-core tests assert referential equality and one resolver invocation per action.

### Workstream 4 — Setup and deploy orchestration

- [ ] Change `runProvisionHandoff` to branch on `account.github_token_env === undefined`; absent requires `provision.repo_id`, present calls `requireGithubApiToken` then `provisionRepository`. Basis: D2, D3. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` passes the existing manual path plus a new named-but-empty `MISSING_ENV` case.
- [ ] Add `resolveGithubTransportRoute?: typeof resolveGithubTransportRoute` to `ReviewDeployDependencies` and `GoLiveDependencies`, and supply it in successful review/review-off fixtures. Basis: D6, D12, D13. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` exits zero without consulting host git.
- [ ] In `runReviewDeploy`, resolve the route and bind `productionTriggerUuid` before `writeYamlAtomic` or `writeFile`; pass only the route into `expectedReviewCommit`. Basis: D12. Verify: missing transport authority and missing trigger tests compare pre/post bytes for project config and `wrangler.jsonc` and find no change.
- [ ] Refactor `expectedReviewCommit` to receive the settled route, not account credentials or trigger UUID, then pass the same route to push and verification. Basis: D4, D12. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and `expectedReviewCommit` contains no token resolution or trigger parameter.
- [ ] In `turnReviewModeOff`, keep the review-already-off return first, resolve the route with `{ review_mode_active: true }` next, then call `staticReviewOffConfig` and `persistReviewOffSource`. Basis: D10, D12. Verify: the deploy suite proves already-off go-live invokes no resolver and refusal leaves `wrangler.jsonc` byte-unchanged with `review_mode_active: true` in context.
- [ ] Update `persistReviewOffSource` to accept the route and pass it unchanged to push and verification. Basis: D4, D8, D12. Verify: `bun run test:migrate-deploy-workers:typecheck` and the review-off deploy tests exit zero.

### Workstream 5 — Halt, regression, and security tests

- [ ] Add `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` to `HALT_CODES`, `deploy-error.schema.json`, and `kit/quickref.md` in the same workstream. Basis: D10. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes `deploy error schema halt enum matches runtime halt codes` without changing its assertions.
- [ ] Assert refusal context includes owner, name, qualification result, probe exit code when present, configured variable name only, both remedies, and no secret. Basis: D10. Verify: the deploy suite inspects `DeployHalt.context` and serialized error text.
- [ ] Add an ambient failure case with `token_configured: true` proving route kind and deliberate token non-use appear in context without fallback. Basis: D11. Verify: the deploy suite records one route resolution and one failed ambient mutation.
- [ ] Invert only the missing-transport prerequisite test and add the missing-trigger test to assert project-config and `wrangler.jsonc` byte stability. Basis: D12, D13. Verify: the deploy suite exits zero and `git --no-pager diff` shows no semantic edit to `expectReviewDeployFailureKeepsModeOn`.
- [ ] Add ambient success with no `github_token_env`, ambient success with a named-but-empty variable, failed-probe token selection, no-post-selection fallback, and dry-run no-network cases. Basis: D6, D7, D13. Verify: the deploy suite exits zero and ambient argv positively contain the selected remote name while containing no `x-access-token`.
- [ ] Obtain every token route used by redaction assertions from `resolveGithubTransportRoute`; route literals remain limited to ordering/propagation tests. Basis: D8, D13. Verify: the redaction test setup calls the resolver and still observes `<redacted>` instead of the marker.
- [ ] Preserve the exact-file staging, force-push absence, remote mismatch, divergence, build failure, widget failure, and review-on-after-post-mutation failure tests. Basis: D8, D12, D13. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` exits zero.

### Workstream 6 — Type-check, documentation, and quality evidence

- [ ] Append `repo-provision.ts`, `deploy-core.ts`, and `setup-core.ts` to `test:migrate-deploy-workers:typecheck`, preserving all roots present at execution time. Basis: D14. Verify: `bun run test:migrate-deploy-workers:typecheck` exits zero and the command text contains all three paths.
- [ ] Rewrite `githubTokenItem` so the token is described as REST authority and optional transport override, not proof of push authority; say dry-run does not prove the variable resolves. Basis: D9, D15. Verify: `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` exits zero and readiness text contains no broader push claim.
- [ ] Reconcile `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, and `.claude/docs/reference-index.md` to the D15 sentence while preserving each file's existing authority and machine-parsed halt text. Basis: D15. Verify: `bun run docs:audit-drift` exits zero and a targeted text inspection finds no claim that git-only deploy requires the token.
- [ ] Perform the advisory TypeScript quality self-check on changed/new functions: inventory symbols; measure cyclomatic complexity, nesting, function size, parameter count, and maintainability index when its required inputs are available; use an installed compatible cognitive analyzer or record `not measured`; report duplication, dead-code, clone, and information-free-comment results; apply Beck's simple-design rules and an Ousterhout red-flag scan; and record the no-timing-budget disclosure. Basis: D4, D5, D6, D14. Verify: the implementation completion evidence contains reproducible methods, values or `not measured` reasons, thresholds, Elegance findings, and smallest remedies without installing a dependency.
- [ ] Perform the advisory Agent Markdown quality self-check on changed docs: line counts and size-band classification, table-of-contents presence for edited references over roughly 100 lines, heading order, one-H1 preservation, machine-parsed identifier preservation, contradiction scan, and duplication rationale for the intentionally reconciled token sentence. Basis: D10, D15. Verify: the implementation completion evidence names every changed Markdown surface and records its line count, applicable size threshold, table-of-contents result, and remaining checks.

### Preservation and full verification

- [ ] Confirm no changes to `env-resolver.ts`, `github-rest.ts`, `deploy-accounts.schema.json`, or the `DeployAccount` registry shape. Basis: D1, D2. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts .claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` is empty.
- [ ] Run the full automated gate. Basis: D13, D14. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts && bun run test:migrate-deploy-workers:typecheck && bun run docs:audit-drift` exits zero.
- [ ] Review the final diff for overlap safety and scope. Basis: D1, D12, D14, D15. Verify: `git --no-pager diff --check` exits zero and `git --no-pager diff --name-only` contains only the planned code, tests, halt/schema, documentation, reference-index, and package surfaces.
- [ ] Record the operator-owned live smoke on an interactively authenticated machine with no `github_token_env`: run `review_deploy`, confirm ambient route selection, successful push/remote proof, and successful build trigger, then store the result in the issue evidence. Basis: D6, D13. Verify: the recorded evidence names the account configuration state and successful build trigger without containing secrets.

## Rollout Notes

- No registry or schema migration is required; existing accounts remain valid.
- The ambient route is preferred immediately when identity qualification and probe succeed. A configured token remains available only before route selection as an override.
- Dry-run remains offline beyond local git configuration inspection and does not prove token availability.
- The operator smoke is the only live credential evidence and runs after automated gates.
- If `render-behavior-unverified` lands first, rebase and preserve its `deploy-core.ts` behavior and type-check roots.

## Cleanup And Follow-up

- Remove all imports and call sites of `resolveGithubToken`; do not leave compatibility aliases.
- Do not leave duplicated transport context builders or a second URL normalizer.
- Do not create a follow-up issue for work already required by D1-D15.
- Record advisory threshold findings in implementation evidence; they remain advisory unless the operator explicitly promotes an `AQ-` item.

## Acceptance Criteria

- Tokenless `review_deploy` and review-off succeed through an identity-qualified configured remote with ambient credentials.
- GitHub REST repository lookup/create remains strict, and setup's manual `repo_id` path remains available only when the token field is absent.
- Ambient qualification checks every fetch/push URL and cannot select a remote whose effective push destination differs from `config.repo`.
- Case differences in the same GitHub owner/repository qualify; configured spelling remains in URLs and context.
- Route selection probes ambient before reading the optional token, creates one route per action, and never falls back after mutation begins.
- Dry-run performs no network git command and no secret read.
- Direct and environment token routes register secrets before constructing credential-bearing URLs; marker secrets are redacted from errors and captured output.
- Missing transport authority uses `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` with complete secret-free context; review-off retains `review_mode_active: true`.
- Review-deploy resolves route and trigger before any config write; missing prerequisites leave both target files byte-identical.
- Post-mutation failures still leave conservative review-on state and retain their existing error semantics.
- Changed TypeScript files are covered by the invoked type-check command; deploy/setup tests and docs drift audit pass.
- Documentation, setup doctor, runtime, optional schema/type shape, and reference index state the same authority split.
- Applicable advisory TypeScript and Agent Markdown quality checks are recorded honestly with measured values or `not measured` reasons.

## Done Means

All checklist items and acceptance criteria hold; automated gates pass; the fidelity audit is `faithful`; the operator smoke is recorded without secrets; the final diff preserves excluded surfaces and concurrent overlap behavior; and the issue is ready for `implement-issue` only after lifecycle reaches `I-ready`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map and the deploy/setup rows requiring post-change reconciliation
- `.claude/docs/llm-context.md` - lifecycle vocabulary for control-root issue artifacts and implementation roots
- `.claude/docs/framework-overview.md` - framework integration vocabulary and current issue-worktree contract
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - current token resolver, git runner, redaction boundary, transport helpers, and provisioning path
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - dependency seams, review-deploy mutation order, and review-off order
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - optional registry token type and repository identity shape
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - halt union and scalar context type
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - optional `github_token_env` registry contract
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - synchronized error-code schema surface
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - injected dependency style, ordering regression, transport/redaction tests, and halt parity guard
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - developer-facing token and deploy invariants
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - operator-facing optional token statement and machine-checked halt list
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` - doctor wording and field-absence manual provisioning branch
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` - doctor and manual `repo_id` regression coverage
- `.claude/skills/_shared/libraries/secret-env/index.ts` - `readSecret`, `registerSecret`, and `redact` behavior
- `.claude/docs/secret-env-operator-setup.md` - operator credential guidance requiring reconciliation
- `package.json` - current skill-family type-check command and verification scripts
- `issues/config.yaml` - grounding entry points and automatic rebuttal policy

## Doc/Code Tensions

- **Optional documentation and schema versus mandatory transport runtime (diverged).** `github_token_env` is optional in the schema/type and docs, while both current transport-only deploy call sites halt without it.
- **Ambient authority documented by operator reality but unreachable in code (diverged).** Current helpers always construct an authenticated URL and never pass a configured remote name to git.
- **Review-deploy validation order (diverged).** Current code writes project config and `wrangler.jsonc` before resolving transport authority and checking the production trigger.
- **Setup manual branch versus a uniform strict resolver (confirmed constraint).** `runProvisionHandoff` currently uses operator `repo_id` when the field is absent; implementation must preserve it through a field-presence branch.
- **Planning D12 parameter wording versus live helper responsibility (resolved refinement).** The planning decision names a trigger UUID parameter on `expectedReviewCommit`; live code shows the helper does not consume build triggers. This plan preserves D12's before-mutation property while keeping the trigger in `runReviewDeploy`.
- **Planning D8 registration premise versus D9 held-token path (resolved refinement).** `readSecret` registers environment values, but the direct token supplied to `provisionRepository` does not pass through it. Route construction explicitly registers both sources.
- **Type-check claim versus invoked roots (diverged).** The existing skill-family command does not include the three changed TypeScript files until D14 extends it.
- **Existing regression assertion versus intended ordering (diverged).** The missing-token test currently asserts the half-enabled review state that D12 removes; post-mutation review-on tests remain valid.
- **Reference-index row lifecycle (confirmed now, planned update).** The `repo-provision.ts` row accurately describes current combined provisioning/push ownership but will omit the authority split after implementation unless D15 updates it.
- **Index spot-check coverage:** complete for the deploy/setup rows used by this issue; unrelated index domains were not consulted because they cannot ground these surfaces.

## Addendum Log

- 2026-08-07: Implementation re-synthesis after fidelity-plan repair, slot B. Re-read planning D1-D15, both implementation positions and round-1 rebuttals, fidelity audit attempt 1, and the advisory quality standards. Confirmed the repair is integrated into the authoritative synthesis constraints and existing Workstream 6 items: Elegance uses the Beck/Ousterhout scan, information-free comments are prohibited, maintainability-index evidence is explicit, and edited Markdown records line-count/size-band/table-of-contents results. The execution architecture, decision interpretations, thirty-seven executable items, and verification commands are unchanged; no behavior or policy fork remains.
- 2026-08-07: Fidelity-plan repair, slot B. Repaired audit attempt 1's two advisory-constraint mismatches without changing D1-D15 or the execution architecture: added the Beck/Ousterhout Elegance scan, information-free-comment check, explicit maintainability-index method, and Agent Markdown line-count/size-band/table-of-contents evidence to the synthesis constraints and existing Workstream 6 quality items.
- 2026-08-07: Implementation synthesis, slot B. Automatic round-two classification: `not-required`; all residual differences were internal shape, test-observability, or risk refinements rather than behavior/policy forks. Synthesized D1-D15 into six ordered workstreams, adopted the deploy-core resolver seam, raw-runner discovery with redaction, direct-token registration, optional `requireGit` context, case-normalized comparison, centralized refusal context, D12 trigger-parameter refinement, and applicable advisory TypeScript/Agent Markdown constraints.
- 2026-08-07: Scaffolded during portable seed import. Superseded by this synthesized execution brief.
