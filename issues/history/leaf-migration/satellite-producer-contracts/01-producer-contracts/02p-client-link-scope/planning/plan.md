# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/02p-client-link-scope/`

## User Intent Snapshot

- Requested change: A satellite-network link plan assigns one money-site link per page with only footer-or-body position, so footer placements realized through shared chrome render site-wide, and no gate measures intra-site repetition.
- Outcome sought: A link plan can express a page-set scope, and what is built matches what was planned in the same units.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: What the placement scope vocabulary is, and whether shared-chrome realization is recorded at plan time or detected at audit time. Both are ruled below; the trigger is discharged.

## Observed Symptom

Money-site links appear on every page of most sites in a network, footer-position links byte-identical site-wide, and every gate reports green.

## Expected Behavior

Placement carries a page-set scope so home-page-only is expressible and honored by plan and weave and build and audit, and shared-chrome realization is recorded as a site-wide placement rather than counted as one link per page.

## Scope Of The Leaf

- `.claude/skills/write-network-link-plan/link-plan.schema.json` and `SKILL.md` - the link-plan placement model. Primary edit surface.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - planned-versus-built comparison, the check registry, and the missing intra-site dimension.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` and `data/weave-manifest.schema.json` - where a placement becomes manifest state.

Sibling boundaries:
- `write-satellite-content` is shared with `page-kind-propagation` and `weaver-cross-site-convergence`, both sequential behind this leaf. This leaf owns only the link-placement realization and the manifest placement unit in that skill.

## Non-Goals

- Editing `dev-build-astro` layout chrome, which is where the site-wide footprint actually originates.
- Choosing the intra-site repetition threshold value. It is configured data in the shape of `data/jaccard-threshold.json`, not a decision.
- Changing weaver text generation, dilutor injection, or anchor allocation.

## Deliverables

1. A discriminated placement scope in the link plan, with `site-wide` and `page-set` forms and a legacy compatibility branch.
2. One logical placement recorded through weave into the manifest, with page occurrences referencing it.
3. Like-units planned-versus-built comparison that fails on divergence, at both the placement and the occurrence level.
4. An intra-site outbound-link repetition audit check that runs before the deploy gate and can actually fail.
5. Fixture coverage for home-page-only, site-wide footer, legacy normalization, and the new failure modes.

## Inputs Reviewed

Slot A position (`a-C1`..`a-C6`) and its round-1 addendum; slot B position (`b-C1`..`b-C5`) and its round-1 addendum; `planning/alignment.yaml` rows A1-A9. Live surfaces are listed under `## Grounding Anchors`.

## Findings

1. The reported symptom does not originate in the weaver. `content-weaver-contract.ts:injectClientLink` appends a per-page footer; the site-wide footprint enters at the Astro layout layer, which no plan or manifest observes. Detection therefore has to reach `dist`, and representation has to reach the plan. Neither substitutes for the other.
2. The existing audit is surplus-blind by construction: `audit-core.ts:evaluateClientLink` tests `matchingAnchors.length === 0` and one position match, so ten rendered instances read the same as one. This is the green-on-broken mechanism.
3. `audit-core.ts:runNamedCheck` falls through to `genericCheckResult`, which returns `pass` for any id it carries no dispatch arm for. Registry membership alone buys nothing.
4. `checkLinkPayload` throws `CheckResultHalt` on any missing link and `runPerSiteStrict` maps the check ids in declaration order, so any check placed after it is unreachable whenever the payload check fails.
5. The weave manifest already fails its own contract: the writer emits four root fields and the schema requires seventeen under `additionalProperties: false`. Any placement migration lands on that baseline.

## Decisions

No decision-table row was agreed by the alignment matcher; every decision below the merge is a judge ruling.

