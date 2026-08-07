# Position

The planning decisions D1-D10 are executable as written. The algorithm is settled, the surfaces are named, and the host codebase already carries every primitive the work needs. What is not settled is **how the work is proved**, and that is where this implementation phase has to do its real thinking.

Three findings drive my position. All three are live-surface checks run in this pass, not inferences from the planning brief.

**Finding 1 — three of the planning checklist's `Verify:` bindings do not observe the surfaces they claim.**

The planning brief inherited its verification commands from `package.json` names that sound right and are not. Checked live:

- `hooks:typecheck` is `tsc --noEmit -p tsconfig.hooks.json`, and that project includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts` (`tsconfig.hooks.json`). It cannot typecheck `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, or `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts`. Three planning checklist items bind to it (`issues/open/csp-contract-drift/planning/plan.md` WS1, WS3, WS4) and all three would pass on a file that does not compile. `tsconfig.skills.json` does include `.claude/skills/**/*.ts`, but no `package.json` script references it — `skills:typecheck` is a hand-listed five-file `tsc` invocation covering only `admin-pre-update-check`, `admin-apply-framework-update`, and `_shared/libraries/repo-paths` (`package.json:82`). Nothing in this repository typechecks `integrations/**` at all.
- `docs:audit-drift` is `bun issues/.scripts/audit-reference-index-drift.ts --self-test`, and `runCli` returns immediately after `runSelfTest()` when that flag is present (`issues/.scripts/audit-reference-index-drift.ts:395-400`). It exercises the auditor's own fixtures and never reads `.claude/docs/reference-index.md`. Both WS6 items bind to it.
- `test:schema-version-gate` and `test:schema-version-bumps` scope to `.claude/schemas/` — the producer gate's git diffs are pathspec-limited to that directory (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`), and so is `run-version-check.ts:151`. `deploy-log.schema.json` lives at `.claude/skills/dev-cf-workers-deploy/data/`, outside both. The D6 checklist item's verification would pass without the schema file existing.

This is not a nitpick about command names. It is the same defect class the issue exists to close: a contract asserting proof it does not deliver. Shipping the plan with these bindings reproduces `csp-contract-drift` inside the repair for it.

**Finding 2 — the wrapper's CSP `<meta>` reconciliation has no honest test surface today.**

`deploy-core.test.ts` does not exercise Cloudflare's `HTMLRewriter`. It installs `FixtureHtmlRewriter`, a regex stub, onto `globalThis` for the duration of the wrapper test (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:626-659`). That stub understands exactly two selector shapes — `script[src="..."]` and a bare tag name — and its element handle exposes only `append` and `remove` (`deploy-core.test.ts:73-99`). There is no `getAttribute`, no `setAttribute`, and for a bare selector it invokes the handler unconditionally, once, whether or not the element exists.

D4 requires reconciling every `<meta http-equiv="Content-Security-Policy">` element. Under the current harness that handler cannot be invoked at all, and extending a regex stub until it emulates attribute-level `HTMLRewriter` semantics is precisely the model-written-parser substitution the connector convention already forbids in a strictly easier case (`.claude/skills/dev-lens-connector/subroutines/connectors/open-site-round.md` step 2). The planning checklist's "meta-only and header-plus-meta fixture tests in `deploy-core.test.ts`" (WS2) presumes a capability the harness does not have.

**Finding 3 — the per-policy requirement in D4 is implementable with `get`/`set` alone, and the reason is worth writing into the code.**

`Headers.getAll()` is `Set-Cookie`-only in the Workers runtime, so there is no API that hands back several `Content-Security-Policy` header values separately. `headers.get("content-security-policy")` returns them comma-joined. That is not a loss: the CSP serialization grammar uses `,` as the policy separator and forbids `,` and `;` inside source expressions, so splitting the joined value on top-level commas recovers exactly the original policy list, and re-joining the reconciled policies with `, ` into one `set()` call restores identical enforcement. D4 therefore needs no new mechanism — the same conclusion the planning brief reached about the probe (`issues/open/csp-contract-drift/planning/plan.md` `## Findings`), reached for the header path.

# Recommended Direction

Execute D1-D10 unchanged in substance, with four execution-level corrections.

**R1 — Split the CSP transform from the rewriting mechanism, and put every test on the pure half.**

