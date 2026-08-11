# Implementation Brief: csp-contract-drift

Combined unified-lane brief: the decision record and the execution contract in one document. There is no second synthesized plan for this issue; execution and checking both run against this file.

## Inherited Intent Snapshot

- **Requested change:** Give the Lens review-mode wrapper ownership of Content-Security-Policy reconciliation for the review tooling's own origins, republish the embed CSP contract so it describes the shipped runtime, and strengthen the review-mode deploy gate so script presence is no longer accepted as proof of a working review surface.
- **Execution outcome sought:** The wrapper additively extends the served policy's relevant fetch directives with the review tooling's origins while preserving every consumer value; the published contract enumerates the full origin set and every exercised directive; the gate fails when injected tooling cannot function under the served policy.
- **Why this implementation matters now:** Review links are being shipped to clients today and render nothing on any consumer with a restrictive policy, with every automated gate reporting success.
- **Constraints and exclusions:** Excluded — the local remediation already applied in the consuming project, and widening any consumer's production policy. Policy extension stays additive and review-scoped; directives with no fallback are unmodified; the origin set is product infrastructure, never sourced from consumer configuration.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Execution begins once the combined plan carries the decided origin-set source, the wrapper's permitted response mutations, and the gate's new assertion.
- **Decision trigger:** The grill settled all four load-bearing choices (origin-set source, contract ownership, gate depth, absent-header behavior). Planning was decided when the two positions agreed on how those locks are built.

## Scope

One canonical CSP contract module in this repository, imported by the deploy gate and by the copied consumer wrapper; additive policy reconciliation in the wrapper across both policy carriers; a policy assertion in the review-on deploy probe with durable diagnostics; and a republished `integrations/lens/README.md` CSP section generated from the module and drift-tested against it.

Most of the code this issue needs already exists at commit `0161cd84` from the discarded 2026-08-07 cycle, which the operator authorized as planning input (`planning/plan.md` `## Addendum Log`). Read live this pass, those artifacts are the post-review state: the strict-dynamic refusal, the content-less-meta skip, and placement-independent refusal classification are all already encoded there. This issue therefore restores and reshapes evidenced work rather than deriving CSP semantics from scratch. What `0161cd84` does **not** solve is the source-of-truth split — its kit worker hardcodes its own three origins and its own `reconcilePolicy`, which is the exact drift mechanism this issue exists to remove. That split is the substantive new work.

## Non-Goals

- No browser-based render probe; the gate's assertion is a served-policy parse plus a set comparison.
- No audit of the Lens widget runtime; this repository does not contain it.
- No `font-src` requirement. No origin is evidenced and neither position will guess one.
- No change to any consumer's production policy, no per-project deploy config for origins, no runtime fetch of the origin set.
- No change to the review-off (`"absent"`) go-live probe semantics.

## Inputs Reviewed

`planning/plan.md` (shared brief, grill locks, scope lock); `planning/a.md` claims a-C1 through a-C12 plus its round-1 rebuttal; `planning/b.md` claims b-C1 through b-C5 plus its round-1 rebuttal; the live host surfaces named in `## Grounding Anchors`; and the authorized recovered artifacts at `0161cd84`.

Both rebuttals were written concurrently against the peer's independent position, so each retained forks the other had already conceded. Reconciled across both, no decision-level disagreement survives: slot B retained three forks (a-C1/a-C2 delivery, a-C3's three-kind model, a-C12's stylesheet hold) and slot A conceded all three in the same round; slot A retained three additions (a-C7 schema versioning, a-C10 content-less meta, a-C11 refusal classification) and slot B conceded all three in the same round. The escalation gate classified `not-required` on that basis.

## Decisions

**D1 — One canonical, import-free contract module at `integrations/lens/review-csp-contract.ts`.**
Restore and reshape the module recovered at `0161cd84`. It stays dependency-free so it remains copyable into a consumer project, and it lives beside the integration whose README it publishes rather than in repo-root `shared/`, which is for code both trees import. Evidence: a-C2, b-C1; both positions named the same path independently.
Consequence: the origins, request kinds, directive chains, parser, evaluator, and the reconciliation transform all have exactly one definition in this repository.

**D2 — Delivery is a copied local import, not a generated mirror.**
`deploy-core.ts` imports the module directly. Prep copies the module beside `lens-review-worker.mjs` into the consumer project and the wrapper imports the copy; both files are byte-checked against their kit-owned sources. Evidence: b-C1, and a-C1's explicit withdrawal in `planning/a.md` `## Rebuttal Addendum` after confirming that `wranglerReviewConfigFromProject` sets `main` to the copied wrapper and `deploy-core.ts:1186` runs `wrangler deploy --config` with no `no_bundle`, so a sibling import bundles.
Consequence: no origin literal is duplicated anywhere, which is the brief's acceptance criterion met literally rather than by a parity gate. Three conditions ride with it, all carried as checklist items: the two-file install and its integrity assertion are atomic; a packaging fixture proves the bundle rather than assuming it; and the copied file's placement and extension inside the consumer's own source tree is decided explicitly.
Reopen trigger: if the packaging fixture cannot be made to pass through the pinned Wrangler path, this decision reopens against a-C1's generated mirror. That is a trigger, not a fallback to build now.

**D3 — Four request kinds, including inline style.**
`script-element`, `stylesheet-element`, `api-connection`, and `inline-style`. Evidence: b-C1, a-C3 as amended in slot A's rebuttal. The recovered module declares three; a three-kind model cannot express `style-src 'unsafe-inline'` as a requirement at all, only as an origin, so it would silently drop the one requirement the README already publishes.
Consequence: README, wrapper, and gate all remain derived from the same requirement records with no hand-written exception.

**D4 — The shipped requirement set is script origin, stylesheet origin, API origin, and `'unsafe-inline'`; no font requirement.**
`https://lens.tamdoma.ai`, `https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev`, `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`, and `'unsafe-inline'` for inline style. Evidence: b-C1, the brief's scope lock authorizing the recovered stylesheet origin, `integrations/lens/config.yaml:auth.base_urls.prod` for the API origin, and a-C12's withdrawal of its "candidate pending confirmation" hold.
Consequence: `'unsafe-inline'` governs inline `<style>` and style attributes only and cannot admit an external stylesheet, so the stylesheet origin must ship as a host source in its own right. Shipping only the inline-style allowance would reproduce the original incident exactly.

**D5 — A page's policy is every occurrence, and every occurrence must admit every requirement.**
Collect each comma-separated policy in each `Content-Security-Policy` header field plus each `<meta http-equiv="Content-Security-Policy">` policy, keyed by source and index. Evidence: a-C4, b-C2, b-C3.
Consequence: multiple policies compose restrictively, so a permissive header plus a restrictive meta is a refusal, and diagnostics name which occurrence refused.