- **D1 - Placement scope is a top-level discriminated unit in the link plan.** Each placement carries a stable `placement_id`, the existing link fields, and `scope: {type: "site-wide"} | {type: "page-set", slugs: [...]}`. The root schema is a union of the scoped form and the legacy page form; mixed forms are rejected. Rationale: a `page-set` carrying explicit slugs has no owner page, so it cannot live on a per-page record, and the creation interview locked this vocabulary. Losing option: `a-F1`'s optional `scope: page | site` key on `client_link` (`a-C1`), which cannot express a page set at all. Evidence: `b-C1`, `a-C1`, slot A round-1 A1.
- **D2 - Legacy plans normalize, never infer.** Every legacy page row becomes a singleton `page-set` placement with deterministic id `legacy:<slug>`. Byte-identical footers across rows are never coalesced into `site-wide`. Rationale: the current schema requires exactly one `client_link` per page, so one placement per row is a lossless read, and coalescing would assert a build fact from plan data. Evidence: `b-C1`, slot A round-1 A6.
- **D3 - `anchor_summary` counts rendered occurrences, not placements.** Cross-row ruling neither position made: the root `anchor_summary` is required and counted by `anchor_type`, and once one placement covers many pages its totals stop being derivable from `pages`. Counting occurrences keeps legacy and scoped plans comparable in one unit. Evidence: `link-plan.schema.json:$defs.anchorSummary`, slot A round-1 A1.
- **D4 - The audit reader migrates with the schema, in the same change.** `audit-core.ts:plannedClientLink` reads `page.client_link.url` and `.position` non-optionally over `plan.pages`; a scoped plan omitting the page-level link throws inside the existing check before any new check runs. The audit normalizes both union branches to placements before comparing. Evidence: slot A round-1 A1.
- **D5 - Shared-chrome accounting is recorded at plan time and verified at audit time.** The plan and manifest carry one logical placement plus its page occurrences; the `dist` audit verifies rendered scope rather than deriving the plan unit from the build. Rationale: plan-only misses a layout-injected footer no plan can see; audit-only leaves the site-wide unit unrepresentable, which is deliverable 1. Losing option: either half alone (`a-F3` as originally written, `b-F3` as originally written). Evidence: `a-C4`, `b-C3`, both round-1 addenda, and the interview lock on plan-time recording.
- **D6 - Manifest conformance is a precondition of the manifest migration.** `per-site-dispatch.ts:runPerSiteDispatch` writes `weave-manifest.json` with four root fields while `weave-manifest.schema.json` declares seventeen required under `additionalProperties: false`. The already-derivable required fields are emitted before placements are added; nothing not derivable from existing dispatch inputs is invented here, and any residue is deferred with its owning issue named. Rationale: adding a top-level `placements` key to a document that already fails its own contract cannot be validated. Losing option: layering the migration onto the broken baseline. Evidence: slot A round-1 A2.
- **D7 - The repetition check is an ordinary per-site check, registered completely, and ordered before `check-link-payload`.** One id in `perSiteCheckIds()`, one dispatch arm in `runNamedCheck`, one thin wrapper script, one `subroutines/validation/` doc, one `SKILL.md` row. Rationale: `runNamedCheck` returns `pass` for any id with no arm, so membership alone reports green forever; and `checkLinkPayload` throws `CheckResultHalt`, so a check placed after it never runs when the payload check fails. Losing option: slot B's round-1 amendment placing it immediately after `check-link-payload`, which realizes slot B's own stated ordering risk. Evidence: `a-C5`, `a-C6`, `b-C4`, slot A round-1 A3.
- **D8 - Planned-versus-built compares in both units.** One planned placement against one manifest placement, and rendered occurrences per page against the scope-implied count. Rationale: placement comparison alone misses surplus instances on a page; occurrence counting alone misses a lost or duplicated placement unit. Losing option: either alone (`a-F4` as written, `b-C4` as written). Evidence: `a-C3`, `b-C3`, `b-C4`, slot B round-1 A5.
- **D9 - Home-page-only is `page-set` with `slugs: ["home"]`.** `a-F2`'s per-page-optional `client_link` is not the expression mechanism; the scoped union branch omits the page-level link on its own side without editing the legacy branch's `pages.items.required`. Evidence: slot B round-1 A4, slot A round-1 A1, and the interview lock.
- **D10 - Rollout proof extends the existing fixture suites.** `test-audit-satellite-network/test/run-fixtures.ts` gains `ClientLinkScenario` members; the weaver side gains a case over `assertClientLinkSourceParity`. No new test harness and no new runner. Evidence: `b-C5`, slot A round-1 A7.
- **D11 - The excluded frame holds.** The layout origin of the site-wide footprint is named in the audit's evidence and not edited; the repetition threshold stays configured data; network selection and policy, link removal or remediation, and anchor allocation stay out. Evidence: slot A `## Outside Frame`, slot B X1-X3, both adopted at rows A8 and A9.

