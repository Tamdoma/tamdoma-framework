# Planning Brief: csp-contract-drift

## User Intent Snapshot

`Requested change`
Make the Lens review-mode embed work on consumer pages with restrictive Content-Security-Policy without those consumers widening their shipped production policy, and repair the published CSP contract and the review-mode gate so the same divergence cannot recur silently.

`Outcome sought`
Three framework-owned surfaces stop lying about, or stop ignoring, the review widget's real runtime origin requirements: the deploy-owned review wrapper reconciles the served policy additively, the published embed contract enumerates the true origin set and every directive the runtime exercises, and the review-mode gate proves function rather than script presence.

`Why this matters now`
A client review link on a fully deployed site rendered nothing. Every deployment gate passed, including the live probe that confirms both review scripts injected exactly once. The consumer satisfied the published contract exactly and the widget still could not paint, because the blocked resource was an external stylesheet from an origin the contract never names. The failure is inversely correlated with consumer security posture: the stricter the consumer's policy, the more certainly review mode fails.

`Constraints and exclusions`
- Excluded: the local remediation already applied in the consuming project (its wrapper fix and regression test) — that is local resolution, not systemic scope.
- Excluded: widening any consumer's production policy. That path was considered and rejected; it inverts the dependency and creates a go-live cleanup obligation that will be forgotten.
- Policy extension must remain additive and review-scoped. Removing or replacing the consumer's policy during review would make the review stop exercising the real posture, converting this defect into a worse one: a site that passes review and breaks in production. The single named exception is `'none'` (see D3).
- The origin set is product infrastructure, not consumer infrastructure; it must not be sourced from consumer configuration.

`Decision trigger`
Planning is decided when the brief names, for each of the three broken contracts, exactly which framework-owned surface changes, where the canonical review-tooling origin set is declared, and what evidence the strengthened gate accepts as proof of function. All three are now named in `## Decision`.

## Scope

Three framework-owned contracts failed together and this issue owns all three:

1. **Wrapper policy reconciliation.** `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` injects two third-party script tags into every HTML response while review mode is on, and touches no response header. Injecting a third-party asset loader without reconciling the page policy that governs what the loader may fetch is an incomplete injection contract.
2. **Published contract correction.** `integrations/lens/README.md` `## CSP Requirements` states requirements that no longer match the shipped runtime, in vocabulary structurally incapable of expressing the true requirement — a set of origins, not one.
3. **Gate strengthening.** `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 and the `dev-cf-workers-deploy` review probe prove script presence and position. Presence and function are different claims and only the weaker one is checked.

The canonical declaration of the review-tooling origin set is a cross-cutting deliverable all three consume. The three repairs share one acceptance boundary and do not split into independently shippable phases: shipping documentation and a louder gate without wrapper reconciliation still forces consumers to widen production policy, which the constraints exclude.

## Non-Goals

- No change to Lens-team-owned widget runtime behavior. Phases 2, 3, and 4 in `integrations/lens/CSP-REMEDIATION.md` are assigned to the Lens team and remain theirs.
- No change to any consumer project's shipped CSP.
- No change to the wrapper's existing non-HTML passthrough or exactly-once injection behavior.
- Not a rewrite of the Lens integration command surface (`integrations/lens/commands/`). No new `bun run integration lens` command is added by this issue.
- No `font-src` allowance. The shipped `widget.css` has no `@font-face`, `url(...)`, or `@import`; the seed's latent-font-violation claim does not hold against the live runtime.
- No broad image allowance and no Lens-owned logo-proxy work (operator lock, `## Addendum Log`).

## Deliverables

- `integrations/lens/review-csp-contract.ts` — the canonical, dependency-free declaration of the review tooling's script URLs, fixed origins, request kinds, directive fallback chains, and the pure policy parse/evaluate functions built on them.
- Additive CSP reconciliation in `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`, applied to every enforced response-header policy and every enforced CSP `<meta>` policy.
- Effective-permission proof in `probeReviewWidget`, persisted as diagnosable evidence in `widget_probe` and its schema.
- A runnable connector-side re-proof used by `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md`.
- A rewritten `integrations/lens/README.md` `## CSP Requirements` derived from the canonical module rather than hand-asserted, with a drift assertion binding the two.
- Reference-index rows for every changed and added surface.

## Inputs Reviewed

- Imported seed report: `issues/open/csp-contract-drift.md`
- `integrations/lens/README.md` `## CSP Requirements`
- `integrations/lens/CSP-REMEDIATION.md`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`installReviewWrapper`, `assertReviewWrapperMatchesKit`, `inspectReviewScripts`, `reviewProbeValid`, `probeReviewWidget`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ReviewDeployEvidence`, `ReviewOffEvidence`)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md`
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts`
- `integrations/verify.ts`, `integrations/tests/lens.test.ts`, `integrations/lens/write-commands.ts`
- `.claude/docs/reference-index.md` (lens and deploy rows)
- Live Lens runtime: `https://lens.tamdoma.ai/widget.js`, `https://lens.tamdoma.ai/widget-runtime.js`, `widget.css`
- `planning/a.md` and `planning/b.md`, both independent positions and both round-1 rebuttals

