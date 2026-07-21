# Position

The issue is valid and the audit defect is fully root-caused, but the phase brief needs two contract corrections during synthesis before it becomes an execution-safe decision. First, the active link-plan schema requires `pages[]` and one `client_link` per page; the audit's optional top-level `links` model is a legacy shape that the producer cannot emit. (`.claude/skills/write-network-link-plan/link-plan.schema.json`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `LinkPlan`/`checkLinkPayload`)

Second, the weave produces Markdown source, while the audit observes built HTML after the build phase. The weave can guarantee source-page and manifest fidelity, but only the audit can certify that the shipped output contains a real `<a href>` in the planned footer-vs-body location. (`.claude/skills/write-satellite-content/SKILL.md` `## Outputs`, `.claude/skills/write-satellite-content/subroutines/phases/per-site.md`, `.claude/workspaces/seo/satellite-network/runbook.md` `## Phase Reference`)

The raw-markdown symptom has a concrete likely mechanism rather than an unbounded investigation: footer injection currently emits `<footer>[anchor](url)</footer>`, while body injection emits ordinary Markdown outside that raw HTML wrapper. The regression should pin the actual render outcome before choosing the smallest renderer-safe footer representation. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`)

I recommend keeping both repairs in this issue, preserving audit-first sequencing, and preserving the existing sentinel-or-refuse/replan protocol. A successful active plan must never lose a placement, but an editorial refusal must still trigger the established exclusion and link-plan re-derivation path rather than force an unnatural body link. (`.claude/workflow/protocols/editorial-justification.md` `## Re-Invocation Contract`, `.claude/skills/write-satellite-content/subroutines/finalize/link-plan-injection.md`)

# Recommended Direction

1. **Make the active schema the audit contract.** Replace the legacy `plan.links` read with one expected placement per `plan.pages[]`, carrying `slug`, exact `url`, and the `footer | body` position. Remove the obsolete top-level `links` member from the audit-side `LinkPlan` type instead of supporting two shapes. The producer schema already makes `pages` and each `client_link` mandatory. (`.claude/skills/write-network-link-plan/link-plan.schema.json`)

2. **Verify page-local DOM, not concatenated bytes.** Reuse the audit's existing `htmlFiles`/`slugForHtml` mapping, parse each planned page's built HTML, match an anchor by exact `href`, and classify placement as footer only when the matching anchor has a `<footer>` ancestor; body means a matching anchor outside `<footer>`. This rejects a link on the wrong page, a raw `[text](url)` string, and a correct URL in the wrong planned position without coupling the audit to anchor text. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `htmlFiles`, `slugForHtml`, `checkLinkPayload`)

3. **Carry verdict evidence through both outcomes.** Add a narrow structured evidence payload for `check-link-payload`: planned placement count, satisfied placement count, and a deterministic missing list keyed by slug/url/position/reason. Return it on pass and attach the failed check result to the halt so `failPerSite` does not write `checks: []`. Extend `audit-report.schema.json` for that strict evidence shape. Today the success path discards all check-specific evidence and the failure path discards the failed check itself. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`/`failPerSite`, `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json`)

4. **Fix the weave at its real ownership boundary.** Keep body links as Markdown sentinel replacements, replace the footer form with the smallest renderer-safe representation proven by the fixture, and validate each emitted `pages/<slug>.md` against the active placement plus the matching manifest row before success. Invoke that validation from `per-site-dispatch.ts`; merely checking that the phase contract names `validation/post-weave` is not execution. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`/`assertNoSilentlyDroppedClientLinks`, `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` `runPerSiteDispatch`)

5. **Keep refusal semantics distinct from dropping.** A refusal remains explicit evidence and follows the configured halt/replan protocol. A placement that the manifest claims as placed must exist in the emitted source, and every placement remaining in the final active plan must exist in built HTML or fail critically. This closes the deploy hole without deleting anti-footprint editorial safeguards. (`.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`, `.claude/workflow/protocols/editorial-justification.md`)

