# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Make client-link enforcement sound from link-plan production through woven source and final built HTML.
- **Execution outcome sought:** Every non-refused `pages[].client_link` is represented in woven source and the final page-local DOM, while any missing, raw-markdown, wrong-page, or wrong-position placement hard-fails the audit with useful evidence.
- **Why this implementation matters now:** The current audit reads a producer-invalid top-level `links` array, so an all-absent site can receive a deterministic pass even though the network's client-link payload is missing.
- **Constraints and exclusions:** Preserve footer/body and anchor-type variation, body-link refusal/replan behavior, all sibling audit checks, and readiness schema version `1.0.0`. Do not remediate a specific deployed `dist` tree.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning synthesis was approved; implementation consultants must now settle the execution details before the issue becomes execution-ready.

## Implementation Scope

### Audit enforcement

- Replace the vacuous aggregate-string check in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` with page-local DOM verification driven only by required `LinkPlan.pages[].client_link` records.
- Require a normalized full-URL match on a rendered `<a href>` in the planned page and planned footer/body position.
- Return deterministic pass/fail evidence through the existing `CheckResult.details` and `evidence_paths` fields, and retain the failed check in failed readiness output.
- Update the scoped audit fixture data and assertions to use the producer-valid link-plan shape.

### Weave realization

- Make footer injection renderer-safe and escaped without changing body-sentinel placement or anchor allocation.
- Extend the existing no-silent-drop validation path to prove non-refused source/manifest parity after files are written.
- Invoke that validation in `runPerSiteDispatch` before successful completion and keep refusal records as the only authorized reason for an unplaced body link.
- Update the post-weave contract text to match the executable validation.

## Non-Goals

- No change to `write-network-link-plan` allocation, `anchor_type`, or `anchor_text` strategy.
- No audit enforcement of anchor text/type; the audit verifies URL, page, rendered-anchor form, and footer/body position only.
- No new readiness property or `_schema_version` bump.
- No warn/staged rollout and no bypass for off-plan sites.
- No broad audit-engine refactor or conversion of unrelated checks to rich result objects.

## Deliverables

1. Typed client-link placement evaluation and page-local HTML matching in `audit-core.ts`.
2. Failed-check evidence preserved in `deploy-readiness.json` on `CLIENT_LINK_PAYLOAD_MISSING`.
3. Producer-valid, placement-specific audit regression cases in `test/run-fixtures.ts`.
4. Renderer-safe footer injection, escaping, and executable source/manifest parity validation in the content weaver.
5. Focused content-weaver regressions for body placement, footer output, hostile characters, refusals, and dispatch validation.
6. Updated post-weave contract documentation and passing targeted/full verification.

## Complexity Posture

Keep the patch inside the existing audit core, content-weaver contract/dispatch, their current test harnesses, and the post-weave contract. Reuse `node-html-parser`, `stableJson`, `htmlFiles`, `slugForHtml`, `assertNoSilentlyDroppedClientLinks`, and the current fixture runners. Do not add a parallel audit report shape or a second post-weave pipeline.

## Risks

- **Home-page aliasing:** Planner examples use slug `home`, while built root HTML is identified as `index`; failing to normalize this boundary would create a new false failure.
- **Aggregate false positives:** Searching all HTML together would let a link on the wrong page satisfy another page's plan row.
- **Position false positives:** URL presence alone cannot distinguish a footer placement from a body placement; classification must follow DOM ancestry.
- **URL over-normalization:** Origin-only normalization would discard path, query, and fragment and could accept the wrong destination.
- **Failure evidence loss:** A normal thrown `AuditHalt` currently reaches `failPerSite`, which emits `checks: []`; the client-link failure carries its typed failed result through a dedicated `LinkPayloadHalt` subtype so only that halt changes `failPerSite` and the seven sibling halts are untouched.
- **Fixture blast radius:** The shared `makeSite` helper feeds many audit cases, so changing all generated plans/pages at once could obscure unrelated regressions.
- **Escaping:** Direct footer HTML must escape attribute and text contexts separately.
- **Renderer-test gap (resolved):** No Markdown renderer is declared in `package.json`/`bun.lock`, the local Bun runtime exposes no `Bun.markdown`, and the Stage A blueprint runner validates only the phase manifest. Synthesis resolved this to boundary regressions — the weave asserts emitted source bytes and the audit's DOM check proves final anchor behavior; no renderer dependency is added.

## Ordered Execution Structure

### 1. Pin the audit defect with producer-valid fixtures

- [x] In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, add a client-link-specific site builder or narrowly scoped override that emits required `pages[].client_link` records instead of changing every unrelated fixture at once.
- [x] Model the home page as planned slug `home` and built `dist/index.html`; include at least one nested slug to pin page-local path resolution.
- [x] Add pass coverage for all planned placements present in the correct pages and positions.
- [x] Add hard-fail coverage for one missing, all missing, wrong page, wrong position, and raw Markdown without a rendered anchor.
- [x] Assert failure readiness contains the failed `check-link-payload` check, `status: fail`, `severity: critical`, deterministic counts/missing rows, and `halt_code: CLIENT_LINK_PAYLOAD_MISSING`.
- [x] Assert pass readiness contains the same planned/present evidence with an empty missing list.

### 2. Implement page-local audit evaluation

- [x] In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, remove `LinkPlan.links` and make `pages` plus each page's `client_link` required, including the existing planner fields needed by other audit checks.
- [x] Import `parse` from `node-html-parser`; reuse the audit's already pinned/version-gated dependency rather than adding a parser.
- [x] Reuse the sorted built-HTML inventory and slug helper, adding one explicit producer-to-build alias: planned `home` resolves to built `index`.
- [x] Treat a missing planned page as a missing placement with a stable reason; never skip it.
- [x] Normalize planned and rendered destinations with full `URL.href` semantics so scheme, host, port, path, query, and fragment remain significant.
- [x] For each plan row, parse only that page's HTML and find a matching `<a>`; raw Markdown text and anchors on other pages must not count.
- [x] Classify footer placement by a `<footer>` ancestor and body placement by the absence of that ancestor; do not inspect anchor text or `anchor_type`.
- [x] Stable-sort evidence by slug, URL, and position and serialize `{ planned, present, missing }` into `CheckResult.details` with existing deterministic JSON utilities.
- [x] Have `runNamedCheck('check-link-payload', ...)` return the check's own rich pass result rather than overwrite it with the generic success string; the other seven checks keep falling through to the hardcoded pass unchanged.
- [x] Carry the rich failed result on `LinkPayloadHalt extends AuditHalt` with a **required** `checkResult: CheckResult` — not an optional field on the base `AuditHalt`. The base `(code, message)` constructor and all seven sibling throwers stay byte-identical, `runPerSite`'s `error instanceof AuditHalt` guard still catches the subtype, and `failPerSite` branches `halt instanceof LinkPayloadHalt ? [halt.checkResult] : []` in place of the unconditional `checks: []`.
- [x] Keep `evidence_paths: []` while the bounded missing list is readable inline; do not create a threshold/configuration or evidence artifact without demonstrated need.
- [x] Keep `audit-report.schema.json` at `_schema_version: "1.0.0"`; the existing closed check-item shape already accepts the result.

### 3. Make footer injection renderer-safe

- [x] **Renderer-test gap resolved: boundary regressions only — no Markdown-renderer dependency.** No CommonMark/Markdown renderer exists in `package.json`/`bun.lock`, Bun 1.3.4 exposes no `Bun.markdown`, and the Stage A blueprint runner only validates the phase manifest (it does not spawn a build). Any in-test "render" would be a renderer this issue invented, not the Astro pipeline the build uses — false confidence. The weave regression therefore asserts the **emitted source bytes** the weaver owns; the audit's page-local DOM check is the real end-to-end backstop that closes the raw-markdown hole (a literal `[text](url)` ships with no `<a href>`, so `checkLinkPayload` halts).
- [x] In `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`, add a focused source-level regression proving the current `<footer>[text](url)</footer>` form is a Markdown link inside a raw-HTML block (the exact bytes CommonMark leaves unconverted), and that the fixed form emits an explicit escaped anchor.
- [x] In `content-weaver-contract.ts`, emit footer source as explicit `<footer><a href="...">...</a></footer>` so Markdown parsing cannot preserve the link as raw `[text](url)`.
- [x] Add small pure HTML attribute/text escaping helpers and test URLs/text containing `&`, quotes, angle brackets, and apostrophes in their relevant contexts.
- [x] Keep body placement as Markdown sentinel replacement and preserve the current sentinel-or-refuse behavior.

### 4. Execute post-weave source/manifest validation

- [x] **Two composed pure guards, not one multi-mode validator.** Leave `assertNoSilentlyDroppedClientLinks` unchanged — its single job is plan-rows-vs-manifest-rows-and-refusals drop detection. Add one new pure `assertClientLinkSourceParity(pages, emittedSourceBySlug, refusals)` beside it; emitted-source parity is a distinct question (page bytes + exact injected representation) and widening the drop guard into a two-mode function is the multi-mode helper the codebase style forbids.
- [x] Parity requires the **exact** string `injectClientLink` emits for the planned position (footer `<footer><a href=…>` form, or body sentinel replacement `[text](url)`), keyed to the manifest row — never a bare `body.includes(url)`, which is the substring weakness that started this issue. Require the body sentinel to be absent after injection.
- [x] Read emitted page bytes after serialization so validation covers the actual `pages/<slug>.md` file, not only the in-memory injection result.
- [x] In `runPerSiteDispatch`, invoke both guards after pages/manifests/refusals are written and before returning success (dispatch currently invokes neither).
- [x] Preserve refusal semantics: an explicit `refusals.json` row may explain an absent body link, while a missing link with no refusal still halts.
- [x] Update `subroutines/validation/post-weave.md` so its procedure names source/manifest/refusal parity and the executable guard.

### 5. Verify and regress

- [x] Run `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — passed.
- [x] Run `bun run test:audit-satellite-network` — every client-link and sibling audit case passed except the pre-existing `cross-leaf enum inventory discovery coverage` failure, reproduced unchanged in the control checkout.
- [x] Run `bun run hooks:typecheck` — passed.
- [x] Run `bun run hooks:verify` — passed with a pre-seeded root-state sentinel; generated scan artifacts were removed afterward.
- [x] Run `bun run framework:verify` because the changed skill/test surfaces participate in framework verification — passed with the same root-state setup; generated artifacts were removed afterward.
- [x] Inspect generated pass/fail readiness JSON for deterministic bytes, correct evidence, and unchanged sibling check records.
- [x] Confirm the reference-index rows for the two changed skills remain accurate; no index update is required because the high-level contracts and indexed paths remain current.

