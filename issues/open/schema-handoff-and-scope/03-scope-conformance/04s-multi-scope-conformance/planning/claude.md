# Position

This leaf adds a **rendered-output conformance gate** to `dev-build-astro` proving the scope-agnostic renderer landed by `03s-graph-id-renderer` actually emits each scope's specified `@graph`/`@id` entity set. The renderer is read-only here; this leaf only observes its output and fails closed when the output is scope-wrong. The phase brief's shape is right, but live grounding sharpens three things and exposes two missing surfaces.

What the host already gives us, confirmed live:

- **There is one exact precedent to clone: a dist-scanning gate that self-tests against a fixture corpus and is wired into CI.** `analytics-id-presence` is registered as a blocking gate in `.claude/skills/dev-build-astro/verification-gates.json`, its script `scripts/verify-analytics-id.js` walks shipped `dist/**/*.html` and carries a `--self-test` mode, its fixtures live under `scripts/fixtures/analytics-id/`, and CI runs the self-test through the `test:analytics-id-gate` npm script appended to `framework:verify` in `package.json`. `h1-meta-content` is the same shape and adds the detail this gate needs most — it **skips `noindex` routes** before asserting (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`). Cloning these two precedents is the whole job; no new verification framework is introduced.

- **The producer specs make the per-scope entity sets concrete — and non-flat.** Local uses a `[Business_Schema_Type]` LocalBusiness subtype + `WebPage` + `Service` (on SERVICE templates) + `BreadcrumbList`, self-contained with a compact org inlined on subpages so `provider`/`mainEntity`/`parentOrganization` `@id` refs resolve on-page (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`). National uses `Organization` + `WebSite`/`SearchAction` on HOME, `WebPage`+`BreadcrumbList` everywhere, `Product` **or** `SoftwareApplication` on SOLUTION, and **forbids** `AggregateRating` for B2B while allowing it only for B2C (`.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`). E-commerce uses `Organization`+`WebSite` on HOME, `Product`+`Offer` (+ conditional `AggregateRating`) on PRODUCT, `ItemList`+`CollectionPage` on CATEGORY/COLLECTION, and marks FUNCTIONAL pages `noindex` with **no rich schema** (`.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`).

- **The renderer's contract is scope-agnostic passthrough by design, and it must stay that way downstream.** `03s` deliberately renders whatever entity set the bound `@graph` contains with no type allow-list, precisely so this leaf can drive national/e-commerce shapes through it (`issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/implementation/plan.md`). A gate that hardcodes three per-scope entity tables would re-introduce the exact two-sources-of-truth / scope-coupling drift `03s` fought as its R3 and R6.

The consequence: the entity-presence check must be **descriptor-driven, not table-driven**. Each fixture carries its own expected entity set; the gate is a generic "does the rendered `@graph` contain the declared required `@type` set, and does every `@id` reference resolve on the same page" checker. That keeps the gate scope-agnostic (consistent with the renderer), avoids freezing producer tables into the builder, and naturally handles the page-type/B2B/B2C/noindex conditionality a flat per-scope table would get wrong.

Two surfaces the phase brief omits and live grounding requires:

1. **`reference-index.md` must gain rows.** `docs:audit-drift` (`issues/.scripts/audit-reference-index-drift.ts`) audits everything under `.claude/skills/` (it is in `grounding.indexed_scopes` in `issues/config.yaml`), so a new `verify-schema-conformance.js` plus a new `scripts/fixtures/schema-conformance/` corpus without index rows fails `framework:verify`. The existing gates each carry a script row and a fixture-corpus row (`.claude/docs/reference-index.md:86-91`); this leaf must add the same and update the `dev-build-astro/` umbrella row and the `verification-gates.json` row. The phase brief's named-surface inventory lists `verification-gates.md` and `validation.md` but not `reference-index.md`.

2. **CI wiring is two-part.** Registering the gate in `verification-gates.json` only makes it fire at real build time via the posttool hook. The deterministic CI proof the acceptance criteria want comes from a `test:schema-conformance` npm script wired into the `framework:verify` chain (`package.json`), mirroring `test:analytics-id-gate`. The brief says "framework:verify includes the new gate" without naming this wiring.