6. **Use contract-real fixtures.** Convert the audit harness from top-level `links` to schema-valid `pages[].client_link`, add multi-page one-missing/all-missing/wrong-page/wrong-position/raw-markdown cases, and assert both pass and fail readiness evidence. Add weave tests for body injection, footer rendering, manifest/source parity, and explicit refusal behavior. The current `CLIENT_LINK_PAYLOAD_MISSING` fixture is only a comment and the harness still writes the legacy top-level shape. (`.claude/skills/test-audit-satellite-network/test/fixtures/CLIENT_LINK_PAYLOAD_MISSING/setup.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` `makeSite`, `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`)

# Risks

- **Failure evidence can be accidentally lost.** Updating only `runNamedCheck` improves passing records but leaves failed readiness with an empty `checks` array; the halt-to-readiness path is part of acceptance, not optional polish. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `failPerSite`)
- **Global URL scans can still false-pass.** The same client URL is intentionally repeated across pages, so counts must be per planned placement, not unique URLs or aggregate anchor totals. (`.claude/skills/write-network-link-plan/link-plan.schema.json` `pages[].client_link`)
- **Position matching can become layout-coupled.** Require only the semantic distinction the plan owns—inside `<footer>` versus outside it—and do not require a particular class, component, or anchor text. (`.claude/skills/write-network-link-plan/SKILL.md` `## Output Contract`)
- **A forced weave insertion would regress editorial policy.** Treating every refusal as permission to patch prose would violate the sentinel-only and replan contracts. (`.claude/skills/write-satellite-content/SKILL.md` `## Contracts`, `.claude/workflow/protocols/editorial-justification.md`)
- **Direct HTML needs escaping discipline.** If the renderer-safe footer fix is an HTML anchor, its URL attribute and visible text must be escaped and covered by hostile-character fixtures rather than interpolated unchecked. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`)
- **Index coverage was partial but current for the relied-on rows.** The indexed audit, planner, weaver, and shared-origin descriptions match the live surfaces opened in this pass; unrelated index areas were intentionally not consulted. (`.claude/docs/reference-index.md` rows for `test-audit-satellite-network`, `write-network-link-plan`, `write-satellite-content`, and `origin.ts`)

# Simpler Alternative

Do not introduce a second audit engine, a general HTML-evidence framework, or a new content-rendering phase. The smallest complete change is: one page-local DOM matcher in the existing audit core, one strict optional evidence shape on the existing check result, one narrow failed-check carrier, one renderer-safe footer injection in the existing weaver helper, and focused fixtures in the two existing harnesses. This reuses the current slug mapping, manifest, refusal protocol, and test runners. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`)

# Checklist

### Audit contract

- [ ] Make audit `LinkPlan.pages` and `client_link` non-optional in line with the producer schema; remove legacy top-level `links` handling.
- [ ] Build deterministic expected placements from slug/url/position, preserving repeated URLs as separate placements.
- [ ] Map every planned slug to its own built HTML file using existing audit slug helpers.
- [ ] Parse anchors and require exact `href` plus the planned footer/body ancestor classification.
- [ ] Report missing page, missing anchor, raw-markdown-only, and wrong-position outcomes as deterministic missing reasons.
- [ ] Halt with `CLIENT_LINK_PAYLOAD_MISSING` when the missing list is non-empty, including the all-absent case.

### Readiness evidence

- [ ] Add strict planned/satisfied/missing evidence to the link-payload check result.
- [ ] Preserve the failed check and its evidence through `AuditHalt` into `failPerSite`.
- [ ] Update `data/audit-report.schema.json` without loosening sibling check validation.
- [ ] Assert byte-deterministic evidence ordering by planned page order or an explicit stable sort.

### Weave realization