## Review Addendum

Implementation synthesis complete. Both consultants root-caused the same shape and converged after one rebuttal round; synthesis ratified their agreement and resolved the two details the draft left open. Settled execution decisions:

- **Evidence carrier — `LinkPayloadHalt extends AuditHalt` with a required `checkResult`.** Both consultants rejected an optional `checkResult?` on the base `AuditHalt`: a field populated for one halt code and undefined for seven others is a nullable that secretly encodes which check halted. The subtype keeps the base contract byte-identical, is still caught by `runPerSite`'s `instanceof AuditHalt`, and lets `failPerSite` branch on the real runtime type.
- **Pass-side carrier — `runNamedCheck` returns the check's own `CheckResult`.** Pass-side evidence is impossible without this: the hardcoded `{ status:'pass', details:'Check passed deterministically.' }` is manufactured by `runNamedCheck`, not the check. Both consultants independently wanted pass-side evidence, so the fail-only simpler alternative was rejected — the most valuable evidence is proof a *passing* site inspected N/N placements rather than vacuously passing.
- **Weave validation — two composed pure guards.** `assertNoSilentlyDroppedClientLinks` stays single-purpose (drop detection); a new `assertClientLinkSourceParity` sits beside it. This composes without turning one helper into a multi-mode validator and matches the exact injected form, not a substring.
- **Renderer proof — boundary regressions, no renderer dependency.** No faithful Markdown renderer exists in-repo; a fabricated one would be false confidence. The weave asserts source bytes; the audit DOM check is the real end-to-end backstop. This closes the only fork the draft flagged as open.
- **`home` → `index` alias is a named audit step.** The planner emits slug `home` while `slugForHtml` names root output `index`; without the alias the soundness fix false-fails every home page.