## Findings

**The origin set is resolved, not deferred.** `widget.js` (799 bytes) is a bootstrapper that appends `/widget-runtime.js` from its own `document.currentScript` origin. `widget-runtime.js` (97 366 bytes) declares `API_BASE_URL = https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` and `WIDGET_BASE_URL = https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev` at its head. Three origins across three request kinds: script elements from `https://lens.tamdoma.ai`, one stylesheet link from the widget-asset origin, and all `fetch` traffic to the API origin.

**Flat directive names cannot express the requirement.** Under CSP3, an explicit `script-src-elem` overrides `script-src` for script elements and an explicit `style-src-elem` overrides `style-src` for stylesheet links. A consumer sending `script-src https://lens.tamdoma.ai; script-src-elem 'self'` would still refuse the injected scripts while a `script-src`-only check reported success. Both consultants converged on this: the contract must model request kinds and their fallback chains, not three directive names.

**A single check cannot prove a page with several enforced policies.** Simultaneously enforced policies intersect. A response may carry more than one `Content-Security-Policy` header, and a page may additionally carry `<meta http-equiv="Content-Security-Policy">` tags. Reconciliation and proof must both run per policy occurrence; proving one and blessing the page reproduces the original defect.

**The wrapper cannot import the canonical module.** `installReviewWrapper` byte-copies `kit/lens-review-worker.mjs` into the consumer project and `assertReviewWrapperMatchesKit` halts `REVIEW_WRAPPER_MISMATCH` unless the bytes match, so the kit runs at the Cloudflare edge with no repository on disk. Binding is by test, not by import.

**The deep import the design needs is legal and precedented.** `integrations/verify.ts` `assertImportBoundary` is applied only to `integrations/_runner.ts`, and `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` already deep-imports `integrations/lens/write-commands` from outside the integrations tree. `integrations/tests/lens.test.ts` already asserts exactly the parity shape this issue needs (`expect(lens.writeCommands).toEqual(LENS_WRITE_COMMANDS)`).

**The two script URLs exist in three places today**, not two: the kit's `RUNTIME_URL`/`WIDGET_URL`, `deploy-core.ts:94-95` `reviewRuntimeUrl`/`reviewWidgetUrl`, and `open-site-round.md` step 3's prose selectors. Nothing asserts the three agree, so a URL change would leave the probe and the gate passing against stale values. That is the same drift class this issue exists to close.

**The probe already holds everything it needs.** `probeReviewWidget` fetches the URL, reads the full body, and calls `inspectReviewScripts`, which already parses the document with `node-html-parser`. Reading `content-security-policy` headers off the same response and CSP `<meta>` elements off the same parsed document adds no new mechanism.

**The `absent` probe path constrains the evidence shape.** `probeReviewWidget` serves both `review_deploy` (`expected: "present"`) and go-live review-off proof (`expected: "absent"`), and `ReviewOffEvidence.widget_probe` reuses `ReviewDeployEvidence["widget_probe"]` verbatim. CSP proof must therefore be shaped so the `absent` path stays valid without it.

**The connector gate cannot resolve fallback chains in prose.** `open-site-round.md` step 2 already forbids substituting a model-written parser for the shared deterministic check ("do not replace this check with a new HTML regex parser") and delegates to `.claude/skills/_shared/libraries/meta-slice/index.js`. Asking the same model-executed subroutine to resolve CSP fallback chains is that forbidden shape with a harder algorithm. The gate needs a runnable surface.

**The probe evidence schema is version-gated.** `deploy-log.schema.json` pins `"_schema_version": { "const": "2.0.0" }` per `deploy_action` variant with `additionalProperties: false`, and `framework:verify:core` runs `test:schema-version-gate` and `test:schema-version-bumps`. Adding CSP proof is a gated version bump, not a field append.

## Judge Synthesis

Both consultants proposed the same architecture from opposite ends and each corrected the other on a real defect. Slot A resolved the origin set from the live runtime, found the `img-src` requirement neither the seed nor the README names, and identified the third URL duplication site and the schema version gate. Slot B corrected slot A on CSP semantics in four places, three of which slot A conceded as genuine defects in its own position: the missing `-elem` chains, header-only proof, and the `'none'` halt. The fourth — `img-src` — was already resolved by operator lock. Neither position survives intact; the merged decision takes slot B's policy semantics wholesale and slot A's structural and grounding findings wholesale.

