# Position

Interview scan: all five surfaces scanned (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture); material fuzz: scope, non-goals.

- scope - asked, batch 1 Q1: brief fenced the leaf to `.claude/skills/dev-build-astro/kit/` while the defect sits in the layout-plan wiring path. Operator answered 1-A; scope lock recorded in `planning/plan.md` `## Addendum Log`.
- non-goals - asked, batch 1 Q2: brief's "do not touch the audit path" contradicts its own Deliverable 4, and the repair surface is the sibling leaf's declared primary surface. Operator answered 2-A; scope lock recorded in `planning/plan.md` `## Addendum Log`.

### C1 — Deterministic per-site section sequencing already exists upstream

Recommendation: Adopt `layout-plan.json` `section_sequence` as the single source of structural variety and author no new layout-archetype vocabulary.
Evidence: `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs:buildLayoutPlan` seeds every page from `[persona.id, chosen_ds_slug, page.slug, picker_seed, seedOffset, reuse_generation]`, shuffles `required_middle`, admits `optional_middle` by `hashFraction < p`, and picks a per-section variant by `hashIndex`; `.claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json:page_kinds` supplies the anchored/required/optional bands.
Smallest safe change: none in `design-pick-from-pool`; the leaf declares it the upstream structural authority.
Verify: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs` passes, including `layout-variance-cross-site.test.mjs` and `picker-seed-affects-layout.test.mjs`.

### C2 — The layout plan never reaches the renderer, which is the root cause

Recommendation: Thread `layout_plan_path` into `design-create-compositions` and `dev-build-astro` and order page sections from `section_sequence`.
Evidence: `.claude/skills/dev-build-astro/SKILL.md:inputs` declares `mockup_path`, `composition_maps_path`, and `component_library_path` and no layout-plan input; `.claude/skills/design-create-compositions/SKILL.md:inputs` declares `component_library_path`, `content_path`, `ia_path`, `design_system_path` and no layout-plan input. The only declared consumer is `.claude/skills/write-satellite-content/SKILL.md:inputs.layout_plan_path`, which is content, not structure.
Smallest safe change: add one optional `layout_plan_path` input to each skill's input manifest, and make the composition planner emit `section_sequence` order verbatim when the plan is supplied. Absent the plan, current behavior is unchanged.
Verify: two fixture sites whose `layout-plan.json` `section_sequence` differ produce composition maps whose section order differs, and `bun run test:canonical-section-coherence` still passes.

### C3 — The existing network structural gate cannot detect a shared skeleton

Recommendation: Repair the digest rather than add a second check.
Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash` hashes the whole page tag sequence (`/<\/?([a-z0-9-]+)(?:\s|>)/gi` joined, then sha256), and `audit-core.ts:structuralSimilarity` scores a Jaccard over those exact per-page hashes. Copy-length differences change tag counts, so two sites sharing one skeleton produce disjoint hash sets and score 0 against the 0.7 `dom_structural_similarity_threshold` in `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`.
Smallest safe change: replace the whole-page tag digest with a section-identity digest over the rendered section sequence, keeping the existing metric name, threshold key, pair loop, and `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH` halt code.
Verify: a `test-audit-satellite-network` fixture pair with identical section sequence and different copy scores above threshold and fails; the existing distinct-skeleton fixture still passes. `bun run test:audit-satellite-network`.

### C4 — Verify against rendered output, not against the ledger hash

Recommendation: Keep the network check on rendered dist HTML; do not substitute the ledger's recorded hashes.
Evidence: `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:network_structural_variance_hash` and `per_page_structural_variance_hashes` already record planned variance per site, and those values were distinct across the network that shipped one skeleton, because they describe the plan and C2 shows the plan is discarded before rendering.
Smallest safe change: none beyond C3; state the rule as a preservation constraint so a later pass does not "simplify" the gate onto the ledger.
Verify: a fixture whose ledger hashes differ but whose rendered sections are identical still fails the network gate.

### C5 — `archetype` is already overloaded twice; do not add a third meaning

Recommendation: Use `section_sequence`, `layout-plan`, and `structural_variance_hash` for structural variety and leave `archetype` alone.
Evidence: `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json:segments` means terminal route segment for indexability; `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` Step 4 routes slug pools by `persona.brand_archetype`, the brand-voice meaning declared in `.claude/skills/arch-define-entity/data/persona.schema.json`. `.claude/docs/reference-index.md` carries both meanings in separate rows.
Smallest safe change: no rename of either existing use; the collision is resolved by declining the third term. Record the two settled meanings at the `page-kind-layout-rules.json` definition site.
Verify: `rg -n "layout.?archetype" .claude/` returns no matches after the change lands.

