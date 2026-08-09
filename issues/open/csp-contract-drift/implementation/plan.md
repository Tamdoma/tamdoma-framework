# Implementation Brief: csp-contract-drift

## Inherited Intent Snapshot

`Requested change`
Make Lens review mode function on restrictive consumer CSP without changing the consumer's shipped production policy, and bind wrapper behavior, deployment proof, connector proof, and published guidance to one real origin contract.

`Execution outcome sought`
The review wrapper reconciles only the served review response; deployment and connector gates reject final policies that still block Lens; evidence records only observable facts; documentation and code constants cannot drift silently.

`Why this implementation matters now`
A fully deployed review site passed every existing script-injection check while the widget rendered nothing. The published CSP contract omitted the external stylesheet and API origins, and the gates proved presence rather than permission.

`Constraints and exclusions`
- Do not change consumer production CSP or Lens-team-owned widget runtime behavior.
- Leave `default-src` byte-identical; widen only the request kind needed by review tooling.
- Preserve non-HTML passthrough, exactly-once injection, report-only policy, and unrelated directives.
- Do not add a Lens integration command, broad `img-src`, `font-src`, wrapper telemetry header, or consumer-configured origin set.
- Keep partner branding optional when `session.logoUrl` is blocked.

`Complexity posture`
Use one canonical evaluator, one kit-owned reconciler, one test-owned case table, and thin adapters. Do not create a second production parser or evaluator.

`Execution trigger`
Planning D2, D3, and D6 have been corrected in place while preserving D1-D10 identities. Implementation may begin only after the non-synthesizing peer records a fresh faithful fidelity verdict for this revision.

## Scope

1. Add the canonical review CSP constants, request-kind chains, parser, and evaluator under `integrations/lens/`.
2. Reconcile every enforced CSP response-header policy and CSP meta policy in the byte-copied review wrapper.
3. Extend deploy evidence and failure classification to prove final effective permission.
4. Add a connector-owned runnable re-proof and wire it into the built-site round gate.
5. Correct published CSP guidance, remediation observations, halt inventories, schemas, and reference-index rows.

## Non-Goals

- No consumer-project edits or production-policy widening.
- No Lens runtime, logo proxy, widget asset, or API deployment work.
- No browser-render automation; policy evaluation is the accepted functional proof.
- No generic schema-gate expansion or new package script; use bounded existing command patterns.
- No general HTMLRewriter emulator; the fixture gains only the attribute seam needed by the meta adapter.

## Deliverables

- `integrations/lens/review-csp-contract.ts` with dependency-free constants and pure evaluation.
- Updated `lens-review-worker.mjs` with an exported pure reconciler plus header/meta adapters.
- One shared CSP case table driving reconciler, parity, deploy-probe, and connector fixtures.
- Discriminated CSP proof in deploy contracts, schemas, evidence, retries, and typed halts.
- `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` and updated `open-site-round.md`.
- Correct Lens CSP documentation, remediation observation, rollout note, and reference-index coverage.

## Inputs Reviewed

- `issues/open/csp-contract-drift/planning/plan.md`
- `issues/open/csp-contract-drift/implementation/a.md`
- `issues/open/csp-contract-drift/implementation/b.md`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md`
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`
- `integrations/lens/README.md`, `integrations/lens/CSP-REMEDIATION.md`, and `integrations/lens/write-commands.ts`
- `integrations/tests/lens.test.ts`, `integrations/verify.ts`, `package.json`, `tsconfig.hooks.json`, and `tsconfig.skills.json`
- `.claude/docs/reference-index.md` and the deploy-schema history at `8cbdb147` / `f06b5b58`

## Findings

**The active planning join needed correction before synthesis.** The former D2/D3 rule appended Lens origins to `default-src`, widening unrelated fallback classes. The former D6 required post-deployment evidence to report transformation history the probe cannot observe. The planning amendment now leaves `default-src` unchanged and moves minimal-mutation proof to reconciler properties.

**The existing test and verification names overpromise.** `hooks:typecheck` does not include integration or skill TypeScript, `docs:audit-drift` runs only the auditor self-test, and the generic schema-version gates inspect `.claude/schemas/`, not deploy-owned JSON schemas. This plan binds each change to a command that actually reads it.

**The wrapper fixture is an adapter seam, not an edge-runtime emulator.** `FixtureHtmlRewriter` currently exposes only `append`/`remove`. It may gain `getAttribute`/`setAttribute` and one meta selector shape, while all policy semantics remain in the directly tested pure reconciler.

**Schema history is decisive.** Commit `8cbdb147` changed one nested required shape and bumped every deploy-log variant from `1.0.0` to `2.0.0`; it also bumped the additive deploy-error enum from `1.0.0` to `1.1.0`. The new required union is therefore a lockstep deploy-log major bump to `3.0.0`; the additive error code is a deploy-error minor bump to `1.2.0`.

**Dry run and review-off are both non-required CSP proof states.** Dry run performs no fetch. Review-off fetches, but no acceptance criterion consumes its policy payload, and existing skipped-proof unions carry only a discriminant plus reason. Both use the minimal `not-required` branch with closed reasons.

**Halt vocabulary is duplicated intentionally across owning contracts.** Deploy registration spans `HALT_CODES`, `deploy-error.schema.json`, and `kit/quickref.md`; connector registration spans `CONNECTOR_HALT_CODES` and the owning skill table. Every copy changes atomically with its caller.

## Judge Synthesis

Both positions converged on the architecture after two rebuttal rounds: one evaluator, one reconciler, one case table, thin header/meta adapters, a discriminated evidence union, complete halt registration, and runnable connector proof. The final disagreements are resolved by live precedent rather than authorship.

- **Planning authority:** both slots ultimately chose the corrective planning amendment. It has been applied narrowly to D2/D3/D6 and affected verification/acceptance text, preserving D1-D10 identities.
- **Static verification:** both slots chose a bounded `tsc --noEmit` command plus Bun behavior tests. Hand-listed bounded typechecks already exist in `package.json`; no new mechanism or script is needed.
- **Schema versioning:** slot A's round-2 history check supersedes both frozen choices. The repository's only deploy-log shape-change precedent is a lockstep major bump, so all variants move to `3.0.0`; the additive error enum moves to `1.2.0`.
- **Review-off payload:** slot A withdrew its extra diagnostic payload after comparing existing skipped-proof shapes. The merged plan uses the uniform minimal `not-required` branch and records that observed review-off policies are intentionally discarded because nothing consumes them.

Fidelity audit attempt 1 found three omissions rather than a decision conflict: D9 lacked its blocked-logo gate fixture, and the advisory constraints omitted the Elegance and Agent Markdown length/table-of-contents dimensions. Fidelity repair attempt 1 added those exact requirements without changing planning or reopening a fork.

No user-choice fork remains. This refreshed implementation synthesis is ready for a fresh independent fidelity audit.

## Decision

1. **Execution order follows D1-D10 dependencies.** Land the canonical contract and case table first, then the wrapper, deploy proof, connector proof, documentation, index, and final verification.
2. **Reconciler and evaluator remain separate production responsibilities.** The byte-copied kit owns `reconcilePolicy`; `review-csp-contract.ts` owns parsing/evaluation. The shared case table proves their constants and behavior agree.
3. **`default-src` is seed-only during reconciliation.** Existing request-specific governing directives are widened in place; a default-only chain creates the request-specific base directive from the default sources and leaves the default untouched.
4. **CSP proof records final state, never invented history.** Review-present success requires `verified`; dry-run and review-absent use minimal `not-required` reasons. Reconciler tests prove minimal mutation.
5. **Schema generations follow repository history.** All deploy-log variants become `3.0.0`; deploy-error becomes `1.2.0`; TypeScript literals and fixtures move atomically.
6. **Every verification command must observe its target.** Blind generic commands are excluded from item-level proof even if they remain part of broader framework verification elsewhere.
7. **Rollout is explicit.** Existing consumers must rerun deploy `prep` to reinstall the byte-equal wrapper before their next review deployment.

## Advisory Quality Constraints

- For every new or changed TypeScript/MJS function, measure cyclomatic complexity and keep it at 10 or below; justify 11-15 in the implementation quality self-check and treat above 15 as advisory high severity. Record cognitive complexity as measured by an installed compatible analyzer or `not measured`; do not substitute intuition.
- Keep maximum block nesting at 4, function bodies at 50 physical lines, and signatures at 3 parameters where the changed design permits. A necessary exceedance is recorded with its smallest remedy rather than hidden.
- Keep duplicate changed-line density below 3%, report clone families of at least 100 tokens and 10 lines, and prohibit re-inlined canonical URL/origin constants outside the test-bound kit copy.
- Add zero unused exports, files, dependencies, schema states, or union variants. Every exported constant, parser, evaluator, reconciler, verifier, schema branch, and halt code must have a named consumer or test.
- Apply Beck's simple-design rules and an Ousterhout red-flag scan to the changed design. Record qualitative-by-kind evidence for passing tests, revealed intent, no duplication, fewest elements, and any observed red flag; do not invent numeric elegance counts.
- Keep adapters thin and hot loops bounded. Do not repeatedly parse one policy inside a request-kind loop when one parse can feed all evaluations. The connector fixture suite retains its existing 20,000 ms budget; no separate timing budget exists for the other changed surfaces, so record that fact and the qualitative hot-loop result rather than fabricating another speed verdict.
- For changed agent Markdown, measure the applicable length bands: keep always-loaded context files under 200 lines and skill bodies under 500 lines, and give references longer than about 100 lines a short table of contents. Preserve one H1, heading order, machine-parsed identifiers, halt codes, paths, and lifecycle semantics. Do not duplicate executable algorithms into prose. Information-bearing comments may document the CSP comma-list assumption and fixture fidelity limit; information-free comments are excluded.
- Do not install optional analyzers solely for this pass. Use installed tools when present and record unmeasured advisory dimensions honestly.

