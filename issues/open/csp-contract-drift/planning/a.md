# Position

Two structural facts drive everything below.

**The worker cannot import anything.** `deploy-core.ts:installReviewWrapper` copies `kit/lens-review-worker.mjs` into the consumer project with `copyFile`, and `assertReviewWrapperMatchesKit` then halts `REVIEW_WRAPPER_MISMATCH` unless the installed bytes `.equals()` the kit bytes. The file lands in a different repository and is named directly as Wrangler's `main` (`deploy-core.ts:424`). So a shared origin-set module cannot be a shared *import*; it has to be one import-free authoring module plus a generated mirror plus a parity gate.

**A page's policy is not one header.** CSP arrives via any number of `Content-Security-Policy` headers *and* any number of `<meta http-equiv>` elements, and multiple policies compose restrictively — a resource loads only if **every** policy allows it. Extending one header therefore does not make the widget work; a second policy can still refuse it.

The operator has authorized mining the discarded 2026-08-07 cycle (`HANDOFF-2026-08-11-session1.md`; artifacts at `a856cae3`), which took this same issue to `C-ready`. That cycle's slot-A review and its contract module are recovered design, not live code — `integrations/lens/review-csp-contract.ts`, `test/review-csp-cases.ts`, and `verify-review-csp.ts` are all absent from the working tree. Three of its findings are load-bearing and correct, and I adopt them below as C9–C11. Its origin values are also recoverable, which retires the "blocking external input" concern I would otherwise have raised.

## Numbered Claims

**C1 — The worker gets a generated mirror, not an import.**
Recommendation: generate the worker's contract literals from the authoring module; gate the two with a parity check.
Evidence: `deploy-core.ts:assertReviewWrapperMatchesKit`, `:installReviewWrapper`.
Smallest safe change: a generator plus a fixture in `test/deploy-core.test.ts` asserting kit literals equal the module export.
Verify: `bun run framework:verify` fails when the module is edited without regenerating the kit file.

**C2 — The authoring module is `integrations/lens/review-csp-contract.ts`, deliberately import-free.**
Recommendation: home the contract beside the integration it describes, with zero imports so the worker mirror stays copyable.
Evidence: recovered `0161cd84:integrations/lens/review-csp-contract.ts`; the prior review records the module as "deliberately import-free" and cites that as why a `node-html-parser` helper could not be hoisted into it.
Smallest safe change: one module exporting the origins, request kinds, and directive chains; register it in the reference index Integration Docs section.
Verify: `deploy-core.ts` and the connector both import it; the worker mirror needs no dependency.

I considered repo-root `shared/`, which the reference index describes as the home when "one entity table serves both trees" (`shared/html-entities/index.ts`, imported by `integrations/lens/closure-proof.ts:1`). Rejected: root `shared/` is for code both trees *import*, and the worker imports nothing. The contract's own dependency-free requirement is better served next to `integrations/lens/`, where the README it publishes also lives.

**C3 — Evaluate per request kind through a directive fallback chain.**
Recommendation: model three request kinds, each with its required origin and an ordered chain, taking the first directive actually present as governing.
Evidence: recovered contract — `script-element` → `['script-src-elem','script-src','default-src']`; `stylesheet-element` → `['style-src-elem','style-src','default-src']`; `api-connection` → `['connect-src','default-src']`.
Smallest safe change: encode the chains as data, not branching.
Verify: a policy setting only `default-src` is evaluated against it; one setting `script-src-elem` is not judged by its `script-src`.

The `-elem` variants matter and are easy to miss: `script-src-elem` fully overrides `script-src` for element loads, so checking `script-src` alone certifies a policy the browser will still refuse.

**C4 — Every policy occurrence must allow; refuse if any refuses.**
Recommendation: collect all header and meta occurrences, evaluate each, and require unanimous permission.
Evidence: recovered `ReviewCspPolicyOccurrence = { source: 'header' | 'meta', index, policy }` and the prior acceptance line "every final policy must pass all three request kinds".
Smallest safe change: an occurrence list keyed by source and index so diagnostics name *which* policy refused.
Verify: a fixture with a permissive header plus a restrictive meta fails.

**C5 — The wrapper reconciles additively across both carriers, and passes through when there is no policy.**
Recommendation: extend present directives in every occurrence; seed an absent directive only from its chain fallback; never remove; add nothing when no policy exists.
Evidence: `kit/lens-review-worker.mjs` returns `new Response(html, response)`, inheriting headers verbatim; it already runs `HTMLRewriter`, so the meta carrier is reachable in the same pass.
Smallest safe change: a `reconcilePolicy` over parsed occurrences, applied to headers and to meta elements.
Verify: fixtures assert an unrelated consumer directive survives byte-identical, a no-CSP response gains no header, and a directive with no fallback is untouched.