### C6 — Phase `01-rendered-output` is not `files_disjoint` and must become a barrier pair

Recommendation: Correct `SERIES.md` and re-order the two leaves as a barrier, with `satellite-layout-uniformity` ahead of `mobile-render-verification`.
Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` is named "Primary edit surface" by `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/planning/plan.md` `## Scope Of The Leaf`, and C3 puts this leaf's only acceptance-bearing repair in the same file; `issues/open/satellite-render-fidelity/SERIES.md` phase `01-rendered-output` asserts `files_disjoint` on the claim that mobile owns the audit core.
Smallest safe change: rewrite the phase's `files_disjoint` and `Normalized dependency barriers` lines and set `mobile-render-verification` to wave 2 depending on 01 serial; leave phase `02-brand-assets` unchanged, since its barrier already sits behind both.
Verify: `bun issues/.scripts/lifecycle.ts --self-test` passes and the corrected `SERIES.md` states one barrier for `01-rendered-output`.

### C7 — The DOM digest subroutine doc overstates what the code hashes

Recommendation: Correct the doc in the same change as C3 and carry it as a `## Doc/Code Tensions` row.
Evidence: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` Steps says "Hash tag names, class-list shape, and nesting depth"; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash` hashes tag names only, discarding both class-list shape and nesting depth.
Smallest safe change: rewrite that one Steps line to state what the repaired digest actually hashes.
Verify: the doc's Steps line and `structuralHash`'s implementation name the same inputs.

### C8 — The layout-variance suite is not registered in the core verify chain

Recommendation: Register `design-pick-from-pool`'s test runner in `package.json` so the determinism this leaf depends on is gated.
Evidence: `package.json` has no `pick-from-pool` script and `framework:verify:core` never invokes `.claude/skills/design-pick-from-pool/test/run-all.mjs`, while that folder ships `layout-variance-cross-site.test.mjs`, `layout-variance-runtime-enforce.test.mjs`, and `determinism.test.mjs`.
Smallest safe change: one `test:pick-from-pool` script plus one `&& bun run test:pick-from-pool` in `framework:verify:core`.
Verify: `bun run test:pick-from-pool` passes and `bun run framework:verify:core` invokes it.

# Recommended Direction

Wire the existing deterministic `layout-plan.json` `section_sequence` through composition into the Astro build, repair the network DOM digest so it can see a shared skeleton, and correct the series to a barrier pair. Add no archetype vocabulary and no second variety mechanism.

# Simpler Alternative

Repair only the digest (C3) and let it fail loudly, deferring the wiring. Rejected: the gate would then block every network without giving the pipeline any way to pass it, since C2 shows no build-side mechanism reaches the DOM. The wiring is the smaller of the two in diff terms and is the half that produces the outcome.

# Checklist

- Ground first: `design-pick-from-pool/scripts/generate-layout-plan.mjs`, `data/page-kind-layout-rules.json`, `schemas/layout-plan.schema.json`, `dev-build-astro/SKILL.md` input manifest, `design-create-compositions/SKILL.md` input manifest, `test-audit-satellite-network/scripts/audit-core.ts`.
- Declare `layout-plan.json` the upstream structural authority in the composition contract. Basis: C1
- Add `layout_plan_path` to both input manifests and order sections from `section_sequence`. Basis: C2
- Replace `structuralHash` with a section-identity digest, same metric name and halt code. Basis: C3
- Keep the network gate on rendered dist HTML as a preservation constraint. Basis: C4
- Record the two settled `archetype` meanings at the layout-rules definition site; introduce no third. Basis: C5
- Correct `SERIES.md` phase `01-rendered-output` to a barrier pair. Basis: C6
- Fix the `check-dom-uniqueness-deferred.md` Steps line. Basis: C7
- Register `test:pick-from-pool` in `package.json` and `framework:verify:core`. Basis: C8

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where structural variety is produced | Reuse `layout-plan.json` `section_sequence`; author no layout archetypes | The mechanism exists, is deterministic, and is already tested | If new archetypes are authored in the build kit, two competing variety sources ship and `layout-plan.json` stays dead, so the symptom survives the fix | C1, C2, C5 |
| F2 | Where the missing link is repaired | `design-create-compositions` and `dev-build-astro` input manifests plus the composition section ordering | Both manifests declare no layout-plan input, so the plan is discarded before rendering | If the edit stays inside `kit/pattern-layout-template.astro`, only header/footer chrome changes and page sections remain identical across members | C2 |
| F3 | Add a network check or repair the existing one | Repair `structuralHash` in place, keeping metric name, threshold key, and halt code | A network structural gate already exists and passed the uniform network | If a second check is added, two structural metrics disagree and the broken one still reports pass on the same network | C3 |
| F4 | What the network check reads | Rendered dist HTML, never the ledger's recorded variance hashes | The ledger records the plan, and the plan is what the build ignores | If scored off `network_structural_variance_hash`, the gate passes a network whose sites render identically, reproducing today's failure exactly | C4 |
| F5 | Vocabulary for structural variants | Keep `section_sequence` / `structural_variance_hash`; decline a third `archetype` sense | `archetype` already means route indexability and brand voice in this repo | If a third sense lands, `verify-archetype-intent.js` and `persona.brand_archetype` readers become ambiguous at every call site | C5 |
| F6 | Series shape for `01-rendered-output` | Barrier pair, layout ahead of mobile; correct `files_disjoint` | Both leaves now edit `audit-core.ts`, one as primary surface | If both run as wave 1, the two leaves write the same file concurrently and one repair is silently overwritten at merge | C6 |
| F7 | Whether the determinism this leaf relies on is gated | Register the `design-pick-from-pool` suite in `framework:verify:core` | The suite exists but no package script invokes it | If left unregistered, a later change to the layout seed breaks per-site variety with no failing gate | C8 |

