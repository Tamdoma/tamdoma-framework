# Position

Interview scan:
- scope — asked; operator locked the current-checkout requirements, the shared brief authorizes the recovered stylesheet origin, and both explicitly exclude a guessed `font-src` value.
- decision triggers — no material fuzz; the brief locks shared ownership, wrapper reconciliation, served-header validation, and absent-header pass-through.
- acceptance criteria — asked; success is bounded to the evidenced contract, not an unevidenced asset or font origin.
- non-goals — no material fuzz; no consumer production-policy edit, runtime fetch, browser probe, or Lens-runtime audit.
- risk/rollout posture — asked; unknown runtime origins remain evidence gaps rather than guessed allowances, and irreconcilable policy semantics must fail the gate explicitly.

C1
- Recommendation: Restore `integrations/lens/review-csp-contract.ts` as the single typed source for script URLs and request requirements: script element → `https://lens.tamdoma.ai`; stylesheet element → `https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`; API connection → `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`; inline style → `'unsafe-inline'`; no font requirement.
- Evidence: The live worker and deploy gate duplicate script URLs, `integrations/lens/config.yaml:auth.base_urls.prod` confirms the API origin, the README confirms inline styles, and the operator-authorized historical module records the stylesheet origin and fetch-directive chains (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:RUNTIME_URL`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:reviewRuntimeUrl`; `integrations/lens/config.yaml:auth.base_urls.prod`; `integrations/lens/README.md:CSP Requirements`; `0161cd84:integrations/lens/review-csp-contract.ts:REVIEW_CSP_REQUIREMENTS`).
- Smallest safe change: Restore and reshape that established TypeScript module to represent both host origins and the inline-style keyword; import it directly in `deploy-core.ts`, copy it beside the consumer wrapper during prep, and make the wrapper import the copied module so no hand-maintained origin literal remains at either consumer.
- Verify: The deployed wrapper resolves its local contract import, prep verifies byte-equal wrapper and contract files, and a repository search finds each locked literal only in the canonical contract, config/documentation sources, and test fixtures.

C2
- Recommendation: Reconcile every enforced policy occurrence on HTML responses — each comma-separated `Content-Security-Policy` header policy and each `<meta http-equiv="Content-Security-Policy">` policy — preserving unknown directives and all original source expressions while adding requirements idempotently.
- Evidence: The wrapper returns non-HTML responses unchanged and builds rewritten HTML with `new Response(html, response)`, which currently carries the original headers without reconciliation (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:fetch`).
- Smallest safe change: Resolve each request through its directive chain (`script-src-elem` → `script-src` → `default-src`; `style-src-elem` → `style-src` → `default-src`; `connect-src` → `default-src`; inline style through `style-src` → `default-src`), widen the governing directive, and materialize a base directive from `default-src` when it governs. If no policy exists, add none. Apply the same pure transformation to every header policy and meta content value.
- Verify: Worker tests cover explicit element directives, fallback materialization, multiple restrictive policies, meta-only and mixed header/meta policies, no policy, `'none'`, duplicates, unknown/value preservation, non-HTML pass-through, and repeat-pass idempotence.

C3
- Recommendation: Evaluate the deployed document using the same request kinds and directive chains, requiring every policy occurrence to admit every requirement; do not reduce CSP validity to exact-string membership.
- Evidence: `inspectReviewScripts` and `reviewProbeValid` currently prove only counts and placement, and `probeReviewWidget` already retries the complete observation before halting with structured context (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:inspectReviewScripts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:probeReviewWidget`).
- Smallest safe change: Reuse the restored parser/evaluator for header and meta occurrences, host wildcards/schemes/ports, restrictive policy intersection, header `sandbox`, and `'strict-dynamic'` (which makes a host source ineffective for script elements). Return per-occurrence verdicts carrying policy source/index, request kind, governing directive, required source, and allowed status.
- Verify: Evaluator tests cover exact/wildcard/scheme host sources, element-directive precedence, multiple-policy intersection, meta policies, sandbox, malformed policies, and strict-dynamic refusal.

C4
- Recommendation: Keep the existing exactly-once checks and add the evaluator verdicts to the present-mode deployed-page probe, with a dedicated policy failure that names every failing request kind, policy occurrence, governing directive, and required source.
- Evidence: `ReviewDeployEvidence.widget_probe` and `deploy-log.schema.json` currently persist only status/content type and script-placement facts, while the README explicitly says strict-CSP compatibility is unsupported (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:ReviewDeployEvidence`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:$defs.reviewWidgetProbe`; `integrations/lens/README.md:CSP Requirements`).
- Smallest safe change: Extend `ReviewDeployEvidence.widget_probe` and `deploy-log.schema.json` with observed policies and typed verdicts; use `REVIEW_CSP_REFUSED` for parse/refusal failures while retaining `REVIEW_WIDGET_PROBE_FAILED` for placement/transport failures; leave review-off CSP-independent and dry-run explicitly not required.
- Verify: Probe tests accept no policy and a fully admitted mixed policy set, reject all missing/ineffective requirements after retries with complete structured context, preserve exactly-once failures, and validate evidence against the schema.