**C6 — The gate reads the served policy, on the review-on path only.**
Recommendation: extend `probeReviewWidget` to capture policies and assert permission when `expected === "present"`.
Evidence: `deploy-core.ts:probeReviewWidget` already reads `response.headers`; `:reviewProbeValid` branches on `expected`; `:1389` probes `"absent"` at go-live.
Smallest safe change: add a distinct `REVIEW_CSP_REFUSED` halt naming the failing request kinds and the refusing occurrences, separate from `REVIEW_WIDGET_PROBE_FAILED`.
Verify: injection-correct but `style-src`-missing fails and names the origin and directive; the `"absent"` path is unaffected.

**C7 — Probe evidence is a schema change with a version bump.**
Recommendation: treat the evidence extension as a contract change.
Evidence: `data/deploy-log.schema.json` `$defs.reviewWidgetProbe` sets `"additionalProperties": false` with six required fields; envelopes pin `"_schema_version": { "const": "2.0.0" }`.
Smallest safe change: extend the `$def`, bump the const, and persist the halt context — the prior QA review found `writeFailure` silently dropped `error.context`, losing every CSP diagnostic on the failure path.
Verify: `framework:verify` passes; an unbumped edit is rejected by the producer gate; a `REVIEW_CSP_REFUSED` artifact retains its policies.

**C8 — The README is generated or checked from the module.**
Recommendation: rewrite `## CSP Requirements` from the contract and verify the published block against it.
Evidence: `integrations/lens/README.md:203-208` publishes a singular `<widget-origin>` and `style-src 'unsafe-inline'`; `:212` declares strict-CSP unsupported; `CSP-REMEDIATION.md` Phase 4 asks for exactly this document.
Smallest safe change: a rendered block plus a verifier wired into `framework:verify`.
Verify: editing the module without re-rendering fails verification.

**C9 — `'strict-dynamic'` must be refused, never certified.** *(adopted from the prior slot-A review)*
Recommendation: treat a governing directive whose sources contain `'strict-dynamic'` (case-insensitive) as not allowing the required origin.
Evidence: prior review at `a856cae3:issues/open/csp-contract-drift/implementation/plan.md` `### Review - A`, recording that `sourceAllowsOrigin` returned `allowed: true` for `script-src 'strict-dynamic' 'nonce-abc' https://lens.tamdoma.ai` while browsers ignore host sources under `'strict-dynamic'`, so the injected non-nonced `<script src>` is blocked and the gate still records `verified`.
Smallest safe change: the refusal branch in the evaluator, plus a `strict-dynamic-script-src` case in the shared test matrix.
Verify: that case asserts `expectedAllowed: false` and an unchanged output policy.

This is the single most important claim here. It reproduces the exact defect this issue exists to remove — passing every check while the widget renders nothing — one layer up, inside the fix itself. Reconciliation also cannot repair it: the origin is already present, so the policy comes back byte-identical. Refusal is the only correct answer.

**C10 — A content-less CSP `<meta>` contributes no policy and must be skipped.** *(adopted)*
Recommendation: return early when the element has no `content`, in all three surfaces.
Evidence: prior review records `reconcileMetaPolicy` throwing "missing content" inside the `HTMLRewriter` handler, which errors the streamed review response over markup browsers simply ignore.
Smallest safe change: skip in the wrapper, in the deploy collector, and in the connector verifier so all three agree.
Verify: a fixture asserts the content-less meta survives byte-identical and the response still streams.

**C11 — Classify an observed refusal as a CSP refusal even when placement also fails.** *(adopted)*
Recommendation: do not gate refusal classification on placement validity.
Evidence: prior QA review records that requiring `reviewPlacementValid` let a response with missing scripts plus `default-src 'none'` fall through to `REVIEW_WIDGET_PROBE_FAILED`, discarding the observed policies.
Smallest safe change: classify refusal independently; keep `REVIEW_WIDGET_PROBE_FAILED` for placement failures with no refusal.
Verify: a combined-failure fixture asserts refusal classification and retained diagnostics.