**D6 — Preserve the recovered evaluator semantics exactly; they are the reviewed edge cases.**
Directive-chain resolution taking the first present directive as governing, with `-elem` variants ahead of their base; host, scheme, port, and wildcard matching; `'strict-dynamic'` refusal scoped to the script request kind only; header-only `sandbox` handling; content-less CSP `<meta>` skipped rather than thrown on; typed `ReviewCspSyntaxError` for malformed policies. Evidence: a-C3, a-C9, a-C10, b-C3, and slot A's rebuttal narrowing a-C9 to script elements.
Consequence: `'strict-dynamic'` in a governing script directive is refused, never certified — reconciliation cannot repair it, since the origin is already present and the policy returns byte-identical. A content-less meta is skipped in all three surfaces, because a throw inside an `HTMLRewriter` element handler errors the streamed review response over markup browsers ignore.

**D7 — The wrapper reconciles additively across both carriers and adds nothing when there is no policy.**
Extend the governing directive in place for every occurrence; drop `'none'` from the widened source list; materialize the base directive from `default-src` when `default-src` governs; leave a requirement whose chain is entirely absent untouched; add no header when the response carries no policy. Evidence: a-C5, b-C2.
Consequence: every consumer source expression and every unrelated directive survives the transform, so the review still exercises the site's real posture for everything that is not review tooling. The relaxation is bounded to the review origins and is deliberate.

**D8 — The gate asserts policy admission on the review-on path only, with a distinct halt.**
Extend `probeReviewWidget` to collect occurrences and evaluate them when `expected === "present"`, halting `REVIEW_CSP_REFUSED` with the failing request kinds, refusing occurrences, governing directives, and required sources. Classify a refusal independently of placement validity. Evidence: a-C6, a-C11, b-C4.
Consequence: `REVIEW_WIDGET_PROBE_FAILED` keeps its meaning (placement and transport); a page that fails placement *and* serves `default-src 'none'` still reports the policy refusal instead of discarding the observed policies.

**D9 — Probe evidence is a schema change, and the failure path must carry the diagnostic.**
Extend `$defs.reviewWidgetProbe`, bump the pinned `_schema_version`, and persist `error.context` through `writeFailure`. Evidence: a-C7, conceded by b-C4's rebuttal.
Consequence: every envelope in `deploy-log.schema.json` pins `"_schema_version": { "const": "2.0.0" }` beside `"additionalProperties": false`, so added evidence fields without the bump are a schema-refused write. And `writeFailure` currently builds `DeployError` from `error.context.build_uuid` alone, discarding the rest — confirmed live — so without this the entire `REVIEW_CSP_REFUSED` payload is lost before it reaches `deploy-error.json`, on exactly the path that needs it.

**D10 — The published contract is generated from the module and drift-tested.**
Rewrite `integrations/lens/README.md` `## CSP Requirements` from the four requirement records and assert the published block against the module in a test. Evidence: a-C8, b-C5.
Consequence: the README's current singular `<widget-origin>` placeholder and its `style-src 'unsafe-inline'`-only requirement are replaced. The existing strict-CSP limitation is not deleted but restated honestly: a policy carrying `'strict-dynamic'` in a governing script directive, a blocking header `sandbox`, or malformed CSP is refused by the gate rather than weakened by the wrapper.

**D11 — The connector probe stays out of scope as a named deferral.**
`.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3 is the same presence-only assertion at the round-opening layer. Evidence: a-C3's scope fence, `planning/plan.md` `## Doc/Code Tensions`.
Consequence: named in `## Constraints` as deferred, not silently skipped.

## Ground First

- [x] `integrations/lens/review-csp-contract.ts` at commit `0161cd84` — the module being restored. Read it whole; it is the source of the request kinds, directive chains, parser, host-source matcher, `evaluate`, `evaluatePolicyOccurrences`, `headerSandboxAllowsScripts`, and `ReviewCspSyntaxError`.
- [x] `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` at commit `0161cd84` — the source of `reconcilePolicy`, `widenedSources`, `replaceDirectiveSources`, `appendDirective`, `parsePolicyList`, and `reconcileMetaPolicy`. This logic moves into the canonical module under D1/D2 instead of being copied again.
- [x] `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (live, 34 lines) — the current zero-import wrapper being replaced. Note `new Response(html, response)` and the exactly-once injection handlers that must survive.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `installReviewWrapper`, `assertReviewWrapperMatchesKit`, `reviewWrapperPath`, `reviewWrapperRelativePath`, `wranglerReviewConfigFromProject`, `assertReviewConfig`, `inspectReviewScripts`, `reviewProbeValid`, `probeReviewWidget`, `writeFailure`. These are the edited symbols.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` at `0161cd84` — the reference implementation of the probe extension, `collectReviewCspOccurrences`, the `csp_proof` evidence shape, and the `REVIEW_CSP_REFUSED` halts.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ReviewDeployEvidence`, and its `0161cd84` counterpart plus `test/review-evidence-types.ts`.
- [x] `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `$defs.reviewWidgetProbe` and every `_schema_version` const; `data/deploy-error.schema.json` for D9's context persistence.
- [x] `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — where `REVIEW_CSP_REFUSED` is registered.
- [x] `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` at `0161cd84` — the shared case matrix to restore and extend.
- [x] `integrations/lens/README.md` `## CSP Requirements` and the strict-CSP limitation paragraph below it.
- [x] `.claude/docs/reference-index.md` Integration Docs section — the registration convention for a new `integrations/lens/` module.

Line numbers cited anywhere in this brief are snapshot-relative to 2026-08-11. Live reality wins; report any difference rather than reconciling it silently.

## Execution Checklist

1. **Canonical contract module**
   - [x] Restore `integrations/lens/review-csp-contract.ts` from `0161cd84` with zero imports. Basis: D1. Verify: `bun run test:migrate-deploy-workers:typecheck` exits 0.
   - [x] Add the fourth request kind `inline-style` to `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`, with required source `'unsafe-inline'` and chain `['style-src', 'default-src']`. The requirement record type must express a required *source expression*, not only a host origin, since `'unsafe-inline'` is a keyword source. Basis: D3, D4. Verify: `evaluate` on `style-src 'unsafe-inline'` returns `allowed: true` for `inline-style` and `allowed: false` for `stylesheet-element`.
   - [x] Move `reconcilePolicy` and its helpers (`widenedSources`, `replaceDirectiveSources`, `appendDirective`, `parseDirectives`) out of the `0161cd84` kit worker and into this module as exported pure functions, extended to the four requirement records. Basis: D1, D2, D7. Verify: a repository search finds no reconciliation logic and no origin literal outside this module, its generated README block, and test fixtures.
   - [x] Confirm the recovered semantics survive the reshape unchanged: `-elem` precedence, host/scheme/port/wildcard matching, `'strict-dynamic'` refusal on `script-element` only, header-only `sandbox`, `ReviewCspSyntaxError` on control characters, malformed directive names, malformed host sources, out-of-range ports, and empty policies in a list. Basis: D6. Verify: the restored case matrix passes with no case weakened.
   - [x] Register the module in `.claude/docs/reference-index.md` following the existing Integration Docs row convention. Basis: D1. Verify: `bun run docs:audit-drift` exits 0.