## Detailed Checklist

### Stage 1 — Canonical contract and shared cases

- [x] Add import-free `integrations/lens/review-csp-contract.ts` exporting the two script URLs, three fixed origins, typed request kinds, fallback chains, ordered policy representation, `parsePolicy`, policy-list parsing, and evaluation. Preserve first-occurrence directive semantics, case-insensitive directive names, source order, unrestricted absent chains, and deterministic malformed-input failure. Basis: D1, D2, D4. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts && bun test integrations/tests/lens.test.ts`.
- [x] Add one test-owned case table under `.claude/skills/dev-cf-workers-deploy/test/` with named inputs and expected effective directives/output policies for absent chains, default-only chains, explicit base/element directives, `'none'`, duplicate directives, mixed casing/spacing, multiple policies, unrelated directives, report-only, and already-reconciled input. Basis: D2, D3, D4, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` imports the table for reconciler and parity cases, and `bun run test:lens-connector` imports it for connector cases.
- [x] Replace `deploy-core.ts` local script URL constants with D1 imports and add literal parity assertions for the kit copy. Basis: D1, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun run integrations:verify`.

### Stage 2 — Wrapper reconciliation

- [x] Export a dependency-free pure `reconcilePolicy(policyText)` from `kit/lens-review-worker.mjs`. Widen the first request-specific governing directive; for default-only chains synthesize `script-src`, `style-src`, or `connect-src` from default sources plus the one required origin; leave `default-src` byte-identical; remove `'none'` only from a request-specific output list. Basis: D2, D3, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` covers exact outputs, first-duplicate behavior, preservation, deterministic directive order, and second-pass idempotence.
- [x] Reconcile every enforced response-header policy by separating the Fetch-combined CSP policy list, mapping the pure reconciler, and rejoining policies without merging their directives. Leave `content-security-policy-report-only` untouched and document the CSP list-separator assumption beside the adapter. Basis: D3, D4. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers two simultaneous enforced policies, report-only-only, and header-plus-meta cases.
- [x] Add the CSP meta adapter using `meta[http-equiv]`, a case-insensitive `Content-Security-Policy` value check, `getAttribute("content")`, the pure reconciler, and `setAttribute("content", ...)`. Basis: D3, D4. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers multiple meta policies and ignores non-CSP meta tags.
- [x] Extend `FixtureElement`/`FixtureHtmlRewriter` only with `getAttribute`, `setAttribute`, and the selector behavior required by the meta adapter; state its fidelity limit and keep the algorithm tests on `reconcilePolicy`. Basis: D4, D5. Verify: the existing exactly-once wrapper test remains assertion-identical and new meta adapter tests fail if attribute plumbing is removed.
- [x] Preserve non-HTML response identity, duplicate-script removal, head/body placement, unrelated directives/source lists/order, and wrapper byte-parity enforcement. Basis: D3, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` passes existing passthrough/injection/mismatch tests plus a preservation property over every shared case.

### Stage 3 — Deploy proof, schemas, and halts

- [x] Add a closed `csp_proof` union to `ReviewDeployEvidence["widget_probe"]`: `{ status: "verified", policies, verdicts }` or `{ status: "not-required", reason: "dry_run" | "review_absent" }`. Keep existing script-count/placement fields. Basis: D4, D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json` identifies every coupled literal, and `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` validates all union branches.
- [x] Refactor policy collection to reuse the document parse already needed for script inspection, collect header and meta occurrences with source/index identity, and evaluate every policy/request-kind pair through D1. Basis: D2, D4, D6. Verify: focused deploy-core fixtures cover no policy, permissive policy, one refusing policy among several, meta-only refusal, first duplicate directive, and unrestricted chains.
- [x] Require `verified` only for `expected: "present"`; emit `not-required: dry_run` without a fetch and `not-required: review_absent` on successful review-off proof. Do not attach policies to either non-required branch. Basis: D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` proves restrictive review-off still succeeds when scripts are absent and dry-run contains no fabricated observations.
- [x] Add deploy halt `REVIEW_CSP_REFUSED` to `HALT_CODES`, the deploy-error enum, quick reference, retry diagnostics, and focused tests. Serialize policies/failing request kinds into flat halt context while retaining structured values in successful `widget_probe` evidence. Basis: D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json && bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` distinguishes policy refusal from `REVIEW_WIDGET_PROBE_FAILED` and validates the error artifact.
- [x] Replace all deploy-log `2.0.0` schema/type/evidence/test literals with `3.0.0`, including unchanged action variants; replace deploy-error `1.1.0` literals with `1.2.0`; update every affected fixture atomically. Basis: D6. Verify: `grep -R '"2\.0\.0"' .claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` returns no stale deploy-log generation, the equivalent `1.1.0` grep returns no stale deploy-error generation, and `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes every schema assertion.

### Stage 4 — Connector re-proof

- [x] Add importable `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` with a pure response verifier plus `import.meta.main` CLI wrapper. It fetches the URL itself, uses D1 evaluation, emits structured JSON, and exits nonzero on transport, malformed policy, or refusal. Basis: D7. Verify: `bunx tsc --noEmit -p tsconfig.skills.json && bun run test:lens-connector`.
- [x] Import the verifier into `verify-connector-fixtures.ts` and drive allowed, blocked, meta-only, multi-policy, absent-policy, and first-duplicate cases from the shared table without model-authored parsing. Basis: D4, D7. Verify: `bun run test:lens-connector` passes within its existing timing budget and fails when verifier fallback semantics are altered.
- [x] Add an optional-logo boundary case to the shared table and connector fixtures: the enforced policy allows all three required Lens request kinds while `img-src` refuses a representative partner `session.logoUrl`, and the CSP gate still passes without evaluating or requiring that image origin. Basis: D9. Verify: `bun run test:lens-connector` fails if the verifier adds the partner logo to the required origin set or treats its refusal as a gate failure.
- [x] Register `WIDGET_CSP_REFUSED` in `CONNECTOR_HALT_CODES` and the `dev-lens-connector` halt table. Rewrite `open-site-round.md` step 3 to require exactly-once placement plus successful runnable CSP proof before review-link or state creation. Basis: D7. Verify: `bun run test:lens-connector` and direct inspection confirm the script path, halt code, recovery, and failure ordering agree.

### Stage 5 — Published contract, rollout, and index

- [x] Rewrite `integrations/lens/README.md` `## CSP Requirements` as a three-row origin/request-kind table derived from D1; explain element overrides, default fallback, wrapper-mediated no-consumer-change behavior, and optional blocked partner branding. Remove `'unsafe-inline'`, singular `<widget-origin>`, strict-CSP unsupported, `font-src`, and broad image guidance. Basis: D8, D9. Verify: `bun test integrations/tests/lens.test.ts` asserts exact module/table parity and the optional-logo boundary, and fails on an isolated README origin or boundary edit.
- [x] Update `integrations/lens/CSP-REMEDIATION.md` with observed runtime completion only, citing the inspected runtime and explicitly withholding Lens-team sign-off. Basis: D8. Verify: inspection confirms the note records observation rather than ownership or approval.
- [x] Add the rollout note that existing consumers rerun deploy `prep` to reinstall the wrapper before review deployment; retain `REVIEW_WRAPPER_MISMATCH` as the enforcing halt and name the remedy. Basis: D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` keeps mismatch behavior and inspection finds both halt code and `prep` remedy.
- [x] Add reference-index rows for `review-csp-contract.ts`, `verify-review-csp.ts`, and `deploy-core.ts`; update wrapper and open-site-round rows to their post-change contracts. Basis: D10. Verify: inspect the integration row directly because `integrations/` is outside configured scopes, then run `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift` for indexed changed paths.

### Stage 6 — Regression and advisory quality closure

- [x] Run the focused suites after each owning stage, then the final command in dependency order. Basis: D1, D2, D3, D4, D5, D6, D7, D8, D9, D10. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts && bunx tsc --noEmit -p tsconfig.skills.json && bun run integrations:verify && bun test .claude/skills/dev-cf-workers-deploy/test/ && bun test integrations/tests/lens.test.ts && bun run test:lens-connector && bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`.
- [x] Produce the implementation Quality Self-Check over changed surfaces: inventory files/symbols; measure cyclomatic complexity, nesting, function size, parameters, and duplicate density; record cognitive complexity/maintainability as measured or `not measured`; scan unused exports and hot loops; apply the Beck/Ousterhout elegance scan qualitatively by kind; record the connector fixture suite's 20,000 ms budget and the absence of a separate budget for other changed surfaces; audit changed Markdown length bands, table-of-contents needs, heading shape, and machine-parsed text. Basis: D1, D3, D5, D6, D7, D8, D9, D10. Verify: the implementation completion report contains reproducible methods, values, thresholds, qualitative evidence, `AQ-` IDs for exceedances, and no fabricated metrics.

