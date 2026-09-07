# Position

### C1 — Normalize at the producer contract boundary

- **Recommendation:** Add one typed normalizer under `write-network-link-plan` and use it at both weaver and audit ingestion. It must accept legacy `0.1.0` page rows or the new scoped form, reject mixed forms, and produce canonical pages plus placements.
- **Evidence:** The current schema requires `pages[].client_link`, while both consumers independently model that page shape at `.claude/skills/write-network-link-plan/link-plan.schema.json:properties.pages`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:LinkPlanPage`, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:LinkPlan`.
- **Smallest safe change:** Add `.claude/skills/write-network-link-plan/scripts/link-plan-contract.ts` with the discriminated types and pure normalization. Legacy rows become `legacy:<slug>` singleton page-set placements. Reject duplicate placement IDs, unknown scope slugs, mixed forms, and multiple client placements targeting one page because the current contract permits at most one.
- **Verify:** `bun .claude/skills/write-network-link-plan/test/fixture.ts` accepts legacy `0.1.0` and the new scoped version, rejects mixed and invalid scoped inputs, and never infers site-wide from equal legacy rows.

### C2 — Expand scope into occurrences before dispatch

- **Recommendation:** Extend `PerSiteDispatchHandoff` with a scoped placements branch while retaining its legacy page-link branch, then normalize once before the page loop.
- **Evidence:** `PerSiteDispatchHandoff.pages` currently requires `LinkPlanPage[]`, and `runPerSiteDispatch` injects exactly one `page.client_link` on every loop iteration at `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:PerSiteDispatchHandoff` and `runPerSiteDispatch`.
- **Smallest safe change:** Resolve each placement to an optional per-page occurrence map before generation. Call the unchanged injection behavior only for targeted pages. Record one top-level placement and attach its `placement_id` to every emitted page occurrence. Site-wide targets all plan pages, while home-only targets only `home`.
- **Verify:** Existing content-weaver fixtures show one site-wide placement with one occurrence per page and one home-only placement with only the home occurrence, without duplicated placement records.

### C3 — Preserve placement and occurrence units end to end

- **Recommendation:** Define `anchor_summary` as scope-expanded planned occurrences, and compare both logical placements and page occurrences in the audit.
- **Evidence:** `anchor_summary` currently stores integer anchor-type counts without defining scope at `.claude/skills/write-network-link-plan/link-plan.schema.json:$defs.anchorSummary`. The manifest has only page links, and the audit reduces each planned page to one URL and position at `.claude/skills/write-satellite-content/data/weave-manifest.schema.json:$defs.link` and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:plannedClientLink`.
- **Smallest safe change:** Count site-wide placements once per plan page and page-set placements once per listed slug. Add manifest placements plus `placement_id` on client occurrences. Audit normalized plan placements against manifest placements, then audit the scope-implied occurrence map against `dist`.
- **Verify:** Fixtures fail on a missing logical placement, duplicate manifest placement, missing occurrence, duplicate occurrence, wrong position, and out-of-scope occurrence.

### C4 — Bound the manifest conformance repair

- **Recommendation:** Challenge the full conformance precondition. This leaf should authorize and emit the new placement fields but must not claim that all existing manifest requirements are now populated or schema-valid.
- **Evidence:** The writer emits four root fields at `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`, while `.claude/skills/write-satellite-content/data/weave-manifest.schema.json:required` requires seventeen. The dispatch handoff carries no input hashes or drift acceptances, and its page state carries no banned-word reroll counts.
- **Smallest safe change:** Update schema and writer only for placements, occurrence IDs, and their version change. Remove whole-manifest conformance from this leaf’s acceptance. Do not fabricate hashes, empty provenance, or reroll values. Do not defer residue under an unnamed issue.
- **Verify:** The implementation plan contains no whole-manifest validation claim, and the diff adds no placeholder values for currently non-derivable required fields.

### C5 — Make repetition an exact scope check and run it first

- **Recommendation:** Register `check-client-link-repetition` before `check-link-payload` and make it reject surplus or out-of-scope rendered occurrences against the normalized placement scopes. Use no numeric threshold.
- **Evidence:** `runPerSiteStrict` evaluates `perSiteCheckIds()` in declaration order, `checkLinkPayload` throws `CheckResultHalt`, and unhandled IDs pass through `genericCheckResult` at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runPerSiteStrict`, `checkLinkPayload`, `runNamedCheck`, and `perSiteCheckIds`. The existing `url_slug_jaccard_threshold` is used for network pair comparison, not intra-site client-link repetition, at `audit-core.ts:pairwiseComparisons` and `.claude/skills/test-audit-satellite-network/data/jaccard-threshold.json:canonical_config_field`.
- **Smallest safe change:** Add the ID, explicit dispatch arm, thin wrapper, validation document, SKILL row, and halt documentation. The check passes intended site-wide repetition and fails any occurrence beyond the exact planned page map.
- **Verify:** A surplus fixture halts on the new check, a missing-only fixture proceeds to `CLIENT_LINK_PAYLOAD_MISSING`, and a passing run lists the repetition check immediately before `check-link-payload`.

### C6 — Extend existing fixtures only