C5
- Recommendation: Republish the README from the four evidenced requirements, omit `font-src`, and state the additive boundary honestly: a policy with `'strict-dynamic'`, blocking sandbox semantics, or malformed CSP is refused by the gate rather than weakened by the wrapper.
- Evidence: The README currently publishes only a singular script placeholder and inline styles; the remediation document disclaims a Lens runtime audit; the shared scope lock establishes that strict-dynamic voids host allowlists (`integrations/lens/README.md:CSP Requirements`; `integrations/lens/CSP-REMEDIATION.md:Scope`; `0161cd84:integrations/lens/review-csp-contract.ts:evaluate`).
- Smallest safe change: Generate or deterministically check the CSP table against the canonical module, retain the strict-CSP limitation, update reference-index/review-deploy docs, and record no claim that browser rendering or an unknown font is proven.
- Verify: README/module drift fails a deterministic test, no `font-src` or guessed host lands, and documentation distinguishes successful additive reconciliation from explicit gate refusal.

# Recommended Direction

Adopt C1–C5 as one bounded change. Reuse the operator-authorized historical contract's strongest primitives — request kinds, directive chains, policy occurrences, and typed verdicts — while fixing its source-of-truth split by making the deployed wrapper import the copied canonical module. Keep transformation and evaluation pure, deterministic, and derived from the same requirement records.

# Risks

- A local module import means prep and wrapper-integrity checks must manage two files atomically; copying only the wrapper would break deployment.
- Multiple policies compose restrictively; widening only the first header or ignoring meta CSP creates a false pass.
- `'strict-dynamic'` and sandbox can make additive host allowances ineffective. Removing them would violate the preservation constraint, so explicit refusal is the safe outcome.
- Adding `'unsafe-inline'` preserves current Lens compatibility but intentionally does not deliver strict-CSP support (`integrations/lens/README.md:CSP Requirements`).
- No font origin is evidenced. Passing the new gate proves the declared request contract, not browser rendering or an unaudited external runtime.

# Simpler Alternative

The smaller patch is to add CSP parsing independently to the wrapper and probe while leaving their constants duplicated. Reject it: it would repair today's values but preserve the exact contract-drift mechanism this issue targets. A generated consumer config or runtime API lookup is also smaller at either call site, but violates the locked ownership and availability constraints.

# Checklist

1. Shared deployable contract
   - [ ] Restore and reshape `integrations/lens/review-csp-contract.ts` with the exact request kinds, sources, and directive chains from C1, preserving strict types and pure parse/evaluate functions. Basis: C1, C3. Verify: `bun run test:migrate-deploy-workers:typecheck`.
   - [ ] Update prep installation and kit-equality assertions so `lens-review-worker.mjs` and a byte-equal copy of the canonical contract are installed and verified together. Basis: C1. Verify: `bun run test:cf-workers-deploy` covers install, tamper, and import resolution.
2. Wrapper reconciliation
   - [ ] Import the copied contract in `kit/lens-review-worker.mjs` and implement C2 across every header/meta occurrence without changing non-HTML behavior or exactly-once injection. Basis: C1, C2. Verify: targeted worker tests in `deploy-core.test.ts`.
   - [ ] Add restrictive fixtures for element/base/default directives, multiple headers, meta-only and mixed policies, no policy, unknown directives, duplicate sources, and a second pass. Basis: C2. Verify: `bun run test:cf-workers-deploy`.
3. Deployed-page gate and evidence
   - [ ] Import the canonical contract in `scripts/deploy-core.ts`; extend the present-mode probe with header/meta occurrence evaluation and C4's typed refusal while leaving absent mode unchanged. Basis: C1, C3, C4. Verify: targeted probe success, retry, refusal, malformed-policy, and review-off tests.
   - [ ] Update halt codes, `scripts/libraries/contracts.ts`, `data/deploy-log.schema.json`, dry-run evidence, and fixtures for policy observations and per-occurrence verdicts. Basis: C4. Verify: `bun run test:cf-workers-deploy` and schema assertions.