2. **Two-file delivery and integrity**
   - [x] Decide and record the copied contract's filename and extension at the consumer, then implement it. The copy lands under `config.worker.root_directory` beside the wrapper — inside the consumer's Astro source graph — so the choice determines whether the consumer's own typecheck, lint, and `astro build` pick it up. Basis: D2. Verify: the fixture project builds with the copied file present and its own build output is unchanged.
   - [x] Extend `installReviewWrapper` to copy both kit-owned files, and `assertReviewWrapperMatchesKit` (or a sibling assertion) to byte-check both, so a wrapper verified without its contract is impossible. Basis: D2. Verify: a test tampering with only the copied contract halts `REVIEW_WRAPPER_MISMATCH`.
   - [x] Extend `assertReviewConfig` / `assertRenderedReviewConfig` coverage if `main` resolution or the affected-files evidence needs the second path. Basis: D2. Verify: `review_deploy` evidence lists both installed files.
   - [x] Add a packaging fixture that builds the copied two-file worker through the pinned Wrangler path in `data/wrangler-version.txt` and asserts the contract's symbols are present in the bundle. Basis: D2. Verify: the fixture fails if the import is removed or unresolvable; a failure that cannot be made to pass reopens D2 against a-C1's generated mirror.
3. **Wrapper reconciliation**
   - [x] Rewrite `kit/lens-review-worker.mjs` to import the copied contract and reconcile every header policy and every CSP `<meta>` policy, preserving the current non-HTML pass-through, the exactly-once removal-then-append injection, and `new Response(html, response)`. Basis: D2, D7. Verify: `bun run test:cf-workers-deploy`.
   - [x] Reconciliation rules, each independently checkable: widen the governing directive in place; drop `'none'` from the widened list; append a base directive materialized from `default-src` when `default-src` governs; leave a requirement whose whole chain is absent untouched; skip a `<meta http-equiv>` with no `content`; add no header when none was served. Basis: D6, D7. Verify: one fixture per rule.
   - [x] Fixtures for value preservation: an unrelated consumer directive survives byte-identical, duplicate sources are not multiplied, an unknown directive is untouched, and a second pass over an already-reconciled policy is a no-op. Basis: D7. Verify: `bun run test:cf-workers-deploy`.
4. **Deploy gate and evidence**
   - [x] Import the canonical module in `deploy-core.ts` and collect occurrences from the served header field plus the document's CSP metas. Basis: D1, D5. Verify: a mixed header-and-meta fixture yields occurrences keyed by source and index.
   - [x] Assert admission when `expected === "present"` only; leave the `"absent"` go-live path and review-off behavior untouched. Basis: D8. Verify: the existing `"absent"` probe tests pass unchanged.
   - [x] Halt `REVIEW_CSP_REFUSED` with the failing request kinds, the refusing occurrences, their governing directives, and the required sources — registered in `halt-codes.ts` and distinct from `REVIEW_WIDGET_PROBE_FAILED`. Basis: D8. Verify: an injection-correct page missing the stylesheet origin fails and its message names that origin and directive.
   - [x] Classify a policy refusal independently of placement validity. Basis: D8. Verify: a fixture with missing scripts *and* `default-src 'none'` reports the refusal with its policies retained, not `REVIEW_WIDGET_PROBE_FAILED`.
   - [x] Extend `ReviewDeployEvidence.widget_probe` and `$defs.reviewWidgetProbe` with the observed policies and per-occurrence verdicts, and bump every affected `_schema_version` const. Basis: D9. Verify: `bun run test:cf-workers-deploy` schema assertions pass; reverting only the bump fails them.
   - [x] Persist `error.context` through `writeFailure` into `deploy-error.json`, extending `deploy-error.schema.json` to admit it. Basis: D9. Verify: a `REVIEW_CSP_REFUSED` run's error artifact contains the failing verdicts and observed policies.
5. **Published contract**
   - [x] Rewrite `integrations/lens/README.md` `## CSP Requirements` from the four requirement records: script element, stylesheet element, API connection, and inline style, each naming its directive and required source. Basis: D3, D4, D10. Verify: the rendered block matches the module's output exactly.
   - [x] Restate the strict-CSP limitation as gate-refusal semantics: `'strict-dynamic'` in a governing script directive, a blocking header `sandbox`, and malformed CSP are refused by the gate, not weakened by the wrapper. Do not claim browser rendering or any font requirement is proven. Basis: D6, D10. Verify: the section states the refusal cases and names no `font-src`.
   - [x] Wire the README-versus-module drift assertion into the test suite reached by `framework:verify`. Basis: D10. Verify: editing the module without re-rendering the README fails.
   - [x] Update `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` and the `.claude/docs/reference-index.md` wrapper row to describe policy reconciliation and policy-aware probing. Basis: D8, D10. Verify: `bun run docs:audit-drift` exits 0.
6. **Regression and scope closure**
   - [x] Preservation: non-HTML pass-through, exactly-once injection, `"absent"` go-live semantics, kit byte-equality enforcement, and every currently passing `deploy-core.test.ts` case behave as before. Basis: D2, D7, D8. Verify: `bun run test:cf-workers-deploy` with no existing case modified to accommodate the change.
   - [x] Confirm the diff introduces no guessed `font-src`, no consumer policy edit, no browser dependency, no runtime origin fetch, no per-project origin config, and no destructive edit that removes `'strict-dynamic'` or `sandbox` from a consumer policy. Basis: `## Non-Goals`, D7. Verify: inspect the final diff and search for each excluded construct.
   - [x] Record the `open-site-round.md` step 3 connector probe as a deferral in this brief's constraints; do not modify it. Basis: D11. Verify: the file is unchanged in the diff.

## Constraints

- The canonical module stays import-free. Any dependency added to it breaks the copy-and-import delivery in D2.
- Reconciliation is additive only. Never remove or replace a consumer source expression, never touch a requirement whose entire directive chain is absent, and never add a policy header where none was served.
- The relaxation the wrapper performs is bounded to the review origins and is deliberately given up ground: for those origins the review no longer exercises the consumer's real posture. Say so in the README rather than leaving it implicit.
- Do not modify the review-off (`"absent"`) probe, non-HTML pass-through, or exactly-once injection semantics.
- Deferred, with no owning issue opened here: the connector probe at `.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 3, which repeats the presence-only assertion at the round-opening layer (D11).
- Deferred by the brief: a browser-based render probe, and any direct audit of the Lens widget runtime.
- Quality constraints applicable to the changed TypeScript surfaces (`advisory-quality-standards.md` Tier 1): cyclomatic complexity at most 10 per changed function, function bodies at most 50 physical lines, at most 3 declared parameters, duplicate-line density under 3% on changed lines with zero re-inlined single-source constants, and zero new unused exports. The evaluator and reconciler are the functions most at risk of breaching these — encode the directive chains and requirement records as data rather than branching.
- Quality constraints applicable to the changed Markdown surfaces (Tier 2, Agent Markdown): one H1, no skipped heading levels, no bold used as a heading, and byte-for-byte preservation of machine-parsed text, identifiers, paths, and test assertions unless this brief changes them explicitly.

## Verification

- `bun run test:cf-workers-deploy` — the targeted suite; must exit 0.
- `bun run test:migrate-deploy-workers:typecheck` — typechecks `deploy-core.ts` and its imports; must exit 0.
- `bun run docs:audit-drift` — reference-index drift; must exit 0.
- `bun run framework:verify` — the full quality gate; must exit 0.
- Walk-through: build the fixture consumer project with review mode on and a served policy of `default-src 'self'; script-src 'self' https://lens.tamdoma.ai; style-src 'self' 'unsafe-inline'`. Expected observable result: the wrapper's response carries `style-src` extended with the stylesheet origin and `connect-src` materialized from `default-src` with the API origin, every original source expression intact, and the probe records all four request kinds allowed across every occurrence.
- Walk-through: the same page served with `script-src 'strict-dynamic' 'nonce-abc' https://lens.tamdoma.ai`. Expected observable result: the policy comes back byte-identical, the probe halts `REVIEW_CSP_REFUSED` naming `script-element` and `script-src`, and `deploy-error.json` contains the failing verdicts and the observed policies.