Inside `kit/lens-review-worker.mjs`, implement `reconcilePolicy(policyText) -> policyText` as a pure string-to-string function carrying 100% of the D2/D3 algorithm: parse directives, resolve the governing directive per request-kind chain, append origins, strip a lone `'none'`, leave everything else byte-identical. Then:

- the response-header path is `split top-level commas -> map(reconcilePolicy) -> join(", ") -> headers.set(...)`;
- the meta path is a four-line `HTMLRewriter` handler: `getAttribute("content")` -> `reconcilePolicy` -> `setAttribute("content", ...)`.

Both call sites are adapters with no branching. The case table from the planning checklist runs directly against `reconcilePolicy`, exported from the kit module — it is already an ES module the test imports by file URL (`deploy-core.test.ts:631-634`), so no new mechanism is needed and the kit stays dependency-free and byte-copyable as D5 requires.

**R2 — Extend `FixtureHtmlRewriter` minimally, and name its fidelity limit in the test file.**

Add `getAttribute`/`setAttribute` to the fixture's element handle and support for the single `meta[http-equiv]` selector shape, enough to prove the adapter wires the pure function to the right attribute. Do not grow it toward general CSS-selector or streaming fidelity. Add a comment at `FixtureHtmlRewriter` stating plainly that it is a fixture, that it does not prove Cloudflare `HTMLRewriter` behavior, and that the reconciliation algorithm's proof lives in the `reconcilePolicy` unit tests. Under R1 the untested-by-fixture surface is four lines of attribute plumbing; without R1 it would be the whole algorithm.

**R3 — Rebind every verification claim to a command that actually observes the surface.**

- New and changed TypeScript outside `.claude/hooks/**`: `bunx tsc --noEmit -p tsconfig.skills.json` for `.claude/skills/**` surfaces, and for `integrations/lens/review-csp-contract.ts` either extend that project's `include` to cover the file or bind the item to `bun test integrations/tests/lens.test.ts`, which imports and exercises it. Wiring a `package.json` script for `tsconfig.skills.json` is out of scope for this issue; state the raw command in the checklist rather than inventing a script name.
- Reference-index rows: `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`, not `docs:audit-drift`. Note also that `integrations/` is absent from `grounding.indexed_scopes` (`issues/config.yaml`), so the auditor will never flag a missing row for `review-csp-contract.ts` even when run correctly; that one row's verification is inspection, and the checklist should say so rather than claim a command.
- Evidence schema: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, which validates real evidence objects against `deployLogSchema` at several call sites (`deploy-core.test.ts:796, 1133, 1261, 1308, 1329, 1471`). Drop the two `schema-version` commands from that item; they observe a different directory.

Every rebinding is a correction to how a decision is proved, not to what any decision says. No `D` changes.

**R4 — Keep the probe evidence shape total, and land its four coupled edits atomically.**