### QA Verification

The environment exposed no agent-spawn tool, so the mandatory reviewer pass was completed as a degraded independent self-QA against the final worktree diff and plan. The review found no blocking contract defect, missed target file, overscoped production change, new dependency, schema drift, or unindexed file.

- [x] Re-read all six changed files and matched each change to a plan deliverable.
- [x] Confirmed page-local DOM lookup, full-URL equality, `home`→`index`, footer ancestry, stable evidence, and retained failure checks.
- [x] Confirmed footer source uses context-specific escaping and body sentinel/refusal behavior remains unchanged.
- [x] Confirmed both post-weave guards execute on serialized page bytes after manifests/refusals are written.
- [x] Confirmed the new audit pass/failure matrix covers all-present, one/all missing, missing page, wrong page, wrong position, raw Markdown, and URL mismatch.
- [x] Confirmed the focused content-weaver suite, hook typecheck, hook verification, and full framework verification pass.
- [x] Reproduced the only full audit-suite failure, `cross-leaf enum inventory discovery coverage`, in the unmodified control checkout; it is unrelated pre-existing inventory drift and was not repaired in this issue.

### Quality Self-Check

Assessed changed-file inventory: TypeScript production bands for `audit-core.ts`, `content-weaver-contract.ts`, and `per-site-dispatch.ts`; TypeScript test bands for `run-fixtures.ts` and `content-weaver-contract.test.ts`; Agent Markdown for `post-weave.md`. The diff contains 377 insertions and 44 deletions across those six files. Measurements used `git diff --numstat`, `git diff --check`, reference searches, and a one-off TypeScript compiler-API AST counter for physical function lines, declared parameters, decision-point cyclomatic complexity, and lexical nesting depth.