4. Published contract and indexed behavior
   - [ ] Rewrite `integrations/lens/README.md:CSP Requirements` to enumerate script element, stylesheet element, API connection, and inline-style requirements; retain the strict-CSP/refusal limits and add a deterministic equality assertion. Basis: C1, C5. Verify: the contract test fails on README/module drift.
   - [ ] Update `.claude/docs/reference-index.md` and `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` to describe wrapper reconciliation and policy-aware probing. Basis: C4. Verify: `bun run docs:audit-drift`.
5. Regression and scope closure
   - [ ] Confirm original policy sources survive, policy absence remains absence, all occurrences are handled, and repeat transforms are stable. Basis: C2. Verify: `bun run test:cf-workers-deploy`.
   - [ ] Confirm no guessed font origin, consumer policy edit, browser dependency, runtime fetch, destructive strict-dynamic/sandbox edit, or per-project origin config was introduced. Basis: C5. Verify: inspect the final diff and search contract literals.
   - [ ] Run `bun run test:cf-workers-deploy`, `bun run test:migrate-deploy-workers:typecheck`, `bun run docs:audit-drift`, and `bun run framework:verify`. Basis: C1–C5. Verify: all commands exit 0.

## Rebuttal Addendum

### Rebuttal Round 1

**Agreement — A-C3, A-C4, A-C5, A-C6, A-C8, A-C9.** These converge with B-C2 through B-C5: directive-chain evaluation, unanimous header/meta policy admission, additive reconciliation, a review-on-only CSP gate, README parity, and explicit `'strict-dynamic'` refusal should be synthesized without a fork.

**Concession — A-C7.** B-C4 was incomplete about contract versioning and durable diagnostics. `ReviewDeployEvidence` and `deploy-log.schema.json` pin `2.0.0`, while `writeFailure` currently persists only `build_uuid` from `DeployHalt.context` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:writeFailure`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:$defs.reviewWidgetProbe`). Amend B-C4: bump the review evidence schema version, extend the error schema deliberately, and persist typed CSP refusal detail rather than leaving it only in the thrown error.

**Agreement with amendment — A-C10 and A-C11.** Content-less CSP metas must be ignored by reconciliation and collection, and an observed CSP refusal must retain priority even when placement also fails. Amend B-C2/B-C4 to add the content-less-meta fixture and to persist both the refusal verdicts and placement observation in the same failure evidence; classification must not erase either fact (`0161cd84:integrations/lens/review-csp-contract.ts:parsePolicyOccurrences`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:writeFailure`).

**Disagreement retained — A-C1 and A-C2.** The live code proves only that prep currently copies and byte-checks one file; it does not prove a Wrangler main module cannot import a copied local dependency (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:installReviewWrapper`; `:wranglerReviewConfigFromProject`). A generated literal mirror preserves two runtime copies and relies on a new generator/parity gate, whereas the brief explicitly requires wrapper and gate to read the same module. Retain B-C1: copy and byte-check the canonical import-free contract beside the wrapper and import it from both consumers. Add one packaging fixture that builds the copied two-file worker through the pinned Wrangler path; failure of that fixture is evidence for reopening this fork, not evidence available now.

**Disagreement retained — A-C3's three-kind model.** A-C12 simultaneously requires `style-src 'unsafe-inline'`, but A-C3's three request kinds cannot derive or evaluate that published requirement. Retain B-C1's fourth `inline-style` requirement, represented as a required source expression with the `style-src` → `default-src` chain, so README, wrapper, and gate remain contract-derived (`integrations/lens/README.md:CSP Requirements`; `0161cd84:integrations/lens/review-csp-contract.ts:REVIEW_REQUEST_KINDS`).

**Disagreement retained — A-C12's stylesheet hold.** The shared scope lock says the recovered origin set is authorized planning input and “recoverable rather than blocked on Lens”; it separately excludes a Lens runtime audit. Treating the stylesheet origin as an unshipped candidate both contradicts that lock and leaves the original external-stylesheet failure unfixed. Retain B-C1's recovered stylesheet origin, retain the agreed omission of `font-src`, and verify parity against the authorized contract artifact rather than introducing the live runtime check A-C12 requests (`planning/plan.md:Addendum Log`; `0161cd84:integrations/lens/review-csp-contract.ts:REVIEW_STYLESHEET_ORIGIN`).

**Resulting amendment.** B-C1 through B-C5 stand with three additions from A: evidence/error schema versioning and context persistence; content-less-meta handling; and refusal classification independent of placement. The surviving forks are only direct copied import versus generated mirror (A-C1/A-C2) and whether inline style is a first-class fourth requirement (A-C3/A-C12).

## Addendum Log

- 2026-08-11 — Placeholder file created during portable seed import.
- 2026-08-11 — Initial unified position written after the slot B interview locked the evidenced directive map.
- 2026-08-11 — Unified rebuttal round 1 answered slot A's independent claims and retained two implementation-shape forks.
