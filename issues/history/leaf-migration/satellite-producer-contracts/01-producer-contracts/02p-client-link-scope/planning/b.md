# Position

Interview scan: reviewed scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture. Material fuzz existed only in scope and decision triggers; both were asked in batch 1 and are now locked. The other three surfaces had no material fuzz.

- asked — Scope: use `site-wide` or `page-set` with explicit slugs; legacy scope-less plans require deterministic compatibility.
- asked — Decision triggers: shared chrome is one plan-time placement unit, not an audit-time inference.

### C1 — Make placement scope a first-class plan unit

Recommendation: Add top-level `client_link_placements`. Each placement has a stable `placement_id`, existing link fields, and `scope: { type: "site-wide" } | { type: "page-set", slugs: [...] }`. New scoped plans omit page-level `client_link`; reject mixed representations.

Evidence: The current schema requires one `client_link` on every page, prohibits undeclared fields, and has neither scope nor placement identity (`.claude/skills/write-network-link-plan/link-plan.schema.json:pages.items.client_link`, `.claude/skills/write-network-link-plan/link-plan.schema.json:additionalProperties`). The planner writes one record per page and has no shared-chrome unit (`.claude/skills/write-network-link-plan/process.md:Downstream Contracts`).

Smallest safe change: Add a root schema union for either scoped placements or the legacy page representation. Normalize legacy rows into singleton `page-set` placements using the row slug and deterministic ID `legacy:<slug>`; never infer `site-wide` by comparing rows.

Verify: Accept scoped and legacy fixtures, reject mixed forms, empty or duplicate `page-set` slugs, unknown slugs, duplicate placement IDs, and scope objects containing fields from the other discriminator branch.

### C2 — Emit shared chrome once at plan time

Recommendation: The planner must use the requested scope directly. A site-wide footer becomes one placement record; a home-only request becomes `page-set` with `["home"]`. Never expand a site-wide request into page rows.

Evidence: The planner currently emits exactly one page-level link with a footer-or-body position and derives body assignments from page count and exclusions (`.claude/skills/write-network-link-plan/SKILL.md:Output Contract`, `.claude/skills/write-network-link-plan/SKILL.md:Subroutines`). Production rejects direct-mode artifacts, so scoped output must remain inside the existing production contract rather than bypass it (`.claude/skills/write-network-link-plan/process.md:Downstream Contracts`).

Smallest safe change: Preserve URL, anchor, position, exclusion, and body-assignment decisions; change only how the resulting placement is represented. Use requested scope, not equality-based coalescing.

Verify: Snapshot plans for site-wide footer, home-only footer, multi-slug body, exclusion-driven body assignment, and production-mode validation.

### C3 — Preserve one built placement while recording rendered occurrences

Recommendation: Normalize both plan forms before weaving. Resolve a site-wide footer before the per-page dispatch loop and record one manifest placement. Keep page manifest links as rendered occurrences that reference the placement ID.

Evidence: Footer links currently enter the template footer, while body links require `[[BODY_LINK_HOST]]` and refusal when absent (`.claude/skills/write-satellite-content/subroutines/finalize/link-plan-injection.md:Procedure`). Dispatch currently loops through pages, injects each page link, and records page-oriented manifest entries (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`, `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:manifestPages`). The manifest has only page-level links and no scope or site-wide unit (`.claude/skills/write-satellite-content/data/weave-manifest.schema.json:properties.pages`, `.claude/skills/write-satellite-content/data/weave-manifest.schema.json:$defs.page.properties.links`).

Smallest safe change: Add top-level manifest placements plus `placement_id` on page occurrences. Expand scope only to select render targets; do not create additional placement records. Retain canonical refusals and extend source parity to compare each planned placement with one built placement and its expected occurrences (`.claude/skills/write-satellite-content/SKILL.md:Contracts`, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:assertClientLinkSourceParity`).

Verify: Assert one manifest placement for a site-wide footer, one occurrence per rendered page, exact page-set occurrences, body-host refusal behavior, and no silent drops.

### C4 — Add a blocking scoped repetition check

Recommendation: Add a named check immediately after client-link payload validation. For each placement, require exactly one matching anchor on every in-scope page, none outside scope, and exactly one corresponding built placement. Sort findings by placement ID and slug.

Evidence: The current audit reduces each planned row to slug, URL, and position, maps `home` to `dist/index.html`, and reports only planned, present, and missing results (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:PlannedClientLink`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:evaluateClientLink`). The per-site batch is ordered and stops on first failure (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:perSiteCheckIds`). Named check rows already fit the report schema without a new top-level artifact (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json:checks.items`).

Smallest safe change: Reuse current HTML anchor discovery and position classification. Add scope expansion, manifest-unit comparison, duplicate counts, and out-of-scope detection. Fail on missing, duplicate, leaked, position-mismatched, or multiply realized placements.

Verify: Confirm the check blocks the batch before deploy and emits deterministic planned, present, missing, duplicate, and out-of-scope details with evidence paths.

### C5 — Extend existing contract fixtures

Recommendation: Cover scoped planning, weaving, manifest parity, repetition failures, and legacy normalization in the existing fixture suites.