## Acceptance Criteria

- `default-src 'self'` and `default-src 'none'` remain byte-identical while synthesized request-specific directives allow only their Lens request kind; explicit base/element directives widen only their first occurrence.
- Every enforced header and meta policy is reconciled independently and every final policy must pass all three request kinds; one refusal yields the distinct deploy/connector halt.
- Reconciler properties prove no unrelated directive/source changes, only request-specific `'none'` removal, deterministic output, and idempotence.
- Review-present evidence carries `verified` final policies/verdicts; dry-run and review-absent carry only their closed `not-required` reasons; no field claims transformation provenance.
- Deploy-log schema/type/evidence variants are lockstep `3.0.0`; deploy-error schema/type/evidence is `1.2.0`; all fixtures and schema assertions pass.
- The connector performs its own fresh deterministic proof before creating review state or a review link.
- A policy that allows the three required Lens request kinds while refusing a partner `logoUrl` through `img-src` still passes the connector CSP gate; README guidance names that logo as optional and adds no broad image allowance.
- README guidance exactly matches canonical origins and request kinds and removes stale allowances.
- Existing non-HTML passthrough, exactly-once injection, review-off, wrapper mismatch, integration boundary, and connector timing behavior do not regress.
- Reference-index rows describe every changed/new surface and the final observing command suite passes.

## Done Means

All checklist items are complete, every acceptance criterion is demonstrated by its named command or artifact inspection, the advisory quality self-check is recorded, existing consumers have a clear `prep` reinstall path, and no implementation item contradicts active D1-D10.

## Rollout And Follow-Up

- Existing consumer wrappers intentionally fail byte parity after the kit changes. Rerun deploy `prep`, commit the reinstalled wrapper through the existing review-deploy flow, then rerun review proof.
- Two external `workers.dev` origins may move. D6/D7 turn that drift into a typed halt; no proactive domain-management feature is added.
- The generic schema-version gates remain blind to skill-owned schemas. This issue records that tension but does not expand their scope.
- No cleanup migration is needed beyond version-literal updates and wrapper reinstall; do not retain temporary telemetry or legacy evidence fields.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup and post-change row contract for deploy, connector, and Lens surfaces
- `.claude/docs/llm-context.md` - lifecycle and integration vocabulary
- `.claude/docs/framework-overview.md` - integration placement and framework execution model
- `integrations/lens/review-csp-contract.ts` - canonical request-kind/origin parser, evaluator, and request-kind-bound verdict contract
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - current byte-copied injection wrapper and reconciliation target
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - wrapper install/parity, requested-origin eligible-HTML script/CSP probe, dry-run, review-off, and evidence producers
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - deploy evidence/error literal types
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - closed deploy evidence union and lockstep version target
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - closed halt enum and minor-version target
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - wrapper fixture seam and real schema-validation gate
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `kit/quickref.md` - deploy halt inventories
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts` - importable pure probe plus CLI precedent
- `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` - runnable requested-origin HTML placement/effective-CSP verifier with typed halt results
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - deterministic connector fixture owner and timing budget
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` - review-link/state gate consuming the runnable placement/effective-CSP result
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` and `.claude/skills/dev-lens-connector/SKILL.md` - connector halt inventories
- `integrations/lens/write-commands.ts` - dependency-free canonical leaf precedent
- `integrations/tests/lens.test.ts` - Lens deep-import and parity assertion home
- `integrations/verify.ts` - actual runner-only integration import boundary
- `package.json`, `tsconfig.hooks.json`, and `tsconfig.skills.json` - bounded typecheck and verification coverage
- Git commits `8cbdb147` and `f06b5b58` - deploy schema generation and review-variant history

## Doc/Code Tensions

- **Repair grounding against the committed worktree (confirmed).** The wrapper reconciles enforced header/meta policies; deploy and connector probes bind proof to requested-origin eligible HTML and the canonical evaluator; evidence/verdict contracts reject impossible cross-products; and current docs/index rows name placement plus effective CSP. The post-commit auditor reports no drift rows or unscriptable reasons.
- **Resume verification coverage (confirmed).** Live `tsconfig.hooks.json` excludes integration and skill TypeScript; live `tsconfig.skills.json` includes skill TypeScript and follows its imported integration leaf; `integrations/verify.ts` applies its index-only import check only to `integrations/_runner.ts`; and the direct connector script retains its 20,000 ms fixture budget. The plan's bounded typechecks and direct test commands remain the observing gates.
- **Named verification commands vs live CLIs (diverged).** Bun 1.3.4 does not treat `.claude/skills/dev-cf-workers-deploy/test/` or its test file as path filters without a leading `./`, so the plan's exact hidden-path test spellings report “did not match any test files”; the same tests pass as `bun test ./.claude/...`. The index auditor's live option is `--worktree`, not the plan's `--worktree-slug`, and worktree mode compares committed refs, so it returns no rows for this intentionally uncommitted dirty implementation. The deploy-version grep also matches the separate project-config `2.0.0` contract. These command defects are retained as honest final-command failures rather than “fixed” by broadening issue scope.
- **Broad static gates vs baseline TypeScript debt (diverged).** The exact Stage 1 bounded command includes the full pre-existing `integrations/tests/lens.test.ts` dependency graph and fails on unrelated existing strict errors; `tsconfig.skills.json` likewise fails across many unrelated skill/test/template surfaces. Narrow static checks over the three new CSP TypeScript leaves pass, and the owning behavior suites pass, but the broad failures prevent those exact checklist verifications from being claimed.
- **Resume schema precedent (confirmed).** Live history at `8cbdb147` moves all deploy-log variants together from `1.0.0` to `2.0.0` for a required nested-shape change and deploy-error from `1.0.0` to `1.1.0` for an additive halt enum; the current worktree's `3.0.0` deploy-log and `1.2.0` deploy-error targets still match that precedent.
- **Planning decision text vs preservation/observability intent (resolved).** Pre-amendment D2/D3 widened `default-src`, and D6 asked a post-transform probe for history. The planning amendment now states the executable contract and preserves D identities.
- **Verification script names vs observed coverage (diverged).** `hooks:typecheck`, `docs:audit-drift`, `test:schema-version-gate`, and `test:schema-version-bumps` do not observe several surfaces their planning checklist formerly cited. This plan uses bounded typechecks, focused schema tests, and the direct index auditor.
- **Schema index row vs live path restriction (diverged).** The reference-index row for `run-producer-gate.ts` describes schema candidates generally, while the live Git pathspec is `.claude/schemas/` only. Deploy-owned schemas remain outside it.
- **Wrapper/index and connector/index rows (confirmed).** Current rows describe enforced-policy reconciliation, requested-origin deploy/connector proof, canonical evaluator/verifier relationships, and both new test contracts; the post-commit auditor reports no drift.
- **Deploy evidence generation vs frozen F3 choices (resolved by history).** The frozen brief offered selective minor bump or no bump. Commit `8cbdb147` establishes lockstep major deploy-log generations for required-shape changes and minor deploy-error generations for additive enum changes; synthesis uses `3.0.0` and `1.2.0`.

- **README strict-CSP claim vs evaluator semantics (resolved).** The evaluator conservatively refuses governing script policies carrying case-insensitive `'strict-dynamic'`, with shared deploy/connector coverage.
- **Canonical effective-permission claim vs valid CSP host-source grammar (resolved).** Bounded parsing accepts required wildcard, port, path, and hyphen-edge forms while eagerly rejecting malformed dot-delimited hosts independent of source order.

### Quality Self-Check

The initial implementation assessment covered 19 implementation surfaces plus this plan. Tier 1 was applied to all code, schema, test, and documentation changes. The current Review-B repair delta contains 16 modified tracked implementation files plus the new 18-line `.claude/skills/dev-cf-workers-deploy/test/review-evidence-types.ts`; the two control-root plans are bookkeeping rather than worktree implementation. The repair adds no dependency, file move, consumer-project edit, or integration command.

Tier 2 Agent Markdown bands are: `reference-index.md` at 734 lines with one H1 and a `## Contents` list; `quickref.md` at 83 lines with one H1 and no table-of-contents need below the roughly 100-line reference band; `dev-lens-connector/SKILL.md` at 193 lines, within the 500-line skill-body band and the 200-line always-loaded band, with one H1; `open-site-round.md` at 49 lines with one H1; `README.md` at 228 lines with one H1 and a `## Contents` list; and `CSP-REMEDIATION.md` at 22 lines with one H1. Heading levels do not skip, and frontmatter, halt identifiers, schema names, paths, command text, and lifecycle/machine text remain intact except for the requested contract additions. The plan is an issue artifact rather than an Agent Markdown body; it has one H1, ordered `##`/`###` headings, and no separate TOC requirement.