- AQ-COMPLEXITY-01 — high — Complexity — modified fixture helper `makeSite` measured cyclomatic complexity 19 versus the above-15 advisory band (McCabe/NIST); this is pre-existing fixture branching that this issue updates only to emit the canonical required plan, and the smallest optional remedy is to extract fixture artifact writers.
- AQ-COMPLEXITY-02 — medium — Complexity — `runNamedCheck`, `failPerSite`, and `clientLinkFailureCase` measured 11, 12, and 15 respectively versus the 10 target and within the 11–15 justification band; they remain explicit check dispatch/failure-oracle code, and the smallest optional remedy is isolated check runners or a shared assertion predicate if later growth occurs.
- AQ-SIZE-01 — low — Function size — modified `runPerSiteDispatch`, `makeSite`, and `makeLocalQaSite` measured 88, 52, and 60 physical lines versus the 50-line advisory threshold; the production addition is one terminal validation block and the other two are fixture builders, so the smallest optional remedy is extraction only when another caller appears.
- AQ-SIGNATURE-01 — medium — Signature width — pre-existing `makeLocalQaSite` remains at 8 declared parameters versus the 3-parameter advisory threshold; this change does not widen it, and the smallest optional remedy is a typed options object.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability Index — Halstead Volume was not computed, so the Visual Studio formula cannot be applied honestly; the smallest optional analyzer is one that reports Halstead Volume per TypeScript function.
- AQ-DRY-01 — not measured mechanically — DRY — `jscpd` is not installed; manual diff inspection found no clone family meeting both 100 tokens and 10 lines and no re-inlined single-source constant, with `clientLinkSource` retaining one emitted-form authority.
- AQ-DEAD-CODE-01 — pass — Dead code — reference searches found all new symbols consumed (`assertClientLinkSourceParity`, `LinkPayloadHalt`, and the client-link fixture builder), with no new file or dependency; `knip` is not installed for optional mechanical confirmation.
- AQ-NESTING-01 — pass — Nesting — all measured changed functions were at lexical control-flow depth 2 or less versus the threshold of 4.
- AQ-MARKDOWN-01 — pass — Agent Markdown — `post-weave.md` is 20 lines, has one H1, preserves heading order, and names the two executable guards without duplicating their implementation details.
- AQ-PERFORMANCE-01 — low — Execution speed — no timing budget is declared; qualitative hot-loop review found one parse of each planned page and a linear scan of that page's anchors, with no cross-page nested recomputation. The focused content suite completed in about one second and the audit fixture run in about nine seconds on this worktree.
- AQ-ELEGANCE-01 — pass — Elegance/churn — the patch reuses `node-html-parser`, existing stable serialization, existing dispatch, and one shared `clientLinkSource`; it adds no parallel pipeline, multi-mode flag, information-free code comment, dependency, or schema state.

