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

- [ ] Add import-free `integrations/lens/review-csp-contract.ts` exporting the two script URLs, three fixed origins, typed request kinds, fallback chains, ordered policy representation, `parsePolicy`, policy-list parsing, and evaluation. Preserve first-occurrence directive semantics, case-insensitive directive names, source order, unrestricted absent chains, and deterministic malformed-input failure. Basis: D1, D2, D4. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts && bun test integrations/tests/lens.test.ts`.
- [ ] Add one test-owned case table under `.claude/skills/dev-cf-workers-deploy/test/` with named inputs and expected effective directives/output policies for absent chains, default-only chains, explicit base/element directives, `'none'`, duplicate directives, mixed casing/spacing, multiple policies, unrelated directives, report-only, and already-reconciled input. Basis: D2, D3, D4, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` imports the table for reconciler and parity cases, and `bun run test:lens-connector` imports it for connector cases.
- [ ] Replace `deploy-core.ts` local script URL constants with D1 imports and add literal parity assertions for the kit copy. Basis: D1, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts && bun run integrations:verify`.

### Stage 2 — Wrapper reconciliation

- [ ] Export a dependency-free pure `reconcilePolicy(policyText)` from `kit/lens-review-worker.mjs`. Widen the first request-specific governing directive; for default-only chains synthesize `script-src`, `style-src`, or `connect-src` from default sources plus the one required origin; leave `default-src` byte-identical; remove `'none'` only from a request-specific output list. Basis: D2, D3, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` covers exact outputs, first-duplicate behavior, preservation, deterministic directive order, and second-pass idempotence.
- [ ] Reconcile every enforced response-header policy by separating the Fetch-combined CSP policy list, mapping the pure reconciler, and rejoining policies without merging their directives. Leave `content-security-policy-report-only` untouched and document the CSP list-separator assumption beside the adapter. Basis: D3, D4. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers two simultaneous enforced policies, report-only-only, and header-plus-meta cases.
- [ ] Add the CSP meta adapter using `meta[http-equiv]`, a case-insensitive `Content-Security-Policy` value check, `getAttribute("content")`, the pure reconciler, and `setAttribute("content", ...)`. Basis: D3, D4. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers multiple meta policies and ignores non-CSP meta tags.
- [ ] Extend `FixtureElement`/`FixtureHtmlRewriter` only with `getAttribute`, `setAttribute`, and the selector behavior required by the meta adapter; state its fidelity limit and keep the algorithm tests on `reconcilePolicy`. Basis: D4, D5. Verify: the existing exactly-once wrapper test remains assertion-identical and new meta adapter tests fail if attribute plumbing is removed.
- [ ] Preserve non-HTML response identity, duplicate-script removal, head/body placement, unrelated directives/source lists/order, and wrapper byte-parity enforcement. Basis: D3, D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/` passes existing passthrough/injection/mismatch tests plus a preservation property over every shared case.

### Stage 3 — Deploy proof, schemas, and halts

- [ ] Add a closed `csp_proof` union to `ReviewDeployEvidence["widget_probe"]`: `{ status: "verified", policies, verdicts }` or `{ status: "not-required", reason: "dry_run" | "review_absent" }`. Keep existing script-count/placement fields. Basis: D4, D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json` identifies every coupled literal, and `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` validates all union branches.
- [ ] Refactor policy collection to reuse the document parse already needed for script inspection, collect header and meta occurrences with source/index identity, and evaluate every policy/request-kind pair through D1. Basis: D2, D4, D6. Verify: focused deploy-core fixtures cover no policy, permissive policy, one refusing policy among several, meta-only refusal, first duplicate directive, and unrestricted chains.
- [ ] Require `verified` only for `expected: "present"`; emit `not-required: dry_run` without a fetch and `not-required: review_absent` on successful review-off proof. Do not attach policies to either non-required branch. Basis: D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` proves restrictive review-off still succeeds when scripts are absent and dry-run contains no fabricated observations.
- [ ] Add deploy halt `REVIEW_CSP_REFUSED` to `HALT_CODES`, the deploy-error enum, quick reference, retry diagnostics, and focused tests. Serialize policies/failing request kinds into flat halt context while retaining structured values in successful `widget_probe` evidence. Basis: D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json && bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` distinguishes policy refusal from `REVIEW_WIDGET_PROBE_FAILED` and validates the error artifact.
- [ ] Replace all deploy-log `2.0.0` schema/type/evidence/test literals with `3.0.0`, including unchanged action variants; replace deploy-error `1.1.0` literals with `1.2.0`; update every affected fixture atomically. Basis: D6. Verify: `grep -R '"2\.0\.0"' .claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` returns no stale deploy-log generation, the equivalent `1.1.0` grep returns no stale deploy-error generation, and `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` passes every schema assertion.