The direct dependency graph is intentional and named: `review-csp-contract.ts` is consumed by deploy evaluation/types, the connector verifier, the deploy tests, and the Lens integration tests; `review-csp-cases.ts` is consumed by both owning fixture suites and imports canonical origins/types; `verify-review-csp.ts` consumes the canonical evaluator and is consumed by connector fixtures plus the open-site CLI procedure; deploy schemas, TypeScript contracts, halt arrays, quick reference, and the connector skill table are the closed projections of their respective evidence and halt contracts. `CSP-REMEDIATION.md` points readers to the README and canonical contract, while the reference-index rows point to the changed/new framework surfaces. The kit wrapper cannot import TypeScript, so its five URL/origin literals and three fallback chains are a required parity copy of the canonical module, guarded by the wrapper parity test. README rows are a documentation parity copy guarded by the Lens test. No package dependency was added, no file move/copy was detected, and all new files have a direct consumer or runnable entry point.

The earlier TypeScript-AST method counted McCabe from one plus branches/loops/catches/conditionals/logical operators, excluded nested bodies, and measured physical body spans and parameter counts. A current focused recount after Review-B repair resolves the two promoted advisory functions: `sourceAllowsOrigin` is McCabe 3 over 8 physical lines and `recordReviewCspCases` is McCabe 2 over 11 lines. New redirect orchestration is isolated in `fetchReviewProbeResponse` (24 lines; one bounded loop and three conditionals), `probeReviewWidget` is 50 physical lines, and result-constructor extraction leaves `runReviewSiteVerification` at 43 lines. `runReviewDeploy` is 87 physical lines versus the 50-line advisory band. Pre-existing `runGoLive`/`runBringUp` and six-parameter writer measurements were not changed by this repair. Cognitive complexity and Maintainability Index remain explicitly not measured because no compatible analyzer/Halstead calculation is installed.

- AQ-COMPLEXITY-01 — resolved — Complexity — extracting final halt classification reduced `probeReviewWidget` from 15 to 8 and 59 to 35 physical lines; `haltReviewProbeFailure` independently measures 8 and 27 lines, so neither exceeds the complexity or size band.
- AQ-COMPLEXITY-02 — high — Complexity — pre-existing `runGoLive` remains 16 and 129 lines; only its schema-version literal changed, so refactoring its phase orchestration is outside this CSP repair and remains a separately promotable future remedy.
- AQ-COMPLEXITY-03 — medium — Complexity — pre-existing `runBringUp` remains 13 and 98 lines; only its schema-version literal changed, so splitting build/liveness phases is outside this CSP repair and remains a separately promotable future remedy.
- AQ-COMPLEXITY-04 — resolved — Complexity — helper extraction reduced `sourceAllowsOrigin` to McCabe 3 and fixture splitting reduced `recordReviewCspCases` to 2, both below the advisory band of 10.
- AQ-FUNCTION-SIZE-01 — medium — Function size — pre-existing `runGoLive` at 129 lines and `runBringUp` at 98 lines remain above the 50-line band; both received only schema-version literal edits, so phase extraction remains outside this CSP repair. The former 101-line Lens CSP `describe` is now four groups of 44, 44, 34, and 15 lines.
- AQ-FUNCTION-SIZE-02 — low — Function size — changed `runReviewDeploy` is 87 physical lines versus 50 (ESLint `max-lines-per-function`/Clean Code); requested-origin redirect handling is isolated outside it, and evidence construction remains the optional remedy.
- AQ-SIGNATURE-01 — medium — Signature width — pre-existing `writeFailure` and `writeGoLiveEvidence` remain at six parameters versus three; their signatures predate this CSP repair, and converting them to typed context objects remains a separately promotable change rather than repair scope.
- AQ-DUPLICATION-02 — low — Duplication — the deploy `collectReviewCspOccurrences` and connector `metaPolicyTexts` adapters are each 10 physical lines, but a TypeScript scanner with trivia skipped measured 98 and 83 lexical tokens respectively, so the former 137/122-token claim and 100-token clone-threshold exceedance were not reproduced. The adapters remain a qualitative near-clone across separate deploy and connector boundaries; the smallest optional remedy is one shared meta-extraction helper if ownership permits it.
- AQ-NESTING-01 — low — Nesting — maximum measured depth is four in `runGoLive`, equal to the hard threshold of four and above the aspirational threshold of three (ESLint `max-depth`/Linux kernel style); no hard exceedance occurred, so no remedy was promoted.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured for the 153 nodes because no compatible `eslint-plugin-sonarjs` analyzer is installed and intuition is not a substitute for Sonar's algorithm; the threshold would be 15, and the smallest optional analyzer is ESLint with `eslint-plugin-sonarjs`.
- AQ-MI-01 — low — Maintainability Index — not measured because Halstead volume and logical lines were not computed and no compatible TypeScript MI analyzer is installed; the Visual Studio rebased formula requires those inputs and flags 0–9 red or a band drop; the smallest optional analyzer is a TypeScript Halstead/MI calculator, with no dependency added for this pass.
- AQ-DUPLICATION-01 — low — Duplicate density — the reproduced final-range proxy normalizes whitespace in added lines from `git diff --unified=0 e5c27f`, then excludes blank and comment/shebang lines: 477 repeated occurrences among 1,166 lines, 40.91%, with schema punctuation intentionally overcounted. No exact contiguous family reaches 100 tokens and 10 lines; the 20-line adapter near-clone is 20 of 1,204 code/schema/test additions, 1.66%, below the 3% density band (SonarQube).
- AQ-DEAD-STATES-01 — resolved — Representable states — `ReviewDeployEvidence` is discriminated by `dry_run`, `ReviewOffEvidence` owns `ReviewAbsentProbe`, and TypeScript plus JSON Schema reject all six invalid proof/action cross-products.
- AQ-DEADCODE-01 — low — Dead code/exports — manual reference search found consumers for all new value exports, public result types, case data, schema branches, halt codes, and new files, with no package dependency added; the threshold is zero unused exports/files/dependencies/states (Knip/ts-prune convention), but Knip and ts-prune are not installed; the smallest optional check is a post-commit Knip/ts-prune run.
- AQ-ABSTRACTION-01 — low — Single-call-site abstractions — `inspectReviewDocument`, `collectReviewCspOccurrences`, `verifiedCspProof`, `scalarProbeContext`, `recordReviewCspCases`, `metaPolicyTexts`, `fetchReviewResponse`, and `cliUrl` have one direct caller, but each is a named parsing, evidence, retry, fixture, or CLI boundary required by the plan rather than an information-free wrapper; the threshold is no unmotivated single-use abstraction (GitClear/Ousterhout), and the smallest remedy would be inlining only after the boundary is no longer needed.
- AQ-CHURN-01 — low — Churn — the committed `6f508c79..0161cd84` repair range contains 1,240 added and 235 removed lines across 17 files, with no rename/move; two-week re-edit churn is not measured because the commits are same-day.
- AQ-COMMENTS-01 — low — Comments — the two changed code comments both carry information about Fetch CSP comma separation or the fixture's non-emulator fidelity limit; the threshold is zero information-free comments (GitClear/Ousterhout), and no removal remedy is indicated.
- AQ-ELEGANCE-01 — low — Elegance — passing behavior tests reveal the canonical evaluator, kit reconciler, discriminated proof, and distinct halts; the red-flag scan found only the intentional parity projections and the adapter clone already recorded above, with no speculative dependency or broad image policy; the threshold is zero unexplained Beck/Ousterhout red flags, and the smallest remedy is to consolidate the adapter or parity projection only if the contract permits it.
- AQ-SPEED-01 — low — Execution speed — `bun run test:lens-connector` exercises 73 fixtures, including subprocess non-HTML/retry/redirect/refusal boundaries, and passes under the existing 20,000 ms budget (7.665 s final tool wall time).
- AQ-SPEED-02 — low — Execution speed — no separate timing budget exists for the other changed surfaces, so no budget verdict is claimed; the hot-loop scan found one document parse reused for script/CSP inspection, a fixed three-request-kind evaluation, a fixed three-attempt fetch retry, and no unbounded nested parsing, I/O, allocation, or pure-function recomputation; the smallest remedy is to declare a benchmark only if a performance requirement is later introduced (host timing-gate precedent).

Current verification evidence: deploy-core 104/104 with 603 expectations, Lens 81/81 with 309 expectations, connector 73/73 under its budget, `integrations:verify` pass, narrow strict CSP/evidence typecheck pass, and `git diff --check` pass. The direct HTTPS transport CLI check retries three times and exits 1 with structured `SITE_HOST_UNREACHABLE`. `hooks:typecheck` and therefore `hooks:verify` still stop on the same four pre-existing lifecycle baseline errors (`replaceAll` lib target, two `import.meta` module settings, and `LoadOptions.maxAliases`), none on changed CSP surfaces. The post-commit reference-index auditor reports `rows: []` and `unscriptable_reasons: []`.

