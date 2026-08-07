# Position

Interview scan:
- Scope — asked (Question 1): the operator locked partner branding as optional when a restrictive `img-src` blocks the dynamic `logoUrl`; the fixed review contract stays narrow and the core review/annotation UI remains the functional acceptance boundary.
- Decision triggers — no material fuzz: the brief names the three framework-owned contracts and requires one canonical declaration plus policy and gate behavior.
- Acceptance criteria — asked (Question 1): “widget works” means the core review and annotation UI functions; partner-logo rendering is not required under a policy that excludes its dynamic origin.
- Non-goals — no material fuzz: Lens-owned runtime changes, consumer production-policy changes, and unrelated integration commands remain excluded.
- Risk/rollout posture — asked (Question 1): the operator rejected a review-scoped `img-src https:` expansion and an external Lens-team blocker in favor of the narrow fixed-origin contract.

Slot B recommends treating this as one policy-semantics repair, not three loosely coordinated edits. The canonical contract should model the two injected script URLs, their fixed runtime origins, and the effective CSP fallback chains used by script elements, stylesheet elements, and API connections. The deploy wrapper, deployment probe, connector gate, published guide, schemas, and tests should all be bound to that contract. The existing system currently duplicates the Lens script URLs between the standalone wrapper and `deploy-core.ts`, while the probe only records script count and placement (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `reviewRuntimeUrl`, `reviewWidgetUrl`, `inspectReviewScripts`).

“Additive” must be defined by effective browser permission, not by string concatenation. For every enforced header policy and every CSP meta policy, the transform should add the required source to the directive that actually governs the request: `script-src-elem -> script-src -> default-src` for the injected scripts, `style-src-elem -> style-src -> default-src` for the external stylesheet, and `connect-src -> default-src` for API traffic. If no directive in a chain exists, the request is already unrestricted and the wrapper must not create a new restriction. If a governing source list contains `'none'`, widening it requires replacing the semantically exclusive `'none'` token with the required source while preserving every other consumer source expression. Report-only policy is evidence, not enforcement, and should remain untouched.

Each simultaneously enforced policy must independently allow the tooling. A response header and a meta policy do not merge into one permissive union, so both reconciliation and proof must process every policy occurrence. This is the smallest definition that satisfies the operator’s header-plus-meta lock and prevents a gate from passing a page whose second policy still blocks the widget. The wrapper currently transforms HTML but never reads or writes CSP, and the connector currently accepts exactly-once script placement as its widget proof (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `fetch`; `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` `## Process` step 3).

# Recommended Direction

1. **Declare one typed review contract under `integrations/lens/`.** Add a dependency-free `integrations/lens/review-csp-contract.ts` containing the two exact script URLs, the three fixed required origins, request-kind fallback chains, and pure parse/evaluate/reconcile functions. This follows the integration’s existing dependency-free shared-constant precedent rather than placing product infrastructure in a consumer or wrapper-owned config (`integrations/lens/write-commands.ts`; `integrations/lens/config.yaml`).

2. **Keep the copied wrapper standalone, but make drift test-fatal.** The wrapper cannot import the repository module after `installReviewWrapper` byte-copies it into an arbitrary consumer project, so it should retain a minimal dependency-free mirror of the contract and policy transform. A contract test must compare the wrapper’s declared URLs/origins and behavior matrix to the canonical module; the existing byte-equality guard then carries the tested wrapper into each consumer (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `installReviewWrapper`, `assertReviewWrapperMatchesKit`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` “prep installs the byte-equal kit review wrapper”).

3. **Reconcile enforced header and meta policies before injection.** Preserve non-HTML passthrough by identity. For HTML, transform every `Content-Security-Policy` header policy and every matching meta `content` value with the same pure semantics, preserve unrelated headers/directives/source expressions, leave absent-unrestricted chains absent, and inject each script exactly once as today (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` “review wrapper bypasses non-HTML and injects both widget scripts exactly once”).