One genuine structural difference remained and is resolved here on evidence rather than authorship. Slot B has the kit retain "a minimal dependency-free mirror of the contract and policy transform," verified by comparing behavior matrices. Slot A argued that duplicates the hardest algorithm in the issue across two implementations kept honest by a diff. The byte-copy constraint forces the kit to be import-free, but only the kit rewrites responses and only the probe and connector evaluate them, so the two jobs are separable: the kit owns the reconciler, the module owns the evaluator, and the parity test is a property (`reconcile` then `evaluate` allows every required request kind) rather than a table comparison. This is strictly less duplicated logic than either position alone and keeps the repository's existing parity-by-assertion precedent. D5 records it.

The one place the merged plan deliberately breaks a stated preservation rule is `'none'`. Slot A's instinct to halt was honest — silently overriding `'none'` stops the review from exercising the consumer's real posture — but `default-src 'none'` is a normal strict starting posture, and `## User Intent Snapshot` requires a policy naming none of the review origins to work after reconciliation. Halting would deny review mode to exactly the consumers this issue exists to serve. The exception is therefore named explicitly in D3 and made visible in evidence rather than left silent.

Slot A's simpler alternative — documentation and gate only, wrapper reconciliation deferred — is rejected. Slot B is right that it leaves consumers widening production policy, an explicit exclusion. It is retained only as a fallback posture if the merge logic proves unsafe, and its adoption would require an operator decision, not an implementer's judgment.

## Decision

**D1 — One canonical review CSP contract module, absorbing all three URL duplication sites.**
Add `integrations/lens/review-csp-contract.ts`: dependency-free, exporting the two script URLs, the three fixed origins, the request-kind definitions, the directive fallback chains, and pure `parsePolicy` / `evaluate` functions over them. Placement follows the `integrations/lens/write-commands.ts` precedent and the operator lock that the origin set is framework-owned product infrastructure declared under `integrations/lens/`. `deploy-core.ts` imports it directly, replacing `reviewRuntimeUrl`/`reviewWidgetUrl` at `deploy-core.ts:94-95`. The kit's literals and `open-site-round.md`'s prose selectors are bound to it by assertion (D5, D7).

**D2 — The contract models request kinds and fallback chains, never flat directive names.**
Three request kinds with their CSP3 chains: script element → `script-src-elem`, `script-src`, `default-src`; stylesheet element → `style-src-elem`, `style-src`, `default-src`; API connection → `connect-src`, `default-src`. Evaluation acts on the first present directive in the full chain. Reconciliation appends to that directive only when it is request-specific (`script-src-elem`, `script-src`, `style-src-elem`, `style-src`, or `connect-src`). When `default-src` is the first present directive, it is the source-list seed rather than the mutation target: reconciliation creates `script-src`, `style-src`, or `connect-src` for that request kind and leaves `default-src` unchanged. If the whole chain is absent, the request kind is unrestricted and reconciliation creates nothing.

**D3 — Additive reconciliation semantics, with `'none'` as the single named exception.**
For each request kind: if no directive in its chain is present, the request class is already unrestricted and the wrapper creates nothing — creating a directive would tighten the page. If the governing directive is request-specific, append only that request kind's required origin to its first occurrence. If the governing directive is `default-src`, leave it byte-identical and create the request-specific base directive from the default source list plus only that request kind's origin. When the source list copied or widened for a request-specific directive contains `'none'`, remove only that token from the request-specific list before appending; `'none'` is semantically exclusive and cannot coexist with another source. Preserve every original directive, source expression, and directive order; newly synthesized request-specific directives are appended in deterministic request-kind order. Never modify a directive outside the three chains, in particular `base-uri`, `form-action`, `frame-ancestors`, `report-uri`, and `sandbox`, which have no `default-src` fallback. Never modify `content-security-policy-report-only`, which is evidence and not enforcement. Reconciler property tests, not post-deployment telemetry, prove that only request-specific lists gain origins and only `'none'` is removed.

**D4 — Reconciliation and proof both run per enforced policy occurrence.**
Every `Content-Security-Policy` response header and every `<meta http-equiv="Content-Security-Policy">` element is an independently enforced policy. The wrapper applies D3 to each; the probe and the connector gate require each to allow every required request kind. A page passes only when all enforced policies pass.