## Review Addendum

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (session-reported model)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Re-check over the `6f508c79..0161cd84` repair range verified every Review-B required fix by direct adversarial evaluation, source inspection, and full suite reruns; no required item remains open in any present reviewer subsection, and the reference-index auditor reproduces clean.

#### Fix Checklist

- [x] Refuse `'strict-dynamic'` script policies instead of certifying them. `integrations/lens/review-csp-contract.ts:109` `sourceAllowsOrigin` / `:124` `evaluate` return `allowed: true` for `script-src 'strict-dynamic' 'nonce-abc' https://lens.tamdoma.ai`, and `reconcilePolicy` leaves that policy byte-identical because the origin is already present. Browsers ignore host sources under `'strict-dynamic'`, so the injected non-nonced `<script src>` is blocked while the deploy gate records `csp_proof.status: "verified"` and the connector gate reports `ok: true` — the "passed every script-injection check while the widget rendered nothing" failure this issue exists to remove (Deliverables: "Extend deploy evidence and failure classification to prove final effective permission"; Acceptance: "every final policy must pass all three request kinds").
  - [x] In `evaluate`, treat a governing directive in the `script-element` chain whose sources contain `'strict-dynamic'` (case-insensitive) as not allowing the required origin.
  - [x] Add a `strict-dynamic-script-src` row to `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` with `connector: { headerPolicyCount: 1, expectedAllowed: false }` and an unchanged `expectedOutputPolicies` entry, so the reconciler-parity, deploy-probe, and connector suites all cover it.
  - [x] Confirm `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bun test integrations/tests/lens.test.ts`, and `bun run test:lens-connector` pass with the new case.
- [x] Stop failing the served review response on a content-less CSP `<meta>`. `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `reconcileMetaPolicy` throws `Content-Security-Policy meta element is missing content` inside the `HTMLRewriter` element handler, which errors the streamed review response for markup browsers simply ignore; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:855` `collectReviewCspOccurrences` and `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts:28` throw on the same input. A CSP meta without `content` enforces nothing (plan constraint: "Preserve non-HTML passthrough, exactly-once injection, report-only policy, and unrelated directives").
  - [x] Return early from the wrapper meta adapter when `getAttribute("content")` yields no value, leaving the element untouched.
  - [x] Skip the same element in `collectReviewCspOccurrences` and `verify-review-csp.ts` so all three surfaces agree that a content-less CSP meta contributes no policy.
  - [x] Update the `review-csp-malformed-meta` connector fixture in `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` to assert the skip, and add a wrapper test asserting the content-less meta survives byte-identical.
- [x] Persist the implementation completion record in this control-root plan. Every Stage 1-6 checklist item here is still unchecked and this file carries no `### Quality Self-Check` and no QA review; that content exists only in `issues/worktrees/csp-contract-drift/issues/open/csp-contract-drift/implementation/plan.md`, which `issues/.scripts/auto-commit-if-dirty.ts:29` excludes from every commit (finalize commit `2c92feb4` touched 19 files, none under `issues/`), so it is destroyed when the worktree is pruned (Stage 6: "the implementation completion report contains reproducible methods, values, thresholds, qualitative evidence, `AQ-` IDs for exceedances").
  - [x] Copy the verified checklist checkoffs, the `### Quality Self-Check` block, the QA reviewer subsection, and the four new `## Addendum Log` lines from the worktree copy into this file.
  - [x] Merge rather than overwrite: preserve this `### Review - A` subsection and the existing `## Addendum Log` history.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DRY-02 — medium — DRY — the manual same-origin redirect-follow loop is a qualifying clone family across the `6f508c79..0161cd84` repair: `deploy-core.ts:904` `fetchReviewProbeResponse` measures 25 lines and 220 lexical tokens and `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts:203` `fetchAttempt` measures 31 lines and 261 tokens (TypeScript scanner, trivia skipped), so both exceed the 100-token and 10-line family thresholds (SonarQube), and both re-inline the same redirect status set, five-redirect cap, 2,048-byte body limit, and 30,000 ms timeout; the smallest remedy is one shared fetch/redirect helper, which requires a cross-skill placement decision the deploy and connector ownership boundaries currently forbid.
- AQ-COMPLEXITY-03 — medium — Complexity — `probeReviewWidget` (`deploy-core.ts:1025`) measured cyclomatic 12 by manual decision-point count (base 1; one `for`; one `catch`; four `if`; three control-flow ternaries; two `&&`) versus the advisory threshold of 10, inside the 11-15 justified band (McCabe/NIST); the eligibility gate and per-expectation validation added by this repair are the added decisions, and the smallest remedy is to extract the per-attempt observation builder.
- AQ-DRY-01 — low — DRY — the CSP-meta extraction block is still near-duplicated between `deploy-core.ts` `collectReviewCspOccurrences` and `verify-review-csp.ts:33` `metaPolicyTexts` (7 lines each, under both the 100-token and 10-line clone-family thresholds, so a qualitative near-clone rather than a qualifying family); the canonical contract module is deliberately import-free and cannot host a `node-html-parser` helper, so the smallest remedy is to leave it and hoist only if a third consumer appears.
- AQ-FUNCTION-SIZE-02 — low — Function size — `runReviewDeploy` (`deploy-core.ts:1114`) measures 87 physical lines versus the 50-line band (ESLint `max-lines-per-function`/Clean Code); the repair replaced its probe assignment with a discriminated evidence ternary without changing the span materially, and extracting evidence construction remains the smallest remedy.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity is `not measured`: no compatible analyzer is installed (`node_modules/.bin` holds only `cssesc`, `fxparser`, `he`, `jsesc`, `js-yaml`, `nanoid`, `parser`, `tsc`, and `tsserver`); the smallest optional analyzer that would produce it is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased Maintainability Index is `not measured`: Halstead volume was not computed and no analyzer is installed; a line-count proxy was not substituted.
- AQ-SPEED-01 — low — Execution speed — `bun run test:lens-connector` passed 73/73 within its declared 20,000 ms budget; no timing budget is declared for the other changed surfaces, so no verdict is claimed for them, and the hot-loop scan found one reused document parse, a fixed three-request-kind evaluation, and bounded three-attempt fetch retries with a five-redirect cap and no unbounded recomputation.
- AQ-COMPLEXITY-01 — resolved — Complexity — `haltReviewProbeFailure` (`deploy-core.ts:961`) remeasures at 7 (base 1; one `if`; one `||`; one `if`; one `if`; two `&&`) after this repair moved the ineligible-response branch into `haltIneligibleReviewResponse` at 2, both inside the band.
- AQ-COMPLEXITY-02 — resolved — Complexity — `sourceAllowsOrigin` (`integrations/lens/review-csp-contract.ts:166`) remeasures at 4 (base 1; two `if`; one `&&`) after `parseHostSource`, `hostMatches`, and `portAllowsOrigin` were extracted; the prior 11 no longer reproduces.
- AQ-SIZE-01 — resolved — Function size — `probeReviewWidget` measures 38 physical lines and `runReviewSiteVerification` 30, both inside the 50-line band.
- Dimensions with no exceedance in the repair range `6f508c79..0161cd84`: nesting (maximum measured depth 3 in the new redirect loops), signature width (no changed function exceeds three declared parameters), dead code (every new export — `ReviewProbePlacement`, `VerifiedReviewProbe`, `DryRunReviewProbe`, `ReviewAbsentProbe`, `VerifiedReviewProof`, `fetchReviewResponse`, `runReviewSiteVerification`, `verifyReviewPlacement`, `cliUrl`, and the `review-evidence-types.ts` matrix — has a named consumer or test, and no dependency was added), and Agent Markdown (`reference-index.md`, `quickref.md`, `SKILL.md`, `open-site-round.md`, `review-deploy.md`, and `README.md` keep one H1, unskipped heading order, and their prior length bands).

### Review - QA

- Last review date: 2026-08-07
- Checked by: mandatory independent QA reviewer
- Checker LLM: API reviewer; model label not exposed in this session
- Lifecycle commands: not run, per operator instruction
- Merge readiness: ready for independent issue checking
- Summary: Both deploy-halt repairs are verified: scalar context is typed, schema-valid, and persisted, and observed CSP refusal now outranks placement failure. The focused suite passes 99 tests with 498 expectations; the committed reference-index audit and final verification closure are complete.

#### Blocking Findings And Repair Checklist

- [x] Persist the required flat CSP refusal diagnostics in the deploy error artifact. Original defect: `probeReviewWidget` built `DeployHalt.context` with serialized `policies` and `failing_request_kinds`, but `writeFailure` dropped `error.context`, `DeployError` had no context member, and `deploy-error.schema.json` had no context shape.
  - [x] Add the closed scalar context projection to the TypeScript error contract and deploy-error schema, and copy `error.context` into `writeFailure` output without changing successful structured `widget_probe` evidence.
  - [x] Strengthen the `REVIEW_CSP_REFUSED` artifact test to assert the serialized policies and failing request kinds survive schema-valid persistence.