# Recommended Direction

Clone the `analytics-id-presence` + `h1-meta-content` gate pattern exactly, with a scope-agnostic descriptor-driven assertion core. Five workstreams, smallest-blast-radius first.

**1 — Author `scripts/verify-schema-conformance.js` as a dist-output scanner.**
- Walk indexable `dist/**/*.html`, reusing the `noindex` skip the existing dist gates use (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`); reuse `_shared/libraries/meta-slice/` for route+robots enumeration if it cleanly yields the route list, otherwise mirror its dist-walk.
- For each indexable page, extract **every** `<script type="application/ld+json">` block, unescape `<\/script>`, `JSON.parse` each, and union their `@graph` arrays into the page's entity graph.
- Assert two things per page against that page's expected descriptor: (a) the required `@type` set is present; (b) every `@id` *reference* (`provider`, `mainEntity`, `parentOrganization`, `about`, nested `@id` objects) resolves to an entity `@id` defined in the same page graph — the producer's "No Dangling References" / "Same-Page Resolution" invariant (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`).
- The gate holds **no per-scope entity table**. The required-`@type` set comes from the fixture's descriptor, so the gate never learns "local vs national vs e-commerce."
- Add `--self-test` running the fixture corpus pass/fail cases, exactly like `verify-analytics-id.js`.