## Acceptance Criteria

- A consumer page with a restrictive policy naming none of the review tooling's origins runs the review widget, with no change to the consumer's own shipped policy.
- The consumer's original policy values survive the transformation intact; a requirement whose directive chain is entirely absent leaves the policy unmodified.
- A page serving no CSP header at all is passed through with no policy header added.
- The published README contract enumerates all four requirements and their directives, is generated from the module, and is drift-tested against it.
- The review-mode gate fails when the injected tooling is present but the served policy does not admit every requirement, naming the specific missing source and directive, and that diagnostic survives into `deploy-error.json`.
- The wrapper and the deploy gate read the same module. No origin literal and no reconciliation logic exists in more than one place.

## Done Means

All four verification commands exit 0; both walk-throughs produce their stated observable results; the packaging fixture proves the copied two-file worker bundles through the pinned Wrangler path; and a search of the final diff finds every locked literal only in the canonical module, its generated README block, `integrations/lens/config.yaml`, and test fixtures.

## Risks And Open Questions

- **The bundle assumption is the load-bearing one.** Nothing in `kit/` imports anything today, so "Wrangler bundles a sibling import from the copied wrapper" has no precedent in this repository. The packaging fixture in checklist item 2.4 exists to convert that assumption into evidence before the rest of the delivery rests on it. Build it early.
- **The copied contract lands in the consumer's source tree.** `reviewWrapperPath` joins `config.worker.root_directory`, so the file sits where the consumer's own tooling can see it. Neither position resolved the extension and placement question; checklist item 2.1 decides it during execution.
- **Regenerating the kit files changes bytes here, so every already-deployed consumer's installed wrapper stops matching.** `installReviewWrapper` copies unconditionally before asserting, so the halt should not fire on a normal deploy — but that is an inference from control flow and item 2.2 should cover it with its own fixture rather than trust it.
- **The prior cycle reached `C-ready` and still had defects found at review, all in evaluator edge semantics rather than structure.** The risk concentrates in the same place here. The recovered code already encodes those fixes; the failure mode is losing them during the reshape, which is what checklist item 1.4 guards.
- **`0161cd84` is eight months old and its `.workers.dev` hostnames are recovered rather than re-observed.** The operator's scope lock authorizes them as planning input. If the Lens deployment has since moved, the gate will report the refusal against a real deployed page — which is this issue's verification loop working as designed, not a silent failure.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - install, integrity, Wrangler config, probe, and failure-artifact behavior the change edits
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the shipped wrapper and its current zero-import, header-passthrough shape
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` - pinned evidence schema versions and `$defs.reviewWidgetProbe`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - the targeted suite every verification item runs
- `integrations/lens/README.md` - the published embed CSP contract being republished
- `integrations/lens/config.yaml` - `auth.base_urls.prod`, the live evidence for the API origin
- `integrations/lens/CSP-REMEDIATION.md` - the upstream delivery change that invalidated the published contract
- `.claude/docs/reference-index.md` - registration convention for a new `integrations/lens/` module
- `package.json` - the four verification commands
- `tsconfig.hooks.json` - the current hook typecheck compilation boundary used to recheck the block
- `issues/.scripts/lifecycle/run-status-boundaries.ts` - the prior `js-yaml` `maxAliases` failure surface rechecked against the current baseline
- `0161cd84:integrations/lens/review-csp-contract.ts` - the authorized recovered contract module
- `0161cd84:.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - the authorized recovered reconciliation transform

## Doc/Code Tensions

- **Published embed contract vs shipped runtime (diverged).** `integrations/lens/README.md` `## CSP Requirements` publishes a singular `<widget-origin>` in `script-src` plus `style-src 'unsafe-inline'`, and names no other directive. The runtime exercises three origins, and `'unsafe-inline'` cannot admit the external stylesheet the runtime fetches. D3, D4, and D10 close this.
- **Wrapper's indexed responsibility vs its implied obligation (diverged).** The reference index describes the wrapper as non-HTML pass-through plus exactly-once injection and is silent on response policy headers; the live wrapper contains no header read or write of any kind. D7 and checklist item 5.4 close this.
- **Gate semantics (diverged).** `deploy-core.ts:inspectReviewScripts` and `:probeReviewWidget` assert counts and placement only, and `deploy-core.ts` contains no occurrence of `csp` or `content-security` in any form. D8 closes this.
- **`writeFailure` vs its structured-context contract (confirmed diverged, this pass).** `deploy-core.ts:writeFailure` builds `DeployError` from `error.context.build_uuid` alone and discards the rest of `error.context`, so a halt's diagnostic payload never reaches `deploy-error.json`. D9 closes this.
- **Recovered artifacts vs their prior review findings (resolved).** Read live at `0161cd84`, the strict-dynamic refusal scoped to `script-element`, the content-less-meta skip, and placement-independent refusal classification are all already present. The prior cycle's three review findings were fixed before that commit; this issue preserves those fixes rather than re-deriving them.
- **Recovered artifacts vs the single-source requirement (diverged).** At `0161cd84` the kit worker hardcodes its own three origins and its own `reconcilePolicy` alongside the canonical module, which is the drift mechanism this issue exists to remove. D1 and D2 close this and it is the substantive new work in this cycle.
- **Block evidence vs current verification baseline (resolved).** The block recorded a `js-yaml` `LoadOptions.maxAliases` type error at `issues/.scripts/lifecycle/run-status-boundaries.ts:loadRunStatusYamlMap`; on the current control checkout both `bun run hooks:typecheck` and `bun run framework:verify` exit 0, so no CSP-plan scope amendment is required.

## Review Addendum

### Review - bounded-qa

- [x] Contract compliance, changed-file coverage, regression scope, naming/placement consistency, and duplication were reviewed against the final diff.
- [x] The copied wrapper and contract are committed together, listed in evidence, byte-checked, and bundled by pinned Wrangler.
- [x] Focused and affected verification was reproduced after the QA correction.
- [x] The full `framework:verify` merge gate now exits 0; the previously reported `hooks:typecheck` error no longer reproduces on the current control checkout.

### Review - A