- [x] Classify every observed final-policy refusal as `REVIEW_CSP_REFUSED`, even when script placement is also invalid. Original defect: the refusal branch required `reviewPlacementValid`, so a response with missing/misplaced scripts plus `default-src 'none'` fell through to `REVIEW_WIDGET_PROBE_FAILED` and discarded the observed policies/failing kinds.
  - [x] Remove placement validity as a prerequisite for refusal classification while retaining `REVIEW_WIDGET_PROBE_FAILED` for placement failures with no CSP refusal.
  - [x] Add a focused combined-failure fixture that asserts refusal classification and diagnostic context when placement and CSP both fail.

#### Quality Audit Evidence

- [x] Reproduced the 20-file dirty inventory as 19 implementation surfaces plus this plan; no extra implementation surface, dependency, move, copy, or unrelated consumer edit was found.
- [x] Reproduced the 140-node diff-bounded AST inventory and unchanged metric ranges; the combined-failure test adds three function nodes. `probeReviewWidget` is McCabe 15: base 1, one loop, one catch, four `if` statements, five control-flow ternaries, and three short-circuit `&&` operators. Also reproduced `runGoLive` 16, `runBringUp` 13, function sizes 129/98/101/78/59, six-parameter `writeFailure`/`writeGoLiveEvidence`, and maximum nesting four.
- [x] Corrected the unsupported `verify-connector-fixtures.ts` nesting range from 0–1 to 0–2. The correction does not cross the depth-four threshold.
- [x] Reproduced the exact-line proxy at 388/989 (39.23%) and the 20/1,016 (1.97%) adapter-line calculation. The former 137/122 adapter token counts were not reproducible; TypeScript lexical scanning with trivia skipped produced 98/83, so the Quality Self-Check now records a qualitative near-clone rather than a qualifying 100-token clone.
- [x] Confirmed the cognitive-complexity and Maintainability Index `not measured` bases: no compatible Sonar analyzer is installed, and Halstead volume was not computed. No substitute metric was used.
- [x] Searched consumers for every new file, value export, public result type, schema branch, union reason, and halt code. No dead new dependency or representable CSP proof state was found; post-commit Knip/ts-prune remains optional.
- [x] Reproduced Agent Markdown bands and heading shape: 732-line indexed reference with contents, 83-line quick reference, 193-line skill body, 49-line subroutine, 228-line README with contents, and 22-line remediation note. README/module table parity and observation-only remediation wording were inspected directly.
- [x] Re-ran the connector suite at 52/52 in 900 ms against its 20,000 ms budget. Other surfaces have no declared timing budget; the fixed three-kind evaluation, three-attempt retries, and reused deploy document parse contain no unbounded hot-loop recomputation.
- [x] Reproduced the remaining advisory basis: two information-bearing changed code comments, no exact qualifying contiguous clone, intentional kit/README parity projections, and no Beck/Ousterhout red flag beyond the recorded near-clone and advisory complexity.

#### Verification Results

- [x] `bun run integrations:verify` — pass in 218 ms.
- [x] `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 99 pass, 0 fail, 498 expectations in 1.303 s.
- [x] `bun test integrations/tests/lens.test.ts` — 76 pass, 0 fail in 373 ms.
- [x] `bun run test:lens-connector` — 52/52 pass in 900 ms, under the 20,000 ms budget.
- [x] Narrow strict `tsc` over the three new TypeScript CSP leaves — exit 0.
- [x] Connector CLI transport probe against `https://127.0.0.1:1/` — three warned attempts, structured `ok: false`, exit 1 in 2.135 s.
- [x] `git diff --check` — pass.
- [x] Post-commit reference-index auditor — `bun issues/.scripts/audit-reference-index-drift.ts --worktree csp-contract-drift` completed with no drift rows or unscriptable reasons.
- [x] Full final command closure — corrected observing commands pass; the plan's broad `tsc` commands retain the recorded baseline-only exit 2 behavior with no errors attributable to the new or changed CSP surfaces.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: openai-codex/gpt-5.6-sol
- Addendum authored by: B
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Re-check found two false-success paths in the effective-CSP gates plus evaluator, deploy-classification, canonical-URL, evidence-contract, and grounding/doc drift. The focused suites pass, but they do not cover these browser-valid, runnable-boundary, or schema-invalid cases.

#### Fix Checklist

- [x] Make final-policy evaluation account for an enforced response-header `sandbox` directive. `evaluatePolicyOccurrences` currently certifies all three requests for a policy containing the exact Lens origins plus bare `sandbox`, although CSP sandboxing without case-insensitive `allow-scripts` prevents the injected scripts from executing. This violates D6/D7's effective-permission outcome and can recreate the original green-probe/blank-widget failure.
  - [x] For header occurrences only, make bare `sandbox` or `sandbox` without `allow-scripts` refuse `script-element`; preserve the directive byte-for-byte and do not treat meta-delivered `sandbox` as enforced.
  - [x] Add shared header cases for blocked sandbox and `sandbox allow-scripts`, then prove wrapper preservation plus deploy `REVIEW_CSP_REFUSED` and connector refusal/allow behavior.
- [x] Make the runnable connector gate reject unusable or redirected responses and expose a typed operational result. `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` returns `ok: true` and exit 0 for a fresh HTTP 500 with no CSP, follows redirects by default, and reports the requested URL without checking the final response origin. The fixture suite calls only `verifyReviewCsp`, so all 57 cases pass without executing this fetch/status/redirect/exit boundary. This violates D7's fresh deterministic staging-origin proof before review-link/state creation.
  - [x] Retry and then fail non-2xx responses and cross-origin redirects with structured context including requested URL, status, final URL/location, and bounded response body; do not certify another origin's response.
  - [x] Emit a discriminated result that lets `open-site-round.md` route transport/unusable HTTP to `SITE_HOST_UNREACHABLE` and malformed/refusing enforced policy to `WIDGET_CSP_REFUSED`, with recovery text appropriate to each class.
  - [x] Add deterministic injected-fetch coverage plus at least one subprocess fixture for CLI arguments, HTTPS boundary, retries, redirect/non-2xx handling, malformed/refused output, and exit status.
- [x] Separate single-policy parsing from response-header policy-list parsing. `assertPolicyText` rejects every comma, so a valid meta policy containing an unrelated host-source path such as `img-src https://cdn.example/assets/a,b` is rejected even though the wrapper preserves it and browsers treat the comma as path data. This violates the requirement to preserve unrelated sources and evaluate each final meta policy.
  - [x] Allow commas in `parsePolicy`; keep comma splitting and empty-entry rejection only in `parsePolicyList`.
  - [x] Replace the direct single-policy comma rejection test and add wrapper, canonical, deploy, and connector coverage for a comma-bearing unrelated meta directive.
- [x] Make source-expression handling browser-valid and source-order deterministic. `hostSourcePattern` rejects CSP-valid nonempty labels with leading/trailing hyphens, and `governing.sources.some(...)` short-circuits parsing: `https://bad..example` or `https://-cdn.example` before the exact Lens origin throws, while the same source after it is never inspected and the policy passes. This conflicts with the canonical evaluator and deterministic malformed-input contract.
  - [x] Accept CSP host labels made from nonempty `[A-Za-z0-9-]+` segments while retaining typed rejection of empty dot-delimited labels and malformed wildcard placement.
  - [x] Validate/evaluate every governing source before permission aggregation so malformed-input classification does not depend on source order.
  - [x] Add before/after-exact-origin cases for a valid hyphen-edge source and a malformed dot-delimited source across the canonical, deploy, and connector suites.
- [x] Preserve deploy-probe failure precedence for response eligibility. `haltReviewProbeFailure` classifies a 503 `text/plain` response carrying `default-src 'none'` as `REVIEW_CSP_REFUSED`, masking the primary HTTP/content-type failure and misdirecting remediation. D6 requires CSP refusal to outrank script placement on a served review document, not availability/media-type failures.
  - [x] Require status 200 and HTML before CSP refusal/syntax classification; retain CSP precedence over placement failures for eligible 200 HTML responses.
  - [x] Add 503 and non-HTML restrictive-CSP fixtures plus the existing 200 HTML placement-and-CSP combined case.
- [x] Bind each serialized CSP verdict to its canonical request-kind contract. `ReviewCspVerdict` and `deploy-log.schema.json` currently allow any `required_origin` and any string `governing_directive`, so schema-valid evidence can claim that `script-element` was proved against the API origin through `img-src`. This violates D1's single canonical request-kind/origin/fallback-chain contract at the durable evidence boundary.
  - [x] Define `ReviewCspVerdict` as a request-kind-discriminated union whose `required_origin` is the corresponding canonical literal and whose `governing_directive` is limited to that request kind's fallback chain plus `null`.
  - [x] Mirror those three branches in `#/$defs/reviewCspVerdict` with closed `oneOf`/`const`/enum constraints.
  - [x] Add negative schema tests for mismatched origins, unrelated directives, and another request kind's directive, plus a full persistence test with nonempty policies and verdicts.