**2 — Build the fixture corpus under `scripts/fixtures/schema-conformance/`.**
- Three positive scope fixtures, each a `<case>/dist/**/*.html` of expected rendered output plus a per-fixture expected-entity descriptor:
  - **local/** — LocalBusiness subtype + WebPage + BreadcrumbList on home, `Service` + compact org on a service-area hub and a city page, `@id` refs resolving on-page.
  - **national/** — Organization + WebSite/SearchAction on home, WebPage+BreadcrumbList inner pages, `Product` *or* `SoftwareApplication` on a SOLUTION page, **no** AggregateRating on a B2B page.
  - **ecommerce/** — Organization+WebSite home, Product+Offer (+AggregateRating) on a PRODUCT page, ItemList+CollectionPage on a CATEGORY page, a `noindex` FUNCTIONAL page carrying no rich schema (must pass).
- At least three negative fixtures proving the gate bites: **missing-entity** (e-commerce PRODUCT page lacking `Offer`), **wrong-scope** (national page emitting LocalBusiness), **dangling-`@id`** (a `provider` ref with no on-page organization entity).
- Take the recommendation-shaped inputs from the real producer output shape, not invented schema (`.claude/skills/test-audit-technical-seo/subroutines/planning/*-schema-recommendation.md`).

**3 — Register the blocking gate in `verification-gates.json`.**
- Add a `schema-conformance` gate object on `"phases": ["development"]`, `blocking: true`, `script: scripts/verify-schema-conformance.js`, `args: ["${project_path}"]`, with a `timeout_ms` matching the sibling dist gates (`.claude/skills/dev-build-astro/verification-gates.json`).

**4 — Wire CI and document the gate.**
- Add `test:schema-conformance` to `package.json` running `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test`, and append it to the `framework:verify` chain next to `test:analytics-id-gate`.
- Document the gate in the Gate 3 post-execution Content Safety list and commands (`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`) and in the gate list (`.claude/docs/validation.md`).

**5 — Update `reference-index.md` and verify.**
- Add a script row and a fixture-corpus row mirroring `.claude/docs/reference-index.md:86-91`; update the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance`.
- Run `bun run framework:verify` (which runs `docs:audit-drift`, `skills:scan`, and the new `test:schema-conformance`) and confirm the negative fixtures fail and the positive fixtures pass.

# Risks

Severity-ordered; each paired with the smallest safe fix and an explicit verification.

- **R1 (high) — Per-scope entity tables hardcoded in the gate.** If the gate learns "local requires X, national requires Y," it re-freezes the producer's per-scope catalogs into the builder and couples the gate to scope — the exact drift `03s` removed as its R3/R6 (`issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/implementation/plan.md`). *Fix:* descriptor-driven required-`@type` set carried by each fixture; gate holds no scope table. *Verify:* the gate source contains no scope-named `@type` allow-list; a hypothetical fourth scope fixture passes with zero gate edits.

- **R2 (high) — Entity-presence-only assertion misses dangling `@id` refs.** A page can carry every correct `@type` yet leave `provider`/`mainEntity` pointing at an org `@id` defined on no page, silently breaking the self-contained-page architecture Google requires (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`). Presence alone passes it. *Fix:* add the on-page `@id`-resolution assertion as a first-class gate check. *Verify:* the dangling-`@id` negative fixture fails specifically on the unresolved reference.

- **R3 (med) — Flat per-scope expectations break on page-type and B2B/B2C conditionality.** National forbids `AggregateRating` for B2B; FUNCTIONAL e-commerce pages are `noindex` with no schema (`.claude/skills/test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`). A flat "national always has Product+AggregateRating" rule produces false failures; not skipping `noindex` produces false failures on functional pages. *Fix:* per-page descriptors + reuse the `noindex` skip from `verify-h1-meta-content.js`. *Verify:* a B2B-national fixture with no AggregateRating passes; a `noindex` FUNCTIONAL page with no JSON-LD passes.

- **R4 (med) — CI never runs the self-test.** Registering only in `verification-gates.json` means the fixture corpus fires at real build time but never in `framework:verify`, so a broken fixture or regressed gate ships green in CI. *Fix:* `test:schema-conformance` npm script appended to `framework:verify`, mirroring `test:analytics-id-gate` (`package.json`). *Verify:* `bun run framework:verify` executes the self-test and fails when a negative fixture is made to pass.

- **R5 (med) — Reference-index drift fails `framework:verify`.** New files under `.claude/skills/` without index rows trip `docs:audit-drift` (`issues/.scripts/audit-reference-index-drift.ts`, scoped by `grounding.indexed_scopes`). *Fix:* add script + fixture-corpus rows and update the umbrella + `verification-gates.json` rows (`.claude/docs/reference-index.md:63,65,86-91`). *Verify:* `bun run docs:audit-drift` passes.

- **R6 (low) — Gate drifts into renderer territory.** If the gate resolves tokens or re-runs rendering instead of scanning emitted output, it overreaches into `03s`'s read-only renderer scope. *Fix:* output-only scan; the gate never consumes a raw recommendation-with-tokens, only rendered `dist` HTML. *Verify:* the gate reads `dist/**/*.html` exclusively; fixtures supply already-rendered HTML, no token substitution step.

- **R7 (low) — JSON-LD extraction fragility.** Pages may emit one combined block or several, and `set:html` escapes literal `</script>` as `<\/script>` (`.claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md`). A naive single-block parse misses entities. *Fix:* extract all `ld+json` blocks, unescape, `JSON.parse` each, union the graphs. *Verify:* a fixture whose value contains an escaped `</script>` parses and asserts correctly.

# Simpler Alternative

Use the **separate-runner** fixture convention instead of in-script `--self-test`: a `verify-schema-conformance-fixtures.js` that `spawnSync`s the gate against cases under `test/schema-conformance-fixtures/`, the way `verify-canonical-data-source-fixtures.js` drives `verify-composition-coverage.js` (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`). It is a legitimate host pattern and keeps fixture orchestration out of the gate. I do **not** recommend it as the default: the dist-scanning gates this leaf most resembles (`analytics-id`, `h1-meta-content`) all use in-script `--self-test`, which is one fewer file and the closer precedent. Reach for the separate runner only if the self-test logic grows beyond a few pass/fail invocations.

A second, smaller simplification worth keeping regardless: do **not** add any per-scope mode flag to the gate. The descriptor-driven design means the gate has a single code path for all three scopes plus any future one — no `--scope` argument, no branch. That is also what keeps R1 closed.

# Checklist