- Checked by slot: A
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck of `75596099..ad4e4e55` (phase entered at `C-fix`; no broad-re-review trigger fired — the repair answers slot B's inline-style finding only, the verdict-record field rename is inside D9's already-bumped `3.0.0` review envelopes rather than a data-format change beyond the plan, and the changed-file footprint did not widen; the canonical contract module was nonetheless re-read whole because the delta changes evaluator and reconciler semantics). Slot B's item is repaired: `inline-style` now carries two directive chains (`style-src-elem → style-src → default-src` and `style-src-attr → style-src → default-src`), `evaluate` admits the kind only when every present governing directive admits `'unsafe-inline'`, `reconcilePolicy` widens each chain's governing directive additively, and the persisted verdict names both governing directives with the schema binding each position to its own chain in order. Independently reproduced B's failing case and six further edge cases (`default-src 'self'`, `style-src-elem 'self'` alone, `style-src-attr 'none'` with `default-src`, `style-src-elem 'none'` with `default-src`, `default-src 'none'`, and a second reconciliation pass): every reconciliation is idempotent, materializes `style-src` at most once, drops `'none'`, and leaves an absent chain untouched. No regression on the delta surface; all earlier findings in all three subsections remain repaired. Evidence reproduced this pass: V-06/V-16 `bun run framework:verify` exit 0 (fresh full merge gate), V-15/V-22 `bun run test:cf-workers-deploy` (136 pass / 0 fail), V-12/V-17 `bun test integrations/tests/lens.test.ts` (82 pass / 0 fail), V-13/V-18 `bun run test:migrate-deploy-workers:typecheck` exit 0, V-14/V-19 `bun run docs:audit-drift` exit 0, V-20/V-21 focused consumer-build fixture (1 pass / 0 fail), V-23 focused CSP suites (parity, header-occurrence, verdict-schema; 0 fail — its recorded failure was the missing `./` path prefix in the recorded command, not a test failure); V-01 through V-05 and V-07 through V-11 reused fresh.

#### Fix Checklist

- [x] The consumer-build fixture cannot fail for the risk it is credited with covering. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:479` writes a four-line stub `node_modules/.bin/astro` that reads exactly `src/pages/index.astro` and writes `dist/index.html`, and the new test at `:1055` compares that output before and after `runPrep`. Because the stub reads one hardcoded path, the presence of `review-csp-contract.ts` at `config.worker.root_directory` cannot change its output: the equality assertion is true by construction of the fixture, independent of the code under test. Checklist item 2.1 exists because "the copy lands under `config.worker.root_directory` — inside the consumer's Astro source graph — so the choice determines whether the consumer's own typecheck, lint, and `astro build` pick it up" (`## Risks And Open Questions` names the same risk). A gate that cannot fail is exactly the defect this issue exists to remove from the review-deploy path; locking it in publishes item 2.1 as evidenced when it is not. Basis: D2, execution checklist item 2.1, `## Risks And Open Questions`, `## Review Contract` (weak verification).
  - [x] Make the fixture falsifiable — have the stub build derive its output from what it discovers under the project root (so an unexpected root-level `.ts` changes the emitted bytes), or otherwise exercise a build path the copied file can reach.
  - [x] Verify: with the assertion in place, removing the two-file install from `installReviewWrapper`, or moving the copied contract into `src/`, changes the fixture's result.
  - [x] Not applicable: a root-discovering TypeScript check is reachable in this repository, so the accepted-and-unverified alternative was not used.