**C12 — Ship only evidenced requirements; unevidenced origins are open questions.**
Recommendation: honor the brief's scope lock — declare `script-src https://lens.tamdoma.ai`, `connect-src` the API origin, and `style-src 'unsafe-inline'`; guess no `font-src`, and treat the recovered stylesheet origin as a candidate pending confirmation rather than a shipped value.
Evidence: `planning/plan.md` `## Addendum Log` scope lock of 2026-08-11; the recovered contract at `0161cd84` declares three request kinds and no font origin; nothing in the live tree names one.
Smallest safe change: the module ships the evidenced set; the stylesheet origin and `font-src` are recorded as open questions.
Verify: the plan states both gaps rather than shipping invented values.

This lock is right about evidence and leaves a real gap open, so I flag it rather than resolve it unilaterally. `style-src 'unsafe-inline'` does not permit an *external* stylesheet from any origin — `'unsafe-inline'` governs inline `<style>` and style attributes only. If the widget still fetches an external stylesheet, the evidenced set reproduces the original incident exactly. The recovered `REVIEW_STYLESHEET_ORIGIN` is the likely missing value, but it is an eight-month-old `.workers.dev` hostname from a discarded cycle and confirming it needs one live check against the Lens deployment. That check is the smallest thing that closes the gap, and it is the highest-value open question in this phase.

# Recommended Direction

Recreate `integrations/lens/review-csp-contract.ts` as one import-free module declaring the three origins, the three request kinds, and their directive chains. Give it three consumers, each joined by a verifier rather than trust: `deploy-core.ts` imports it, `kit/lens-review-worker.mjs` carries a generated mirror with a parity fixture, and `integrations/lens/README.md` publishes a rendered block with a match check. Evaluate every policy occurrence — header and meta — through the chains, requiring unanimous permission, refusing `'strict-dynamic'` outright, and skipping content-less metas. Have the wrapper reconcile additively across both carriers and pass through untouched when no policy is served. Extend `probeReviewWidget` with a distinct `REVIEW_CSP_REFUSED` halt whose context survives into the error artifact, on the review-on path only.

Ship only the scope-locked evidenced requirements (C12). The recovered stylesheet origin stays an open question until one live check confirms it — but that question is the crux, because `'unsafe-inline'` cannot admit an external stylesheet, so the evidenced set alone may not make the widget render.

# Risks

The parity gate is the whole design. If the generated mirror can drift without failing `framework:verify`, this reproduces the defect being fixed one layer over. Write that fixture before the generator.

Regenerating the kit file changes bytes in this repo, so every already-deployed consumer's installed wrapper stops matching. Reading `installReviewWrapper`, it copies unconditionally before asserting, so the halt should not fire on a normal deploy — but that is an inference from control flow and deserves its own fixture rather than trust.

Additive extension does relax the consumer's real posture for the review origins specifically. That is intended and bounded, but it is the one place the "review exercises the real posture" guarantee is deliberately given up, and the plan should say so rather than leave it implicit.

The prior cycle reached `C-ready` and still had three defects found at review, all of them in the evaluator's edge semantics rather than its structure. That is where the risk concentrates here too: the shape is easy and the CSP semantics are not.

# Simpler Alternative

Ship C6, C7, and C8 only — the gate plus the corrected contract — and drop the wrapper change. The gate would catch the failure at deploy time and the README would state the true origin set, so nobody ships a dead review link unwarned.

Rejected: the remedy it leaves is "the consumer widens their production policy," which the brief excludes by name for a stated reason. It converts a silent failure into a loud one without making review mode work on a strict consumer. Worth keeping as the fallback if the wrapper work overruns, since it is a strict subset that delivers the detection half alone.

# Checklist

1. **Contract module**
   - [ ] Create `integrations/lens/review-csp-contract.ts` with origins, the three request kinds, and directive chains; zero imports. Basis: C2, C3. Verify: `deploy-core.ts` imports it and typechecks.
   - [ ] Declare only the scope-locked evidenced set; record the stylesheet origin and `font-src` as open questions. Basis: C12. Verify: no unevidenced origin appears in the module or README.
   - [ ] Confirm the recovered stylesheet origin against the live Lens deployment, then close or keep that open question. Basis: C12. Verify: one live fetch proves whether the widget loads an external stylesheet and from where.
   - [ ] Register the module in the reference index Integration Docs section. Basis: C2. Verify: `bun run framework:verify`.