No implementation decision fork remains. The scoped change and verification are complete and ready for independent review.

## Regression Checklist

- [x] All present: pass with `planned === present` and no missing rows.
- [x] One missing: hard fail with the exact slug/URL/position/reason.
- [x] All missing: hard fail; no vacuous pass.
- [x] Wrong page: hard fail even when the URL exists elsewhere.
- [x] Wrong position: hard fail for footer/body mismatch.
- [x] Raw Markdown only: hard fail because no DOM anchor exists.
- [x] Home alias: planned `home` resolves only to root `dist/index.html`.
- [x] Full URL: path/query/fragment differences do not collapse to origin equality.
- [x] Footer source: explicit escaped anchor, no raw Markdown link token.
- [x] Body source: sentinel replaced with Markdown link or explicit refusal.
- [x] Hostile characters: valid escaped footer HTML and exact visible text/target semantics.
- [x] Refusal: canonical refusal continues to prevent silent-drop failure and preserves replan policy.
- [x] Sibling audit checks and readiness schema validation remain unchanged.

## Rollout Notes

- The corrected client-link check is immediately critical. Existing off-plan builds are expected to halt and must be re-woven/rebuilt; there is no compatibility mode.
- The patch changes validation and source generation only. It does not mutate existing deployed output or link-plan allocation.
- Keep output deterministic so repeat audits remain byte-identical for unchanged inputs.

## Done Means

The implementation is complete when producer-valid fixtures prove page-local DOM enforcement and retained failure evidence, woven source emits renderer-safe client links, both post-weave guards validate serialized output, and targeted plus framework verification establish no issue-caused regression. Those conditions are met; independent checking is next.

## Grounding Anchors

