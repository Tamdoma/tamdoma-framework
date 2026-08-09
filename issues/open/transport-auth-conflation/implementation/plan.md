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
- Preserve exact-file commit behavior, non-fast-forward refusal, Cloudflare credential behavior, GitHub REST behavior, and review rendering. Keep planning-excluded `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` byte-unchanged under D14.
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

- Registry/schema migration, Cloudflare auth behavior changes, GitHub REST behavior changes, force-push behavior, review wrapper/rendering changes, or a new shared transport library.
- Any edit to planning-excluded `env-resolver.ts`, `github-rest.ts`, or `cf-setup.ts`.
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
- A named `transport-auth-strict-root` bounded exception, an unchanged family type-check regression gate over its existing roots, and reconciled operator/developer documentation.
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

11. **Existing verification surfaces are sufficient but do not provide isolated strict coverage.** The deploy and setup suites contain the right fixtures, the halt synchronization test already spans three surfaces, and the existing skill-family type-check remains a zero-exit regression gate over its existing roots. The changed deploy/setup scripts are verified by their executable suites rather than described as strictly checked.

12. **D14 follows the roots present on live `main`.** This issue adds or removes no type-check root and keeps `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` byte-unchanged. Live `main` now roots `deploy-core.ts`, so the family command strictly checks that file and its imported `repo-provision.ts`; `setup-core.ts` remains suite-covered under the named `transport-auth-strict-root: bounded exception` rather than being added as a root by this issue.

13. **The D6 probe is deliberately a reachability probe, not proof of push authorization.** Planning D11 already records the read-only-ambient case and requires a clear `GITHUB_PUSH_FAILED` diagnostic without retrying the configured token. A public repository that answers `ls-remote` can therefore select ambient and later fail its push; this is the explicit no-post-selection-fallback trade-off, not a new implementation fork. Documentation and tests must not call `ls-remote` proof of write authority.

14. **Diagnostic sanitization and qualification must be total independently of registered secrets.** `redact` removes registered values but cannot know arbitrary userinfo already embedded in a configured remote URL. Discovery/probe diagnostics must strip URL userinfo before retention, and row parsing must disqualify a remote when its fetch/push evidence is malformed or incomplete rather than silently dropping that evidence.

## Judge Synthesis

The implementation should proceed in six bottom-up workstreams: pure identity helpers; authority and route resolution; transport consumers; setup/deploy call sites; tests and halt surfaces; then verification wiring, documentation, and quality evidence. This order isolates pure parsing from side effects, establishes route and redaction invariants before changing callers, and keeps deploy-core tests at the orchestration layer.

The synthesis adopts Slot A's resolver injection, raw-runner discovery, direct-token registration, optional `requireGit` context, review-off early-return placement, preservation-test boundaries, and positive ambient-route assertion. It adopts Slot B's D12 refinement, comparison-key case normalization, centralized refusal context, raw tolerant-path redaction, no-secret-reader-injection test strategy, and explicit no-post-selection-fallback wording.

No opaque/branded route type is added. Production token routes are created only by `resolveGithubTransportRoute`; orchestration tests may inject route literals, but every redaction assertion must obtain its token route through the resolver. No new module, dependency, schema field, or verification script is created. D14 leaves the existing strict command and all planning-excluded imports unchanged, with the named bounded exception recorded in execution evidence.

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
- **D5:** Parse `git remote -v` totally, require complete matching fetch and push evidence for a candidate, compare case-normalized GitHub owner/name keys, prefer `origin`, then lexical order, and preserve configured spelling outside comparison. Strip arbitrary URL userinfo before retaining discovery/probe diagnostics; registered-secret redaction still runs afterward.
- **D6:** Resolve once per action: qualify, run the planned ambient `ls-remote` reachability probe, else lazily read/use token, else halt. The probe is not represented as proof of push authorization; a later push failure remains terminal and mutation does not fall back, including for a public/read-only ambient route with a configured token.
- **D7:** Dry-run performs local `remote -v` only, no probe and no secret read. It refuses only when no remote qualifies and no token field is configured.
- **D8-D9:** Route-consuming helpers drop token/dry-run inputs; route construction registers both environment and held-token candidates; provisioning supplies its held API token as fallback.
- **D10:** The resolver owns base `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` context and accepts typed scalar context additions; review-off adds only `review_mode_active: true`. Retained discovery/probe text is sanitized for unregistered URL userinfo before normal registered-secret redaction.
- **D11:** `requireGit` accepts optional additional context; only push/verification pass route kind and configured-but-unused token diagnostics. Exact-file calls remain byte-unchanged.
- **D12:** Resolve route and bind trigger UUID before review-deploy writes. `expectedReviewCommit` receives only the route; the trigger remains in `runReviewDeploy`. Review-off resolves after the already-off return and before `persistReviewOffSource`.
- **D13:** Invert only prerequisite-failure tests to byte-stability. Preserve post-mutation review-on tests, add the route matrix and non-vacuous positive assertions, and use resolver-produced token routes for redaction tests.
- **D14:** Add or remove no type-check root under this issue, preserve live `main`'s existing `deploy-core.ts` root, and keep `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` byte-unchanged. Run the existing family type-check and report its actual coverage: `deploy-core.ts` and imported `repo-provision.ts` are strictly checked; `setup-core.ts` remains suite-covered under `transport-auth-strict-root: bounded exception`. Do not weaken or evade the compiler with `--noResolve`, shims, baselines, suppression, or declaration redirection.
- **D15:** Reconcile all named docs and doctor wording; state that dry-run validates route shape but does not prove the configured token currently resolves.

## Dependencies And Integration Order

- `render-behavior-unverified` overlaps `deploy-core.ts` and may independently alter `test:migrate-deploy-workers:typecheck`. Rebase on the live file state, preserve every root already present, and neither add nor remove a root on behalf of this issue.
- `runProvisionHandoff` is the only setup consumer of the API resolver and must retain its manual branch.
- `provisionRepository`, review deploy, and review-off all consume the same route semantics; only provisioning supplies an already-held fallback token.
- The operator-owned interactive smoke runs after automated verification and cannot be replaced by CI.

## Detailed Checklist

### Workstream 1 — Pure identity and remote qualification

- [x] Add a pure GitHub URL normalizer in `repo-provision.ts` for SSH, HTTPS, optional userinfo, and optional `.git`; return no identity for malformed or non-`github.com` input. Normalize owner/name only for comparison and retain configured spelling elsewhere. Basis: D5. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes table cases for SSH, HTTPS, userinfo, `.git`, mixed case, malformed input, and another host.
- [x] Add a total parser/qualifier for `git remote -v` rows. A remote qualifies only with complete fetch and push evidence and when every row for that name normalizes to the configured repository; malformed, missing-direction, non-GitHub, and mismatched rows disqualify the candidate. Select `origin`, else lexical order. Basis: D5. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes matching, mismatched owner, matching fetch/mismatched push, malformed row, missing-push row, multiple qualifying names, and no-remote cases.
- [x] Keep the pure helpers in `repo-provision.ts`; do not add a new module or dependency. Basis: D5, D14. Verify: `git --no-pager diff --name-only` contains no new transport module and `package.json` contains no new dependency.

### Workstream 2 — Authority and route resolution