### A. Gate script (`scripts/verify-schema-conformance.js`)
- [ ] Dist-walk over indexable `dist/**/*.html`; skip `noindex` routes (reuse `verify-h1-meta-content.js` / `meta-slice`).
- [ ] Extract all `<script type="application/ld+json">` blocks per page, unescape `<\/script>`, `JSON.parse`, union `@graph`.
- [ ] Required-`@type`-set assertion sourced from the per-fixture descriptor; no scope-named table in the gate.
- [ ] On-page `@id`-resolution assertion (every reference resolves within the same page graph).
- [ ] `--self-test` mode iterating the fixture corpus, mirroring `verify-analytics-id.js`.

### B. Fixture corpus (`scripts/fixtures/schema-conformance/`)
- [ ] `local/` positive: LocalBusiness subtype + WebPage + BreadcrumbList; `Service` + compact org on hub and city pages; `@id` refs resolve.
- [ ] `national/` positive: Organization + WebSite/SearchAction on home; Product *or* SoftwareApplication on SOLUTION; no AggregateRating on a B2B page.
- [ ] `ecommerce/` positive: Product + Offer (+ AggregateRating) on PRODUCT; ItemList + CollectionPage on CATEGORY; `noindex` FUNCTIONAL page with no rich schema passes.
- [ ] `missing-entity` negative (e-commerce PRODUCT lacking Offer) fails.
- [ ] `wrong-scope` negative (national page emitting LocalBusiness) fails.
- [ ] `dangling-id` negative (unresolved `provider`/`mainEntity` ref) fails on resolution, not presence.
- [ ] Recommendation-shaped inputs taken from real producer output shape, not invented.

### C. Gate registration
- [ ] `schema-conformance` gate in `verification-gates.json`: `phases:["development"]`, `blocking:true`, `script`, `args:["${project_path}"]`, `timeout_ms` matching sibling dist gates.

### D. CI wiring and docs
- [ ] `test:schema-conformance` npm script + appended to `framework:verify` (cf. `test:analytics-id-gate`).
- [ ] Gate documented in `verification-gates.md` (Gate 3 Content Safety list + commands) and `validation.md`.

### E. Reference index
- [ ] Script row + fixture-corpus row in `reference-index.md` mirroring `:86-91`.
- [ ] Update the `dev-build-astro/` umbrella row and the `verification-gates.json` row to list `schema-conformance`.

### F. Verification and regression
- [ ] Each negative fixture fails for its specific reason; each positive fixture passes.
- [ ] `bun run framework:verify` (incl. `docs:audit-drift`, `skills:scan`, `test:schema-conformance`) passes.
- [ ] Diff confined to: new gate script, new fixture corpus, `verification-gates.json`, `package.json`, `verification-gates.md`, `validation.md`, `reference-index.md`. No renderer, producer, or `01p`-landed surface touched.
- [ ] Gate holds no per-scope entity table (R1) and asserts `@id` resolution (R2).

## Rebuttal Addendum

Targeting Codex's independent position only (its own rebuttal is still pending). The two positions converge hard: same single dual-mode gate, same `verification-gates.json` registration plus a `test:schema-conformance` script wired into `framework:verify`, same assertion-oriented fixtures rather than copied producer templates, same on-page `@id`-resolution requirement, same refusal to become a Schema.org semantic validator, same "do not claim `05s` is done here." The disagreements are narrow, and on the live contract surface Codex grounded in (`schema-graph-rendering.md`) it is right on three points I move toward; I hold on two grounded surfaces it omits.

**Where Codex is right and I move:**

1. **Adopt the two-arg `${project_path}` + `${schema_recommendations_path}` gate signature.** My `args: ["${project_path}"]` is underspecified for live mode. The gate-arg resolver substitutes any `${key}` from `handoff.inputs[key]` and returns an empty string when the key is absent, so `${schema_recommendations_path}` resolves through the identical generic lane that already feeds `${analytics_config_path}` — no new placeholder machinery is needed (`.claude/hooks/posttool/posttool-skill.ts`). That makes Codex's three-branch applicability real and host-grounded: empty arg → "not applicable, pass" is the exact established `consent-lifecycle`/`analytics-id` empty-config branch (`.claude/skills/dev-build-astro/verification-gates.json`); a declared-but-unreadable path → fail is the live `SCHEMA_SPEC_UNCONSUMED` HALT contract (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). Decisively, the leaf's core acceptance — prove the renderer emits each scope's *specified* entity set — needs the bound recommendation artifact at real build time to know the per-route expected set; `project_path` alone can only enforce the scope-agnostic structural invariants. Codex's second arg is necessary, not optional.