- `issues/config.yaml` - configured grounding entry points for this implementation pass.
- `issues/.scripts/lifecycle.ts` - lifecycle parser and current-phase authority used to gate the rebuttal pass.
- `.claude/docs/reference-index.md` - index rows and vocabulary for the audit, link-plan, content-weaver, runbook, and editorial protocol surfaces.
- `.claude/docs/llm-context.md` - framework skill vocabulary entry point.
- `.claude/docs/framework-overview.md` - verification and lifecycle vocabulary entry point.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - live check dispatch, halt handling, readiness generation, HTML inventory, and vacuous client-link implementation.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - closed readiness/check-result shape and schema version.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` - documented built-site placement and evidence contract.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - shared fixture builder and current client-link halt case.
- `.claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts` - stated regression intent.
- `.claude/skills/write-network-link-plan/link-plan.schema.json` - canonical required per-page client-link shape.
- `.claude/skills/write-network-link-plan/examples/link-plan.example.info_or_blog.json` - live `home` producer slug example.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` - injection/refusal/no-silent-drop primitives.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` - actual output write path and missing post-weave invocation.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` - existing pure and dispatch test patterns.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` - documented post-weave checks.
- `.claude/skills/write-satellite-content/SKILL.md` - Markdown output, sentinel, refusal, and verification contracts.
- `.claude/workflow/protocols/editorial-justification.md` - refusal/replan and audit policy ownership.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - live Stage A runner, which verifies the phase manifest but does not execute an Astro build.
- `.claude/workspaces/seo/satellite-network/runbook.md` - weave/build/anonymize/audit phase order.
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` - origin-only normalizer that is intentionally insufficient for full destination matching.
- `package.json` and `bun.lock` - current parser dependency, scripts, and absence of a Markdown-renderer dependency.

## Doc/Code Tensions

- **Audit contract divergence:** `check-link-payload.md` requires built placement counts and a halt on any absence, but `checkLinkPayload` reads optional top-level `links`, concatenates all HTML, and uses substring presence. Implementation follows the documented contract and canonical producer schema.
- **Producer/consumer divergence:** the link-plan schema requires `pages[].client_link` and forbids undeclared root properties, while the audit type and common fixtures still accept/emit top-level `links`. Implementation removes that legacy consumer path.
- **Post-weave execution divergence:** the content skill says post-weave validation runs before success, but dispatch only checks that the phase document names it. Implementation invokes the existing guard on actual emitted artifacts.
- **Artifact-boundary resolution:** the weaver owns Markdown source; the audit owns final built HTML. Source parity therefore runs during weave, while rendered-anchor/page/position checks run during audit.
- **Home-slug boundary:** producer examples use `home`, while the audit's built-file helper names root output `index`. Implementation must make that one alias explicit rather than treating the page as absent.
- **Renderer fixture gap:** the approved planning contract requests a renderer-backed footer regression, but no Markdown renderer exists in the configured dependencies or directly relevant build/content test surfaces, and Bun 1.3.4 has no `Bun.markdown`. Implementation synthesis must select a concrete harness instead of inventing an unverified API.
- **Stage A renderer claim divergence:** the runbook labels `bun run test:satellite-network-blueprint` as Stage A fixture replay with a fixture Astro builder, but the live runner only validates the phase manifest entry for `per-site-build`; it does not spawn `dev-build-astro` or render Markdown. That command cannot serve as the renderer-backed footer regression without a new real build harness.

## Addendum Log

- Scaffold created during portable seed import of `client-link-enforcement`.
- Implementation planning initialized from the approved planning synthesis; added grounded execution order, regression matrix, and the renderer-harness decision gate.
- Codex implementation rebuttal grounding: recorded that the documented Stage A fixture replay does not execute a Markdown/Astro build, so it cannot be used as success-shaped renderer evidence.
- Implementation synthesis: ratified both consultants' converged position and resolved the two details the draft left open — settled the weave validation on two composed guards (drop guard unchanged + new source-parity guard) rather than reshaping one guard into a multi-mode validator, and closed the renderer-test fork on boundary regressions with no renderer dependency. Confirmed the `LinkPayloadHalt extends AuditHalt` subtype and `home`→`index` alias as named steps. No open fork; phase awaiting approval to become execution-ready.
- Implementation pass: completed code, targeted regressions, framework verification, degraded self-QA, and the advisory Quality Self-Check; the only failing audit-fixture case is pre-existing cross-leaf inventory drift reproduced in the control checkout.