4. **Make the deployment probe prove effective permission and persist that evidence.** Replace the duplicated URL constants in `deploy-core.ts` with imports from the canonical contract. Extend `widget_probe` and its schema with policy evidence that identifies all enforced header/meta policies and confirms each required request kind resolves to an allowed source; script presence remains necessary but is no longer sufficient (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `probeReviewWidget`; `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `reviewWidgetProbe`).

5. **Make the connector gate consume and independently confirm the stronger claim.** Update `open-site-round.md` to require successful CSP proof in the supplied deployment evidence and to run the same canonical evaluator over its fresh served response before opening the review link. The connector already receives `deployment_evidence_path` and fetches the served root, so this reshapes the existing gate rather than adding a parallel review flow (`.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` inputs and `## Process` steps 1-4).

6. **Publish the exact contract and lock prose to code.** Rewrite `integrations/lens/README.md` `## CSP Requirements` to name all three fixed origins, explain element-directive overrides and fallback behavior, remove the stale `'unsafe-inline'`/unsupported disclaimer, and state that a partner logo may be blocked by consumer `img-src` without disabling core review. Add a deterministic documentation assertion so the required origin table cannot drift from the canonical module (`integrations/lens/README.md` `## CSP Requirements`; `integrations/lens/CSP-REMEDIATION.md` Phases 2-4).

# Risks

- **Multiple-policy false pass.** Checking only a combined header string or only the first meta tag can report success while another enforced policy blocks the request. Test separate header policies, multiple meta policies, and header-plus-meta conjunction.
- **Fallback-chain omission.** Updating `script-src` while an explicit `script-src-elem` remains restrictive, or updating `style-src` under restrictive `style-src-elem`, preserves the original outage under a more advanced policy. Test every explicit and inherited branch.
- **Accidental tightening.** Creating `style-src`, `script-src`, or `connect-src` when neither it nor `default-src` exists turns an unrestricted request class into a restricted one. Test absence as a no-op.
- **`'none'` serialization.** Retaining `'none'` beside another source is not a clear additive representation. Normalize only the governing list being widened, remove only `'none'`, and preserve all other tokens and directive order.
- **Wrapper/canonical drift.** The standalone kit cannot directly import the integration module under the current copy contract, so behavioral and constant parity tests are mandatory (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `installReviewWrapper`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`).
- **Optional-logo ambiguity returning in docs.** The README and acceptance tests must say that core review function excludes partner-logo rendering under restrictive `img-src`; otherwise a later maintainer may reintroduce a broad image allowance or incorrectly fail the gate.

# Simpler Alternative

Only patch the wrapper with three literal origins and update the README. This would fix the reported page faster, but it would leave URL duplication, fallback-chain edge cases, and presence-only gates intact. It therefore fails the issue’s root-cause requirement that the same contract drift cannot recur silently (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `inspectReviewScripts`; `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3).

# Checklist

- [ ] Define the canonical script URLs, fixed origins, request kinds, and fallback chains in `integrations/lens/review-csp-contract.ts`.
- [ ] Define parse, serialize, reconcile, and effective-allow evaluation for one policy, then apply it independently to every enforced policy occurrence.
- [ ] Cover explicit directives, `*-src-elem` overrides, `default-src` inheritance, no-policy/unrestricted input, `'none'`, duplicate origins, mixed casing/whitespace, multiple policies, and malformed input with deterministic failures.
- [ ] Update `lens-review-worker.mjs` without regressing non-HTML identity passthrough or exactly-once script placement.
- [ ] Add header-only, meta-only, header-plus-meta, multiple-policy, and idempotent second-pass wrapper tests to `deploy-core.test.ts`.
- [ ] Import canonical URLs and evaluation in `deploy-core.ts`; extend `ReviewDeployEvidence`, `deploy-log.schema.json`, retry diagnostics, dry-run evidence, and probe tests with CSP proof.
- [ ] Update `open-site-round.md` and connector fixtures so a present-but-policy-blocked widget halts before review state or link creation.
- [ ] Rewrite README CSP guidance from the canonical values, including the optional-logo boundary, and add a docs/contract drift assertion.
- [ ] Update `.claude/docs/reference-index.md` rows for the canonical module, wrapper CSP responsibility, stronger deployment probe, and connector functional gate.
- [ ] Run `bun run hooks:typecheck`, the focused deploy-core tests, `bun run test:lens-connector`, and `bun run hooks:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A and slot B agree on the central architecture: one dependency-free declaration under `integrations/lens/`, a standalone wrapper mirror bound by parity tests, additive header-and-meta reconciliation, corrected public guidance, and a deployment probe that persists diagnosable CSP evidence. That direction fits the existing canonical-list and byte-copy patterns (`integrations/lens/write-commands.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `installReviewWrapper`, `assertReviewWrapperMatchesKit`).