- [x] Replace `resolveGithubToken` with `requireGithubApiToken(account): string`, retaining strict `MISSING_ENV` behavior for a configured but unresolved API token. Basis: D2. Verify: the deploy/setup suites pass and a targeted source search finds no import or call of `resolveGithubToken`.
- [x] Add `GithubTransportRoute` with `ambient`, `token`, and `dry-run` variants, absorbing the former helper-level `dry_run` flag. Basis: D4. Verify: the deploy suite exercises all three variants and targeted source inspection finds no route-consuming call site that also passes `github_token` or `dry_run`.
- [x] Add `resolveGithubTransportRoute` with one typed input object, optional held-token candidate, `git?: GitCommandRunner`, and typed scalar refusal-context additions. Basis: D4, D6, D10. Verify: the deploy suite passes resolver injection cases and targeted source inspection confirms deploy-core injects `typeof resolveGithubTransportRoute`.
- [x] Implement qualify → ambient reachability probe → ambient route; otherwise lazy environment token or held token → token route; otherwise `GITHUB_TRANSPORT_AUTH_UNAVAILABLE`. Do not claim the `ls-remote` result proves push authorization; the selected route remains final if mutation later fails. Basis: D6, D10, D11. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` proves ambient success, failed-probe token selection, refusal with both remedies, and public/read-only ambient push failure without token retry.
- [x] Use the raw injected runner for `remote -v` and the ambient probe; strip arbitrary URL userinfo and then redact registered secrets before retaining stdout/stderr diagnostics. Do not use `requireGit` for those two calls. Basis: D5, D6, D8, D10. Verify: the deploy suite passes non-zero discovery/probe cases without premature `GITHUB_PUSH_FAILED`, redacts a registered marker, and never retains an unregistered userinfo marker from `https://user:marker@github.com/...`.
- [x] Implement D7 dry-run: local qualification only, no `ls-remote`, no secret read, and refusal only when both a qualified remote and configured token field are absent. Basis: D7. Verify: a fake runner records only `remote -v`; named-token-field/no-remote and qualified-remote/no-token cases return `dry-run`.
- [x] Register every token candidate in the token-route branch before building the authenticated URL, including D9's held token. Basis: D8, D9. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` keeps the direct `unique-git-output-token` redaction assertions non-vacuous and green.

### Workstream 3 — Route-consuming transport and provisioning

- [x] Change `pushProductionBranch` and `verifyRemoteProductionCommit` to take `route: GithubTransportRoute`, return `false` for `dry-run`, and use `route.remote` otherwise. Basis: D4, D8. Verify: the deploy suite passes and targeted source inspection confirms both helper signatures and every caller use the route-only shape.
- [x] Keep the non-fast-forward branch and `REMOTE_COMMIT_MISMATCH` behavior unchanged apart from route/context plumbing. Basis: D8, D13. Verify: the existing divergence and remote-mismatch tests still halt with `GITHUB_PUSH_FAILED` and `REMOTE_COMMIT_MISMATCH` respectively.
- [x] Extend `requireGit` with an optional trailing scalar context merged into `{ exit_code }`; pass route diagnostics only from push and verification. Basis: D11. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` shows `commitExactFiles` and its five `requireGit` calls byte-unchanged.
- [x] Route `provisionRepository` through `resolveGithubTransportRoute` with its already-held API token and injected git runner. Basis: D9. Verify: the deploy suite proves an existing/created repository can use ambient transport and a no-qualified-remote case uses the held-token route.
- [x] Ensure one resolved route object is passed to both push and remote verification for each deploy action; never resolve twice or retry after selection. Basis: D4, D6, D11. Verify: deploy-core tests assert referential equality and one resolver invocation per action.

### Workstream 4 — Setup and deploy orchestration

- [x] Change `runProvisionHandoff` to branch on `account.github_token_env === undefined`; absent requires `provision.repo_id`, present calls `requireGithubApiToken` then `provisionRepository`. Basis: D2, D3. Verify: `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` passes the existing manual path plus a new named-but-empty `MISSING_ENV` case.
- [x] Add `resolveGithubTransportRoute?: typeof resolveGithubTransportRoute` to `ReviewDeployDependencies` and `GoLiveDependencies`, and supply it in successful review/review-off fixtures. Basis: D6, D12, D13. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` exits zero without consulting host git.
- [x] In `runReviewDeploy`, resolve the route and bind `productionTriggerUuid` before `writeYamlAtomic` or `writeFile`; pass only the route into `expectedReviewCommit`. Basis: D12. Verify: missing transport authority and missing trigger tests compare pre/post bytes for project config and `wrangler.jsonc` and find no change.
- [x] Refactor `expectedReviewCommit` to receive the settled route, not account credentials or trigger UUID, then pass the same route to push and verification. Basis: D4, D12. Verify: the deploy suite passes and targeted source inspection confirms `expectedReviewCommit` contains no token resolution or trigger parameter.
- [x] In `turnReviewModeOff`, keep the review-already-off return first, resolve the route with `{ review_mode_active: true }` next, then call `staticReviewOffConfig` and `persistReviewOffSource`. Basis: D10, D12. Verify: the deploy suite proves already-off go-live invokes no resolver and refusal leaves `wrangler.jsonc` byte-unchanged with `review_mode_active: true` in context.
- [x] Update `persistReviewOffSource` to accept the route and pass it unchanged to push and verification. Basis: D4, D8, D12. Verify: the review-off deploy tests exit zero and targeted source inspection confirms the same route reaches push and verification.

### Workstream 5 — Halt, regression, and security tests