## Dependencies

None. This leaf is first in the series' `write-satellite-content` chain; `page-kind-propagation` and `weaver-cross-site-convergence` are sequential behind it.

## Open Questions

None blocking. D6 is the one ruling a reviewer should push on: it pulls a pre-existing manifest conformance defect into this leaf because the migration cannot be validated without it, and the `smallest_safe_change_bias` default argues the other way.

## Workstreams

### W1 - Placement scope in the link plan

- [ ] Ground first: `.claude/skills/write-network-link-plan/link-plan.schema.json` root `required`/`properties`, `pages.items.required`, `$defs.anchorSummary`; `.claude/skills/write-network-link-plan/SKILL.md` output contract; `subroutines/prep/select-eligible-pages.md`. Basis: D1.
- [ ] Add the root union: scoped form carrying top-level placements, legacy form unchanged. Reject mixed forms. Basis: D1. Verify: `bun .claude/skills/write-network-link-plan/test/fixture.ts` accepts a scoped fixture and a legacy fixture and rejects a mixed one.
- [ ] Define each placement: `placement_id`, existing link fields, discriminated `scope`. Basis: D1. Verify: same command rejects an unknown discriminator, an empty `page-set`, duplicate slugs, unknown slugs, and duplicate placement ids.
- [ ] Express home-page-only as `page-set` with `slugs: ["home"]`; add no `home-only` token. Basis: D9. Verify: a home-only fixture produces exactly one placement with one slug.
- [ ] Bump `schema_version` and record the new value in `SKILL.md`. Basis: D1. Verify: the fixture suite refuses the old constant.
- [ ] Define `anchor_summary` as a count of rendered occurrences and state the derivation in `SKILL.md`. Basis: D3. Verify: a site-wide footer fixture over N pages reports N in its anchor bucket, matching the legacy plan it replaces.

### W2 - Legacy normalization

- [ ] Normalize each legacy page row to a singleton `page-set` placement with id `legacy:<slug>`. Basis: D2. Verify: a scope-less fixture round-trips to one placement per page with no `site-wide` placement produced.
- [ ] Assert no equality-based coalescing path exists. Basis: D2. Verify: a legacy fixture whose rows carry identical URL, anchor, and position still produces one placement per row.

### W3 - Manifest conformance, then the placement unit

- [ ] Ground first: `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`, `data/weave-manifest.schema.json` root `required` and `$defs.page`/`$defs.link`, `scripts/content-weaver-contract.ts:assertClientLinkSourceParity`. Basis: D5, D6.
- [ ] Emit every root field the manifest schema requires and that existing dispatch inputs already carry. Name any field that is not derivable and defer it with its owning issue. Basis: D6. Verify: the emitted `weave-manifest.json` validates against `weave-manifest.schema.json` with no placement changes applied yet.
- [ ] Add top-level manifest placements and `placement_id` on each page link occurrence; bump `_schema_version`. Basis: D5. Verify: a site-wide footer produces one manifest placement and one occurrence per rendered page.
- [ ] Resolve scope before the per-page dispatch loop; expand scope only to select render targets, never to create extra placement records. Basis: D5. Verify: a `page-set` fixture renders exactly its listed slugs and records exactly one placement.
- [ ] Leave `injectClientLink` behavior unchanged and extend `assertClientLinkSourceParity` to compare one planned placement with one built placement plus expected occurrences. Basis: D5, D8. Verify: existing weaver contract tests still assert per-page footer emission.