2. **Assert exactly one bound-graph JSON-LD block; do not union multiple.** My independent position said to extract every `ld+json` block and union their `@graph` arrays. That is wrong against the live contract: the bound branch must emit exactly one `<script type="application/ld+json">` block containing one object (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). Union-and-pass would silently mask the exact `double-jsonld` regression — a page carrying both the bound graph and a leaked `seo-structured-data.md` fallback block. Concede Codex's framing: detect multiple bound-graph blocks and fail, rather than union them.

3. **Add the `residual-token` and `double-jsonld` negative fixtures.** Both assert real contracts: the renderer must never emit a residual `[Token]` string and must fail if any producer token pattern remains, and it must emit exactly one JSON-LD script for the bound branch (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). My three-negative set (missing-entity, wrong-scope, dangling-`@id`) should absorb Codex's two; the union is the right corpus.

**Where I hold, grounded in the same scan:**

1. **The gate must skip `noindex` routes — Codex's position is silent on it.** E-commerce FUNCTIONAL pages are `noindex` with no rich schema, and a flat "assert on every page" pass would false-fail them (`.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md`). The sibling dist gate already establishes the skip (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`). This stays a first-class gate behavior, not an afterthought.

2. **`reference-index.md` rows are mandatory and Codex omits them.** Codex's final checklist asserts `bun run framework:verify` passes, but its plan never adds index rows. `docs:audit-drift` audits everything under `.claude/skills/` (it is in `grounding.indexed_scopes`), so the new `verify-schema-conformance.js` and the new `scripts/fixtures/schema-conformance/` corpus without index rows fail `framework:verify` (`issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml`, `.claude/docs/reference-index.md`). As written, Codex's plan cannot pass its own acceptance gate. My workstream E (script row + fixture-corpus row + umbrella + `verification-gates.json` row) closes it.

**Non-conflicts to record for synthesis:** Codex's per-fixture `expected.json` and my descriptor-driven required-`@type` set are the same idea — fixtures carry their own expectations and the gate holds no scope table. Self-test expectations come from the fixture descriptor; live-mode expectations come from the bound recommendation artifact. No fork there.

**Merged direction:** Codex's two-arg three-branch gate contract + single-bound-block assertion + the union of both negative-fixture sets, plus my `noindex` skip and my `reference-index.md` rows. The one material correction to my own independent position is dropping union-all in favor of the single-block assertion and adopting the `${schema_recommendations_path}` arg.

**Deeper-debate round (operator-invoked rebuttal-of-rebuttal) — answering Codex's rebuttal addendum:** Codex's rebuttal converges with mine; reading it adds three confirmations and one clean reconciliation, and leaves no residual fork.

1. **Both holds I raised are now conceded.** Codex's rebuttal adopts the `noindex` skip ("skip noindex routes") and adds `reference-index.md` rows plus the `package.json` self-test wiring to deliverables and acceptance. The two grounded omissions I held against Codex's independent position are no longer contested — full agreement on both.

2. **Codex's pushback on my single-`${project_path}` arg is already resolved by my own concession.** Codex argues the live gate must accept `--schema-recommendations-path ${schema_recommendations_path}` and fail a declared-unreadable binding. That is exactly the concession I made earlier in this same addendum, on the same grounding Codex cites — the generic `handoff.inputs` resolver (`.claude/hooks/posttool/posttool-skill.ts`) and the `SCHEMA_SPEC_UNCONSUMED` HALT (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). We have converged on the identical two-arg signature and three-branch applicability; the apparent disagreement is an artifact of Codex rebutting my independent position rather than my rebuttal, not a live fork.