- [x] Add `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` to `HALT_CODES`, `deploy-error.schema.json`, and `kit/quickref.md` in the same workstream. Basis: D10. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes `deploy error schema halt enum matches runtime halt codes` without changing its assertions.
- [x] Assert refusal context includes owner, name, qualification result, probe exit code when present, configured variable name only, both remedies, and no secret. Basis: D10. Verify: the deploy suite inspects `DeployHalt.context` and serialized error text.
- [x] Add an ambient failure case with `token_configured: true` proving route kind and deliberate token non-use appear in context without fallback. Basis: D11. Verify: the deploy suite records one route resolution and one failed ambient mutation.
- [x] Invert only the missing-transport prerequisite test and add the missing-trigger test to assert project-config and `wrangler.jsonc` byte stability. Basis: D12, D13. Verify: the deploy suite exits zero and `git --no-pager diff` shows no semantic edit to `expectReviewDeployFailureKeepsModeOn`.
- [x] Add ambient success with no `github_token_env`, ambient success with a named-but-empty variable, failed-probe token selection, no-post-selection fallback, and dry-run no-network cases. Basis: D6, D7, D13. Verify: the deploy suite exits zero and ambient argv positively contain the selected remote name while containing no `x-access-token`.
- [x] Obtain every token route used by redaction assertions from `resolveGithubTransportRoute`; route literals remain limited to ordering/propagation tests. Basis: D8, D13. Verify: the redaction test setup calls the resolver and still observes `<redacted>` instead of the marker.
- [x] Preserve the exact-file staging, force-push absence, remote mismatch, divergence, build failure, widget failure, and review-on-after-post-mutation failure tests. Basis: D8, D12, D13. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` exits zero.

### Workstream 6 — Type-check, documentation, and quality evidence

- [x] Apply the named `transport-auth-strict-root` bounded exception without changing roots: preserve live `main`'s `deploy-core.ts` root, record strict coverage for it and imported `repo-provision.ts`, and record suite-only coverage for `setup-core.ts`. Basis: D14. Verify: this issue's `package.json` diff is empty, the implementation evidence contains the exact exception name and current rationale, and `bun run test:migrate-deploy-workers:typecheck` exits zero.
- [x] Rewrite `githubTokenItem` so the token is described as REST authority and optional transport override, not proof of push authority; say dry-run does not prove the variable resolves. Basis: D9, D15. Verify: `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` exits zero and readiness text contains no broader push claim.
- [x] Reconcile `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `kit/quickref.md`, `.claude/docs/secret-env-operator-setup.md`, and `.claude/docs/reference-index.md` to the D15 sentence while preserving each file's existing authority and machine-parsed halt text. Basis: D15. Verify: `bun run docs:audit-drift` exits zero and a targeted text inspection finds no claim that git-only deploy requires the token.
- [x] Perform the advisory TypeScript quality self-check on changed/new functions: inventory symbols; measure cyclomatic complexity, nesting, function size, parameter count, and maintainability index when its required inputs are available; use an installed compatible cognitive analyzer or record `not measured`; report duplication, dead-code, clone, and information-free-comment results; apply Beck's simple-design rules and an Ousterhout red-flag scan; and record the no-timing-budget disclosure. Basis: D4, D5, D6, D14. Verify: the implementation completion evidence contains reproducible methods, values or `not measured` reasons, thresholds, Elegance findings, and smallest remedies without installing a dependency.
- [x] Perform the advisory Agent Markdown quality self-check on changed docs: line counts and size-band classification, table-of-contents presence for edited references over roughly 100 lines, heading order, one-H1 preservation, machine-parsed identifier preservation, contradiction scan, and duplication rationale for the intentionally reconciled token sentence. Basis: D10, D15. Verify: the implementation completion evidence names every changed Markdown surface and records its line count, applicable size threshold, table-of-contents result, and remaining checks.

### Preservation and full verification