- [x] Remove impossible review proof combinations from the TypeScript and JSON-schema contracts. `ReviewDeployEvidence.dry_run` is a boolean while every action reuses the same `reviewWidgetProbe` union, so live review can carry `review_absent`, dry-run review can carry `verified`, and review-off can carry `dry_run` or `verified`. Producers currently behave correctly, but the closed durable boundary accepts states that contradict D6 and the acceptance criteria.
  - [x] Split common placement fields from `VerifiedReviewProbe`, `DryRunReviewProbe`, and `ReviewAbsentProbe`; discriminate review-deploy evidence by `dry_run` and give review-off only the absent proof type.
  - [x] Apply the same conditional branches in `deploy-log.schema.json` without weakening `additionalProperties: false`.
  - [x] Add negative TypeScript/schema fixtures for every invalid action/dry-run/proof cross-product and retain positive producer-path tests.
- [x] Bind connector script-placement proof to the canonical script URLs. `open-site-round.md` and `verify-connector-fixtures.ts` re-inline `widget-runtime.js` and `widget.js`; the fixtures build and check the same duplicated literals, so they stay green if `REVIEW_RUNTIME_URL` or `REVIEW_WIDGET_URL` changes. This leaves D1's original contract-drift class in the executable connector gate.
  - [x] Move placement verification into an importable runnable boundary using the canonical URL constants and have the round invoke it; use the constants in fixture HTML/selectors.
  - [x] Add a parity assertion proving the procedure cannot retain stale URL selectors.
- [x] Refresh grounding and published summary surfaces to current live behavior. The planning plan still describes the pre-repair README, header-blind wrapper, presence-only connector gate, duplicated deploy URLs, old schema versions, and absent index row as current; the implementation plan still calls the completed index audit pending and records resolved `'strict-dynamic'`/wildcard-port divergences, while omitting the canonical evaluator and runnable verifier from `## Grounding Anchors`. Live `quickref.md`, the connector skill summary, the README built-site overview, and parent reference-index rows also omit the mandatory effective-CSP proof. Active grounding makes stale anchors/tensions and index/doc summaries blocking.
  - [x] Add `integrations/lens/review-csp-contract.ts` and `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` as primary implementation anchors and refresh both plans' current-state tension markers without deleting useful historical evidence.
  - [x] Update the quick reference, connector skill summary, README built-site overview, and affected parent index rows to name placement plus fresh effective-CSP proof without duplicating the algorithm.
  - [x] Re-run the reference-index auditor and the focused documentation parity checks.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-04 — medium — Complexity — `sourceAllowsOrigin` and `recordReviewCspCases` each measure McCabe 11 versus the advisory threshold of 10 (manual AST decision-point count); extract a port/source validation helper and split fixture assertion responsibilities while repairing the blocking evaluator cases.
- AQ-FUNCTION-SIZE-02 — low — Function size — changed `runReviewDeploy` measures 78 physical lines versus the 50-line band; extract evidence construction if the repair increases it further.
- AQ-DUPLICATION-02 — low — Duplication — the deploy and connector CSP-meta adapters are 10 lines each but measure 98/83 lexical tokens, below the 100-token clone-family threshold; retain the separate ownership boundaries unless a third consumer appears.
- AQ-DUPLICATION-01 — low — Duplicate density — the recorded whitespace-normalized added-line proxy is 477/1,166 repeated occurrences (40.91%) versus the 3% band, but schema punctuation intentionally overcounts and no exact contiguous family reaches both 100 tokens and 10 lines; use a role-aware clone analyzer before promoting a consolidation.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no compatible SonarJS analyzer is installed; ESLint with `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-MI-01 — low — Maintainability Index — not measured because Halstead volume was not computed and no compatible TypeScript MI analyzer is installed; do not substitute a line-count proxy.
- AQ-SPEED-02 — low — Execution speed — the connector suite passed 57/57 under its 20,000 ms budget, while no timing budget exists for the other changed surfaces; fixed three-kind and three-attempt loops show no unbounded recomputation, and the smallest remedy is a declared benchmark only if performance becomes a requirement.
- No additional changed-surface threshold breach was found for nesting, signature width, dead exports/files/dependencies, or Agent Markdown length/heading/contents bands; pre-existing `runGoLive`, `runBringUp`, and six-parameter writer debt was not worsened and is excluded by diff applicability.

### QA Repair Re-Review

- Last review date: 2026-08-07
- Checked by: mandatory independent QA reviewer
- Checker LLM: API reviewer; model label not exposed in this session
- Lifecycle: control-root phase retained at `C-fix`; Review A/B authorship and verdict prose preserved for reviewer refresh
- Summary: Review A and the TypeScript portion of Review B are verified, but Review B's host-source matcher remains incomplete for malformed dot-delimited hosts. The inert dirty worktree plan copy was excluded from implementation evidence and was not edited.

#### Blocking Finding

- `integrations/lens/review-csp-contract.ts` `hostSourcePattern` accepts malformed scheme-qualified hosts such as `https://lens..tamdoma.ai`, `https://.tamdoma.ai`, `https://tamdoma.ai.`, and `https://*..tamdoma.ai`; direct evaluation returns `allowed: false` instead of throwing `ReviewCspSyntaxError`. Tighten the bounded host grammar to nonempty dot-delimited labels (including the wildcard-prefix form) and add a deterministic malformed-host test before closing Review B's matcher subcheck.

#### Repair Verification

- Governing script-element policies containing case-insensitive `'strict-dynamic'` now refuse conservatively; the unchanged shared case reaches reconciler parity, deploy `REVIEW_CSP_REFUSED`, and connector refusal coverage.
- Content-less CSP meta elements remain byte-identical in the wrapper and contribute no policy in deploy or connector proof.
- Bounded host-source checks pass omitted scheme, wildcard host, `https://*`, wildcard port, explicit/default port, and root/applicable path forms, but malformed dot-delimited scheme-qualified hosts remain untyped as recorded above.
- The typed fetch fixture removes implementation-authored broad-check errors: exact base `e5c27f` has 157 TypeScript error headers, repaired head has 156, and zero headers originate on lines added since that base.
- Focused verification passed: deploy-core 100/100 with 527 expectations, Lens 78/78 with 300 expectations, connector 57/57 in 654 ms, `integrations:verify`, and `git diff --check`.
- Quality repair verification measured `probeReviewWidget` at McCabe 8 and 35 lines, `haltReviewProbeFailure` at 8 and 27 lines, and the split Lens CSP describes at 44/44/34/15 lines; the final-range exact-line proxy is 477/1,166 (40.91%) and the adapter proxy is 20/1,204 (1.66%).
- Standing high/medium scope is explicit in the Quality Self-Check for pre-existing `runGoLive`, pre-existing `runBringUp`, pre-existing six-parameter writers, and the intentionally reusable wider `reviewWidgetProbe` proof union; every union branch has a producer and focused test.

#### Host-Source Repair Re-Review

- Direct evaluation now throws `ReviewCspSyntaxError` for the malformed port and all four malformed dot-delimited scheme-qualified hosts, while omitted-scheme, wildcard-host, scheme-wide wildcard, wildcard-port, explicit/default-port, and root-path forms remain allowed.
- Verification passed: canonical Lens 78/78 with 300 expectations, deploy-core 100/100 with 527 expectations, connector 57/57, `integrations:verify`, strict source-only CSP typecheck, and `git diff --check`. Review A and Review B now have no open checklist boxes; lifecycle remains at `C-fix` for reviewer verdict refresh.

### Current Implementation QA Repair Closure

- Last review date: 2026-08-07
- Checked by: mandatory independent QA reviewer, followed by parent repair verification
- Checker LLM: openai-codex/gpt-5.6-sol
- Lifecycle: retained at `C-fix` pending parent commit/auditor/status closure
- Summary: Independent QA confirmed seven of nine latest Review-B groups and found a connector non-HTML false-success path, deploy cross-origin proof drift, incomplete subprocess/context coverage, and stale authoritative grounding. The parent repaired all four findings without changing Review A/B verdict prose.

#### Repair Verification

- Connector fetches now require 2xx HTML, retry typed unusable responses, follow only bounded same-origin redirects, and return `SITE_HOST_UNREACHABLE` with requested URL, status, final URL/location, and bounded body context for non-HTML, non-2xx, transport, and cross-origin failures.
- Injected and subprocess fixtures cover arguments/HTTPS, 503 retry, 200 non-HTML, cross-origin redirect, malformed policy, refusing policy, structured output, and exit 1.
- Deploy review proof now manually follows bounded same-origin redirects and rejects/retries cross-origin redirects before HTML/CSP evaluation, retaining structured scalar failure context instead of persisting proof for another origin.
- Both authoritative plans now include the canonical evaluator and runnable verifier anchors, mark historical tensions as resolved/current, and refresh quality facts without deleting history.
- Final verification: deploy-core 104/104 with 603 expectations; Lens 81/81 with 309 expectations; connector 73/73 in 7.665 s under 20 s; `integrations:verify`, narrow strict CSP/evidence typecheck, and `git diff --check` pass. Broad hook gates retain only the four documented pre-existing lifecycle TypeScript baseline errors.
- Final disposition: implementation is ready for independent issue checking; commits `a33ea1b7` and `0161cd84` and the clean post-commit reference-index audit complete parent closure.

## Addendum Log