Four parts of slot A’s recommendation need correction before synthesis:

1. **The proposed directive merge is incomplete for CSP3 element directives.** Slot A’s Rec-2 appends the declaration’s `script-src`, `style-src`, and `connect-src` origins, but an explicit `script-src-elem` overrides `script-src` for the two actual `<script>` elements, and an explicit `style-src-elem` overrides `style-src` for the runtime-created stylesheet link. A page with `script-src https://lens.tamdoma.ai; script-src-elem 'self'` would still fail after Rec-2 while the probe could mistakenly bless `script-src`. The canonical contract must model request-kind fallback chains and reconcile/evaluate the first present directive in each chain, not just three flat directive names. The wrapper demonstrably injects external script elements, so the element-specific branch is not hypothetical (`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` `scriptTag` and `fetch`).

2. **The stronger gate must inspect meta policies as well as the response header.** Slot A’s Rec-4 reads `content-security-policy` from the response and resolves that header, while its Rec-2 separately acknowledges that browser enforcement intersects header and meta policies. A header-only proof can therefore pass the exact meta-only or header-plus-meta failure that the operator explicitly put in scope. `probeReviewWidget` already reads the response body for structural script inspection, so it can parse CSP meta elements from that same body and require every enforced policy occurrence to allow every required request kind (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `probeReviewWidget`, `inspectReviewScripts`; `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` `## Process` steps 1-3).

3. **Slot A’s `img-src data: https:` recommendation is superseded by the operator’s later scope lock.** The accepted decision is narrow fixed origins with optional partner branding: a blocked dynamic `logoUrl` must not disable core review or annotation behavior, and this issue must not add a broad HTTPS image allowance or expand into Lens-owned proxy work. Synthesis should preserve that lock, remove `img-src` from the required function proof, and make the optional-logo boundary explicit in docs and tests (`issues/open/csp-contract-drift/planning/plan.md` `## Addendum Log`, slot-B position interview entry).

4. **Halting on `'none'` would violate the primary acceptance case.** Slot A leans toward refusing a required directive whose effective source list is `'none'`, but `default-src 'none'` is a normal restrictive starting posture and the brief requires a consumer policy naming none of the review origins to work after review-scoped reconciliation. The transform should keep the original fallback directive unchanged, create or update only the governing review request directive, remove only the semantically exclusive `'none'` token from that widened source list, and append the required origin. This is the one preservation exception synthesis must name explicitly; otherwise “all original values survive intact” and “strict policy works” are mutually impossible.

Two scope points should also remain firm. First, `open-site-round.md` is not merely advisory: the issue names it as one of the broken gates, it performs a fresh served-root fetch, and it should independently confirm the canonical CSP proof before creating a review link rather than trusting potentially stale deployment evidence alone (`.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` `## Purpose` and `## Process`). Second, shipping only docs and a louder gate before wrapper reconciliation is not an acceptable phase-one outcome because it still forces consumers to widen production policy, an explicit exclusion in the canonical brief; all three contract repairs share one acceptance boundary.

With those corrections, slot A’s remaining workstreams are compatible with slot B’s position. No round-2 policy fork remains from slot B’s perspective: the only earlier behavioral fork, partner-logo handling, now has an operator-locked answer.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07: Placeholder file created during portable seed import.
- 2026-08-07: Independent planning position completed after the operator resolved the dynamic partner-logo CSP boundary in favor of optional branding and a narrow fixed-origin review contract.
- 2026-08-07: Rebuttal round 1 completed; retained the shared architecture while correcting CSP element-directive fallback, meta-policy gate coverage, the superseded broad `img-src` proposal, and `'none'` handling.