- [x] `integrations/lens/README.md:152` publishes connector behavior that does not exist. It claims "Transport, unusable HTTP, and cross-origin redirects halt as `SITE_HOST_UNREACHABLE`; malformed or refusing CSP halts as `WIDGET_CSP_REFUSED`" and that the connector "runs a fresh staging-origin proof for canonical exactly-once script placement plus effective CSP permission". `WIDGET_CSP_REFUSED` appears nowhere in the repository (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` registers only `SITE_HOST_UNREACHABLE`), and D11 defers the connector: `subroutines/connectors/open-site-round.md:37` is unchanged, does no CSP proof, and classifies no cross-origin redirect. This is new published-contract-versus-runtime drift in the very file the issue exists to de-drift, and it also deletes accurate published detail (exactly-one-of-each widget marker, the root review link). Basis: D11, `## Constraints` deferral.
  - [x] Restore the `## Reviewing Built Sites` connector paragraph to describe only shipped connector behavior; scope README edits to `## CSP Requirements`.
  - [x] Verify: `grep -rn "WIDGET_CSP_REFUSED" .` returns no match, and every halt code named in the README resolves to a registered code.
- [x] The `REVIEW_CSP_REFUSED` halt omits the diagnostics the plan requires. `deploy-core.ts:haltReviewProbeFailure` puts only `url`, `policies` (all observed occurrences, not the refusing ones), and `failing_request_kinds` into the halt context, and `test/deploy-core.test.ts:1390-1391` locks that shape. Checklist 4.3 requires "the failing request kinds, the refusing occurrences, their governing directives, and the required sources"; D9's verify requires the error artifact to contain "the failing verdicts"; the acceptance criterion requires the gate to name "the specific missing source and directive". The data is already in hand — `cspProof.verdicts` carries `source`, `index`, `governing_directive`, and `required_source`, and the retry log line already emits it — it simply is not passed to `halt`. Basis: D8, D9, `## Acceptance Criteria`.
  - [x] Add the failing verdicts to the `REVIEW_CSP_REFUSED` context.
  - [x] Verify: the CSP-refusal test asserts a governing directive and required source, and the `deploy-error.json` assertion covers them.
- [x] Unrequested redirect-handling rewrite, applied to the fenced-off review-off path. `deploy-core.ts` adds `fetchReviewProbeResponse`, `ReviewProbeFetchError`, `crossOriginReviewRedirect`, `reviewProbeRedirectStatuses`, `reviewProbeMaxSameOriginRedirects`, and `reviewProbeResponseBodyLimit`, with its own test at `test/deploy-core.test.ts:1418`. No decision D1-D11 mentions redirects. Because `probeReviewWidget(url, "absent")` routes through the same helper, the go-live review-off probe changed from `fetch` default redirect-following to manual following with cross-origin refusal and a 5-hop cap. Basis: `## Constraints` ("Do not modify the review-off (`"absent"`) probe"), checklist 4.2 ("leave the `"absent"` go-live path and review-off behavior untouched"), `## Review Contract` overscope.
  - [x] Restore the plain `fetch(url, { signal: AbortSignal.timeout(30000) })` call, or record why redirect handling is in scope and confirm the review-off change explicitly.
  - [x] Verify: the `"absent"` probe tests pass unchanged and the diff contains no redirect handling the plan did not authorize.
- [x] Unevidenced `img-src` / partner-logo contract published and test-locked. `integrations/lens/README.md` `## CSP Requirements` closes with "Partner branding is optional. If a consumer's `img-src` refuses the partner-specific `session.logoUrl`... Do not add a broad image allowance"; `integrations/tests/lens.test.ts:105-106` asserts both sentences; `test/review-csp-cases.ts:237` adds an `optional-partner-logo-blocked` case. No decision covers `img-src` or `session.logoUrl`. `## Non-Goals` refuses exactly this class of claim for `font-src` ("No origin is evidenced and neither position will guess one") and excludes any audit of the widget runtime, which is where logo behavior lives. Locking it into the drift test makes the unevidenced claim mandatory for future passes. Basis: `## Non-Goals`, D4, D10.
  - [x] Remove the paragraph, the two README parity assertions, and the case.
  - [x] Verify: the README CSP section asserts only what the four requirement records express.
- [x] `_schema_version` bumped to `3.0.0` on three envelopes whose shape did not change. `prep`, `bring_up`, and `go_live` are untouched by this issue, yet `contracts.ts` and `deploy-log.schema.json` bump all five. D9 and checklist 4.5 scope the bump to "every *affected* `_schema_version` const"; only `review_deploy` and `review_off` gained fields. As written this invalidates existing prep/bring-up/go-live evidence for no contract change. Basis: D9, checklist item 4.5.
  - [x] Revert the three unaffected envelopes to `2.0.0`, or record in `## Decisions` that the log schema is versioned as one document and why.
- [x] The wrapper re-implements policy-list splitting under the canonical module's own exported name. `kit/lens-review-worker.mjs:9` defines a local `parsePolicyList` while `integrations/lens/review-csp-contract.ts:104` exports one with the same name and different semantics; the wrapper imports `reconcilePolicy` but not this. D1's consequence is that "the origins, request kinds, directive chains, parser, evaluator, and the reconciliation transform all have exactly one definition in this repository" — the header parser is a second definition. It is also lossy: rejoining with `', '` rewrites a consumer header whose original separator carried no space, against the "every consumer source expression survives byte-identical" constraint, and `integrations/tests/lens.test.ts:232` already names the comma-inside-one-policy case this splitter meets. Basis: D1, D2, `## Constraints`.
  - [x] Export one splitter from the canonical module — non-throwing, or with the wrapper's tolerance decided explicitly — and use it in both surfaces, or record why the wrapper needs a divergent one.
  - [x] Verify: a fixture asserts a served header with two policies comes back with its original separator bytes.
- [x] `integrations/lens/README.md` adds a `## Contents` table of contents. No decision calls for it and it is unrelated to the CSP contract. Basis: `## Review Contract` overscope, `## Scope`.
  - [x] Remove it, or record it as an intentional in-scope edit.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DOCS-01 — low — Placement — the two new `test/` rows in `.claude/docs/reference-index.md` sit between the `kit/` row and the `scripts/run-review-deploy.ts` row rather than after the script rows; the surrounding block is loosely grouped, so this is a consistency nit rather than a convention breach.
- AQ-DOCS-02 — low — Clarity — the new `scripts/deploy-core.ts` index row ("requested-origin and response-eligibility review script/CSP proof, request-kind-bound verdict persistence, impossible-state-free review evidence") is denser than neighbouring rows and reads as implementation vocabulary rather than a responsibility description.
- AQ-DOCS-03 — low — Accuracy — the README requirements table heads its third column "Required origin" while the `Inline style` row carries `'unsafe-inline'`, a keyword source rather than an origin.
- No threshold exceedance was found in the measured code surfaces; the implementation pass's `### Quality Self-Check` inventory matches the changed-file list and its complexity, body-size, and parameter-count claims were spot-checked against `reconcilePolicy`, `evaluate`, and the new install/integrity functions without dispute.
- Recheck pass: AQ-DOCS-01, AQ-DOCS-02, and AQ-DOCS-03 are unrepaired and still stand as written; the repair delta introduced no new advisory item, and `reconcilePolicyList` measures three physical lines with one branch and one parameter.
- Second recheck pass: AQ-DOCS-01, AQ-DOCS-02, and AQ-DOCS-03 remain unrepaired. The test-only delta adds `materializeConsumerBuild` (six statements, no branch, one parameter) and one test; no threshold is exceeded and no new advisory item arises. Measurement gap unchanged: the repository quality analyzers still have no root configuration files, so complexity and duplication were hand-swept.
- Third recheck pass: AQ-DOCS-01, AQ-DOCS-02, and AQ-DOCS-03 remain unrepaired. `materializeConsumerBuild` measures eight statements, no branch, one parameter; the test body stays under the 50-line band. One new advisory item below; measurement gap unchanged (no root analyzer configs, hand sweep).
- AQ-TEST-01 — low — Test hermeticity — the consumer-build fixture's `build` script runs bare `tsc`, which resolves through the repository's own `node_modules/.bin` because the fixture root sits under `.temp/`; the fixture therefore inherits this repository's TypeScript version rather than pinning a consumer-representative one. It fails loudly rather than passing vacuously if that resolution ever breaks, so this is a hermeticity nit, not a verification gap.
- Fourth recheck pass: AQ-DOCS-01, AQ-DOCS-02, AQ-DOCS-03, and AQ-TEST-01 remain unrepaired; AQ-DOCS-03 is now slightly sharper because the `Inline style` row is the only one whose `Required origin` cell holds a keyword source. `evaluate` measures a 17-line body with two declared parameters and one explicit branch; `reconcilePolicy` measures a 16-line body with one declared parameter and one explicit branch — both inside the plan's Tier-1 bands. One new advisory item below; measurement gap unchanged (no root analyzer configs, hand sweep).
- AQ-DOCS-04 — low — Accuracy — the README requirements table heads its second column `Governing directive fallback chain` (singular) while the `Inline style` cell now holds two chains joined by ` and `, and `integrations/tests/lens.test.ts` renders and asserts that join, so the singular heading is now test-locked against a plural value.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-11
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Delta-scoped recheck of `75596099..ad4e4e55`; no broad-re-review trigger fired. The repair closes the inline-style finding: the canonical model evaluates and additively reconciles both element and attribute directive chains, persisted verdicts bind both governing directives in order, and canonical, wrapper, probe, and schema regressions cover refusal before reconciliation and admission afterward. V-05 remains the satisfied merge gate; reproduced V-06/V-16, V-13/V-18, V-14/V-19, V-15, V-17, V-20/V-21, and V-23 with the corrected `./` test path (the recorded path-only forms fail discovery as recorded).

#### Fix Checklist

- [x] `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:479-492,1055-1075` still does not verify the consumer-build half of checklist item 2.1. `materializeConsumerBuild` shadows `astro` with a generated executable that only copies one source file to `dist`; it never runs Astro, TypeScript checking, linting, or any source-graph discovery. The before/after bytes therefore stay equal regardless of whether `review-csp-contract.ts` would break the consumer tooling, leaving the exact risk named by D2 and `## Risks And Open Questions` untested. Smallest safe fix: exercise an actual consumer build/typecheck path that discovers the configured worker root rather than replacing that path with a content-blind shim. Basis: D2, execution checklist item 2.1, `## Risks And Open Questions`.
  - [x] Replace the generated `node_modules/.bin/astro` shim with a real consumer build/typecheck fixture that can fail on an incompatible copied contract.
  - [x] Keep the before/after application-output comparison and prove the fixture fails when the copied contract is made incompatible with that consumer toolchain.

- [x] **High — the gate falsely certifies inline styles that CSP still blocks.** `integrations/lens/review-csp-contract.ts` defines `inline-style` with only `['style-src', 'default-src']`. For `style-src 'self'; style-src-elem 'none'; style-src-attr 'none'`, `reconcilePolicy` widens `style-src`, replaces `style-src-elem` only with the external stylesheet origin, and leaves `style-src-attr 'none'` untouched; `evaluate(..., 'inline-style')` nevertheless returns `allowed: true`. CSP applies `style-src-elem` to inline `<style>` elements and `style-src-attr` to style attributes, while D4 explicitly says the requirement covers both. The deploy gate can therefore pass a review response on which the widget's inline styling remains blocked, violating the requested policy-aware gate and the acceptance criterion that every requirement be admitted. Basis: D3, D4, D8, `## Acceptance Criteria`.
  - [x] Amend the four-kind contract so the single `inline-style` requirement proves both inline sinks, including their element/attribute directive overrides, without weakening the separate external-stylesheet requirement.
  - [x] Reconcile each governing inline-style directive additively and make the persisted verdict evidence identify every governing directive needed for the one request kind.
  - [x] Add canonical, wrapper, and deploy-probe regressions using explicit `style-src-elem 'none'` and `style-src-attr 'none'`; each must fail before reconciliation and pass only when both inline sinks are admitted.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No new advisory threshold exceedance was found. The existing documentation advisories and AQ-TEST-01 remain non-blocking.

### Quality Self-Check

Assessed inventory: `.claude/docs/reference-index.md`; the deploy error/log schemas; `kit/lens-review-worker.mjs`; `scripts/deploy-core.ts`; `scripts/libraries/contracts.ts`; `test/deploy-core.test.ts`; `test/review-csp-cases.ts`; `subroutines/phases/review-deploy.md`; `kit/quickref.md`; `scripts/libraries/halt-codes.ts`; `test/review-evidence-types.ts`; `integrations/lens/README.md`; `integrations/lens/review-csp-contract.ts`; and `integrations/tests/lens.test.ts`. The direct dependency relationship added is the copied wrapper import of the canonical contract; the pinned Wrangler fixture proves that edge bundles and fails when unresolved.

Methods: `bun run test:cf-workers-deploy`, `bun run test:migrate-deploy-workers:typecheck`, `bun test integrations/tests/lens.test.ts`, `bun run docs:audit-drift`, and a hand sweep of the changed production functions for cyclomatic decisions, nesting, physical body size, parameter count, source-literal duplication, and new-export consumers. The canonical reconciler has one explicit branch in a 16-line body with two declared parameters on its widest helper; the new deploy install/integrity functions remain below the plan's complexity, 50-line body, and three-parameter bands. No advisory threshold exceedance was found in the measured surfaces.

Repair revision measurement: the changed production delta removes the redirect helper family, adds one branch-free `reconcilePolicyList` transform, and adds no new dependency or duplicate origin literal. Focused tests, deploy typecheck, docs drift audit, and the full framework gate pass; no advisory threshold exceedance was found.

Second repair revision measurement: the changed test delta adds one consumer-build fixture helper and one regression case. The fixture runs the configured package build before and after prep, confirms both copied review files occupy the configured root, and compares the emitted application bytes. The helper has no control-flow branch, four declared statements, and one parameter; no advisory threshold exceedance was found.

Third repair revision measurement: the consumer fixture now runs the real TypeScript compiler across the project root before its deterministic application build, compares the emitted application bytes before and after prep, and proves falsifiability by making the copied root-level contract type-incompatible and observing a failed build. The focused fixture, affected deploy-worker suite, and full framework gate pass; no advisory threshold exceedance was found.

Fourth repair revision measurement: the canonical contract now models one or more directive chains per request kind, with two chains for inline `<style>` and style-attribute sinks. `evaluate` and `reconcilePolicy` remain data-driven; the changed functions stay below the plan's complexity, body-size, and parameter-count bands. Focused canonical, wrapper, deploy-probe, schema, affected-suite, typecheck, and documentation checks pass with no new dependency, duplicated origin, or advisory threshold exceedance.

The repository quality analyzers could not produce reports: the initialized checkout does not contain the root `jscpd.json`, `dependency-cruiser.config.cjs`, or `knip.json` files referenced by `issues/.scripts/package.json`. That limitation remains historical quality-self-check context; the required full gate has since been rerun on the current control checkout and exits 0.

## Addendum Log

- 2026-08-11 — Review slot B, delta-scoped recheck of `75596099..ad4e4e55`; no broad-re-review trigger fired. The inline-style repair is verified: both sink directive chains are evaluated and reconciled, verdict evidence preserves both governing directives in order, and canonical, wrapper, probe, and schema regressions pass. 0 new advisory items; existing documentation and test-hermeticity advisories remain non-blocking. Verdict: merge-ready, advanced to D-merge. Evidence reproduced: V-06/V-16 full gate, V-13/V-18 typecheck, V-14/V-19 docs audit, V-15 affected suite (136 pass / 0 fail), V-17 Lens suite (82 pass / 0 fail), V-20/V-21 consumer fixture (1 pass / 0 fail with corrected path), and V-23 focused CSP suites (3 pass / 0 fail with corrected path); V-05 remained the fresh satisfied merge gate.

- 2026-08-11 — Review slot A, delta-scoped recheck of `75596099..ad4e4e55`; no broad-re-review trigger fired, with the canonical contract module re-read whole because the delta changes evaluator and reconciler semantics. Slot B's inline-style finding is verified repaired: two directive chains per inline sink, admission requiring every present governing directive, additive per-chain reconciliation, and order-bound schema positions for the persisted verdict. Seven independent edge cases reproduced, all idempotent with `style-src` materialized at most once. All required-fix items across all three reviewer subsections are verified. 2 new advisory items (AQ-DOCS-04 low, plus the fourth-pass measurement note); measurement gap unchanged (no root analyzer configs). Verdict: merge-ready, awaiting peer verdict. Evidence reproduced: V-06/V-16 `framework:verify` exit 0 (fresh full gate), V-15/V-22 (136 pass / 0 fail), V-12/V-17 (82 pass / 0 fail), V-13/V-18, V-14/V-19, V-20/V-21 (1 pass / 0 fail), V-23 focused CSP suites (0 fail; recorded failure was a missing `./` path prefix); V-01 through V-05 and V-07 through V-11 reused fresh.
- 2026-08-11 — C-fix repair closed slot B's inline-style finding: the single request kind now proves and reconciles both `style-src-elem` and `style-src-attr` fallback chains, persisted verdicts list both governing directives, and canonical, wrapper, deploy-probe, and schema regressions cover refusal before reconciliation and admission afterward.
- 2026-08-11 — Review slot B, full independent re-review of `e04e642f..75596099`. One new required fix: the four-kind evaluator/reconciler ignores `style-src-elem` and `style-src-attr` for `inline-style`, so the deploy gate can certify a policy that still blocks both inline sinks. Prior consumer-build finding verified repaired. 0 new advisory items. Verdict: not yet merge-ready. Evidence reproduced: V-06/V-16, V-12, V-13/V-18, V-14, V-15/V-22, V-20/V-21; V-05 remains the satisfied merge gate.
- 2026-08-11 — Review slot A, delta-scoped recheck of `e3b40ed5..75596099`; no broad-re-review trigger fired. The consumer-build fixture is now falsifiable: consumer `tsc` with a root-discovering `include` compiles the copied `review-csp-contract.ts`, and the test proves a type-incompatible copy fails the build. All required-fix items in both reviewer subsections are verified. 1 new advisory item (AQ-TEST-01, low); measurement gap unchanged (no root analyzer configs). Verdict: merge-ready, awaiting peer verdict. Evidence reproduced: V-06/V-16 `framework:verify` exit 0, V-15/V-22 (136 pass / 0 fail), V-20/V-21 focused fixture (1 pass / 0 fail), V-12 (81 pass / 0 fail), V-13/V-18, V-14; V-01 through V-05, V-07 through V-11, V-17, V-19 reused fresh.
- 2026-08-11 — C-fix repair replaced the content-blind consumer-build shim with a root-discovering TypeScript check plus deterministic application build, retained the before/after output comparison, and proved the check fails for an incompatible copied contract. V-21 focused, V-22 affected, and V-05 full verification pass.
- 2026-08-11 — Review slot B, delta-scoped recheck of `eaa26125..e3b40ed5`; no broad-re-review trigger fired. The consumer-build item remains open because the fixture replaces Astro with a content-blind copy shim and cannot exercise the source-graph risk it claims to verify. 0 new advisory items; measurement gap unchanged. Verdict: not yet merge-ready. Packet-required V-05/V-06, V-12 through V-15, and V-18 commands reproduced successfully; V-16 remains the fresh satisfied full gate.
- 2026-08-11 — Review slot A, delta-scoped recheck of `eaa26125..e3b40ed5`; no broad-re-review trigger fired. One new required fix: the consumer-build fixture's unchanged-output assertion is unfalsifiable against its own stub builder, so checklist item 2.1's source-graph risk is still unevidenced. Earlier seven findings remain repaired; 0 new advisory items; measurement gap unchanged (no root analyzer configs). Verdict: not yet merge-ready. Evidence reproduced: V-05/V-06 `framework:verify` exit 0, V-15 (136 pass / 0 fail), V-12 (81 pass / 0 fail), V-13/V-18, V-14; V-16 merge gate satisfied; V-01 through V-04 and V-07 through V-11 reused fresh.
- 2026-08-11 — C-fix repair completed slot B's consumer-build evidence item: the configured package build now succeeds before and after prep with both review files installed at the worker root, and the emitted application output remains byte-identical. Focused deploy-worker verification passes.
- 2026-08-11 — Review slot B, full independent pass of `e04e642f..eaa26125`. One required verification fix: checklist item 2.1 lacks its specified consumer-build fixture and unchanged-output assertion. 0 new advisory items and no new measurement gaps. Verdict: not yet merge-ready. Evidence reproduced: V-06, V-12, V-13, V-14; V-05 merge gate satisfied; V-01 through V-04 and V-07 through V-11 reused fresh.
- 2026-08-11 — Review slot A, delta-scoped recheck of `643cc55f..eaa26125`; no broad-re-review trigger fired. All seven required fixes verified and no regression on the touched surfaces; repair scope stayed inside the findings. 3 advisory items carried forward unrepaired, no new measurement gaps. Verdict: merge-ready, awaiting peer verdict. Evidence reproduced: V-06, V-12, V-13, V-14; V-05 merge gate satisfied; V-01 through V-04 and V-07 through V-11 reused fresh.
- 2026-08-11 — C-fix repair completed all seven slot A checklist items: restored shipped connector documentation, persisted failing CSP verdicts, removed redirect overscope and unevidenced logo claims, narrowed schema bumps, centralized policy-list reconciliation with separator preservation, and removed the unrelated contents table. Focused checks and `framework:verify` pass.
- 2026-08-11 — Review slot A, full first-cycle pass (not delta-scoped). Seven required fixes: README publishes non-existent connector halt codes, `REVIEW_CSP_REFUSED` omits governing directives and required sources, unrequested redirect rewrite touching the fenced review-off probe, unevidenced `img-src`/partner-logo contract test-locked, schema bump on three unaffected envelopes, duplicate header parser in the wrapper, unrequested README table of contents. 3 advisory items, no measurement gaps beyond the historical analyzer-config absence already recorded. Verdict: not yet merge-ready. Evidence: V-05 reproduced (`framework:verify`, exit 0, 136 pass / 0 fail); V-06 merge gate satisfied; V-01, V-02, V-03, V-04, V-07 through V-11 reused fresh.
- 2026-08-11 — Block `410a1f3b-485d-47bf-83b8-1cbd143ba409` rechecked against the current control checkout: `bun run hooks:typecheck` and the mandatory `bun run framework:verify` both exit 0. The recorded external baseline failure no longer reproduces, so the block resumes `implementation.execute` without widening the CSP contract.
- 2026-08-11 — Status: Blocked. Blocked by: the mandatory full `bun run framework:verify` gate fails in unchanged lifecycle modules under `hooks:typecheck`, identically reproducible on the control checkout. Unblocks when: the repository's pre-existing hook TypeScript configuration/import errors are repaired outside this issue, then the full gate is rerun.
- 2026-08-11 — Implementation pass completed the four-kind canonical contract, copied two-file delivery, pinned Wrangler bundle proof, policy-aware deploy gate, schema/error evidence, README publication, and connector-scope rollback; focused and affected checks pass, while the full gate remains blocked by the control checkout's pre-existing `hooks:typecheck` errors.
- 2026-08-11 — Status: Blocked. Blocked by: the pair driver has no implementation-footprint prediction for `issue:csp-contract-drift`, so the mandatory first footprint refresh refuses execution. Unblocks when: the driver publishes the plan-derived footprint and resumes `implementation.execute`.
- 2026-08-11 — Seeded during portable seed import.
- 2026-08-11 — Unified escalation gate classified `not-required`: each slot's retained forks were conceded by the peer in the same concurrent rebuttal round, leaving no decision-level disagreement. Fork F1 (delivery: copied import vs generated mirror) resolved to b-C1 by a-C1's withdrawal; F2 (three vs four request kinds) resolved to b-C1 by a-C3's amendment; F3 (stylesheet origin shipped vs held) resolved to b-C1 by a-C12's withdrawal; F4/F5/F6 (schema versioning, content-less meta, refusal classification) resolved to a-C7/a-C10/a-C11 by b-C4's and b-C2's concessions.
- 2026-08-11 — Unified combined synthesis written as D1-D11. Recovered artifacts at `0161cd84` read live during the synthesis: they already carry the prior cycle's three review fixes, which downgraded a-C9/a-C10/a-C11 from defects to preserve-on-reshape constraints, and they do not solve the source-of-truth split, which D1/D2 identify as this cycle's substantive new work.