**D5 — The kit owns the reconciler, the module owns the evaluator, parity is a property test.**
`kit/lens-review-worker.mjs` stays dependency-free and byte-copyable and carries the reconciler plus literal constants, because only the kit rewrites responses. The canonical module carries the data and the evaluator, because only the probe and the connector evaluate. The reconciler is not duplicated into the module and the evaluator is not duplicated into the kit. Two assertions bind them: the kit's literal URLs and origins equal the module's, and for every case in a shared case table, running the kit's reconciler over the input policy yields a policy the module's evaluator reports as allowing all three request kinds. Home is `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, following the existing `integrations/tests/lens.test.ts` parity-assertion precedent.

**D6 — The deployment probe proves effective permission and persists diagnosable evidence.**
`probeReviewWidget` collects every enforced policy from the response headers and from the already-parsed document, evaluates the three request kinds through D2/D4, and records the collected policies and the per-request-kind verdicts in `widget_probe` only when CSP proof is required and performed. The evidence is a closed `verified | not-required` union: `verified` carries final enforced policies and request-kind verdicts; `not-required` carries only reason `dry_run` or `review_absent`. `reviewProbeValid` requires a `verified` CSP proof only on the `expected: "present"` path; the `expected: "absent"` go-live proof remains valid with reason `review_absent`, because `ReviewOffEvidence.widget_probe` reuses the same type. Policy refusal halts with a code distinguishable from `REVIEW_WIDGET_PROBE_FAILED` so "scripts missing" and "policy refuses the scripts" are separable in the error artifact. Transformation history is not claimed from a post-transform observer; D3/D5 property tests prove minimal mutation. Extending `ReviewDeployEvidence["widget_probe"]` in `contracts.ts` and `deploy-log.schema.json` is a versioned schema change verified by the deploy-core schema-validation tests; the generic schema-version commands do not cover these skill-owned schema files.

**D7 — The connector gate re-proves independently, through a runnable script.**
`open-site-round.md` already re-verifies script injection against its own fresh fetch rather than trusting `deployment_evidence_path`, and its step 2 forbids replacing a deterministic shared check with model-written parsing. Add `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts`, following the placement and shape of the existing `probe-mockup-host.ts`, importing the D1 module. Step 3 is rewritten to require both the existing exactly-once script placement and a successful CSP verdict from that script, halting before review-state or review-link creation on failure. No `integrations/lens/commands/` addition; that surface is a non-goal.

**D8 — The published contract is rewritten from the module and bound to it.**
`integrations/lens/README.md` `## CSP Requirements` enumerates all three origins against their request kinds, explains element-directive override and `default-src` fallback, and states that consumers running review mode through the deploy-owned wrapper need no policy change at all. Delete the `'unsafe-inline'` requirement and the "Strict-CSP compatibility ... is not supported yet" sentence: the runtime performs no inline style writes, uses `new CSSStyleSheet()` + `replaceSync()` + `adoptedStyleSheets` for partner theming, and contains no `eval`/`new Function`. No `font-src` guidance. A deterministic assertion in `integrations/tests/lens.test.ts` fails when the README's origin table and the module diverge.

**D9 — `img-src` is documented as an explicit boundary and excluded from the required proof.**
Per operator lock, partner branding is optional. The fixed review-origin contract stays narrow; the runtime's `session.logoUrl` image origin is per-partner data and is not enumerable. Core review and annotation behavior must function when that image is refused. This is stated in the README and asserted in tests so a later maintainer neither adds a broad image allowance nor fails the gate on a blocked logo. Slot A's earlier `img-src data: https:` recommendation is superseded.

**D10 — Reference-index rows describe every changed and added surface.**
Add rows for `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts`, and `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (which carries no row today despite being the review pipeline's core). Update the `kit/lens-review-worker.mjs` row to state CSP reconciliation and the `open-site-round.md` row to state functional proof.

## Dependencies

- D2 through D9 all consume D1; the module lands first.
- D5's parity test depends on both D1 and the reconciler in D3.
- D6's schema change must update `deploy-log.schema.json`, `deploy-error.schema.json`, their TypeScript literals, and all affected fixtures atomically. The deploy-core schema-validation tests are the observing gate; the generic schema-version commands scan `.claude/schemas/` only.
- The three origins are external Lens infrastructure. Two are `*.workers.dev` deployment hostnames that may move to custom domains. This repository cannot prevent that; D6 and D7 convert a silent upstream rename into a hard deploy or gate halt, which is the accepted mitigation.
- `integrations/lens/CSP-REMEDIATION.md` Phase 2 (external stylesheet extraction) and Phase 3 are observed complete in the shipped runtime by direct inspection; this repository records the observation without claiming Lens-team sign-off.

## Detailed Checklist

**Workstream 1 — Canonical contract module**

- [ ] Author `integrations/lens/review-csp-contract.ts`, dependency-free, exporting the two script URLs, the three fixed origins, the three request kinds, their directive fallback chains, and pure `parsePolicy`/`evaluate`. Basis: D1, D2. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts` passes and the module has no import statements.
- [ ] Replace `deploy-core.ts:94-95` `reviewRuntimeUrl`/`reviewWidgetUrl` with imports from the module. Basis: D1. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Unit-test `parsePolicy`/`evaluate` over: each explicit directive; each `-elem` override; `default-src` inheritance; no directive in a chain (unrestricted); `'none'`; duplicate origins; mixed casing and whitespace; malformed input failing deterministically. Basis: D2, D3. Verify: `bun test integrations/tests/lens.test.ts`.
- [ ] Confirm the deep import raises no boundary failure. Basis: D1. Verify: `bun run integrations:verify` prints `integrations: ok`.

**Workstream 2 — Wrapper policy reconciliation**