### W4 - Audit: reader migration, like-units comparison, repetition check

- [ ] Ground first: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `plannedClientLink`, `evaluateClientLink`, `checkLinkPayload`, `runNamedCheck`, `runPerSiteStrict`, `perSiteCheckIds`; `data/audit-report.schema.json` `checks.items`. Basis: D4, D7, D8.
- [ ] Normalize both plan union branches to placements inside the audit before comparison, replacing the direct `page.client_link` reads. Basis: D4. Verify: `bun run test:audit-satellite-network` passes a scoped-plan fixture that today throws.
- [ ] Compare planned placements against manifest placements one-to-one, and rendered occurrences per page against the scope-implied count. Add the surplus and out-of-scope reasons to `MissingClientLink`. Basis: D8. Verify: a fixture whose `dist` carries a footer link on a body-planned page fails `check-link-payload`, where it passes today.
- [ ] Add the intra-site repetition check: one id in `perSiteCheckIds()` placed before `check-link-payload`, one arm in `runNamedCheck`, one `scripts/check-<id>.ts` wrapper matching `check-link-payload.ts`, one `subroutines/validation/<id>.md`, one `SKILL.md` row. Basis: D7. Verify: the per-site run halts with the new code on an over-threshold fixture and writes no deploy artifact.
- [ ] Read the repetition threshold from configured audit data rather than a literal. Basis: D11. Verify: changing the configured value changes the fixture verdict.
- [ ] Record the new halt code in the `run-per-site.ts` header comment beside the existing list. Basis: D7. Verify: the documented halt-code set matches the codes the per-site run can emit.

### W5 - Fixtures and regression

- [ ] Extend `ClientLinkScenario` with site-wide success, home-only success, duplicate-on-page failure, out-of-scope failure, duplicate built-unit failure, missing shared placement, and legacy normalization success. Basis: D10. Verify: `bun run test:audit-satellite-network`.
- [ ] Add a fixture proving the new check id fails rather than passing through `genericCheckResult`. Basis: D7. Verify: removing the dispatch arm makes that fixture fail to fail.
- [ ] Add the weaver-side parity case. Basis: D10. Verify: `bun run test:audit-satellite-network` plus the content-weaver contract tests plus `bun run hooks:verify`.

### Regression and preservation

- [ ] No links removed from affected sites.
- [ ] No network's linking policy decided here.
- [ ] The anchor-type allocation algorithm is unchanged.
- [ ] `injectClientLink` per-page footer behavior is unchanged.
- [ ] Existing legacy link plans stay valid and produce identical rendered output.
- [ ] Stays distinct from the client-link-enforcement and artifact-provenance seeds.

## Acceptance Criteria

A plan expresses a discriminated placement scope including `page-set` with explicit slugs; legacy scope-less plans normalize to singleton `page-set` placements with no inference; one logical placement flows through weave into the manifest with page occurrences referencing it; planned-versus-built compares placements one-to-one and occurrences per page and fails on divergence; and an intra-site outbound-link repetition check runs before `check-link-payload` in the per-site pass, can actually fail, and blocks publication without publishing.

## Done Means

All five workstream verifies pass, the fixture suite covers every failure mode named in W5, the emitted weave manifest validates against its own schema, and no existing legacy plan changes its rendered output.

## Constraints And Exclusions

Excludes removing links from the affected sites, deciding any network's linking policy, changing the anchor-type allocation algorithm, editing `dev-build-astro` layout chrome, and choosing the repetition threshold value, and stays distinct from the client-link-enforcement and artifact-provenance seeds.

## Grounding Anchors