### Stage 4 — Connector re-proof

- [ ] Add importable `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` with a pure response verifier plus `import.meta.main` CLI wrapper. It fetches the URL itself, uses D1 evaluation, emits structured JSON, and exits nonzero on transport, malformed policy, or refusal. Basis: D7. Verify: `bunx tsc --noEmit -p tsconfig.skills.json && bun run test:lens-connector`.
- [ ] Import the verifier into `verify-connector-fixtures.ts` and drive allowed, blocked, meta-only, multi-policy, absent-policy, and first-duplicate cases from the shared table without model-authored parsing. Basis: D4, D7. Verify: `bun run test:lens-connector` passes within its existing timing budget and fails when verifier fallback semantics are altered.
- [ ] Add an optional-logo boundary case to the shared table and connector fixtures: the enforced policy allows all three required Lens request kinds while `img-src` refuses a representative partner `session.logoUrl`, and the CSP gate still passes without evaluating or requiring that image origin. Basis: D9. Verify: `bun run test:lens-connector` fails if the verifier adds the partner logo to the required origin set or treats its refusal as a gate failure.
- [ ] Register `WIDGET_CSP_REFUSED` in `CONNECTOR_HALT_CODES` and the `dev-lens-connector` halt table. Rewrite `open-site-round.md` step 3 to require exactly-once placement plus successful runnable CSP proof before review-link or state creation. Basis: D7. Verify: `bun run test:lens-connector` and direct inspection confirm the script path, halt code, recovery, and failure ordering agree.

### Stage 5 — Published contract, rollout, and index

- [ ] Rewrite `integrations/lens/README.md` `## CSP Requirements` as a three-row origin/request-kind table derived from D1; explain element overrides, default fallback, wrapper-mediated no-consumer-change behavior, and optional blocked partner branding. Remove `'unsafe-inline'`, singular `<widget-origin>`, strict-CSP unsupported, `font-src`, and broad image guidance. Basis: D8, D9. Verify: `bun test integrations/tests/lens.test.ts` asserts exact module/table parity and the optional-logo boundary, and fails on an isolated README origin or boundary edit.
- [ ] Update `integrations/lens/CSP-REMEDIATION.md` with observed runtime completion only, citing the inspected runtime and explicitly withholding Lens-team sign-off. Basis: D8. Verify: inspection confirms the note records observation rather than ownership or approval.
- [ ] Add the rollout note that existing consumers rerun deploy `prep` to reinstall the wrapper before review deployment; retain `REVIEW_WRAPPER_MISMATCH` as the enforcing halt and name the remedy. Basis: D5. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` keeps mismatch behavior and inspection finds both halt code and `prep` remedy.
- [ ] Add reference-index rows for `review-csp-contract.ts`, `verify-review-csp.ts`, and `deploy-core.ts`; update wrapper and open-site-round rows to their post-change contracts. Basis: D10. Verify: inspect the integration row directly because `integrations/` is outside configured scopes, then run `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift` for indexed changed paths.

### Stage 6 — Regression and advisory quality closure

- [ ] Run the focused suites after each owning stage, then the final command in dependency order. Basis: D1, D2, D3, D4, D5, D6, D7, D8, D9, D10. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts && bunx tsc --noEmit -p tsconfig.skills.json && bun run integrations:verify && bun test .claude/skills/dev-cf-workers-deploy/test/ && bun test integrations/tests/lens.test.ts && bun run test:lens-connector && bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`.
- [ ] Produce the implementation Quality Self-Check over changed surfaces: inventory files/symbols; measure cyclomatic complexity, nesting, function size, parameters, and duplicate density; record cognitive complexity/maintainability as measured or `not measured`; scan unused exports and hot loops; apply the Beck/Ousterhout elegance scan qualitatively by kind; record the connector fixture suite's 20,000 ms budget and the absence of a separate budget for other changed surfaces; audit changed Markdown length bands, table-of-contents needs, heading shape, and machine-parsed text. Basis: D1, D3, D5, D6, D7, D8, D9, D10. Verify: the implementation completion report contains reproducible methods, values, thresholds, qualitative evidence, `AQ-` IDs for exceedances, and no fabricated metrics.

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
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - current byte-copied injection wrapper and reconciliation target
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - wrapper install/parity, script probe, dry-run, review-off, and evidence producers
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - deploy evidence/error literal types
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - closed deploy evidence union and lockstep version target
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - closed halt enum and minor-version target
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - wrapper fixture seam and real schema-validation gate
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and `kit/quickref.md` - deploy halt inventories
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts` - importable pure probe plus CLI precedent
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - deterministic connector fixture owner and timing budget
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` - script-presence gate to strengthen
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` and `.claude/skills/dev-lens-connector/SKILL.md` - connector halt inventories
- `integrations/lens/write-commands.ts` - dependency-free canonical leaf precedent
- `integrations/tests/lens.test.ts` - Lens deep-import and parity assertion home
- `integrations/verify.ts` - actual runner-only integration import boundary
- `package.json`, `tsconfig.hooks.json`, and `tsconfig.skills.json` - bounded typecheck and verification coverage
- Git commits `8cbdb147` and `f06b5b58` - deploy schema generation and review-variant history

## Doc/Code Tensions

- **Planning decision text vs preservation/observability intent (resolved).** Pre-amendment D2/D3 widened `default-src`, and D6 asked a post-transform probe for history. The planning amendment now states the executable contract and preserves D identities.
- **Verification script names vs observed coverage (diverged).** `hooks:typecheck`, `docs:audit-drift`, `test:schema-version-gate`, and `test:schema-version-bumps` do not observe several surfaces their planning checklist formerly cited. This plan uses bounded typechecks, focused schema tests, and the direct index auditor.
- **Schema index row vs live path restriction (diverged).** The reference-index row for `run-producer-gate.ts` describes schema candidates generally, while the live Git pathspec is `.claude/schemas/` only. Deploy-owned schemas remain outside it.
- **Wrapper/index and connector/index rows vs planned behavior (expected drift until implementation).** Current rows describe injection and presence proof only; D10 updates them after reconciliation and functional proof land.
- **Deploy evidence generation vs frozen F3 choices (resolved by history).** The frozen brief offered selective minor bump or no bump. Commit `8cbdb147` establishes lockstep major deploy-log generations for required-shape changes and minor deploy-error generations for additive enum changes; synthesis uses `3.0.0` and `1.2.0`.
- **README strict-CSP claim vs evaluator semantics (diverged).** `integrations/lens/README.md` `## CSP Requirements` removed the former "strict-CSP compatibility is not supported yet" statement and now presents wrapper reconciliation as sufficient, but `evaluate` in `integrations/lens/review-csp-contract.ts` treats a host source as permitting the request even when the governing `script-src` carries `'strict-dynamic'`, under which browsers ignore host sources. Resolve in code (refuse) rather than by re-weakening the README.