- [ ] Implement the reconciler as a pure function inside `kit/lens-review-worker.mjs`, dependency-free, carrying literal URLs and origins. Basis: D3, D5. Verify: the file contains no `import` from a repository path.
- [ ] Apply the reconciler to every `Content-Security-Policy` response header. Basis: D3, D4. Verify: header-only fixture test in `deploy-core.test.ts`.
- [ ] Add an `HTMLRewriter` handler for `meta[http-equiv]` applying the identical semantics to every CSP meta policy. Basis: D3, D4. Verify: meta-only and header-plus-meta fixture tests in `deploy-core.test.ts`.
- [ ] Cover the case table: chain absent; `default-src` present and byte-identical while narrow request-specific directives are synthesized from it; explicit `-elem` override present; `'none'` removed only from a request-specific list; first duplicate directive governs; multiple CSP header policies remain separate; report-only left untouched; `base-uri`/`form-action`/`frame-ancestors`/`report-uri`/`sandbox` untouched; second-pass idempotence. Basis: D2, D3, D4. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/`.
- [ ] Preserve existing wrapper behavior exactly: non-HTML identity passthrough, exactly-once injection, existing duplicate-script removal. Basis: D3. Verify: the existing "review wrapper bypasses non-HTML and injects both widget scripts exactly once" test passes unchanged.
- [ ] Add the kit/module parity assertions — literal equality, and reconcile-then-evaluate over the shared case table. Basis: D5. Verify: each assertion fails when a kit literal is edited in isolation.
- [ ] Record the expected one-time wrapper reinstall for already-deployed consumers. Basis: D5. Verify: `assertReviewWrapperMatchesKit` mismatch tests still pass and the rollout note names the reinstall.

**Workstream 3 — Deployment probe**

- [ ] Extend `ReviewDeployEvidence["widget_probe"]` in `scripts/libraries/contracts.ts` with a closed CSP proof union: `verified` carries final policies and request-kind verdicts; `not-required` carries only reason `dry_run | review_absent`. Basis: D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json`.
- [ ] Collect enforced policies in `probeReviewWidget` from the response headers and from the document already parsed by `inspectReviewScripts`; evaluate through the D1 module. Basis: D4, D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Require CSP verdicts in `reviewProbeValid` only when `expected === "present"`; leave the `absent` go-live path unchanged. Basis: D6. Verify: the existing go-live review-off probe test passes unmodified.
- [ ] Halt with a code distinguishable from `REVIEW_WIDGET_PROBE_FAILED` on policy refusal, carrying the collected policies and failing request kinds in the halt detail and retry diagnostics. Basis: D6. Verify: fixtures for permissive policy (pass), restrictive policy (distinct halt), no policy (pass).
- [ ] Apply the repository's lockstep file-version precedent: bump every `deploy-log.schema.json` variant and matching TypeScript literal from `2.0.0` to `3.0.0`; bump `deploy-error.schema.json` and `DeployError` from `1.1.0` to `1.2.0`; update all affected fixtures atomically. Basis: D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` validates every changed evidence and error variant.
- [ ] Emit `not-required: dry_run` without fabricated policy observations and `not-required: review_absent` without speculative diagnostic payload. Basis: D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` covers both variants under `additionalProperties: false`.

**Workstream 4 — Connector gate**

- [ ] Add `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` following `probe-mockup-host.ts` in placement, typed-result shape, and failure classification; import the D1 module. Basis: D7. Verify: `bunx tsc --noEmit -p tsconfig.skills.json`.
- [ ] Rewrite `open-site-round.md` step 3 to require the existing exactly-once placement plus a successful CSP verdict from that script, halting before review-state and review-link creation. Basis: D7. Verify: the step names the script and a distinct halt code, and does not ask the model to resolve directives in prose.
- [ ] Add connector fixtures for present-but-policy-blocked, present-and-allowed, and meta-only-blocked. Basis: D7. Verify: `bun run test:lens-connector`.

**Workstream 5 — Published contract**

- [ ] Rewrite `integrations/lens/README.md` `## CSP Requirements` from the module: three origins against three request kinds, element-directive override and fallback explained, wrapper-mediated deployments need no consumer policy change. Basis: D8. Verify: the section contains no `'unsafe-inline'` token, no singular `<widget-origin>` placeholder, and no `font-src` guidance.
- [ ] Delete the "Strict-CSP compatibility for Lens review mode is not supported yet" sentence. Basis: D8. Verify: the string is absent from the file.
- [ ] State the optional-partner-logo boundary: a blocked `img-src` may suppress partner branding and must not disable core review or annotation behavior. Basis: D9. Verify: the README states it and a test asserts the gate does not fail on a blocked logo origin.
- [ ] Add the README/module drift assertion in `integrations/tests/lens.test.ts`. Basis: D8. Verify: the assertion fails when an origin is edited in the README alone.
- [ ] Note in `integrations/lens/CSP-REMEDIATION.md` that Phases 2 and 3 are observed complete in the shipped runtime, citing the observed evidence and not asserting Lens-team sign-off. Basis: D8. Verify: the note cites runtime evidence and claims no owner decision.