2. **Evaluator semantics**
   - [ ] Implement chain resolution taking the first present directive as governing. Basis: C3. Verify: fixtures for `default-src`-only and for `script-src-elem` overriding `script-src`.
   - [ ] Refuse when the governing directive carries `'strict-dynamic'`, case-insensitively. Basis: C9. Verify: `strict-dynamic-script-src` case asserts `expectedAllowed: false` and an unchanged output policy.
   - [ ] Require unanimous permission across all header and meta occurrences. Basis: C4. Verify: permissive-header-plus-restrictive-meta fixture fails.
   - [ ] Skip content-less CSP metas in all three surfaces. Basis: C10. Verify: element survives byte-identical; response still streams.
3. **Worker mirror and parity**
   - [ ] Write the parity fixture first, asserting kit literals equal the module export. Basis: C1. Verify: fails against the current unmirrored kit file.
   - [ ] Add the generator and regenerate `kit/lens-review-worker.mjs`. Basis: C1. Verify: fixture passes; `framework:verify` fails on an unregenerated edit.
   - [ ] Fixture proving `installReviewWrapper` recopies before asserting, so a regenerated kit does not halt existing consumers. Basis: C1, Risks. Verify: stale installed wrapper completes without `REVIEW_WRAPPER_MISMATCH`.
4. **Wrapper reconciliation**
   - [ ] Reconcile additively across header and meta occurrences; seed only from chain fallbacks; never remove. Basis: C5. Verify: unrelated consumer directive byte-identical after transform.
   - [ ] Pass through unchanged when no policy is served. Basis: C5. Verify: no policy header added.
5. **Deploy gate**
   - [ ] Capture all policy occurrences in probe evidence. Basis: C4, C6. Verify: evidence names source and index per occurrence.
   - [ ] Add `REVIEW_CSP_REFUSED`, classified independently of placement validity. Basis: C6, C11. Verify: combined-failure fixture asserts refusal classification and retained diagnostics.
   - [ ] Assert only on the `"present"` path. Basis: C6. Verify: go-live `"absent"` probe unchanged.
   - [ ] Extend `$defs.reviewWidgetProbe`, bump `_schema_version`, and persist `error.context` through `writeFailure`. Basis: C7. Verify: `framework:verify`; unbumped edit rejected; refusal artifact retains policies.
6. **Published contract**
   - [ ] Rewrite `integrations/lens/README.md` `## CSP Requirements` from the module. Basis: C8. Verify: block matches module output.
   - [ ] Wire the README-versus-module check into `framework:verify`. Basis: C8. Verify: editing the module without re-rendering fails.
7. **Scope fences and preservation**
   - [ ] Record the connector probe at `open-site-round.md` step 3 as a named deferral or scope it in explicitly. Basis: C3. Verify: named in constraints.
   - [ ] Preservation: byte-equality enforcement, `"absent"` go-live semantics, non-HTML passthrough, and exactly-once injection all keep current behavior. Basis: C1, C5, C6. Verify: existing `deploy-core.test.ts` suite passes unchanged.

## Rebuttal Addendum

**b-C1, module delivery — conceded; my C1 premise was too strong.** I claimed the worker cannot import anything. What is actually blocked is importing *from this repository*: `deploy-core.ts:installReviewWrapper` copies exactly one file and `:assertReviewWrapperMatchesKit` compares exactly one file. The runtime itself is bundled — `wranglerReviewConfigFromProject` sets `main` to the copied wrapper and `deploy-core.ts:1186` runs `wrangler deploy --config`, with no `no_bundle` — so a sibling import resolves. B's "copy the contract beside the wrapper and verify both" removes the only real block, and it satisfies the brief's acceptance criterion that neither consumer carry its own copy of an origin string *literally*, where my generated mirror satisfied only its intent. I withdraw the generated-mirror requirement in C1 and adopt b-C1, on three conditions:

- Install and integrity are atomic across both files: a partial copy or a wrapper verified without its contract is a new failure mode B's checklist item 1.2 names but does not fence.
- The bundle is proved, not assumed. `kit/` holds one 34-line file with zero imports, so "wrangler bundles a sibling import" has no precedent in this repo. That proof is a checklist item, not a premise.
- Placement is decided explicitly. `deploy-core.ts:reviewWrapperPath` joins `config.worker.root_directory`, so the contract lands *inside the consumer's Astro source graph*, where its extension determines whether the consumer's own typecheck, lint, and `astro build` pick it up. B's C1 does not address this and it is the residual cost of the import path.