## Review Addendum

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (session-reported model)
- Addendum authored by: A
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Contract coverage is otherwise complete and every named verification command reproduces clean, but the canonical evaluator certifies a `'strict-dynamic'` policy that still blocks the widget, the wrapper's meta adapter throws on a content-less CSP meta, and the implementation completion record exists only in the never-committed worktree copy of this plan.

#### Fix Checklist

- [ ] Refuse `'strict-dynamic'` script policies instead of certifying them. `integrations/lens/review-csp-contract.ts:109` `sourceAllowsOrigin` / `:124` `evaluate` return `allowed: true` for `script-src 'strict-dynamic' 'nonce-abc' https://lens.tamdoma.ai`, and `reconcilePolicy` leaves that policy byte-identical because the origin is already present. Browsers ignore host sources under `'strict-dynamic'`, so the injected non-nonced `<script src>` is blocked while the deploy gate records `csp_proof.status: "verified"` and the connector gate reports `ok: true` — the "passed every script-injection check while the widget rendered nothing" failure this issue exists to remove (Deliverables: "Extend deploy evidence and failure classification to prove final effective permission"; Acceptance: "every final policy must pass all three request kinds").
  - [ ] In `evaluate`, treat a governing directive in the `script-element` chain whose sources contain `'strict-dynamic'` (case-insensitive) as not allowing the required origin.
  - [ ] Add a `strict-dynamic-script-src` row to `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` with `connector: { headerPolicyCount: 1, expectedAllowed: false }` and an unchanged `expectedOutputPolicies` entry, so the reconciler-parity, deploy-probe, and connector suites all cover it.
  - [ ] Confirm `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `bun test integrations/tests/lens.test.ts`, and `bun run test:lens-connector` pass with the new case.
- [ ] Stop failing the served review response on a content-less CSP `<meta>`. `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `reconcileMetaPolicy` throws `Content-Security-Policy meta element is missing content` inside the `HTMLRewriter` element handler, which errors the streamed review response for markup browsers simply ignore; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:855` `collectReviewCspOccurrences` and `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts:28` throw on the same input. A CSP meta without `content` enforces nothing (plan constraint: "Preserve non-HTML passthrough, exactly-once injection, report-only policy, and unrelated directives").
  - [ ] Return early from the wrapper meta adapter when `getAttribute("content")` yields no value, leaving the element untouched.
  - [ ] Skip the same element in `collectReviewCspOccurrences` and `verify-review-csp.ts` so all three surfaces agree that a content-less CSP meta contributes no policy.
  - [ ] Update the `review-csp-malformed-meta` connector fixture in `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` to assert the skip, and add a wrapper test asserting the content-less meta survives byte-identical.
- [ ] Persist the implementation completion record in this control-root plan. Every Stage 1-6 checklist item here is still unchecked and this file carries no `### Quality Self-Check` and no QA review; that content exists only in `issues/worktrees/csp-contract-drift/issues/open/csp-contract-drift/implementation/plan.md`, which `issues/.scripts/auto-commit-if-dirty.ts:29` excludes from every commit (finalize commit `2c92feb4` touched 19 files, none under `issues/`), so it is destroyed when the worktree is pruned (Stage 6: "the implementation completion report contains reproducible methods, values, thresholds, qualitative evidence, `AQ-` IDs for exceedances").
  - [ ] Copy the verified checklist checkoffs, the `### Quality Self-Check` block, the QA reviewer subsection, and the four new `## Addendum Log` lines from the worktree copy into this file.
  - [ ] Merge rather than overwrite: preserve this `### Review - A` subsection and the existing `## Addendum Log` history.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `probeReviewWidget` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:894`) measured cyclomatic 14 by manual decision-point count (base 1; one `for`; one `catch`; four `if`; four `&&`; four control-flow ternaries) versus the advisory threshold of 10, inside the 11-15 justified band (McCabe/NIST); extract the post-loop halt-classification tail into a named function.
- AQ-SIZE-01 — low — Function size — the same `probeReviewWidget` body spans 57 physical lines (`deploy-core.ts:898-955`) versus the 50-line band (ESLint `max-lines-per-function`); the same extraction resolves it.
- AQ-DRY-01 — low — DRY — the CSP-meta extraction block is near-duplicated between `deploy-core.ts:855` `collectReviewCspOccurrences` and `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts:23` `metaPolicyTexts` (about 10 lines, under the 100-token clone-family threshold, so a qualitative near-clone rather than a qualifying family); the canonical contract module is deliberately import-free and cannot host a `node-html-parser` helper, so the smallest remedy is to leave it and hoist only if a third consumer appears.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity is `not measured`: no compatible analyzer is installed (`node_modules/.bin` contains no `eslint`, `sonarjs`, `jscpd`, `knip`, or `ts-prune`); the smallest optional analyzer that would produce it is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased Maintainability Index is `not measured`: Halstead volume was not computed and no analyzer is installed; a line-count proxy was not substituted.
- AQ-SPEED-01 — low — Execution speed — `bun run test:lens-connector` passed 52/52 within its declared 20,000 ms budget; no timing budget is declared for the other changed surfaces, so no verdict is claimed for them, and the hot-loop scan found one reused document parse, a fixed three-request-kind evaluation, and a fixed three-attempt fetch retry with no unbounded recomputation.
- Dimensions with no exceedance: dead code (every new export, schema branch, union reason, and halt code has a named consumer or test), nesting (maximum depth 4), signature width (no new function exceeds three parameters), and Agent Markdown bands (`integrations/lens/README.md` 228 lines with a new table of contents, `open-site-round.md` 49 lines, `CSP-REMEDIATION.md` 22 lines, `reference-index.md` 732 lines with contents; one H1 and heading order preserved in each).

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
- 2026-08-07: Contract review by slot A (checker LLM `claude-opus-5[1m]`, addendum authored by A). Reproduced `integrations:verify`, deploy-core 99/99, lens 76/76, connector 52/52, the reference-index auditor (no drift rows), and the skills typecheck baseline (no new errors). Three required fixes recorded: `'strict-dynamic'` false-allow in the canonical evaluator, wrapper meta adapter throwing on a content-less CSP meta, and the implementation completion record living only in the never-committed worktree plan copy. Advisory pass recorded six items and two `not measured` disclosures. Verdict: not yet merge-ready; `C-ready -> C-fix`.