**Workstream 6 — Reference index**

- [ ] Add rows for `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts`, and `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`. Basis: D10. Verify: inspect the integration row directly, then run `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift` for configured in-scope paths.
- [ ] Update the `kit/lens-review-worker.mjs` row to state CSP reconciliation and the `open-site-round.md` row to state functional CSP proof. Basis: D10. Verify: `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift` reports no drift for those paths.

**Preservation constraints**

- [ ] Existing consumer policy values are never removed, replaced, or reordered; `default-src` is byte-identical; only a request-specific list may drop `'none'` while gaining its required origin. Basis: D2, D3.
- [ ] Directives outside the three request-kind chains are never touched. Basis: D3.
- [ ] `content-security-policy-report-only` is never modified. Basis: D3.
- [ ] A request class with no governing directive stays unrestricted; the wrapper creates no directive. Basis: D3.
- [ ] Review mode still exercises the consumer's real posture for everything that is not review tooling. Basis: D3.
- [ ] Wrapper byte-parity enforcement (`assertReviewWrapperMatchesKit`) remains intact. Basis: D5.
- [ ] The `review_absent` go-live path remains valid through an explicit `not-required` reason and carries no fabricated CSP proof. Basis: D6.
- [ ] Non-HTML passthrough and exactly-once injection are unchanged. Basis: D3.

**Final verification**