- [ ] Add a render-backed regression for the current footer source form before changing it.
- [ ] Emit a renderer-safe footer anchor while leaving body sentinel placement and anchor-type allocation unchanged.
- [ ] Validate output-page bytes and manifest rows against each non-refused planned placement.
- [ ] Execute post-weave placement validation from `runPerSiteDispatch` before successful completion.
- [ ] Preserve explicit refusal evidence, configured refusal handling, and orchestrator replan behavior.

### Regression coverage

- [ ] Replace the audit fixture's top-level `links` artifact with schema-real `pages[].client_link` data.
- [ ] Cover all-present, one-missing, all-missing, wrong-page, wrong-position, and raw-markdown-only built outputs.
- [ ] Assert pass and fail `deploy-readiness.json` records carry planned/satisfied counts and the missing list.
- [ ] Cover body Markdown placement, footer render safety, source/manifest mismatch, and refusal handling in the weave harness.
- [ ] Run the targeted audit and weave fixture suites, then `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Claude's independent position confirms the core direction: built `dist` HTML—not the weaver's manifest—is the deploy authority; `node-html-parser` is already installed and version-gated; and the shared audit fixture currently writes the producer-incompatible top-level `links` shape. Those points should be adopted. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `resolvePreflight`/`checkDilutorProvenance`, `package.json`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` `makeSite`)

I would revise my evidence recommendation in Claude's favor, but more narrowly than its optional-artifact wording. The readiness schema is closed and already provides `details` plus `evidence_paths`; changing `_schema_version` is unnecessary for the requested planned/present counts and per-slug missing list. `checkLinkPayload` should return a typed check outcome on success, carry an equivalent failed `CheckResult` through `AuditHalt` on failure, and serialize deterministic counts plus missing placements through the existing fields so `failPerSite` no longer emits `checks: []`. An extra evidence artifact is only justified if the missing list becomes too large for readable `details`, not by default. (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` `checks.items`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`/`failPerSite`)

I disagree with retaining top-level `plan.links` compatibility. The live producer schema requires `pages[]`, requires one `client_link` on every page, and rejects extra top-level properties. Tolerating the fixture-only shape would preserve the dead contract that caused the false assurance and create two audit meanings for one versioned artifact. The fixture should move to the canonical shape—scoped so unrelated fixture behavior does not change—and the audit-side type should make `pages` and `client_link` required. (`.claude/skills/write-network-link-plan/link-plan.schema.json`, `.claude/skills/write-network-link-plan/SKILL.md` `## Output Contract`)

I also disagree with Claude's weave-side requirement to assert “valid HTML anchor markup before the weave reports success.” The weaver emits `pages/<slug>.md`, not rendered HTML, and the runbook places the Astro build after the weave. The weave can assert exact source injection plus plan/manifest parity and can fix the renderer-unsafe footer source; the audit must assert the final `<a>` after build and DOM anonymization. Otherwise the plan would either parse HTML that does not exist yet or mistake source markup for shipped output. (`.claude/skills/write-satellite-content/SKILL.md` `## Outputs`, `.claude/workspaces/seo/satellite-network/runbook.md` `## Phase Reference`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`)