- **Recommendation:** Add scoped, legacy, manifest, and audit cases to the current fixture runners.
- **Evidence:** Schema examples are exercised by `.claude/skills/write-network-link-plan/test/fixture.ts`; weaver dispatch is exercised by `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts:runPerSiteDispatch`; audit link scenarios and check-count assertions live at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:ClientLinkScenario` and `clientLinkPassCase`.
- **Smallest safe change:** Extend those suites, update the successful per-site check count from 11 to 12, and preserve existing first-failure assertions.
- **Verify:** Run the three fixture commands followed by `bun run framework:verify`.

# Recommended Direction

Implement one canonical placement normalizer, preserve placements separately from resolved page occurrences, and audit exact rendered scope. Keep the manifest placement migration in this leaf, but remove the unsupported full-conformance precondition.

# Simpler Alternative

Expanding scoped placements back into page-local links before weave would require fewer type changes, but it recreates fake logical placements and prevents one-to-one plan-to-manifest comparison. Reject it.

# Checklist

- [ ] **A1:** Add the legacy/scoped union and canonical normalizer. Basis: C1.
- [ ] **A2:** Normalize dispatch before its loop and record placement-linked occurrences. Basis: C2.
- [ ] **A3:** Count scope-expanded occurrences and compare both units. Basis: C3.
- [ ] **A4:** Remove full manifest conformance from leaf acceptance without inventing residue. Basis: C4.
- [ ] **A5:** Fully register the exact-scope repetition check before payload. Basis: C5.
- [ ] **A6:** Extend the three existing fixture surfaces and run framework verification. Basis: C6.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where normalization lives | One producer-owned normalizer used by both consumers | Legacy conversion and scoped invariants need one definition | If consumers normalize independently, plan and weave can disagree on placement identity | C1 |
| F2 | How site-wide placement reaches pages | Expand to occurrence targets before dispatch while retaining one placement | The injector is page-oriented but the logical unit is not | If expanded into page-shaped plans, site-wide becomes duplicated logical state | C2, C3 |
| F3 | Whether this leaf repairs the full manifest contract | No, limit changes to placement migration | Required provenance is absent from the current dispatch contract | If full repair remains, implementation must invent values or widen generation behavior | C4 |
| F4 | What the repetition check measures | Exact surplus and out-of-scope occurrences | Scope already defines the permitted count and pages | If the network Jaccard field is reused, an unrelated cross-site threshold changes client-link policy | C5 |
| F5 | Where the new check runs | Immediately before check-link-payload | Strict execution halts on the first throwing check | If ordered after payload, repetition evidence is unreachable on payload failures | C5 |
| F6 | How rollout is tested | Extend existing schema, weaver, and audit fixtures | Each affected boundary already has an executable suite | If a new harness is added, existing runner assertions can remain stale | C6 |

## Outside Frame

- **X1:** Do not edit `dev-build-astro` layout chrome.
- **X2:** Do not add or repurpose a repetition threshold.
- **X3:** Do not change text generation, dilutor injection, or anchor allocation.
- **X4:** Do not fabricate manifest provenance or name an unprovided owning issue.
- **X5:** Do not create a new fixture harness.

## Rebuttal Addendum

### Rebuttal Round 1

- **Contest — a-F1, b-C1.** `.claude/skills/write-network-link-plan/scripts/` lacks planner code, but `link-plan-contract.ts` would only normalize explicit contract forms for `per-site-dispatch.ts` and `audit-core.ts`; it would make no placement decisions. Retained disagreement: add the pure shared normalizer, not a planner.
- **Adopt — a-F2, b-C1 and b-C6.** `fixture.ts` validates only its hardcoded example list through Ajv. Amendment: add and register a scoped reference example so the new schema branch has an executable gate.
- **Contest — a-F3, b-C1 and b-C6.** `audit-core.ts` directly dereferences page-local `plannedClientLink`, while the scoped schema changes that representation. Retained disagreement: land schema, normalizer, consumers, and legacy/scoped fixtures atomically rather than creating an intermediate reader-only contract.
- **Contest — a-F4, b-C3 and b-C4.** `per-site-dispatch.ts` can preserve its four current root fields and derive placements plus occurrence `placement_id`; `weave-manifest.schema.json` requires seventeen roots whose remaining provenance is unavailable. Retained disagreement: remove full-manifest conformance from this leaf instead of claiming partial repair or creating deferred residue.
- **Contest — a-F5, b-C5.** `runPerSiteStrict` ordering, `runNamedCheck`, and `CheckResultHalt` support the proposed check shape, but `data/intra-site-link-repetition-threshold.json` conflicts with exact scope equality. The documented Jaccard threshold concerns network URL-slug comparison, not placement scope. Retained disagreement: add no threshold file.
- **Adopt — a-F6, b-C6.** `package.json` exposes `test:audit-satellite-network` but not the existing link-plan and weaver fixture runners. Amendment: add `test:network-link-plan` and `test:satellite-content-weaver` scripts, then use those existing surfaces alongside `bun run framework:verify`.

### Rebuttal Round 2

- **Contest — `implementation-manifest-scope`, a-F4/a-C4.** The live dispatch contract carries `_weaver_skill_version` and `_weave_run_id` only inside `frontmatter_by_slug`, while `runPerSiteDispatch` emits neither as root metadata and does not measure `total_wall_clock_seconds` (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:PerSiteDispatchHandoff`, `:runPerSiteDispatch`). The manifest schema also requires hashes, model metadata, and `drift_acceptances` that are absent from the handoff (`.claude/skills/write-satellite-content/data/weave-manifest.schema.json:required`). Calling four values derivable does not make a partial manifest repair conformant.
- **Retain — b-F3/b-C4.** Limit this leaf to placement migration and scoped consumer behavior. Add placement fields and occurrence identity without claiming whole-manifest conformance or inventing missing provenance. The existing post-weave contract requires schema validation (`.claude/skills/write-satellite-content/subroutines/validation/post-weave.md:Procedure`), so a partial root-field patch expands the leaf without satisfying its own acceptance surface.
- **Result:** The narrow scope remains B's implementation direction. Verify that the implementation plan and diff make no whole-manifest validation claim and add no placeholder values for unavailable provenance.

## Addendum Log

Initial implementation position entered for slot B.
- 2026-08-24: implementation rebuttal round 1 answered all six unscoped peer forks.