- `.claude/skills/write-network-link-plan/link-plan.schema.json` - the placement model, its per-page `required` array, and `$defs.anchorSummary`.
- `.claude/skills/write-network-link-plan/SKILL.md` - the output contract that carries no page-set scope.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` - where a planned link becomes manifest state.
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` - the manifest contract the writer must satisfy.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` - per-page footer emission and client-link source parity.
- `.claude/skills/write-satellite-content/SKILL.md` - where footer-position placements are realized.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - the planned-versus-built comparison, the check registry, and the per-site halt path.
- `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts` - the thin wrapper pattern a new check follows.
- `.claude/skills/test-audit-satellite-network/data/audit-report.schema.json` - the report row shape a new named check fits without schema change.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - the fixture suite this leaf extends.
- `package.json` - the framework test scripts that run those suites.
- `.claude/docs/reference-index.md` - index rows for the three affected skills, spot-checked against `audit-core.ts`.

## Doc/Code Tensions

- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch` writes `weave-manifest.json` with four root fields while `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` declares seventeen required under `additionalProperties: false`. The emitted manifest does not validate against its own contract. D6 rules the repair a precondition of this leaf's migration.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck` falls through to `genericCheckResult`, which reports `pass` for any check id it carries no dispatch arm for. Two ids in `perSiteCheckIds()` rely on that path deliberately; a third would report green silently. D7 makes the arm a named deliverable.
- This brief's `## Expected Behavior` assumes shared-chrome footer realization happens in the weave step. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:injectClientLink` emits a per-page footer instead; the site-wide footprint originates at `dev-build-astro` `layout_components`, which this leaf does not own. D5 and D11 keep the response inside scope.
- `issues/.scripts/lifecycle/decision-table-codec.ts:tableCells` splits table rows on `|` without honoring markdown escapes, so an escaped pipe inside a cell makes a consultant file unparseable. Found while running this phase; outside this leaf's scope and not repaired here.

## Addendum Log

- 2026-08-24: fork A1 (`a-F1` vs `b-F1`), placement scope representation. A argued an optional `scope: page | site` key on `client_link` (`a-C1`); B argued top-level placement units with discriminated scope (`b-C1`). Consequence: only the top-level unit can express a page set, since a slug list has no owner page. Disposition: merged into D1 on B's representation, with A's legacy-compatibility requirement kept as the union's legacy branch and A's `anchor_summary` and audit-reader consequences ruled as D3 and D4.
- 2026-08-24: fork A2 (`a-F3` vs `b-F3`), where shared-chrome realization is accounted. A argued audit-time detection against `dist` (`a-C4`); B argued one placement plus page occurrences recorded at plan and weave time (`b-C3`). Consequence: plan-only accounting cannot see a layout-injected footer, and audit-only accounting leaves the site-wide unit unrepresentable. Disposition: merged into D5 taking both halves, with A's manifest-conformance finding ruled as D6.
- 2026-08-24: fork A3 (`a-F5` vs `b-F4`), the form of the intra-site repetition check. A argued a new id in `perSiteCheckIds` with the standard wrapper (`a-C5`, `a-C6`); B argued a blocking ordered named check (`b-C4`). Consequence: the two choices are one change, but B's round-1 placement immediately after `check-link-payload` is unreachable whenever that check throws. Disposition: merged into D7 on the shared registration pattern, ordered before `check-link-payload`, with the dispatch arm named as a deliverable.
- 2026-08-24: unmatched rows disposed. A4 (`a-F2`, per-page-optional `client_link`) contested by B and ruled as D9 on B's `page-set ["home"]`. A5 (`a-F4`, occurrence counting) contested by B and merged additively into D8. A6 (`b-F2`) and A7 (`b-F5`) adopted by A into D2 and D10. A8 and A9 adopted mutually into D11.
- 2026-08-24: planning synthesis by slot A. Round-2 classification returned `not-required`: both round-1 addenda converged on every conflict row and the residual items were an ordering defect and a schema-authoring detail, neither of which changes behavior or policy in dispute. Tiebreaks applied in order: the interview-locked discriminated scope and plan-time unit recording decided D1, D5, and D9; the grill defaults carried from materialization (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes) constrain D6 to derivable fields only; `issues/precedents.md` is absent, so the precedent-book step took its fail-closed default of no citation and no new entry. D3, D4, and D6 are cross-row rulings neither position made. Earlier log entries evicted to `planning/history.md`.