- [ ] Basis: D1-D10. Verify: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun integrations/lens/review-csp-contract.ts integrations/tests/lens.test.ts && bunx tsc --noEmit -p tsconfig.skills.json && bun run integrations:verify && bun test .claude/skills/dev-cf-workers-deploy/test/ && bun test integrations/tests/lens.test.ts && bun run test:lens-connector && bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`.

## Acceptance Criteria

- A consumer page whose enforced policy names none of the review tooling's origins — including one using `default-src 'none'`, and one using explicit `script-src-elem`/`style-src-elem` — runs the review widget successfully, with no change to the consumer's own shipped policy; `default-src` remains byte-identical and only narrow request-specific directives are synthesized from it.
- A page carrying both a CSP response header and a CSP `<meta>` tag is reconciled and proved on both; a page whose second policy still refuses the tooling fails the gate.
- The consumer's original policy values survive the review-mode transformation intact; directives outside the three chains are unmodified; the only removed token is `'none'` in a request-specific list, and property tests prove that minimal transformation without claiming unobservable history in probe evidence.
- The published contract enumerates the full origin set against its request kinds, is bound to the canonical module by assertion, and names no `'unsafe-inline'`, no `font-src`, and no singular widget origin.
- The review-mode gate fails, with a halt code distinguishable from script-absence, when the injected tooling is present but cannot function under the served policy — at deploy time and again independently at connector time.
- Core review and annotation behavior functions when a partner `logoUrl` is refused by the consumer's `img-src`.

## Done Means

All six acceptance criteria hold, the final verification command passes, the reference index describes each changed and added surface accurately, and no consumer-facing document still names a singular "widget origin".

## Vocabulary

- **Consumer contract** — the external policy or schema that must accept the produced artifact or runtime behavior.
- **Producer-side behavioural assertion** — a check performed by the producing workflow before it writes or publishes the consumer-facing input.
- **Runtime probe** — the final observation of behavior after the external consumer has accepted and executed the produced input.

These terms are naming-only coupling with `render-behavior-unverified`; they require no shared code between the issues.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the lens wrapper, connector, deploy, and integration rows this issue changes
- `integrations/lens/README.md` - the published consumer-facing embed CSP contract that diverged
- `integrations/lens/CSP-REMEDIATION.md` - records the delivery change that invalidated the contract, and the Lens-team ownership boundary
- `integrations/lens/write-commands.ts` - placement and shape precedent for a dependency-free canonical declaration under `integrations/lens/`
- `integrations/verify.ts` - the integration import-boundary contract, applied only to `integrations/_runner.ts`
- `integrations/tests/lens.test.ts` - existing parity-assertion precedent binding a module surface to a leaf constant
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` - existing cross-tree deep import of an `integrations/lens/` leaf module
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the review wrapper whose injection contract is incomplete
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - byte-copy wrapper distribution, duplicated review URLs, and the review probe
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `ReviewDeployEvidence` and `ReviewOffEvidence` probe evidence shape
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - version-pinned evidence schema the probe change must bump
- `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` - the review-mode gate whose success definition is script presence
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts` - placement and shape precedent for a connector-owned runnable probe script
- `.claude/skills/_shared/libraries/meta-slice/index.js` - precedent for a connector prose step delegating to a deterministic shared check
- `package.json` - the verification command surface every checklist item binds to
- `issues/config.yaml` - grounding and orchestrator configuration for this lifecycle

## Doc/Code Tensions

- **Published embed contract vs shipped runtime (diverged).** `integrations/lens/README.md` `## CSP Requirements` states `script-src <widget-origin>; style-src 'unsafe-inline';` and adds that strict-CSP compatibility "is not supported yet". `integrations/lens/CSP-REMEDIATION.md` Phase 2 documents moving static widget CSS to an external asset served from the widget origin, with the stated CSP outcome `style-src <widget-origin>` replacing `'unsafe-inline'`. The README was never updated to match, so it directs consumers to allow inline styles for a delivery path that no longer uses them and omits the origin that replaced it.
- **Contract vocabulary vs actual requirement (diverged).** `integrations/lens/README.md` names a single `<widget-origin>` placeholder. The runtime exercises three distinct origins. The singular placeholder cannot express a set, so a careful consumer still derives the wrong allowlist.
- **Directive vocabulary vs CSP3 enforcement (diverged).** Both the seed and the README speak in flat directive names. Under CSP3 an explicit `script-src-elem` or `style-src-elem` overrides its `-src` parent for exactly the request kinds this widget makes, so a flat-directive contract can be satisfied while the browser still refuses the resource. Resolved term for all issue artifacts: **request kind** and its **fallback chain**, not directive name.
- **Wrapper responsibility vs implied obligation (diverged).** `.claude/docs/reference-index.md:184` describes `lens-review-worker.mjs` as passing non-HTML assets through and injecting each Lens script exactly once into HTML while review mode is on. The live file matches that description exactly and contains no header handling of any kind: it reads `content-type`, rewrites HTML, and returns `new Response(html, response)`. Response policy headers are absent from both the index row and the implementation, yet injecting a third-party asset loader necessarily implies reconciling the page policy that governs what the loader may fetch.
- **Review-mode gate semantics (diverged).** `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 requires exactly one `widget-runtime.js` script under `head` and one `widget.js` under `body`, halting `WIDGET_NOT_INJECTED` otherwise. It asserts presence and position only, so a page can pass every gate while the review surface is inert.
- **Origin count in this repository vs the live runtime (resolved).** Both URLs the wrapper injects are on the single origin `https://lens.tamdoma.ai`. Fetching `https://lens.tamdoma.ai/widget-runtime.js` resolves the other two: `API_BASE_URL = https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` and `WIDGET_BASE_URL = https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`. The true requirement is script elements from the product origin, the stylesheet element from the widget-asset origin, and all `fetch` traffic to the API origin. Confirms the seed's central claim.
- **Seed `font-src` claim vs live runtime (diverged — seed is wrong).** The seed asserts a latent `font-src` violation behind the style-directive one. The shipped `widget.css` (21 928 bytes) contains zero `@font-face`, zero `url(...)`, and zero `@import`; `widget-runtime.js` contains no `woff` reference and no `FontFace` construction. There is no webfont in the review widget. A `font-src` allowance would be dead code; D8 excludes it.
- **README strict-CSP disclaimer vs live runtime (diverged — README understates the product).** The runtime contains zero `element.style.` writes, zero `setAttribute('style', ...)`, zero `cssText` writes, and zero `eval`/`new Function`; partner theming uses `new CSSStyleSheet()` + `replaceSync()` + `shadow.adoptedStyleSheets`, annotated in source as "no inline style writes, so strict CSP stays satisfied." `'unsafe-inline'` is not merely stale guidance; it is unnecessary.
- **`img-src` requirement absent from both the seed and the contract (resolved by operator lock).** `widget-runtime.js` renders partner branding via `document.createElement('img')` with `src = session.logoUrl`, per-partner data not enumerable in advance. Resolved as an explicit documented boundary rather than a policy addition; see D9.
- **Wrapper distribution constraint (confirmed).** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `installReviewWrapper` byte-copies the kit `.mjs` into the consumer project and `assertReviewWrapperMatchesKit` halts `REVIEW_WRAPPER_MISMATCH` unless the bytes match. The wrapper cannot be templated per project and cannot import from `integrations/`; any shared declaration must bind to the kit by test, not by import.
- **Integration import boundary (confirmed, narrower than its vocabulary suggests).** `integrations/verify.ts` `assertImportBoundary` enforces index-only importing, but is invoked solely against `integrations/_runner.ts`. `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` already deep-imports `integrations/lens/write-commands` from outside the integrations tree. The D1 deep import from `deploy-core.ts` is therefore precedented and carries no verification cost.
- **Origin duplication across three surfaces (diverged).** `deploy-core.ts:94-95` hardcodes `reviewRuntimeUrl`/`reviewWidgetUrl`; the kit hardcodes `RUNTIME_URL`/`WIDGET_URL`; `open-site-round.md` step 3 hardcodes both URLs in prose selectors. Nothing asserts the three agree, so the probe and the connector gate would keep passing against stale URLs. Same drift class as this issue; D1 and D5 absorb all three.
- **Probe evidence type shared across two deploy actions (confirmed).** `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` defines `ReviewOffEvidence.widget_probe` as `ReviewDeployEvidence["widget_probe"]`, and `probeReviewWidget` serves both `expected: "present"` and `expected: "absent"`. CSP proof must not be unconditionally required, or go-live review-off proof breaks. Constrains D6.
- **Probe evidence schema is version-pinned but its generic gates are blind (diverged).** `deploy-log.schema.json` pins `"_schema_version": { "const": "2.0.0" }` per `deploy_action` variant with `additionalProperties: false`. The repository's prior deploy-log shape change bumped every variant in lockstep, but `test:schema-version-gate` and `test:schema-version-bumps` scan `.claude/schemas/` only and do not observe this skill-owned file. The D6 schema update therefore follows the file's history and is verified through deploy-core schema-validation fixtures.
- **Connector prose gate vs deterministic-check convention (confirmed).** `open-site-round.md` step 2 states "do not replace this check with a new HTML regex parser" and delegates to `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice`. CSP fallback resolution is strictly harder than that check, so D7 routes it to a runnable script rather than prose.
- **Reference-index coverage gap (diverged).** `.claude/docs/reference-index.md` carries rows for `dev-cf-workers-deploy/scripts/run-review-deploy.ts` and several `scripts/libraries/` modules, but no row for `scripts/deploy-core.ts` itself, which owns the entire typed deploy pipeline and the review probe. The `kit/lens-review-worker.mjs` row (line 184) accurately describes today's behavior; it will be stale once D3 lands. Both are addressed by D10.