Evidence: Current audit fixtures cover missing URL, page, position, and raw-markdown cases against page-level planned/present/missing details (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:ClientLinkScenario`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:clientLinkFailureCase`). The existing audit test command runs that suite (`package.json:test:audit-satellite-network`).

Smallest safe change: Add cases for site-wide footer success, home-only success, duplicate-on-page failure, out-of-scope failure, duplicate built-unit failure, missing shared placement, and scope-less legacy success.

Verify: Run the existing audit fixture command plus content-weaver contract tests and project hook verification.

# Recommended Direction

Adopt top-level scoped placement units, normalize legacy page links into singleton page sets, and carry placement identity through build and audit. Treat rendered page anchors as occurrences, not additional placements.

# Simpler Alternative

Adding `scope` to every `pages[].client_link` would minimize schema movement, but it would encode one site-wide placement repeatedly because the current contract is page-shaped (`.claude/skills/write-network-link-plan/link-plan.schema.json:pages.items.client_link`). Do not use this alternative.

# Checklist

- [ ] A1 Read the plan schema and parser boundaries; add the scoped-or-legacy root union and singleton legacy normalization. Smallest-safe-change note: no inferred coalescing. Basis: C1
- [ ] A2 Read planner output, mode, and assignment paths; emit one requested-scope unit without changing anchor allocation. Smallest-safe-change note: representation only. Basis: C2
- [ ] A3 Read footer injection, dispatch, manifest, refusal, and parity paths; add one built placement plus referenced page occurrences. Smallest-safe-change note: keep existing injection primitives. Basis: C3
- [ ] A4 Read `plannedClientLink`, `evaluateClientLink`, `checkLinkPayload`, and `perSiteCheckIds`; add one ordered blocking repetition check. Smallest-safe-change note: reuse current anchor inspection. Basis: C4
- [ ] A5 Read existing planner, weaver, and audit fixtures; add scoped and legacy boundary cases. Smallest-safe-change note: extend current harnesses only. Basis: C5

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Scoped representation | Top-level placement units | A required page-level link cannot represent one site-wide unit without repetition (`.claude/skills/write-network-link-plan/link-plan.schema.json:pages.items.client_link`). | Requires coordinated schema consumers. | C1, C2 |
| F2 | Legacy default | Singleton `page-set` per legacy row | It preserves observed page intent without guessing shared scope. | Legacy duplicates remain distinct by design. | C1 |
| F3 | Build accounting | One placement plus page occurrences | Current dispatch and manifest are page-oriented (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:manifestPages`). | Manifest migration must remain atomic with weaving. | C3 |
| F4 | Repetition enforcement | Blocking ordered audit check | Existing report rows support another named check (`.claude/skills/test-audit-satellite-network/data/audit-report.schema.json:checks.items`). | Bad ordering could hide diagnostics behind earlier failures. | C4 |
| F5 | Rollout proof | Extend existing fixtures | Existing fixtures already define audit detail expectations (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:clientLinkPassCase`). | Missing cross-stage fixtures could permit schema drift. | C5 |

## Outside Frame

- X1 Network selection and policy.
- X2 Link removal or automatic remediation.
- X3 Anchor allocation and cross-link behavior.

## Rebuttal Addendum

### Rebuttal Round 1

- `a-F1` — Retain disagreement (`a-C1`; `b-C1`, `b-C2`): `link-plan.schema.json:pages.items.client_link` and `SKILL.md:Output Contract` make links page-local, so `page | site` cannot express explicit page sets without an arbitrary owner page. Amend `b-C1` only to preserve legacy page-shaped plans through a scoped-or-legacy union and reject mixed forms.
- `a-F3` — Retain disagreement (`a-C4`; `b-C2`, `b-C3`): `per-site-dispatch.ts:runPerSiteDispatch`, `content-weaver-contract.ts:injectClientLink`, and `weave-manifest.schema.json:$defs.page.properties.links` prove current realization and accounting are page-local. Amend `b-C3` to record one logical manifest placement plus page occurrences, with `dist` audit verifying rendered scope rather than deriving the plan unit there.
- `a-F5` — Adopt (`a-C5`, `a-C6`; `b-C4`): `audit-core.ts:perSiteCheckIds`, `runNamedCheck`, and `runPerSiteStrict` define ordered blocking execution. Amend `b-C4` to use the ordinary per-site registration pattern immediately after `check-link-payload`, with no separate predeploy hook.

Alignment responses:

- A4: response: contest — `a-F2` omits the locked explicit `page-set` scope; `page-set` with `["home"]` expresses home-only directly.
- A5: response: contest — `a-F4` detects surplus occurrences but does not compare one planned site-wide placement with one manifest placement in like units.
- A8: response: adopt — `injectClientLink` proves page-local weaving, `dev-build-astro/SKILL.md:shared_inputs` identifies layout as the shared-input origin without authorizing layout edits, and the repetition threshold remains configured audit data; neither fact replaces plan-time placement accounting.

## Addendum Log

- 2026-08-24: planning rebuttal round 1 retained the explicit page-set placement model, adopted the ordered per-site check shape, and classified the peer's unmatched rows.