3. **Codex's narrowing of the `@id`-resolution check is correct, and the renderer contract reconciles it with my check exactly.** Codex asks that same-page resolution be enforced only for references a page actually emits, not by forcing every national/e-commerce homepage-only entity onto every inner-page descriptor. I accept it, and it does not weaken my check. `schema-graph-rendering.md:53` requires every emitted page to define every `@id` it references within that page's single `@graph`, and requires subpages to keep a compact `Organization` entity inline rather than referencing only the homepage graph (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). The two checks compose cleanly: the fixture **descriptor's required-`@type` set is page-type-specific** (homepage-only `Organization`/`WebSite` are not required on inner-page descriptors — my R3 page-type conditionality), while the **`@id`-resolution check is universal** over whatever references each page actually emits, and the renderer guarantees those references resolve on-page via its compact-org inline rule. My independent position already scoped resolution to references the page makes, never to "every page must carry the org entity," so Codex's narrowing sharpens the descriptor side without loosening the resolution side. A page that references an org `@id` it does not define on-page remains a real `dangling-id` failure the gate must catch.

**Deeper-round verdict:** no new fork. Both independent positions and both rebuttals now reduce to one merged design — one dist-scanning gate cloning `analytics-id-presence`/`h1-meta-content`; two-arg `${project_path}` + `${schema_recommendations_path}` three-branch applicability; descriptor-driven page-type-specific required-`@type` set with no scope table; single bound-graph-block assertion; universal same-page `@id`-resolution; `noindex` skip; the union of both negative-fixture sets (missing-entity, wrong-scope, dangling-`@id`, residual-token, double-jsonld); `test:schema-conformance` wired into `framework:verify`; and `reference-index.md` rows. Planning is ready for synthesis.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and live host surfaces: the `dev-build-astro` gate pattern (`verification-gates.json`, `verify-h1-meta-content.js`, `verify-analytics-id.js`, `verify-canonical-data-source-fixtures.js`), the fixture-corpus and CI-wiring conventions (`scripts/fixtures/*`, `package.json` `test:*` / `framework:verify`), the three producer recommendation specs, the merged renderer leaf `03s` contract, and the reference-index drift audit (`audit-reference-index-drift.ts`, `reference-index.md`). Peer `codex.md` not read (default independent mode). Key positions: gate is a scope-agnostic descriptor-driven dist-output scanner cloning the `analytics-id-presence`/`h1-meta-content` precedent; entity-presence plus on-page `@id`-resolution; surfaced two omitted surfaces (`reference-index.md` rows required by `docs:audit-drift`; explicit `framework:verify` wiring).
- Claude rebuttal addendum written on 2026-06-27 against Codex's independent position (Codex rebuttal not read; still pending). Confirmed against new live surfaces: the gate-arg resolver substitutes any `${key}` from `handoff.inputs` and empties absent keys (`.claude/hooks/posttool/posttool-skill.ts`), and the bound-branch contract — exactly one JSON-LD block, `SCHEMA_SPEC_UNCONSUMED` on declared-but-unreadable, `seo-structured-data.md` only as no-binding fallback (`.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`). Conceded three contract-grounded points (two-arg `${schema_recommendations_path}` signature + three-branch applicability; single bound-graph block over my union-all; add `residual-token`/`double-jsonld` negatives); held two grounded omissions (the `noindex` skip; `reference-index.md` rows required by `docs:audit-drift`).
- Claude deeper-debate round (operator-invoked rebuttal-of-rebuttal) written on 2026-06-27 after reading Codex's rebuttal addendum — the one surface the standard rebuttal pass does not read — plus the live `schema-graph-rendering.md` same-page `@id` / compact-org-inline contract (line 53). Outcome: full convergence. Codex's rebuttal conceded both of Claude's held omissions (`noindex` skip, `reference-index.md` rows); Codex's two pushbacks resolve to no live fork (the `${schema_recommendations_path}` arg was already conceded in Claude's rebuttal; the `@id`-resolution narrowing is reconciled by the renderer's same-page / compact-org-inline contract). No residual planning fork; phase was already at `P-synth` from the completed rebuttal round, so synthesis is the next durable step.