## Outside Frame

C7 is a doc/code divergence, not a decision, so no row holds it; the `## Doc/Code Tensions` entry belongs in `planning/plan.md` at synthesis, since a consultant file owns no such heading.

The `operator.answers.wait` token returned `terminalSentence: "Next step: None."` from `status-write`, which reads as a terminal state while an operator answer is actually owed. That is a lifecycle-CLI observation, outside this leaf's scope, and is recorded here rather than acted on.

## Rebuttal Addendum

### Rebuttal Round 1

Unscoped round: the pass packet carried no `alignment` artifact and no `peer-claims`, so the peer table is answered in full per `lanes/rebuttal.md` `## Read Rules`, and deltas cite peer fork ids rather than peer claim ids.

- b-F1 — contest, retained disagreement. A build-kit catalog does not close the gap it names. `.claude/skills/dev-build-astro/SKILL.md:inputs` and `.claude/skills/design-create-compositions/SKILL.md:inputs` declare no layout input, so a catalog in `kit/` still needs the same manifest wiring a-C2 asks for, and it lands a second variety source beside the already-tested one while `layout-plan.json` stays unconsumed. It is also a new store against the grill lock `decline_new_stores: yes` (`planning/plan.md` `## Addendum Log`). a-F1 unchanged.
- b-F2 — contest (A3). New evidence: `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs:buildLayoutPlan` seeds each page from `[persona.id, chosen_ds_slug, page.slug, picker_seed, seedOffset, reuse_generation]` and carries no site ordinal. Rotation across declared site order therefore introduces an ordinal input, which `planning/plan.md` W2 forbids and which re-assigns every later member when one site is added or removed, so a rebuild after a membership change is not reproducible. Amendment to a-C2: assignment stays per-site seeded, never network-ordinal.
- b-F3 — adopt (A4). Same boundary a-C4 states as a preservation constraint. No amendment.
- b-F4 — agreed (A5), with an ordering delta. The all-members flag is inert until a-C3 lands: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralSimilarity` Jaccards the whole-page tag digests produced by `audit-core.ts:structuralHash`, which copy-length differences already make disjoint, so a one-skeleton network scores 0 and no flag layered on that metric fires. Repair the digest first, then add the flag.
- b-F5 — contest, retained disagreement. New evidence: the route-segment sense is carried by stable machine identifiers, not only prose — gate id `archetype-intent` in `.claude/skills/dev-build-astro/verification-gates.json` and halt code `NONINDEXABLE_ARCHETYPE_MATCH_MODE` in `.claude/skills/dev-build-astro/scripts/verify-nonindexable-archetypes.js` — and `archetype` appears across 78 tracked files under `.claude/`. Renaming it is an edit set this leaf does not own and buys no behavior change. a-F5 unchanged: decline the third sense, rename neither existing one.
- b-F6 — partial concession plus amendment. Conceded: blocking fixture coverage is owed, and a-C3's verify line already commits to a `test-audit-satellite-network` fixture pair. Contested: full framework verification does not cover this leaf. `package.json:framework:verify:core` invokes neither `test:audit-satellite-network` nor `.claude/skills/design-pick-from-pool/test/run-all.mjs`; the audit script exists at `package.json:test:audit-satellite-network` and no aggregate script calls it. Amendment to a-C8: register both `test:pick-from-pool` and `test:audit-satellite-network` in `framework:verify:core`, so the gate this leaf repairs actually runs in the chain it is verified by.