## Addendum Log

- 2026-08-07: Imported from portable seed `issues/open/csp-contract-drift.md`. All six inherited grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Single-issue path elected over a series split: the three contracts share one canonical origin-set declaration, so their acceptance criteria are not independent.
- 2026-08-07: Scope lock (operator, interview batch 1, Q1). The origin set is resolved rather than deferred: `script-src https://lens.tamdoma.ai`, `style-src https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`, `connect-src https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`. `font-src` is out of scope — the shipped widget has no webfont. `img-src` for the partner `logoUrl` is in scope and unresolved.
- 2026-08-07: Scope lock (operator, interview batch 1, Q2-A). The origin set is declared once in a framework-owned, dependency-free module under `integrations/lens/`, following the `write-commands.ts` precedent. It is not sourced from consumer configuration and not owned by the wrapper kit.
- 2026-08-07: Scope lock (operator, interview batch 1, Q3-A). The strengthened gate proves function by parsing the served Content-Security-Policy and asserting the required origins survive directive-plus-fallback resolution. A browser render check is out of scope.
- 2026-08-07: Scope lock (operator, interview batch 1, Q4-A). The wrapper reconciles CSP delivered as a response header **and** as a `<meta http-equiv="Content-Security-Policy">` tag, applying identical additions to both.
- 2026-08-07: Scope lock (operator, slot-B position interview, Q1). Partner branding is optional under restrictive `img-src`: the framework keeps the fixed review origin contract narrow, requires the core review and annotation UI to function when a partner-specific `logoUrl` is blocked, and does not add a broad `https:` image allowance or expand this issue into Lens-owned logo proxy work.
- 2026-08-07: Round-2 fork classification (slot A, `orchestrator.rebuttal_rounds: auto`): **not required**. Slot B raised four corrections; slot A conceded three as defects in its own position (missing CSP3 `-elem` chains, header-only proof, the `'none'` halt lean) and both slots recorded the fourth (`img-src`) as superseded by the operator lock. Slot A raised three corrections; none was contradicted by slot B. The one remaining structural difference — whether the kit mirrors the reconcile transform (slot B) or owns the reconciler while the module owns the evaluator (slot A) — changes no observable behavior or policy and was resolvable on DRY and host-codebase evidence during synthesis. No shared frozen fork brief was written.
- 2026-08-07: Planning synthesis, slot A. Decisions D1-D10 assigned. Merged plan takes slot B's CSP semantics (D2, D3, D4) and slot A's structural and grounding findings (D1, D5, D6 schema gate, D7 runnable connector proof, D10 index gap). Slot A's `img-src data: https:` recommendation is superseded by D9. Slot A's documentation-and-gate-only simpler alternative is rejected per the brief's exclusion of consumer production-policy widening, and retained only as an operator-decided fallback if the reconciliation logic proves unsafe.
- 2026-08-07: Corrective planning amendment during implementation synthesis, preserving D1-D10 identities. D2/D3 now leave `default-src` unchanged and synthesize narrow request-specific directives from it; D6 now records only observable final-policy proof while D3/D5 property tests prove minimal mutation. Blind verification bindings were replaced with commands that observe the changed surfaces, and deploy schema versioning was aligned with repository history.