- [x] Confirm `env-resolver.ts`, `github-rest.ts`, `cf-setup.ts`, `deploy-accounts.schema.json`, and the `DeployAccount` registry shape are byte-unchanged. Basis: D1, D2, D14. Verify: `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts .claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts .claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts .claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` is empty.
- [x] Run the full automated gate. Basis: D13, D14. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts && bun run test:migrate-deploy-workers:typecheck && bun run docs:audit-drift` exits zero.
- [x] Review the final diff for overlap safety and scope. Basis: D1, D12, D14, D15. Verify: `git --no-pager diff --check` exits zero and `git --no-pager diff --name-only` contains only the planned code, tests, halt/schema, documentation, reference-index, and package surfaces.
- [ ] Record the operator-owned live smoke on an interactively authenticated machine with no `github_token_env`: run `review_deploy`, confirm ambient route selection, successful push/remote proof, and successful build trigger, then store the result in the issue evidence. Basis: D6, D13. Verify: the recorded evidence names the account configuration state and successful build trigger without containing secrets.

## Rollout Notes

- No registry or schema migration is required; existing accounts remain valid.
- The ambient route is preferred immediately when identity qualification and probe succeed. A configured token remains available only before route selection as an override.
- The ambient probe establishes repository reachability, not write authorization. Push is the definitive authorization attempt, and a selected ambient route never retries through the token after failure.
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
- The ambient `ls-remote` result is described and tested as reachability rather than proof of push authorization; a public/read-only ambient route that later fails push reports the selected-route diagnostics and does not retry the token.
- Dry-run performs no network git command and no secret read.
- Direct and environment token routes register secrets before constructing credential-bearing URLs; marker secrets are redacted from errors and captured output.
- Missing transport authority uses `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` with complete secret-free context; review-off retains `review_mode_active: true`.
- Discovery and probe diagnostics strip arbitrary URL userinfo before registered-secret redaction, and remote qualification rejects malformed or incomplete fetch/push evidence.
- Review-deploy resolves route and trigger before any config write; missing prerequisites leave both target files byte-identical.
- Post-mutation failures still leave conservative review-on state and retain their existing error semantics.
- Deploy/setup suites cover the changed TypeScript behavior, the existing family type-check strictly covers rooted `deploy-core.ts` and imported `repo-provision.ts`, and execution evidence records `transport-auth-strict-root: bounded exception` for unrooted `setup-core.ts` without changing package roots.
- Documentation, setup doctor, runtime, optional schema/type shape, and reference index state the same authority split.
- Applicable advisory TypeScript and Agent Markdown quality checks are recorded honestly with measured values or `not measured` reasons.

## Done Means

All checklist items and acceptance criteria hold; automated gates pass; the fidelity audit is `faithful`; the operator smoke is recorded without secrets; the final diff preserves planning-excluded surfaces and concurrent overlap behavior; the bounded strict-coverage exception is recorded honestly; and the issue is ready for `implement-issue` only after lifecycle reaches `I-ready`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map and the deploy/setup rows requiring post-change reconciliation
- `.claude/docs/llm-context.md` - lifecycle vocabulary for control-root issue artifacts and implementation roots
- `.claude/docs/framework-overview.md` - framework integration vocabulary and current issue-worktree contract
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - current token resolver, git runner, redaction boundary, transport helpers, and provisioning path
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - dependency seams, review-deploy mutation order, and review-off order
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - optional registry token type and repository identity shape
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - halt union and scalar context type
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - planning-excluded imported surface that D14 keeps byte-unchanged
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` - planning-excluded imported surface that D14 keeps byte-unchanged
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` - optional `github_token_env` registry contract
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - synchronized error-code schema surface
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - injected dependency style, ordering regression, transport/redaction tests, and halt parity guard
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - developer-facing token and deploy invariants
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` - operator-facing optional token statement and machine-checked halt list
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` - doctor wording and field-absence manual provisioning branch
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` - planning-excluded imported surface that D14 keeps byte-unchanged
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` - doctor and manual `repo_id` regression coverage
- `.claude/skills/_shared/libraries/secret-env/index.ts` - `readSecret`, `registerSecret`, and `redact` behavior
- `.claude/docs/secret-env-operator-setup.md` - operator credential guidance requiring reconciliation
- `package.json` - current skill-family type-check command and verification scripts
- `issues/config.yaml` - grounding entry points and automatic rebuttal policy

## Doc/Code Tensions

- **Optional documentation/schema and transport runtime (confirmed after implementation).** `github_token_env` remains optional in the schema/type; git-only deploy actions now prefer an identity-qualified ambient remote and consult the configured token only before route selection when the ambient probe fails.
- **Ambient authority (confirmed after implementation).** The route resolver passes the qualified configured remote name to git after a successful reachability probe and keeps the selected route final through push and verification.
- **Review-deploy validation order (confirmed after implementation).** Route resolution and production-trigger binding now complete before project config or `wrangler.jsonc` is written.
- **Setup manual branch versus a uniform strict resolver (confirmed constraint).** `runProvisionHandoff` currently uses operator `repo_id` when the field is absent; implementation must preserve it through a field-presence branch.
- **Planning D12 parameter wording versus live helper responsibility (resolved refinement).** The planning decision names a trigger UUID parameter on `expectedReviewCommit`; live code shows the helper does not consume build triggers. This plan preserves D12's before-mutation property while keeping the trigger in `runReviewDeploy`.
- **Planning D8 registration premise versus D9 held-token path (resolved refinement).** `readSecret` registers environment values, but the direct token supplied to `provisionRepository` does not pass through it. Route construction explicitly registers both sources.
- **Type-check coverage after live-main rebase (resolved during C-fix).** Live `main` already roots `deploy-core.ts`; the family command therefore strictly checks the rebased `deploy-core.ts` and imported `repo-provision.ts`. It initially exposed one `RepoProvisionPolicy` narrowing diagnostic in `repo-provision.ts`, which was repaired without changing behavior, and now exits zero. This issue changes no package root; `setup-core.ts` remains suite-covered under `transport-auth-strict-root: bounded exception`, while `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` remain byte-unchanged.
- **Ambient probe versus write authority (resolved clarification).** `git ls-remote` proves reachability, not push authority. Planning D11 explicitly accepts the read-only-ambient case, selected-route failure diagnostics, and no token retry, so the implementation retains the D6 probe and stops describing it as write proof rather than silently changing the planned route policy.
- **Bun test path syntax (resolved).** Under the pinned Bun 1.3.4 runtime, test file paths require a leading `./`; every executable deploy/setup test command in this plan now uses that form.
- **Existing regression assertion versus intended ordering (resolved after implementation).** The prerequisite tests now compare project config and `wrangler.jsonc` bytes, while post-mutation review-on tests retain their conservative-state assertions.
- **Reference-index row lifecycle (confirmed after implementation).** The `repo-provision.ts` row now describes strict REST authority and identity-qualified ambient-first git transport with the optional token override.
- **Index spot-check coverage:** complete for the deploy/setup rows used by this issue; unrelated index domains were not consulted because they cannot ground these surfaces.
- **Issue-artifact home vocabulary (diverged, QA).** `.claude/docs/llm-context.md` calls the implementation root a home for editable `plan.md` artifacts while also calling its `issues/open/**` copy inert; `.claude/docs/framework-overview.md`, the active issue workflow, and the operator-supplied path agree that the control-root `issues/open/**` plan is authoritative. This QA updated only the control-root plan.

## Review Addendum

### Review - QA

- Last review date: 2026-08-07
- Checked by: independent QA reviewer agent
- Issue state: `I-ready`
- QA verdict: ready for independent check; no blocking findings remain
- Summary: Runtime/source inspection confirms the planned authority split, total qualifier, sanitization order, route settlement/reuse, strict REST/manual setup branch, synchronized halt/docs surfaces, and preservation boundaries. The repaired deploy regressions now cover accepted no-`.git` URL forms, both-destination refusal, lexical non-`origin` selection, the confirmed review-already-off zero-resolver path, and configured-but-unresolved token refusal without marker disclosure. The full automated gate passes; only the operator-owned live credential smoke remains pending.

#### Fix Checklist

- [x] Re-synthesize D14 after the planning amendment: keep excluded imports byte-unchanged, retain the existing family type-check roots, and require `transport-auth-strict-root: bounded exception` instead of a false isolated strict-coverage claim. Basis: D14. Verify: the current `## Decision`, Workstream 6, preservation checklist, acceptance criteria, and `## Doc/Code Tensions` all state the same bounded boundary.
- [x] Adjudicate the ambient-probe finding against planning D6/D11: retain `ls-remote` as reachability evidence, state that it does not prove push authorization, and retain terminal selected-route failure with no token retry. Basis: D6, D11. Verify: the current decision interpretation, route checklist, and acceptance criteria all require reachability-only wording and a public/read-only no-retry case.
- [x] Sanitize unregistered URL userinfo before retaining remote discovery or probe diagnostics. Basis: D5, D10. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes a marker case proving userinfo is absent from retained diagnostics.
- [x] Make remote qualification total over malformed and incomplete rows, including proof of the push destination. Basis: D5. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes malformed-row and missing-push-row refusal cases.
- [x] Add and update all planned deploy/setup route, ordering, byte-stability, redaction, no-fallback, and field-presence tests; isolate git in setup fixtures. Basis: D3, D6, D7, D8, D9, D10, D11, D12, D13. Verify: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` exits zero.
  - [x] Existing and added deploy/setup tests pass: deploy 97/97 and setup 20/20; setup git fixtures are isolated.
  - [x] Add URL normalization coverage for accepted GitHub HTTPS, SCP-style SSH, and `ssh://` URLs without the optional `.git` suffix.
  - [x] Add total-qualification coverage for a remote whose fetch and push rows both target the wrong owner/repository, plus the no-`origin` lexical winner among multiple qualifying remotes.
  - [x] Replace the dry-run-only zero-resolution assertion with a confirmed, non-dry, review-already-off `go_live` case proving `turnReviewModeOff` invokes no route resolver.
  - [x] Add refusal-context coverage with a configured-but-unresolved token variable, asserting the variable name is retained and no secret value is present.
- [x] Keep `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` byte-unchanged; run the deploy/setup suites and existing family type-check, then record the bounded exception and failed-root rationale in implementation evidence. Basis: D1, D2, D14. Verify: the preservation diff command is empty, `bun run test:migrate-deploy-workers:typecheck` exits zero over its existing roots, and the evidence contains `transport-auth-strict-root: bounded exception`.
- [x] Correct every deploy/setup Bun test path in the implementation contract to use `./.claude/...`; rerunning and making both suites pass remains part of the open test repair item above. Basis: D13, D14. Verify: every executable deploy/setup test command in this plan starts with `bun test ./.claude/`.
- [x] Complete and record the implementation Quality Self-Check after the amended implementation is finished. Basis: D4, D5, D6, D10, D14, D15. Verify: implementation evidence contains the reproducible TypeScript and Agent Markdown measurements, `not measured` reasons, Elegance findings, threshold comparisons, and smallest remedies required by Workstream 6.

#### Evidence

- Changed-file inventory matches the operator-supplied eleven paths exactly; no new file, dependency, package-script change, or unplanned implementation surface appears in the worktree diff.
- Reproduced gates after the regression repairs: deploy suite 97 passed/0 failed; setup suite 20 passed/0 failed; existing family type-check exit 0 over unchanged roots; `docs:audit-drift` exit 0; `git diff --check` exit 0; preservation diff empty. `commitExactFiles` is byte-equal to `HEAD` and still contains five unchanged `requireGit` calls.
- Source/behavior inspection confirms ambient-first lazy-token selection, no post-selection fallback, arbitrary URL-userinfo stripping before registered-secret redaction on tolerant diagnostics, complete per-remote fetch/push qualification, strict GitHub REST token resolution, field-absence manual `repo_id`, review route/trigger settlement before writes, review-off route settlement before source mutation, and referential route reuse through push and verification.
- QA AST reproduction after the test repairs covered 74 changed-hunk-intersecting function-like nodes, 28 in production. Production maxima remain cyclomatic 9 (`resolveGithubTransportRoute`: base 1 + qualification ternary + dry-run `if` + nested `if` + `||` + probe ternary + ambient `if` + `&&` + final token-null `if`) and lexical control-flow nesting 2, under thresholds 10 and 4. `requireGit` has 4 parameters; D11 justifies the exception by preserving the exact-file calls.
- Function-size reproduction after the test file reached 3,056 lines found `runReviewDeploy` still has an 81-line full AST node span but a standards-defined 78-line function body (70 before this issue), not 81; the expanded route-matrix callback body is 110 lines. Every other changed production function and test callback is at most 45 lines. Both exceedances remain advisory.
- Markdown line counts reproduced: `reference-index.md` 729 with Contents, `secret-env-operator-setup.md` 193 without Contents, deploy `SKILL.md` 249, and `quickref.md` 83; one-H1 and heading-order scans pass. Cognitive complexity, maintainability index, and numeric clone density remain honestly not measured because no compatible Sonar analyzer, Halstead-volume analyzer, or `jscpd` executable is installed; the manual bases and smallest optional analyzers are recorded below.
- `bun run hooks:verify` reproduces exit 2 only in unchanged `issues/.scripts` lifecycle surfaces: `replaceAll` target, two `import.meta` module diagnostics, and `js-yaml` `maxAliases` typing. These files are outside the issue diff and remain out of scope.
- The four prior regression gaps are closed with direct assertions, and no new regression or scope expansion was found. The operator-owned live credential smoke remains the only unchecked plan item.

### Quality Self-Check

Assessed inventory and bands: TypeScript — `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`, and `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`; Agent Markdown — `.claude/docs/reference-index.md`, `.claude/docs/secret-env-operator-setup.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`, and `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`; schema JSON — `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`, for which no Tier-2 band applies. No new file, dependency, generated clone, or package-script relationship was added. Direct relationships created by the diff are the shared `GithubTransportRoute` resolver/consumer path, setup's `provisionGit` test seam into the existing deploy-owned repository primitive, and the synchronized runtime/schema/quickref halt value.

Measurement method: a Node/TypeScript 5.9.3 AST pass mapped `git diff --unified=0 main` line spans to changed function-like nodes and counted physical body-delimiter lines, declared parameters, McCabe decision points under this standard, and lexical control-flow depth; `grep -R -n` checked every new export, internal repair helper, and halt value; `wc -l` plus heading scans measured edited Markdown; `git diff --check`, the preservation diff, both executable suites, live `main`'s family type-check, and `docs:audit-drift` supplied behavior and structure evidence after the rebase. Installed optional-analyzer inspection found no `eslint`, `eslint-plugin-sonarjs`, `jscpd`, `knip`, or `ts-prune` executable, so no dependency was installed.

- AQ-SIGNATURE-01 — medium — Signature width — `requireGit` has 4 declared parameters versus the advisory maximum of 3. D11 explicitly requires the optional trailing scalar context so the five exact-file call sites remain byte-unchanged while transport calls add diagnostics; converting it to an input object would conflict with that preservation contract, so the measured exception is justified and unchanged.
- AQ-FUNCTION-SIZE-01 — low — Function size — the post-rebase AST pass measures `runReviewDeploy` at 81 physical body-delimiter lines versus 50, the expanded transport-route matrix callback at 169, and the strict-failure callback at 72; every other changed production function is at most 45 lines. The smallest optional remedy is to extract named precondition settlement and split the route matrix by behavior, but the measured advisory is not operator-promoted and no unrelated refactor was made.
- AQ-COMPLEXITY-01 — low — Complexity and nesting — the refreshed diff-bounded AST pass measured 85 changed-hunk-intersecting function-like nodes (29 production); production maxima are cyclomatic 9 in `resolveGithubTransportRoute` versus 10 and lexical control-flow depth 2 versus 4. The cyclomatic count is base 1 plus two control-flow ternaries, three `if` statements, one nested dry-run `if`, one `||`, and one `&&`; no remedy is indicated.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no compatible Sonar cognitive-complexity analyzer is installed; cyclomatic complexity is not used as a proxy. The smallest optional analyzer is `eslint` with `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured because Halstead Volume was not computed; line count is not used as a proxy. The smallest optional analyzer is one that reports Halstead Volume per TypeScript function so the Visual Studio rebased formula can be applied.
- AQ-DRY-01 — low — Duplication — compatible token/line clone density was not measured because `jscpd` is absent; manual diff and symbol inspection found no clone family meeting both 100 tokens and 10 lines, no re-inlined single-source constant, and no information-free added comment. The repeated REST/ambient/token sentence across four Markdown authorities is intentional D15 reconciliation rather than a code clone; `jscpd` is the smallest optional analyzer for numeric density.
- AQ-DEAD-CODE-01 — low — Dead code — reference search found consumers for `GithubTransportRoute`, `resolveGithubTransportRoute`, `requireGithubApiToken`, the URL/qualification helpers, all route variants, `SetupDependencies.provisionGit`, and `GITHUB_TRANSPORT_AUTH_UNAVAILABLE`; no unused export, dependency, file, or dead route variant was introduced. No remedy is needed.
- AQ-ELEGANCE-01 — low — Elegance — Beck/Ousterhout scan found one route union, one resolver, one URL normalizer, one qualifier, and one diagnostic sanitizer; tests pass, names reveal authority, no parallel transport path or information-free comment was added, and no deep-module, temporal-decomposition, pass-through, or duplicated-policy red flag remains. No remedy is needed.
- AQ-EXECUTION-01 — low — Execution speed — the post-rebase four-command plan gate completed in 3.040 seconds, but the issue declares no timing budget. Qualitative inspection found one bounded remote-row grouping pass and exactly one discovery/probe sequence per action, with no unbounded nested loop or repeated route I/O. The smallest optional remedy is a declared resolver micro-benchmark only if a future latency budget is introduced.
- AQ-MARKDOWN-01 — low — Agent Markdown — current line counts are `reference-index.md` 736 with a Contents section, `secret-env-operator-setup.md` 193 without a Contents section, deploy `SKILL.md` 250 (under the 500-line skill-body band), and `quickref.md` 83. All retain one H1, valid heading order, paths/identifiers, and machine-parsed halt text; the 193-line operator reference exceeds the roughly-100-line contents threshold, and the smallest optional remedy is a short contents list. The D15 authority sentence is intentionally repeated at each file's existing authority level and no contradiction was found.

Tier-2 Python, CSS, HTML/accessibility, and web-performance dimensions are not applicable to this diff because no surface in those bands changed. `transport-auth-strict-root: bounded exception`: this issue changed no package root; live `main`'s existing `deploy-core.ts` root strictly checks the rebased `deploy-core.ts` and imported `repo-provision.ts`, while `setup-core.ts` remains suite-covered. `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` remain byte-unchanged.

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (Claude Code session)
- Addendum authored by: A
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The transport/authority contract itself is implemented correctly and the four-command gate passes inside the worktree. It was verified against a base that is 48 commits behind `main`, and `main` has since rewritten both central surfaces and added `deploy-core.ts` as a strict type-check root, so the recorded evidence does not describe the state this branch would merge into.

#### Fix Checklist

- [x] Rebase the worktree branch on live `main` and re-establish the gate there. Basis: `## Dependencies And Integration Order` ("Rebase on the live file state, preserve every root already present, and neither add nor remove a root on behalf of this issue"). Currently `git merge-tree --write-tree --messages main worktree-transport-auth-conflation` reports `CONFLICT (content)` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `main` moved those files by +253 and +598 lines since merge-base `62c56e60`.
  - [x] Resolve `deploy-core.ts` so the D12 ordering property survives: route resolution and `productionTriggerUuid` binding stay before `writeYamlAtomic`/`writeFile`, and `turnReviewModeOff` keeps already-off return → resolve → `staticReviewOffConfig` → `persistReviewOffSource`.
  - [x] Confirm the merged `deploy-core.ts` no longer imports `resolveGithubToken`; `main`'s current copy still does (`git show main:.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts | grep resolveGithubToken`). Basis: `## Cleanup And Follow-up`.
  - [x] Re-run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts && bun run test:migrate-deploy-workers:typecheck && bun run docs:audit-drift` after the rebase and record the post-rebase results.
- [x] Establish strict type-check evidence for the changed `deploy-core.ts`, which is a type-check root on live `main`. Basis: D14 and `## Dependencies And Integration Order`. `main`'s `package.json` now ends `test:migrate-deploy-workers:typecheck` with `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, so after merge this issue's edits to that file are strictly checked; the gate run recorded in `#### Evidence` used a base where that root did not exist and therefore proves nothing about the changed file.
  - [x] After the rebase, run the family type-check and confirm zero diagnostics attributable to `deploy-core.ts` (`main` HEAD is already clean for it: rooting `repo-provision.ts`, `deploy-core.ts`, and `setup-core.ts` on `main` yields diagnostics only in `setup-core.ts` and planning-excluded `cf-setup.ts`).
  - [x] Correct the `transport-auth-strict-root: bounded exception` record so it states the post-rebase reality. Its current rationale — that rooting the three scripts "reaches planning-excluded files" that "emit reproducible strict diagnostics" — is no longer true on live `main` for `env-resolver.ts` and `github-rest.ts`, both of which are now strict-clean there. Do not add or remove roots on behalf of this issue.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIGNATURE-01 — medium — Signature width — `requireGit` in `repo-provision.ts` declares 4 parameters (`git`, `args`, `cwd`, `context`) versus the advisory maximum of 3 (ESLint `max-params`/Clean Code). D11 requires the optional trailing scalar context precisely so the five `commitExactFiles` call sites stay byte-unchanged, and the preservation diff confirms they are; the exception is justified. Smallest remedy if ever promoted: an input object, which would break the preservation contract.
- AQ-FUNCTION-SIZE-01 — low — Function size — `runReviewDeploy` in `deploy-core.ts` measures 78 physical body lines (declaration line 941, closing delimiter line 1021; 81-line node span, 78-line body under the standard's delimiter rule) versus the advisory 50 (ESLint `max-lines-per-function`); the transport-route matrix test callback in `deploy-core.test.ts` measures 110. Reproduced independently and matches the implementer's recorded figures. Smallest remedy: extract a named precondition-settlement unit and split the route matrix by behavior.
- AQ-COMPLEXITY-01 — low — Complexity and nesting — `resolveGithubTransportRoute` measures cyclomatic 9 versus 10 (McCabe/NIST): base 1, plus the `qualifiedRemote` ternary, the `dry_run` `if`, the nested dry-run `if`, its `||`, the probe ternary, the ambient `if`, its `&&`, and the `token === null` `if`. `normalizeGithubRepositoryUrl` measures 6, `qualifyGithubRemote` 2. Maximum lexical control-flow nesting is 2 versus 4. No remedy indicated.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured: no Sonar-compatible cognitive-complexity analyzer is installed (`node_modules/.bin` contains no `eslint`, `eslint-plugin-sonarjs`, `jscpd`, `knip`, or `ts-prune`), and cyclomatic complexity is not substituted. Smallest optional analyzer: `eslint` with `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured: Halstead Volume was not computed, and a line-count proxy is not MI. Smallest optional analyzer: one reporting per-function Halstead Volume so the Visual Studio rebased formula can be applied.
- AQ-DRY-01 — low — Duplication — numeric changed-line clone density not measured because `jscpd` is absent. Manual inspection of the 11-file diff found no clone family meeting both 100 tokens and 10 lines, no re-inlined single-source constant, and no information-free added comment. The D15 authority sentence repeated across four Markdown surfaces is intentional reconciliation at each file's own authority level, not a code clone. Smallest optional analyzer: `jscpd`.
- AQ-DEAD-CODE-01 — low — Dead code — every new export has a consumer: `GithubTransportRoute`, `resolveGithubTransportRoute`, `requireGithubApiToken`, `normalizeGithubRepositoryUrl`, `qualifyGithubRemote`, `GithubRepositoryIdentity`, all three route variants, and `GITHUB_TRANSPORT_AUTH_UNAVAILABLE` (runtime, schema, and quickref, guarded by the halt-parity test). `SetupDependencies.provisionGit` has no production caller and exists solely as a test seam; it matches the established deploy-core injected-dependency pattern and is required by the plan's "isolate git in setup fixtures" item, so it is not flagged as an unused export. No remedy needed.
- AQ-ELEGANCE-01 — low — Elegance — Beck simple-design and Ousterhout red-flag scan: one route union, one resolver, one URL normalizer, one qualifier, one diagnostic sanitizer; tests pass, names reveal authority, no parallel transport path, no pass-through or temporal-decomposition red flag. No remedy needed.
- AQ-EXECUTION-01 — low — Execution speed — no declared timing budget for this issue, so no performance verdict is asserted. Qualitative hot-loop scan found one bounded remote-row grouping pass over `git remote -v` output and exactly one discovery-plus-probe sequence per action, with no unbounded nested loop or repeated route I/O. The four-command gate completed in roughly 2.7 s in the worktree.
- AQ-MARKDOWN-01 — low — Agent Markdown — reproduced line counts: `reference-index.md` 729 (has Contents), `secret-env-operator-setup.md` 193 (no Contents), deploy `SKILL.md` 249 (under the 500-line skill-body band), `kit/quickref.md` 83. All keep one H1, valid heading order, and byte-preserved halt identifiers and paths. The 193-line operator reference exceeds the roughly-100-line contents threshold; smallest remedy is a short contents list.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: OpenAI Codex (Pi reviewer session)
- Addendum authored by: B
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Old-base tests pass but the branch is not integration-ready; independent review also found strict diagnostic redaction and D9 held-token precedence defects plus exact regression/smoke gaps.

#### Fix Checklist

- [x] **HIGH — Rebase and integrate against live `main`.** Rebase the active branch and resolve the content conflicts in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` while preserving D12 ordering, removing stale `resolveGithubToken` from the integrated result, preserving live `main`'s `deploy-core.ts` strict root, rerunning the deploy/setup/typecheck/docs/diff checks, and correcting the post-rebase `transport-auth-strict-root: bounded exception` evidence. Base `62c56e6`, branch HEAD `4f145d91`; live `main` is 48 commits ahead and `git merge-tree` reports both content conflicts. Basis: `## Dependencies And Integration Order`, D12, D14, `## Cleanup And Follow-up`. Smallest verification: confirm the resolved ordering and absent legacy symbol, confirm the package type-check root remains, then run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts && bun run test:migrate-deploy-workers:typecheck && bun run docs:audit-drift`, the preservation diff, `git --no-pager diff --check`, and the planned name-only scope check on the rebased branch. This independently confirms Review A; its checklist remains authoritative and unchanged.
- [x] **HIGH — Fix strict transport-failure sanitization in `repo-provision.ts::requireGit`.** The strict path currently applies only `redact`; qualifying ambient remotes can contain arbitrary HTTPS/SSH userinfo that git echoes, and token URLs use `encodeURIComponent`, so a registered raw token such as `sek/ret` can survive as `sek%2Fret`. Use one sanitizer for every retained git stdout/stderr path, stripping HTTPS/`ssh://` URL authority userinfo and GitHub SCP-style userinfo; apply the sanitizer before registered-secret redaction, register `encodeURIComponent(token)` alongside the raw token before constructing the authenticated URL, and ensure encoded token representations cannot survive. Basis: D5, D8, D10, D11 and the diagnostic-redaction acceptance criteria. Smallest verification: obtain ambient and token routes through `resolveGithubTransportRoute`, force strict push/verification failures, and assert ambient-userinfo plus reserved-character raw/encoded token markers appear nowhere in `DeployHalt.context` or serialized errors.
- [x] **HIGH — Fix D9 held-token precedence and no-second-read behavior.** `runProvisionHandoff` already calls `requireGithubApiToken`, and `provisionRepository` passes both the held token and environment name, but `transportToken` reads the environment first. This is a direct D9 authority-settlement violation: mutable environment state can replace the token already used for REST after async lookup/create. Prefer the supplied held token and read the environment only when no held candidate exists. Basis: D6, D8, D9 and Workstream 3's provisioning route contract. Smallest verification: add a differing held-token/environment-marker test that still proves the ambient probe runs first, the held value is selected after probe failure, and the environment value is not read or embedded.
- [x] **MEDIUM — Make the D3 strict REST regression truly named-but-empty and host-independent.** The setup test currently deletes `GITHUB_REPO_TOKEN`, which covers a missing variable rather than `""`; explicitly set it empty and assert `MISSING_ENV` with no provisioning or git. Explicitly normalize every test-only environment variable used by resolver-refusal and dry-run cases so host state cannot select a route. Basis: D3, D7, D13 and Workstreams 4-5. Smallest verification: run the focused setup/deploy cases with conflicting host values pre-seeded and confirm the same halt/no-git results.
- [x] **MEDIUM — Close the Workstream 2/Workstream 5 route-matrix gaps.** Add non-zero `git remote -v` discovery that falls through to held/environment token selection rather than `GITHUB_PUSH_FAILED`; derive the no-post-selection-fallback ambient route from a successful resolver probe instead of a hand-built literal; and cover registered-marker redaction in tolerant discovery/probe diagnostics. Keep direct dry-run push/verify assertions if needed to prove those consumers invoke no git. Basis: D6, D7, D8, D10, D11, D13 and the Workstream 2/5 verification clauses. Smallest verification: run the focused route matrix and assert exact argv/order, selected route kind, terminal no-fallback error code, marker absence, and zero dry-run consumer git calls.
- [ ] **MEDIUM — Record the operator-owned live smoke after automated repairs and rebase.** Use no `github_token_env`, an interactively authenticated ambient route, and record successful push/remote proof plus build trigger with secret-free evidence. This remains required by plan:210 and `## Done Means`. Basis: D6, D13 and the unchecked operator-smoke checklist item. Smallest verification: inspect the stored evidence for the account configuration state, ambient route selection, successful remote commit/build trigger, and absence of credentials or token material.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIGNATURE-01 — medium — Signature width — `requireGit` has 4 parameters versus the advisory maximum of 3; D11 preservation justifies the current shape. Smallest optional remedy: one typed input object.
- AQ-NORMALIZATION-01 — low — URL normalization — SCP-style matching treats the literal `github.com` host case-sensitively, so `git@GitHub.com:owner/repo.git` is rejected even though DNS hostnames are case-insensitive. Smallest optional remedy: make only the SCP host match case-insensitive and add one mixed-case-host test.
- AQ-FUNCTION-SIZE-01 — low — Function size — `runReviewDeploy` measures 78 body lines and the route-matrix callback measures 110 versus the advisory 50. Smallest optional remedy: extract named precondition settlement and split the test matrix.
- AQ-MARKDOWN-01 — low — Agent Markdown — `secret-env-operator-setup.md` is 193 lines without Contents versus the roughly-100-line reference threshold. Smallest optional remedy: add a short contents list.

No other advisory item is newly identified beyond the supplied sa-8 evidence and already recorded QA/Review A measurements.

### Review - QA Repair

- Last review date: 2026-08-07
- Checked by: degraded self-QA after three reviewer-agent sessions failed before producing findings
- Issue state: `C-fix`
- QA verdict: all automated C-fix repairs are verified on live `main`; the operator-owned live credential smoke remains the only blocking checklist item
- Summary: The rebased result preserves current-main review rendering and D12 ordering, removes the legacy token resolver, sanitizes all retained git diagnostics including encoded credentials, prefers the already-held REST token without a second environment read, and closes every requested deterministic regression gap. No new code defect, scope expansion, naming drift, or redundant transport path was found.

#### Fix Checklist

- [x] Verify Review A's rebase, ordering, legacy-symbol, strict-root, and post-rebase gate requirements.
- [x] Verify Review B's strict sanitization, held-token precedence, named-empty setup, host-independent environment, and route-matrix repairs.
- [x] Reproduce the full automated gate and preservation checks after the final live-main rebase.
- [x] Reproduce the refreshed Quality Self-Check inventory, measured maxima, analyzer-absence rationale, and Markdown structure evidence.
- [ ] Record the operator-owned live credential smoke with no `github_token_env`, ambient push/remote proof, and a successful build trigger.

#### Evidence

- Final live-main divergence was `0 2`; `git diff --check` passed, the eleven-file issue scope remained exact, the planning-excluded preservation diff was empty, `package.json` retained live `main`'s existing `deploy-core.ts` root without an issue diff, and `resolveGithubToken` had no remaining deploy/setup occurrence.
- Final four-command gate: deploy 121 passed/0 failed, setup 20 passed/0 failed, family strict type-check exit 0, and `docs:audit-drift` exit 0; measured wall time was 3.227 seconds with no declared budget.
- Source inspection confirmed review config assertion → route resolution → trigger binding → YAML/JSON writes, and review-already-off return → route resolution → static config → persisted review-off source.
- Resolver tests prove ambient probe ordering, held-token precedence, no second environment read through an unregistered differing marker, non-zero discovery token fallback, resolver-produced no-post-selection fallback, tolerant registered-marker redaction, and zero dry-run consumer git calls. Strict push/verification tests prove HTTPS/SCP userinfo plus raw and encoded token markers are absent from error text and context.
- Quality evidence reproduced the eleven-file inventory; 85 changed-hunk-intersecting function nodes (29 production), production cyclomatic maximum 9, nesting maximum 2, `requireGit` at 4 parameters, `runReviewDeploy` at 81 body-delimiter lines, and test callbacks at 169 and 72. Optional cognitive, MI, clone, and dead-code analyzers remain absent; manual consumer inspection found no dead export or clone family. Markdown counts and one-H1 checks remain 736/193/250/83 with the recorded Contents status.
- Three mandatory reviewer-agent attempts (`sa-16`, `sa-17`, `sa-18`) failed before returning findings, so checklist bookkeeping and this pass used the skill's degraded self-QA allowance rather than claiming an independent reviewer result.

## Addendum Log

- 2026-08-07: Degraded mandatory QA after three reviewer-agent startup failures verified all automated Review A/B repairs on the final live-main rebase, reproduced deploy 121/121, setup 20/20, strict type-check, docs drift, preservation, scope, ordering, redaction, and quality evidence, and left only the operator-owned live smoke unchecked; phase remains `C-fix`.
- 2026-08-07: C-fix repair execution rebased the worktree onto live `main`, preserved current review-render validation and D12 pre-mutation ordering, fixed strict git diagnostic sanitization and encoded-token registration, made held REST tokens precede any second environment read, closed the named-empty/route-matrix regressions, repaired the newly active strict narrowing diagnostic, and refreshed post-rebase quality/type-check evidence. Automated gates pass; the operator-owned live credential smoke remains pending.
- 2026-08-07: Slot B independent contract review (OpenAI Codex, Pi reviewer session). Old-base automated evidence is green (deploy 97/97, setup 20/20) but is insufficient after the required rebase; recorded integration conflicts, strict diagnostic-redaction and D9 held-token-precedence defects, exact route/setup regression gaps, and the still-required operator live smoke. Supplied sa-11 static path validation confirmed both defects as in-scope high-severity required fixes. Advisory pass records 4 non-blocking items, including the supplied mixed-case SCP-host normalization candidate. Verdict: not yet merge-ready; phase remains `C-fix`.
- 2026-08-07: Slot A independent contract review (claude-opus-5[1m]). Verified the transport/authority split, total remote qualification, userinfo-then-secret sanitization order, route settlement and referential reuse, D12 pre-mutation ordering, setup field-presence branch, halt/schema/quickref synchronization, empty preservation diff, and a green four-command gate (deploy 97/97, setup 20/20). Independently confirmed the two pre-existing `repo-provision.ts` strict diagnostics are not introduced by this issue. Two required fixes recorded: the branch is 48 commits behind `main` with reproducible content conflicts in `deploy-core.ts` and `deploy-core.test.ts`, and `main` has since made `deploy-core.ts` a strict type-check root, leaving the changed file's strict coverage unverified and the `transport-auth-strict-root` rationale stale. Advisory pass recorded 9 items, all reproduced or honestly `not measured`; no analyzer was installed. Verdict: not yet merge-ready; `C-ready -> C-fix`.
- 2026-08-07: Repeated mandatory independent QA after the four regression repairs. Confirmed accepted HTTPS/SCP-style SSH/`ssh://` forms without `.git`, both-destination refusal, lexical non-`origin` selection, a confirmed non-dry review-already-off path with zero resolver calls, and configured-but-unresolved token refusal with secret-marker absence. Reproduced deploy 97/97, setup 20/20, unchanged-root family type-check, docs drift audit, preservation diff, and diff check; refreshed Quality Self-Check evidence to 74 changed function-like nodes and a 110-line route-matrix callback. Verdict: ready for independent check; only the operator-owned live credential smoke remains unchecked.
- 2026-08-07: Mandatory independent QA reviewer pass. Reproduced deploy 96/96, setup 20/20, unchanged-root family type-check, docs drift audit, preservation diff, and diff check; confirmed the eleven-file inventory and core transport/auth contract. Corrected Quality Self-Check function-size evidence to the standards-defined 78-line `runReviewDeploy` body (81-line full node), added reproduced cyclomatic/nesting evidence, and left four required regression assertions open. Verdict: not ready for independent check; operator live smoke remains separately pending.
- 2026-08-07: Implementation execution and quality self-check. Completed the ambient-first/token-override transport split, strict REST/manual setup branch, pre-mutation deploy ordering, synchronized halt/docs/index surfaces, route/security/regression tests, and the named `transport-auth-strict-root: bounded exception`; both suites, the unchanged family type-check, docs drift audit, preservation diff, and diff check pass. The operator-owned live credential smoke remains pending.
- 2026-08-07: Implementation re-synthesis after the planning amendment, slot B. Replaced the superseded D14 imported-graph repair with the planning-selected `transport-auth-strict-root: bounded exception`: the three changed scripts are not added as roots under this issue, `env-resolver.ts`, `github-rest.ts`, and `cf-setup.ts` remain byte-unchanged, the existing family type-check remains a regression gate over its current roots, and deploy/setup suites are the executable coverage. Preserved the D1-D13/D15 architecture, the D6/D11 reachability-without-fallback clarification, the security/qualification strengthenings, and all applicable advisory quality constraints. The refreshed plan is ready for a new fidelity audit.
- 2026-08-07: Resolved block `71508767-c318-480a-96a8-b3c0e9bb5cf9` through an implementation-plan amendment. D14 now permits narrow behavior-preserving strict repairs in the real imported graph without weakening the compiler; D6 remains the planning-locked reachability probe with D11's explicit no-fallback trade-off; generic userinfo sanitization, total remote-row qualification, executable `./` test paths, and the remaining QA repairs are integrated into the current contract.
- 2026-08-07: Independent QA confirmed the D14 blocker, found the ambient read-probe/write-authority contract gap, and recorded the remaining safe in-scope repairs and failed verification evidence in `## Review Addendum`.
- 2026-08-07: Implementation pass blocked at D14: the exact strict root extension exposes pre-existing errors in excluded `env-resolver.ts` and `github-rest.ts`; recorded the live tension and stopped without editing excluded surfaces or lifecycle state.
- 2026-08-07: Implementation re-synthesis after fidelity-plan repair, slot B. Re-read planning D1-D15, both implementation positions and round-1 rebuttals, fidelity audit attempt 1, and the advisory quality standards. Confirmed the repair is integrated into the authoritative synthesis constraints and existing Workstream 6 items: Elegance uses the Beck/Ousterhout scan, information-free comments are prohibited, maintainability-index evidence is explicit, and edited Markdown records line-count/size-band/table-of-contents results. The execution architecture, decision interpretations, thirty-seven executable items, and verification commands are unchanged; no behavior or policy fork remains.
- 2026-08-07: Fidelity-plan repair, slot B. Repaired audit attempt 1's two advisory-constraint mismatches without changing D1-D15 or the execution architecture: added the Beck/Ousterhout Elegance scan, information-free-comment check, explicit maintainability-index method, and Agent Markdown line-count/size-band/table-of-contents evidence to the synthesis constraints and existing Workstream 6 quality items.
- 2026-08-07: Implementation synthesis, slot B. Automatic round-two classification: `not-required`; all residual differences were internal shape, test-observability, or risk refinements rather than behavior/policy forks. Synthesized D1-D15 into six ordered workstreams, adopted the deploy-core resolver seam, raw-runner discovery with redaction, direct-token registration, optional `requireGit` context, case-normalized comparison, centralized refusal context, D12 trigger-parameter refinement, and applicable advisory TypeScript/Agent Markdown constraints.
- 2026-08-07: Scaffolded during portable seed import. Superseded by this synthesized execution brief.