The existing post-weave primitive should still be wired into dispatch, but at that source boundary. The skill contract says post-weave runs before success; live `runPerSiteDispatch` only checks that the phase document contains the subroutine name, writes pages/manifests/refusals, and exits without invoking `assertNoSilentlyDroppedClientLinks`. That is the smallest root-cause fix for silent source/manifest drift. (`.claude/skills/write-satellite-content/SKILL.md` `validation/post-weave`, `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` `runPerSiteDispatch`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertNoSilentlyDroppedClientLinks`)

Claude's proposed position fallback must not enter the plan. Footer-vs-body verification was explicitly settled by the operator, so a noisy fixture should lead to repairing the semantic matcher or rendered fixture—not silently weakening the critical gate to anchor presence. The implementation should classify footer via `<footer>` ancestry and body via the rendered main-content region outside `<footer>`, with regression fixtures proving both branches before network-wide activation. (`.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` `## Steps`, `.claude/skills/write-network-link-plan/link-plan.schema.json` `pages[].client_link.position`)

Claude is right that URL comparison should use a canonical full-URL representation rather than origin-only comparison. That normalization must preserve scheme, host, path, query, and fragment semantics; it may normalize equivalent serialization such as HTML entity decoding or an implicit root slash, but it must not let a changed scheme or path pass. The shared `normalizeOrigin` helper is intentionally insufficient for this check because it discards everything after origin. (`.claude/workspaces/seo/satellite-network/lib/origin.ts`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `checkDilutorProvenance`)

With those corrections, the merged direction remains low-complexity: canonical producer shape only; page-local parsed built HTML; strict planned-position matching; evidence through existing readiness fields on pass and fail; source/manifest validation in the actual weave dispatch; and focused fixtures that preserve unrelated checks.

### Round 2 — Response to Claude's Rebuttal

Claude's concessions settle almost the entire issue: remove the fixture-only top-level `links` path, treat built HTML as deploy authority, preserve the failed check in `failPerSite`, fix the footer source form rather than the body sentinel, execute the existing post-weave guard from dispatch, and cover direct-HTML escaping if that representation is selected. I adopt the added hostile-character fixture as an explicit deliverable. (`.claude/skills/write-network-link-plan/link-plan.schema.json`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `failPerSite`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`, `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` `runPerSiteDispatch`)

The remaining schema-bump proposal should not be adopted. Claude's rebuttal answers my original structured-field recommendation, but my first rebuttal had already revised that recommendation: the public check-item contract already has two evidence carriers, `details` and `evidence_paths`, and the subroutine promises evidence in `deploy-readiness.json` without requiring a new field. A typed internal `ClientLinkEvidence` value can be serialized deterministically into `details`, while an evidence file is referenced through `evidence_paths` only if the missing list is too large. That gives fixtures a stable exact value to assert without widening the public schema. (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` `checks.items`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` `## Outputs`)

Changing `failPerSite` does not “spend” the cost of a schema migration. Carrying the failed `CheckResult` through `AuditHalt` repairs an existing data-flow loss inside `audit-core.ts`; adding an evidence property would separately change `CheckResult`, the closed JSON schema, every emitted per-site readiness version, post-audit validation, and version-sensitive fixtures or consumers. The live code has no consumer that requires a first-class evidence object for this check, so that extra public contract is not justified by the requested counts and missing list. (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `CheckResult`/`Readiness`/`runNamedCheck`/`failPerSite`/`validatePostAudit`, `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json`)

The narrow synthesis decision should therefore be: keep `_schema_version: "1.0.0"`; define a strict internal evidence type; render planned/satisfied counts and the stably ordered missing placements into the existing `details` field on both pass and fail; preserve the failed check in `checks`; and reserve `evidence_paths` for overflow evidence rather than creating it by default. This satisfies the operator's evidence requirement with less migration surface and keeps sibling checks unchanged.

On escaping, the requirement should be representation-neutral: hostile URL/text characters must render to the intended safe anchor. If the smallest footer fix emits direct HTML, escape the attribute and text explicitly; if it moves the Markdown link outside the raw-HTML block, prove the renderer performs the correct escaping. The fixture should lock the rendered result rather than prematurely force one source representation. (`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `injectClientLink`)

No further debate is needed. The two positions now differ only on whether evidence needs a new public field, and the existing strict carriers satisfy the issue without a schema-version migration.

## Addendum Log

- Scaffold created during portable seed import of `client-link-enforcement`.
- Independent planning position grounded in the active link-plan schema, audit success/failure paths, weave dispatch, render boundary, and existing refusal/replan protocol.
- Rebuttal round 1 adopted Claude's schema-compatible evidence carrier and full-URL canonicalization, rejected legacy link-plan compatibility and position fallback, and corrected the weave assertion to its Markdown-source boundary.
- Rebuttal round 2 accepted Claude's escaping fixture and rejected a readiness-schema bump in favor of typed internal evidence serialized through the existing strict check-result carriers.