- 2026-08-07: Scaffolded during portable seed import. Not yet populated; planning phase is `P-draft`.
- 2026-08-07: Automatic implementation round-2 classification found four observable contract forks after round 1 and froze them for symmetric slot responses before synthesis.
- 2026-08-07: **Fork F1 — planning amendment location.** Quoted claims: slot B, "Both are observable contract forks and must be resolved through planning amendments rather than hidden as execution choices"; slot A, "the implementation synthesis records both corrections explicitly." Consequence: a literal planning-to-implementation join versus avoiding an amendment step. Disposition: both slots selected the planning amendment in round 2; D2, D3, D6, their affected checklist items, and acceptance criteria were corrected without changing decision identities.
- 2026-08-07: **Fork F2 — integration module static proof.** Quoted claims: slot B, "`bun test integrations/tests/lens.test.ts` executes the module; it is not a static typecheck"; slot A proposed the Bun test as the corrected binding. Consequence: explicit static coverage versus execution-only coverage. Disposition: require both a bounded raw `tsc --noEmit` invocation over the integration module and its test, and the focused Bun test.
- 2026-08-07: **Fork F3 — schema version signal.** Quoted claims: slot B said affected evidence variants "should move together to `2.1.0`"; slot A said holding at `2.0.0` was defensible while identifying the deploy-error enum as the same version question. Consequence: explicit serialized-contract signaling and fixture churn versus retaining versions across changed closed shapes. Disposition: repository history in commit `8cbdb147` superseded both frozen choices: bump every deploy-log variant in lockstep to `3.0.0` for the new required shape and bump deploy-error additively to `1.2.0`.
- 2026-08-07: **Fork F4 — review-absent evidence payload.** Quoted claims: slot A, "let the review-absent variant still carry the policies it observed"; slot B chose `not-required` with closed dry-run and review-absent reasons without retained policies. Consequence: retaining diagnostics versus a uniform minimal skipped-proof contract. Disposition: use a reason-only `not-required` branch for both paths, following existing skipped-proof precedent; do not add review-absent policy payload that no acceptance criterion consumes.
- 2026-08-07: Applied the corrective planning amendment, synthesized the implementation execution brief, incorporated the advisory quality constraints, and prepared the plan for implementation-plan fidelity audit.
- 2026-08-07: Fidelity repair attempt 1 addressed audit mismatches M1-M3 without amending planning: added D9's blocked-logo gate fixture and acceptance criterion, incorporated the Beck/Ousterhout Elegance scan, and incorporated Agent Markdown length and table-of-contents bands. Prepared the repaired revision for a fresh slot-A fidelity audit.
- 2026-08-07: Refreshed implementation synthesis after fidelity repair attempt 1. Re-read both implementation positions and rebuttals, retained all prior fork dispositions, confirmed the repair adds no new decision or scope, clarified that the existing connector fixture suite retains its 20,000 ms budget, and routed the repaired plan to a fresh independent fidelity audit.
- 2026-08-07: Implementation quality/bookkeeping pass inventoried the 20 dirty files, recorded Tier-2 Markdown and reproducible measurement evidence, checked verified implementation items, and left the pre-commit reference-index auditor closure for the parent.
- 2026-08-07: Parent closure committed 19 implementation files, passed the committed reference-index audit, and completed final verification with only the documented baseline TypeScript debt remaining.
- 2026-08-07: Mandatory independent QA reviewed all 19 implementation surfaces, reproduced the quality audit, corrected unsupported nesting/adapter-token evidence, and left two deploy-halt contract repairs open before the parent-owned auditor.
- 2026-08-07: Mandatory independent QA re-review verified both deploy-halt repairs, reproduced McCabe 15 and the 140-node inventory, passed the focused suite at 99/99 with 498 expectations, and passed `git diff --check`; parent-owned auditor items remain open.
- 2026-08-07: Contract review by slot A (checker LLM `claude-opus-5[1m]`, addendum authored by A). Reproduced `integrations:verify`, deploy-core 99/99, lens 76/76, connector 52/52, the reference-index auditor (no drift rows), and the skills typecheck baseline (no new errors). Three required fixes recorded: `'strict-dynamic'` false-allow in the canonical evaluator, wrapper meta adapter throwing on a content-less CSP meta, and the implementation completion record living only in the never-committed worktree plan copy. Advisory pass recorded six items and two `not measured` disclosures. Verdict: not yet merge-ready; `C-ready -> C-fix`.
- 2026-08-07: Contract review by slot B (checker LLM `openai-codex/gpt-5.6-sol`, addendum authored by B). Independently reproduced the active `'strict-dynamic'` and content-less-meta findings; added required fixes for valid wildcard-port host-source evaluation/classification and five TypeScript errors on implementation-authored test lines. Reconciled implementation checkoffs, Quality Self-Check, QA evidence, and history from the inert worktree plan while preserving slot A byte-for-byte. Verdict: not yet merge-ready; phase held at `C-fix`.
- 2026-08-07: Mandatory independent QA repair re-review (API reviewer; model label not exposed) verified Review A and Review B's TypeScript repair, reproduced 100 deploy/78 Lens/57 connector passes and exact-base TypeScript 157→156 with zero added-line errors, but left Review B's host matcher open because malformed dot-delimited scheme-qualified hosts do not throw `ReviewCspSyntaxError`; phase retained at `C-fix`.
- 2026-08-07: Mandatory independent QA host-source repair re-review verified typed rejection of the malformed port and four malformed dot-delimited hosts, preserved every required valid host-source form, passed Lens/deploy/connector/integration verification, and closed the final two Review B checklist boxes; no Review A/B checkbox remains open.
- 2026-08-07: Parent repair closure committed eight implementation files as `6f508c79`, passed the post-commit reference-index audit with no drift rows or unscriptable reasons, recorded `repair.execute` complete, and advanced the issue to `C-ready`.
- 2026-08-07: Re-check by slot A (checker LLM `claude-opus-5[1m]`, addendum authored by A). Verified all three slot-A required fixes by direct evaluator runs (`'strict-dynamic'` refused, wildcard-port allowed, four malformed dot-delimited hosts typed) and content-less-meta skips across wrapper, deploy, and connector; reproduced deploy-core 100/100 with 527 expectations, lens 78/78 with 300 expectations, connector 57/57, `integrations:verify`, the reference-index auditor (no drift rows), and the skills typecheck at 156 headers versus 157 at base with none on added lines. No reviewer subsection retains an open required item. Advisory pass recorded five open items, two resolutions, and two `not measured` disclosures. Verdict: merge-ready.
- 2026-08-07: Re-check by slot B (checker LLM `openai-codex/gpt-5.6-sol`, addendum authored by B). Recorded seven required findings covering sandbox and connector false-success paths, canonical evaluator/parser and URL drift, deploy failure precedence, and stale grounding/docs; advisory pass recorded eight `AQ-` items with cognitive complexity and Maintainability Index not measured and no nonconnector timing budgets. Verdict: not yet merge-ready; target phase `C-fix`.
- 2026-08-07: Slot-B follow-up reconciliation (checker LLM `openai-codex/gpt-5.6-sol`, addendum authored by B) independently confirmed the late deploy-contract review: added required canonical-verdict and impossible-proof-state repairs, retained the already-recorded deploy precedence and quick-reference findings, and removed `AQ-DEAD-STATES-01` from advisory duplication because the same evidence independently proves a blocking closed-contract defect. Phase remains `C-fix`.
- 2026-08-07: Mandatory implementation QA reviewed the latest Review-B repair, confirmed seven of nine groups, and found connector non-HTML eligibility, deploy final-origin binding, subprocess/context coverage, and authoritative grounding gaps. Parent repair closed all findings; final focused verification passed at 104 deploy, 81 Lens, and 73 connector cases, with the committed index audit retained for parent closure.
- 2026-08-07: Parent implementation closure committed the repair as `a33ea1b7`, added the auditor-requested shared-case index row as `0161cd84`, and reran the committed reference-index auditor with no drift rows or unscriptable reasons.
- 2026-08-07: Re-check by slot A (checker LLM `claude-opus-5[1m]`, addendum authored by A) over the `6f508c79..0161cd84` repair range. Verified every Review-B required fix by direct adversarial evaluation (header-only `sandbox` refusal including uppercase and `allow-forms`-only, meta `sandbox` correctly ignored, `'strict-dynamic'` refusal, comma-bearing meta path accepted, order-independent malformed-host throw, wildcard port and scheme-wide `https:` allowed, multi-policy conjunction) plus source inspection of the connector fetch/redirect/status boundary, deploy response-eligibility precedence, the request-kind-discriminated `reviewCspVerdict` schema, the discriminated review evidence union, the canonical-URL parity assertion, and the connector halt/subroutine/index rows. Reproduced deploy-core 104/104 with 603 expectations, Lens 81/81 with 309 expectations, connector 73/73, `integrations:verify`, and the reference-index auditor with `rows: []` and `unscriptable_reasons: []`. No present reviewer subsection retains an open required item. Advisory pass recorded seven open items, three resolutions, and two `not measured` disclosures. Verdict: merge-ready.