**b-C1, origin set — accepted; retires my C12 hedge.** `integrations/lens/config.yaml:auth.base_urls.prod` is live evidence for the API origin that my C12 cited only through the scope lock, and the brief's own `## Addendum Log` (2026-08-11) authorizes the recovered stylesheet origin outright. I withdraw "candidate pending confirmation" and the live-check checklist item under C12. The `'unsafe-inline'`-cannot-admit-an-external-stylesheet consequence stands, but it is now the reason the stylesheet origin must *ship*, not a reason to re-verify it.

**b-C1, fourth request kind — amends my C3.** B models inline style as a request kind separate from stylesheet element. My three-kind set cannot express `style-src 'unsafe-inline'` as a requirement at all — only origins — so it would have silently dropped the one requirement the README already publishes. C3 amended to B's four kinds, inline style resolving through `style-src` → `default-src`.

**b-C3, strict-dynamic scoping — amends my C9.** B scopes the refusal to script elements. That is correct and my C9 was over-broad: `'strict-dynamic'` has no effect outside the `script-src` family, so refusing any governing directive carrying it would falsely refuse a `style-src 'strict-dynamic' <origin>` the browser honors. C9 amended to the script request kind only; the refusal itself, and its `expectedAllowed: false` case, stand unchanged.

**b-C2, policy occurrences — adopt.** Comma-separated policies within a single header field is the precise form of my C4's occurrence model. Take B's wording.

**b-C4 — accepted with one required amendment.** Extending `$defs.reviewWidgetProbe` is not sufficient on its own. Every envelope in `data/deploy-log.schema.json` pins `"_schema_version": { "const": "2.0.0" }` alongside `"additionalProperties": false` (`:9`, `:32`, `:38`, `:54`), so added evidence fields without a version bump is a schema-refused write, not a schema extension. B's checklist item 3.2 lists the schema file and omits the bump.

And B's premise that `probeReviewWidget` "halts with structured context" does not hold on the artifact path. Confirmed live this pass: `deploy-core.ts:writeFailure` constructs `DeployError` from `error.context.build_uuid` alone and discards the rest of `error.context`, so every failing request kind, occurrence, governing directive, and required source in a `REVIEW_CSP_REFUSED` halt is lost before it reaches `deploy-error.json`. That upgrades my C7 from a prior-cycle citation to a live finding, and it is load-bearing: the diagnostic B's C4 promises is exactly the payload this function drops.

**Retained additions B does not carry — C10, C11.** Neither b-C2 nor b-C4 covers the content-less `<meta http-equiv="Content-Security-Policy">` skip or classifying a policy refusal independently of placement validity. Both were shipped to review by the prior cycle and found there. C10 has direct consequence inside B's own design: B reconciles meta policies in the same `HTMLRewriter` pass, and a throw inside an element handler errors the streamed response — so the wrapper would break consumer pages over markup browsers simply ignore. C11 is why a page that fails placement *and* serves `default-src 'none'` must still be reported as a policy refusal rather than collapsing into `REVIEW_WIDGET_PROBE_FAILED`.

**Amendment to my position.** C1 replaced by b-C1's copied-import delivery plus the three conditions above; C3 extended to four request kinds; C9 narrowed to script elements; C12 reduced to "no guessed `font-src`" with the stylesheet and API origins shipped. C4, C5, C6, C7, C8, C10, and C11 stand, with C7 strengthened by the live `writeFailure` reading.

## Addendum Log

- 2026-08-11 — Slot A independent unified position. The byte-copy boundary at `assertReviewWrapperMatchesKit` reshaped the grill's answer 1-A from a shared import into an authoring-module-plus-generated-mirror.
- 2026-08-11 — Operator authorized mining the discarded 2026-08-07 cycle at `a856cae3`. Adopted its slot-A review findings as C9-C11 (strict-dynamic refusal, content-less meta skip, refusal-classification independence), corrected the module home to `integrations/lens/` per its import-free design, and retired the origin-values-are-blocked claim since `0161cd84` carries them.
- 2026-08-11 — Refreshed against the shared scope lock landed by slot B's interview after this position began: C12 rewritten from a font-src-only gap to the evidenced-set rule, and the stylesheet origin demoted from shipped value to open question, with the `'unsafe-inline'`-cannot-admit-an-external-stylesheet consequence flagged for synthesis.
- 2026-08-11 — Unified rebuttal round 1 against slot B. Conceded C1's generated mirror to b-C1's copied-import delivery under three conditions, amended C3 to four request kinds, narrowed C9 to script elements, retired C12's open question, and confirmed the `writeFailure` context drop live.