`ReviewDeployEvidence["widget_probe"]` is reused verbatim by `ReviewOffEvidence` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:344-371`), and `probeReviewWidget` serves both `expected` values from one code path (`deploy-core.ts:853-895`). Collect the enforced policies on both paths — same response, same already-parsed document, zero extra cost — and make the new fields non-optional. Gate only the *pass requirement* on `expected === "present"` inside `reviewProbeValid` (`deploy-core.ts:844-851`). This satisfies D6 without introducing optional fields whose absence would be indistinguishable from "not collected", and it means one `$defs/reviewWidgetProbe` edit covers both schema variants.

The four edits that must land together or the build breaks: the `contracts.ts` type, `$defs/reviewWidgetProbe` in `deploy-log.schema.json`, the dry-run evidence literal at `deploy-core.ts:980-982`, and the two probe evidence literals in the halt fallback at `deploy-core.ts:885-892`.

Two registry edits D6 and D7 imply but the planning brief does not name: `REVIEW_CSP_REFUSED` must be added to `HALT_CODES` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`) and `WIDGET_CSP_REFUSED` to `CONNECTOR_HALT_CODES` (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`); both are `as const` arrays that type their respective `halt()` functions, so an unregistered code fails to compile. Also note `halt()`'s context is `Record<string, string | number | boolean | null>` — flat scalars only — so the collected policies and failing request kinds go into the halt detail as pre-serialized strings while the structured form lives in `widget_probe`.

On `_schema_version`: nothing in the repository enforces a bump for this file, as Finding 1 establishes. I recommend bumping the `review_deploy` and `review_off` variants to `2.1.0` anyway, because the evidence contract genuinely changed and the const is the only signal a downstream reader has. That means the schema consts, both `contracts.ts` literal types, and every test fixture carrying `_schema_version: "2.0.0"` for those two actions change in one edit. If the implementation synthesis prefers to hold at `2.0.0`, that is defensible on the grounds that these logs are only ever produced and validated in-repo — but it must be a stated choice, not an omission.

# Risks

Severity-ordered.

1. **Silent verification decay (high, certain without R3).** Three checklist items today bind to commands blind to their surfaces. If the implementation plan copies them forward, the executor runs a green pipeline over unverified work and `check-issue` inherits the same blind spot. Smallest safe fix: R3, applied during implementation synthesis, before any code is written.
2. **False confidence from the fixture rewriter (high, likely without R1+R2).** Writing the reconciliation algorithm inside `HTMLRewriter` handlers makes its only test a regex stub. The failure is silent and lands in production wrappers. Smallest safe fix: R1 puts the algorithm in a pure function whose tests are real; R2 keeps the residual gap to four lines and writes it down.
3. **Consumer policy corruption (high impact, low likelihood).** The reconciler edits live security headers on every HTML response of a deployed site. A parser bug can drop a directive or widen one that should stay narrow. Mitigations already in the plan: the exhaustive case table, the preservation constraints, and second-pass idempotence. Add one property the planning checklist does not name — for every case, every directive present in the input policy is present in the output with its source list unchanged except for the three governing directives. That single assertion catches whole classes of parser bug the enumerated cases miss.
4. **Byte-parity churn on deployed consumers (medium, certain).** `assertReviewWrapperMatchesKit` halts `REVIEW_WRAPPER_MISMATCH` on any byte difference (`deploy-core.ts:209-219`), so every project already carrying the wrapper halts its next `review_deploy` until reinstalled. The planning brief records this (WS2 final item). Implementation must make sure the halt message or the rollout note tells the operator the remedy is a `prep` reinstall, not a code investigation.
5. **Comma-splitting assumption (medium impact, low likelihood).** R3's header approach rests on the CSP grammar forbidding commas inside source expressions. It holds for every directive in the three chains. It would not hold for a directive whose value legitimately contains a comma — none exists in CSP3, but the assumption should be a named comment beside the split, so a future reader does not have to re-derive it.
6. **Upstream origin drift (medium, unpredictable).** Two of the three origins are `*.workers.dev` hostnames outside this repository's control. The plan accepts this and converts a rename into a hard halt (`## Dependencies`). No further mitigation is available here; the implementation should make sure the halt text names the origin that failed, so the diagnosis is one read rather than an investigation.
7. **Cross-tree deep import (low).** `deploy-core.ts` importing `integrations/lens/review-csp-contract.ts` is precedented — `assertImportBoundary` runs only against `integrations/_runner.ts` (`integrations/verify.ts:72`) and an enforcement rule already deep-imports `integrations/lens/write-commands` (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`). Verify once with `bun run integrations:verify` and move on.

# Simpler Alternative

Not "do less of the plan" — the planning brief already rejected the documentation-and-gate-only path, and I do not reopen it.

The genuine simplification available at execution time is **one shared case table, four consumers**. D5 already requires a case table shared between the kit reconciler and the module evaluator. Widen it by one step: express each case as `{ name, inputPolicy, expectedGoverning, expectedOutputPolicy }` in a single exported fixture, and drive from it (a) the `reconcilePolicy` unit tests, (b) the D5 reconcile-then-evaluate parity property, (c) the probe's restrictive/permissive/no-policy fixtures, and (d) the connector's blocked/allowed/meta-only fixtures. One table, four call sites, no drift between what the wrapper is tested against and what the gates are tested against.

Home: alongside the parity assertions in `.claude/skills/dev-cf-workers-deploy/test/`, following the existing precedent of binding a module surface to a leaf constant by assertion (`integrations/tests/lens.test.ts`). This is strictly less test material than four independently authored fixture sets, and it makes the "the probe agrees with the wrapper" claim structural rather than coincidental.

I do not recommend the alternative of putting `reconcilePolicy` in the canonical module and importing it into the kit. `installReviewWrapper` byte-copies the kit into the consumer project with no repository on disk (`deploy-core.ts:221-226`), so that import cannot exist. D5's split stands.

# Checklist

Execution-ordered. Every `Verify:` names a command or artifact state that actually observes the item.

**Stage 0 — Correct the verification bindings (do first)**

- [ ] Rebind the WS1/WS3/WS4 typecheck items away from `hooks:typecheck`. Basis: D1, D6, D7. Verify: `bunx tsc --noEmit -p tsconfig.skills.json` reports zero errors and its `include` glob covers each changed `.claude/skills/**` file.
- [ ] Rebind the WS6 items to `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`; mark the `integrations/lens/review-csp-contract.ts` row as inspection-verified because `integrations/` is outside `grounding.indexed_scopes`. Basis: D10. Verify: the auditor reports no drift for the in-scope changed paths.
- [ ] Rebind the WS3 schema item to `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; drop `test:schema-version-gate` and `test:schema-version-bumps` from it. Basis: D6. Verify: the schema-validation assertions in that file cover a `review_deploy` and a `review_off` evidence object carrying the new fields.

**Stage 1 — Canonical contract module (D1, D2)**

- [ ] Author `integrations/lens/review-csp-contract.ts`: no import statements; export the two script URLs, the three origins, the three request kinds with their fallback chains, and pure `parsePolicy` / `evaluate`. Basis: D1, D2. Verify: `bun test integrations/tests/lens.test.ts` and `grep -c '^import' ` returns 0.
- [ ] Unit-test `parsePolicy`/`evaluate`: each explicit directive; each `-elem` override; `default-src` inheritance; chain entirely absent (unrestricted); `'none'`; duplicate origins; duplicate directive names in one policy; mixed case and irregular whitespace; malformed input failing deterministically. Basis: D2. Verify: `bun test integrations/tests/lens.test.ts`.
- [ ] Replace `reviewRuntimeUrl`/`reviewWidgetUrl` at `deploy-core.ts:94-95` with imports from the module. Basis: D1. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the existing probe tests at `deploy-core.test.ts:722-756` exercise these constants.
- [ ] Confirm the deep import raises no boundary failure. Basis: D1. Verify: `bun run integrations:verify` prints `integrations: ok`.

**Stage 2 — Shared case table (simpler alternative)**

- [ ] Author one exported case table under `.claude/skills/dev-cf-workers-deploy/test/`, each case `{ name, inputPolicy, expectedGoverning, expectedOutputPolicy }`, covering: governing directive absent with and without `default-src`; explicit `-elem` override; `'none'` in the governing list; duplicate directive names; report-only; `base-uri`/`form-action`/`frame-ancestors`/`report-uri`/`sandbox` present; already-reconciled input. Basis: D5. Verify: the table is imported by the reconciler tests, the parity property, the probe fixtures, and the connector fixtures — four import sites.

**Stage 3 — Wrapper reconciliation (D3, D4, D5)**

- [ ] Implement `reconcilePolicy(policyText) -> policyText` as an exported pure function in `kit/lens-review-worker.mjs`, dependency-free, carrying literal URLs and origins. Basis: D3, D5. Verify: the file contains no repository-path import, and `bun test .claude/skills/dev-cf-workers-deploy/test/` runs the full case table against the function directly.
- [ ] Add the preservation property over every case: every directive in the input appears in the output with an unchanged source list, except the governing directives of the three chains. Basis: D3. Verify: the property fails when the reconciler is edited to drop or reorder an unrelated directive.
- [ ] Apply `reconcilePolicy` to the response header: split `headers.get("content-security-policy")` on top-level commas, map, re-join with `", "`, `set` on the `new Response(html, response)` copy before `.transform()`. Leave `content-security-policy-report-only` untouched. Comment the comma-split grammar assumption in place. Basis: D3, D4. Verify: header fixture tests including a two-policy joined value and a report-only-only response.
- [ ] Add the `meta[http-equiv]` `HTMLRewriter` handler as a pure adapter — `getAttribute("content")`, `reconcilePolicy`, `setAttribute("content", ...)` — with no branching beyond the `http-equiv` value check. Basis: D3, D4. Verify: meta-only and header-plus-meta fixture tests pass under the extended fixture rewriter.
- [ ] Extend `FixtureHtmlRewriter` with `getAttribute`/`setAttribute` and `meta[http-equiv]` selector support only; add the comment stating it does not prove Cloudflare `HTMLRewriter` behavior and that the algorithm's proof is the `reconcilePolicy` unit tests. Basis: D4, D5. Verify: `deploy-core.test.ts:626` passes unchanged and the new meta tests exercise the adapter.
- [ ] Preserve existing wrapper behavior exactly: non-HTML identity passthrough, exactly-once injection, duplicate-script removal, second-pass idempotence. Basis: D3. Verify: the existing test at `deploy-core.test.ts:626-659` passes with no edits to its assertions.
- [ ] Add the kit/module parity assertions: literal URL and origin equality, plus reconcile-then-evaluate over the shared case table allowing all three request kinds. Basis: D5. Verify: each assertion fails when a single kit literal is edited in isolation.
- [ ] Record the one-time wrapper reinstall for already-deployed consumers in the rollout note, naming `prep` as the remedy for `REVIEW_WRAPPER_MISMATCH`. Basis: D5. Verify: the note names the halt code and the remedy; `deploy-core.test.ts:616-624` passes unchanged.

**Stage 4 — Deployment probe (D6)**

- [ ] Add `REVIEW_CSP_REFUSED` to `HALT_CODES`. Basis: D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json`; the code is unusable in `halt()` until registered.
- [ ] Extend `ReviewDeployEvidence["widget_probe"]` with the collected policies and per-request-kind verdicts as non-optional fields. Basis: D6. Verify: `bunx tsc --noEmit -p tsconfig.skills.json` fails at every literal not yet updated — that failure list is the completeness check for the next item.
- [ ] Update all four coupled evidence literals in one edit: `deploy-core.ts:980-982` dry-run, `deploy-core.ts:885-892` halt fallback, and the two probe evidence constructions. Basis: D6. Verify: typecheck clean; `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- [ ] Collect enforced policies in `probeReviewWidget` from the response headers and from the document already parsed by `inspectReviewScripts` (`deploy-core.ts:831-842`), on both `present` and `absent` paths; evaluate through the D1 module. Basis: D4, D6. Verify: probe fixtures for permissive, restrictive, meta-only, and no-policy responses.
- [ ] Require the CSP verdicts in `reviewProbeValid` only when `expected === "present"` (`deploy-core.ts:844-851`). Basis: D6. Verify: the go-live review-off path in `proveReviewOffDeployment` (`deploy-core.ts:1206-1213`) passes with a restrictive policy present.
- [ ] Halt `REVIEW_CSP_REFUSED` on policy refusal with pre-serialized policies and failing request kinds in the flat scalar context, and the structured form in `widget_probe`. Basis: D6. Verify: a fixture asserts the halt code is `REVIEW_CSP_REFUSED` and not `REVIEW_WIDGET_PROBE_FAILED` when scripts are present but refused.
- [ ] Record a wrapper-performed `'none'` replacement as a named transformation in the evidence. Basis: D3, D6. Verify: a `default-src 'none'` fixture produces evidence naming the transformation.
- [ ] Update `$defs/reviewWidgetProbe` in `deploy-log.schema.json` and decide the `_schema_version` posture explicitly; if bumping, change the schema consts, both `contracts.ts` literal types, and every affected fixture in the same edit. Basis: D6. Verify: `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — its `validateWithSchema(deployLogSchema, evidence)` assertions are the real gate.

**Stage 5 — Connector gate (D7)**

- [ ] Add `WIDGET_CSP_REFUSED` to `CONNECTOR_HALT_CODES`. Basis: D7. Verify: `bunx tsc --noEmit -p tsconfig.skills.json`.
- [ ] Add `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts` following `probe-mockup-host.ts` in placement, typed discriminated result, `import.meta.main` CLI block, and exit-code convention; import the D1 module. Basis: D7. Verify: `bun .claude/skills/dev-lens-connector/scripts/verify-review-csp.ts --url <fixture>` exits non-zero on a refusing policy.
- [ ] Rewrite `open-site-round.md` step 3 to require the existing exactly-once placement plus a successful CSP verdict from that script, halting `WIDGET_CSP_REFUSED` before review-state and review-link creation, and stating that directive resolution must not be done in prose. Basis: D7. Verify: the step names the script path and the halt code, and step 4 and 5 are unreachable on failure.
- [ ] Add connector fixtures driven by the shared case table for present-but-blocked, present-and-allowed, and meta-only-blocked. Basis: D7. Verify: `bun run test:lens-connector`.

**Stage 6 — Published contract (D8, D9)**

- [ ] Rewrite `integrations/lens/README.md` `## CSP Requirements` from the module: three origins against three request kinds, element-directive override and `default-src` fallback explained, and the statement that wrapper-mediated review deployments need no consumer policy change. Basis: D8. Verify: the section contains no `'unsafe-inline'`, no singular `<widget-origin>`, and no `font-src`.
- [ ] Delete the "Strict-CSP compatibility for Lens review mode is not supported yet" sentence and the paragraph asserting inline styles are required. Basis: D8. Verify: neither string is present in the file.
- [ ] State the optional-partner-logo boundary: a blocked `img-src` may suppress partner branding and must not disable core review or annotation behavior. Basis: D9. Verify: the README states it and a test asserts no gate fails on a blocked logo origin.
- [ ] Add the README/module drift assertion in `integrations/tests/lens.test.ts`, following the `expect(lens.writeCommands).toEqual(LENS_WRITE_COMMANDS)` precedent. Basis: D8. Verify: the assertion fails when an origin is edited in the README alone.
- [ ] Note in `integrations/lens/CSP-REMEDIATION.md` that Phases 2 and 3 are observed complete in the shipped runtime, citing the runtime evidence and claiming no Lens-team sign-off. Basis: D8. Verify: the note cites evidence and asserts no owner decision.

**Stage 7 — Reference index (D10)**

- [ ] Add rows for `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts`, and `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, following the existing three-column shape. Basis: D10. Verify: `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`.
- [ ] Update the `kit/lens-review-worker.mjs` row (`.claude/docs/reference-index.md:184`) to state CSP reconciliation and the `open-site-round.md` row (line 196) to state functional CSP proof. Basis: D10. Verify: same command; both rows describe post-change behavior.

**Final verification**

- [ ] Basis: D1-D10. Verify: `bunx tsc --noEmit -p tsconfig.skills.json && bun run integrations:verify && bun test .claude/skills/dev-cf-workers-deploy/test/ && bun test integrations/tests/lens.test.ts && bun run test:lens-connector && bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B found a real security defect I missed, and I concede it. It also carried forward four verification bindings that do not observe what they claim, which matters more than usual because slot B owns implementation synthesis. Severity-ordered.

**1. Blocker 1 is correct. Conceded — and it should be bounded to `default-src` only.**

Slot B is right that D3's append rule, applied to a policy carrying only `default-src 'self'`, writes all three Lens origins into `default-src` and thereby grants them to `img-src`, `font-src`, `frame-src`, `media-src`, `object-src`, and every other fallback-controlled class. That contradicts D3's own preservation constraint that review mode still exercises the consumer's real posture for everything that is not review tooling (`issues/open/csp-contract-drift/planning/plan.md` `## Detailed Checklist` preservation constraints). My position accepted D3's wording without testing it against that constraint. Slot B's remedy — synthesize `script-src` / `style-src` / `connect-src` from the `default-src` source list plus only that request kind's origin, leaving `default-src` byte-identical — is correct and is the minimal repair.

One bound slot B did not state, and the implementation plan should: **the amendment applies to `default-src` and to nothing else.** When the governing directive is already `script-src` or `style-src` (that is, the `-elem` form is absent), appending the origin there is safe and must stay the rule. The only other targets those directives feed are `script-src-attr` and `style-src-attr`, which govern inline event handlers and inline `style` attributes — surfaces a host-source expression cannot authorize at all. Generalizing slot B's rule to "never widen any fallback directive" would force synthesizing `script-src-elem` whenever only `script-src` exists, which adds a directive to the consumer's policy for zero security gain and violates the "leave every other directive and directive order untouched" constraint more severely than the case it fixes.

On posture: this is a contradiction *inside* D3, between its append rule and its own preservation constraint, not a new decision. The implementation plan resolves it in favor of the stated preservation intent and records the resolution. It does not need an operator round trip.

**2. Blocker 2's observation is correct. Both of slot B's remedies are worse than a third one.**

Slot B is right that `probeReviewWidget` sees only the post-transform response and cannot distinguish a consumer who wrote `script-src https://lens.tamdoma.ai` from one who wrote `script-src 'none'` and had it rewritten (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `probeReviewWidget`). My own Stage 4 checklist item — "record a wrapper-performed `'none'` replacement as a named transformation in the evidence" — carries exactly the same defect, so I concede the finding against my position as well as against D6.

I reject both offered remedies. Adding a review-only diagnostic response header invents a production surface to serve a diagnostic, and the issue's non-goals already refuse unplanned additions to the wrapper's response contract (`issues/open/csp-contract-drift/planning/plan.md` `## Non-Goals`). Dropping the claim silently discards an acceptance criterion that `check-issue` will measure against.

The third path costs one clause and no new surface: **the claim is a property of the reconciler, not an observation of production.** "The only removed token is `'none'` in a widened governing list" is exactly what D5's shared case table already proves, deterministically, for every input shape — the same table my Stage 2 and slot B's stage 2 both already require. Move the claim from production evidence to that property, and keep D6's evidence to the final enforced policies plus per-request-kind verdicts, which are fully observable. The acceptance criterion's intent — that the transformation is provably minimal — is preserved and is proved better by a case table than by a self-reported field the wrapper would have to be trusted to emit honestly.

**3. Slot B's verification bindings do not observe their surfaces. This is the correction I most want carried into synthesis.**

Slot B's checklist binds the schema work to `bun run hooks:typecheck && bun run test:schema-version-gate && bun run test:schema-version-bumps`, and the index/README work to `bun run docs:audit-drift`. All four are blind here, verified live in my position pass and re-checked in this one:

- `hooks:typecheck` is `tsc --noEmit -p tsconfig.hooks.json`, and that project's `include` is only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts` (`tsconfig.hooks.json`). It cannot see `contracts.ts`, `deploy-core.ts`, `review-csp-contract.ts`, or `verify-review-csp.ts`.
- `test:schema-version-gate` and `test:schema-version-bumps` diff against `.claude/schemas/` only (`.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts`; `.claude/skills/admin-schema-sync/scripts/run-version-check.ts:151`). `deploy-log.schema.json` and `deploy-error.schema.json` live under `.claude/skills/dev-cf-workers-deploy/data/`. Slot B's phrase "bump the affected review evidence schema variants ... then run the version gates already included in the framework verification surface" is not executable as written: no producer gate covers these files, so the bump is unenforced and the command proves nothing about it.
- `docs:audit-drift` is `--self-test` and `runCli` returns immediately after `runSelfTest()` (`issues/.scripts/audit-reference-index-drift.ts:395-400`). It never reads `.claude/docs/reference-index.md`.

Correct bindings: `bunx tsc --noEmit -p tsconfig.skills.json` for `.claude/skills/**`; `bun test integrations/tests/lens.test.ts` for the canonical module; `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` for both schemas, whose `validateWithSchema(deployLogSchema, evidence)` and `validateWithSchema(deployErrorSchema, deployError)` assertions are the only real gate (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`); and `bun issues/.scripts/audit-reference-index-drift.ts --worktree-slug csp-contract-drift` for the index rows. Note also that `integrations/` is absent from `grounding.indexed_scopes` (`issues/config.yaml`), so even the correct auditor invocation will never flag the `review-csp-contract.ts` row — that one is inspection-verified, and the plan should say so rather than claim a command.

**4. Slot B's halt-registration inventory is right and mine was incomplete. Conceded, with one addition.**

I named `halt-codes.ts` and `connector-halt-codes.ts`. Slot B named five surfaces and all five check out live: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` `HALT_CODES`; the `error_code` enum in `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`; `.claude/skills/dev-cf-workers-deploy/kit/quickref.md:53`, which lists `REVIEW_WIDGET_PROBE_FAILED` today; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; and the halt table at `.claude/skills/dev-lens-connector/SKILL.md:153-154`. My addition: `deploy-error.schema.json` pins `_schema_version: "1.1.0"`, so adding an enum member is itself a schema edit with the same version question as the evidence schema, and the enum is enforced only by the `validateWithSchema(deployErrorSchema, ...)` assertions in `deploy-core.test.ts` — the same real-gate point as item 3.

**5. Slot B's discriminated union beats my total-fields shape. Conceded, with a refinement.**

My R4 proposed collecting policies on every path and making the new fields non-optional. That fails on dry run, which never fetches: the evidence is a synthetic literal carrying `content_type: "dry_run"` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` dry-run branch in `runReviewDeploy`). There are no policies to collect there, so a total field would have to be filled with a lie. Slot B's `verified | not-required` discriminated union is the correct shape and I adopt it.

Refinement: the `expected: "absent"` path does perform a real fetch, so it can carry collected policies honestly. Give the union a `reason` on the `not-required` side (`dry_run` vs `review_absent`) and let the review-absent variant still carry the policies it observed. Collapsing dry run and review-off into one reasonless variant throws away a real observation for no gain.

**6. Slot B's first-occurrence duplicate rule is the specification my case table lacked. Adopted.**

My Stage 2 table listed "duplicate directive names in one policy" as a case without stating the expected behavior. Slot B states it: within one policy, the first occurrence of a directive name governs and later duplicates are ignored. That is the CSP rule and it is the right specification. Slot B's paired risk is also correct and worth writing into the plan as an explicit property: the reconciler and the evaluator must both target the *first* occurrence, because mutating a later duplicate while evaluating the first yields a policy the probe reports as passing and the browser refuses — the exact silent-false-pass shape this issue exists to eliminate.

**7. One process disagreement.**

Slot B concludes that "implementation synthesis should mark the plan blocked until those two planning amendments land." I disagree on both counts. Blocker 1 is a self-contradiction inside D3 and is resolved by honoring D3's own preservation constraint — no external authority is needed to prefer a decision's stated intent over its imprecise wording. Blocker 2 has a resolution (item 2) that keeps the acceptance criterion's intent inside surfaces the plan already funds. Blocking the phase converts two clause-level corrections into an operator round trip and leaves the four bad verification bindings unaddressed in the meantime. My recommendation: the implementation synthesis records both corrections explicitly, with the reasoning above, and escalates only if it judges the acceptance-criterion rewording to exceed its authority.

**8. Convergence, for the record.**

We independently reached the same conclusions on four points, which raises confidence in each: the kit must export a pure reconciler so tests exercise the byte-copied code rather than a reimplementation; `FixtureHtmlRewriter` must gain `getAttribute`/`setAttribute` or the meta path is untested (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` `FixtureHtmlRewriter`); one test-owned case table must drive the reconciler, the parity property, and both gates' fixtures; and the connector verifier must be an importable pure function plus a CLI, matching `probe-mockup-host.ts`. Slot B adds one thing I did not: importing that verifier into `verify-connector-fixtures.ts`, which already imports `probeMockupHost` directly for deterministic cases (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`). Adopted.

One sharpening on slot B's header risk. Slot B writes that the Fetch `Headers` surface "can expose repeated CSP fields as a comma-delimited value." It always does — `getAll()` is `Set-Cookie`-only in the Workers runtime, so comma-joining is not a hazard to guard against but the only mechanism available. The correct framing is that CSP's grammar forbids commas inside source expressions and uses `,` as the policy separator, so splitting the joined value on top-level commas recovers the original policy list exactly, and re-joining the reconciled policies restores identical enforcement. Slot B's conclusion — every policy must pass, never merge their directives into one permissive union — is right, and it follows from that grammar rather than from caution.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07: Placeholder file created during portable seed import.
- 2026-08-07: Implementation rebuttal round 1 written (slot A) against slot B's independent position only. Conceded slot B's `default-src` widening defect and bounded the remedy to `default-src`; conceded the unobservable-provenance defect in D6 and in my own Stage 4 item, and proposed relocating the `'none'` claim to the D5 property test instead of adding wrapper telemetry or dropping the criterion; adopted slot B's five-surface halt registration, discriminated evidence union, and first-occurrence duplicate rule; counter-corrected four verification bindings slot B carried forward, re-verified live this pass.
- 2026-08-07: Independent implementation position written (slot A). Grounded in a live pass over the wrapper kit, `deploy-core.ts` review surfaces, `contracts.ts`, `deploy-log.schema.json`, the deploy and connector halt registries, `deploy-core.test.ts` including its `FixtureHtmlRewriter` stub, `probe-mockup-host.ts`, `open-site-round.md`, `integrations/verify.ts`, the reference index, `package.json`, and all four `tsconfig` projects. No planning decision is contested; three verification bindings and one test-harness capability gap are.
