# Planning Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-rendered-output`
Issue root: `issues/open/satellite-render-fidelity/01-rendered-output/01p-satellite-layout-uniformity/`

## User Intent Snapshot

- Requested change: No pipeline stage produces per-site structural variety, so every member of a satellite network ships one identical DOM skeleton differing only in hashed class names, palette, copy, and page inventory.
- Outcome sought: A freshly built network whose members differ structurally, not just cosmetically, with the difference produced by a declared build-side mechanism rather than by the anonymizer.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Where on the satellite render path structural variety is produced, and how a site is deterministically assigned its structure.

## Observed Symptom

Across every site in the built network the rendered structure is identical - same header with a Primary nav, same gradient-wash hero over one shared background asset, same alternating content sections, same footer nav - differing only in hashed class namespace, color tokens, copy, and included page kinds.

## Expected Behavior

The build pipeline assigns each site a distinct structural layout so structural variety exists between members before any cosmetic anonymization runs, with class hashing and palette layered on top.

## Inputs Reviewed

`planning/a.md` claims a-C1..a-C8 with its round-1 addendum; `planning/b.md` claims b-C1..b-C6 with its round-1 addendum; `planning/alignment.yaml` rows A1..A10; the live surfaces in `## Grounding Anchors`.

## Findings

The synthesis grounding pass established one fact neither position had, and it governs the whole leaf.

**The satellite build path is closed and excludes both mechanisms the debate converged on.** `orchestrator-wrapper.ts:DevBuildAstroHandoffInputs` is a five-field interface, and `orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs` populates exactly `output_path`, `project_name`, `writer_content_path`, `design_system_path`, `image_slots_path`. It passes no `composition_maps_path`, no `component_library_path`, no `mockup_path`, and no layout plan. `phase-input-map.json:per-site-build` hashes the matching three inputs and nothing else. A repository search for `composition_maps_path`, `component_library_path`, and `mockup_path` across `.claude/workspaces/seo/` returns no hit, and `generate-layout-plan.mjs` has no caller outside `.claude/skills/design-pick-from-pool/`.

Three consequences follow, and they reopen the debate's central row:

1. `design-create-compositions` is never invoked for a satellite site, so a-C2's proposed `layout_plan_path` input on that skill cannot reach the rendered output. The claim is true of the generic design chain and inert on the path that produced the symptom.
2. `design-pick-from-pool` is likewise absent from the satellite pipeline. a-C1 is correct that a deterministic sequencer exists and is tested; it is not correct that it sits upstream of this build. Adopting it means adding a satellite pipeline phase - a `phase-input-map.json` entry, a blueprint phase, and an orchestrator wrapper handoff - not threading an optional input through two manifests.
3. b-C1 placed the mechanism inside `pattern-layout-template.astro`, which is the only one of the two proposals that sits on the path that actually renders satellites. Slot B withdrew it in round 1 on a-C1 and a-C2, which are evidence about the generic chain. The concession was made against evidence that does not govern this pipeline.

The rest of the debate is unaffected: the digest repair, the ledger-versus-rendered rule, the anonymizer boundary, the vocabulary ruling, the series shape, and the verification gap are all independent of which mechanism wins, and are decided below.

## Decisions

### D1 — Add a network check or repair the existing one

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F3 | Add a network check or repair the existing one | Repair `structuralHash` in place, keeping metric name, threshold key, and halt code | A network structural gate already exists and passed the uniform network | If a second check is added, two structural metrics disagree and the broken one still reports pass on the same network |
| b-F4 | How should uniformity be detected? | Extend existing structural digests and pairwise comparison with an all-members flag | It reuses the network gate and adds no parallel audit | If a separate checker is added, digest rules and readiness outcomes can diverge |

### D2 — Structural variety is produced on the satellite render path and nowhere else

Ruling: the mechanism must sit on `buildDevBuildAstroHandoffInputs` → `dev-build-astro` → `07-build/dist`, the only path a satellite site renders through. Rationale: `## Findings` proves `design-create-compositions` is never invoked for a satellite, so an edit there changes no rendered byte. Losing option: a-F2's "repair the missing link in the `design-create-compositions` and `dev-build-astro` input manifests plus the composition section ordering" - the `design-create-compositions` half is struck; the `dev-build-astro` half survives into fork F1. Evidence: a-C2 (correct about the manifests, wrong about reachability), the handoff and phase-map anchors.

### D3 — Assignment is per-site seeded, never network-ordinal

Ruling: whatever mechanism F1 settles, its selection input is per-site and carries no site ordinal and no declared-order index. Rationale: an ordinal re-assigns every later member when one site is added or removed, so a rebuild after a membership change is not reproducible, and `planning/plan.md` W2 already forbade it. Losing option: b-F2's `(SHA-256(picker_seed) rotation + layout_variance_seed_offset + site ordinal) mod catalog length`, contested at row A3 and withdrawn by slot B in round 1. Evidence: a-C1 (`generate-layout-plan.mjs:buildLayoutPlan` seeds from `[persona.id, chosen_ds_slug, page.slug, picker_seed, seedOffset, reuse_generation]` with no ordinal), b's round-1 item 1.

### D4 — The network gate scores rendered `dist` HTML, never recorded ledger hashes

Ruling: `dom_structural_similarity` reads rendered output. `ledger.schema.json:network_structural_variance_hash` and `per_page_structural_variance_hashes` are planning provenance and are never promoted to evidence of rendered variance. Rationale: those values were distinct across the network that shipped one skeleton, because they describe a plan the build discards. Recorded as a preservation constraint so a later pass does not simplify the gate onto the ledger. Evidence: a-C4, adopted by slot B at row A6.

### D5 — The anonymizer and the generic build default are untouched

Ruling: `permute-non-semantic-dom.ts` and `hash-css-classes.ts` take no diff from this leaf, and a `dev-build-astro` handoff that supplies no layout-selection input renders the existing structure unchanged. Rationale: cosmetic transformation stays a separate stage, and the generic build path has callers outside the satellite network. Evidence: b-C3, adopted by slot A at row A4.

### D6 — Decline a third `archetype` sense; rename neither existing use

Ruling: `archetype` keeps its two settled meanings - terminal route segment for indexability, and `persona.brand_archetype` for brand voice. This leaf introduces no third bare sense and renames nothing. Rationale: the route-segment sense is carried by stable machine identifiers, not only prose - gate id `archetype-intent` in `dev-build-astro/verification-gates.json`, halt code `NONINDEXABLE_ARCHETYPE_MATCH_MODE` in `verify-nonindexable-archetypes.js`, and `brand_archetype` in the `persona.schema.json` required list - and the term appears across 83 tracked files under `.claude/`. Renaming is an edit set this leaf does not own and buys no behavior change. Losing option: b-F5's migration to `nonindexable route segment` plus a `brand_archetype` payload rename, conceded by slot B in round 1. Evidence: a-C5, b-C5.

### D7 — `01-rendered-output` is a barrier pair, not a parallel wave

Ruling: correct `SERIES.md` to place `satellite-layout-uniformity` ahead of `mobile-render-verification` as a serial barrier. Rationale: `SERIES.md` line 25 asserts `files_disjoint` on the claim that mobile owns the audit core, while D1 puts this leaf's acceptance-bearing repair in `audit-core.ts`, which `02p-mobile-render-verification/planning/plan.md` `## Scope Of The Leaf` names its "Primary edit surface". Both leaves currently sit at wave 1 depending on none, so they would write the same file concurrently and one repair would be lost at merge. Phase `02-brand-assets` is unchanged; its barrier already sits behind both. Evidence: a-C6, adopted by slot B at row A8.

### D8 — Register the audit gate in the core verify chain and add blocking fixture coverage

Ruling: add `bun run test:audit-satellite-network` to `package.json:framework:verify:core`, and make the D1 repair land with fixture coverage that fails on a shared skeleton. Rationale: `test:audit-satellite-network` exists at `package.json:28` and no aggregate script invokes it, so the gate this leaf repairs runs in no chain it is verified by. Slot A named the unregistered-suite gap and slot B named the owed fixture coverage; both are real and neither excludes the other. Whether `design-pick-from-pool`'s runner is also registered is deferred to F1, since it is only this leaf's business if F1 adopts that skill. Evidence: a-C8 with its round-1 amendment, b-C6.

### D9 — The repaired digest is the single structural metric; no separate uniformity flag

Ruling: no `all_members_one_skeleton` field is added. Rationale: a flag layered on the current metric is inert - `structuralHash` hashes the joined tag sequence, so copy-length differences already make two identical skeletons produce disjoint hash sets, `structuralSimilarity` Jaccards those sets to 0, and `pair` compares `value > threshold`, so a one-skeleton network passes and no flag derived from it fires. Once the digest is section-identity based, the existing threshold reports the same condition directly. Losing option: b-F4's `all_members_one_skeleton` derivation, withdrawn by slot B in round 1. Evidence: a's round-1 item on b-F4, b's round-1 item 3.

### D10 — Structural variety comes from a build-kit layout catalog rendered by the layout template

Ruling: define `.claude/skills/dev-build-astro/kit/layout-structures.json` with at least three structure ids, resolve one per site in a build-owned selector, and render the selected structure through explicit semantic branches in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`. Rationale: D2 proves this is the only proposed mechanism already on the satellite render path, and the operator waived `decline_new_stores` for this one file so the store objection that sank it in round 1 no longer stands. Losing option: a-F1's "reuse `layout-plan.json` `section_sequence`; author no layout archetypes", which D2 shows cannot reach rendered output without a new satellite pipeline phase the scope lock forbids. Slot B's original b-F1 is reinstated, its ordinal term struck by D3. Evidence: b-C1, b-C2, b-C3; a-C1 and a-C2 as the reachability record that narrowed the choice.

The selector is seeded `sha256(`picker_seed` | `layout_variance_seed_offset` | `site_id`)` reduced over catalog length. `picker_seed` and `layout_variance_seed_offset` already exist as `satellite-network-config.schema.json` properties and are threaded through the existing handoff; `site_id` is already carried as `project_name`. No new pipeline phase, no site ordinal.

## Scope Of The Leaf

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `structuralHash` and its digest contract. Primary edit surface for D1.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` - the Steps line that misstates the digest.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - fixture coverage for D1 and D8.
- `package.json` - `framework:verify:core` registration for D8.
- `issues/open/satellite-render-fidelity/SERIES.md` - the barrier correction for D7.
- `.claude/skills/dev-build-astro/kit/layout-structures.json` - the layout catalog. New file, authorized by the 2026-08-25 operator waiver and by nothing else.
- `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js` - the build-owned selector, following the existing `scripts/lib/*.js` convention.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the structure branches.
- `.claude/skills/dev-build-astro/SKILL.md` - the layout-selection input group.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - `DevBuildAstroHandoffInputs` and its builder.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` - `picker_seed` and `layout_variance_seed_offset` promoted to required.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - `per-site-build` gains the config file so the build re-runs when the seed changes.

Sibling boundaries:
- `audit-core.ts` is shared with `mobile-render-verification`, which D7 places behind this leaf.
- `pattern-layout-template.astro` is shared with `brand-identity-wiring`, sequential behind this leaf. This leaf settles the template's structural shape first; the sibling adds only a logo-asset input afterwards.

## Deliverables

1. A section-identity structural digest that scores a shared skeleton above threshold, with the metric name, threshold key, and halt code preserved.
2. A build-kit layout catalog of at least three structures, a deterministic per-site selector, and layout-template branches that render the selected structure.
3. Fixture coverage that fails on an all-members-one-skeleton network and passes on a distinct-skeleton network.
4. `framework:verify:core` registration for the repaired gate.
5. `SERIES.md` corrected to a barrier pair.

## Detailed Checklist

### W1 - Repair the network structural digest
- [ ] Read `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash`, `:structuralSimilarity`, `:pairwiseResults`, and `:pair` before editing. Verify: all four symbols located and their current inputs recorded.
- [ ] Replace the whole-page tag digest with a section-identity digest over the rendered section sequence. Basis: D1. Verify: `bun run test:audit-satellite-network` passes.
- [ ] Preserve the metric name `dom_structural_similarity`, the threshold key `dom_structural_similarity_threshold`, the `value > threshold` comparator, and the `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH` halt code. Basis: D1. Verify: `rg -n "dom_structural_similarity|DOM_STRUCTURAL_SIMILARITY_TOO_HIGH" .claude/skills/test-audit-satellite-network/` shows the same identifiers as before the change.
- [ ] Keep `structural_digests` computed from rendered `dist` HTML; add no ledger-hash input. Basis: D4. Verify: `audit-core.ts:492` still reads `htmlFiles(dist)`.
- [ ] Add no `all_members_one_skeleton` field. Basis: D9. Verify: `rg -n "all_members_one_skeleton" .claude/` returns nothing.
- [ ] Correct the Steps line in `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md:22` to state what the repaired digest hashes. Basis: D1. Verify: that line and `structuralHash`'s implementation name the same inputs.

### W2 - Structural variety mechanism
- [ ] Author `.claude/skills/dev-build-astro/kit/layout-structures.json` with at least three structure ids. Basis: D10. Verify: P2 acceptance.
- [ ] Author `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js` exporting `selectLayoutStructureId`. Basis: D3, D10. Verify: P2 acceptance.
- [ ] Thread `picker_seed`, `layout_variance_seed_offset`, and `site_id` through `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`. Basis: D3. Verify: P2 acceptance.
- [ ] Branch `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` on the selected structure. Basis: D10. Verify: P3 acceptance.

### W3 - Fixture coverage and gate registration
- [ ] Add a `test-audit-satellite-network` fixture pair with identical section sequence and different copy; assert it scores above threshold and fails. Basis: D1, D8. Verify: `bun run test:audit-satellite-network` fails before the W1 repair and passes after it.
- [ ] Keep the existing distinct-skeleton fixture passing. Basis: D1. Verify: same command.
- [ ] Override the DOM threshold to `0.7` in structural-failure fixtures rather than changing comparator semantics. Basis: D1. Verify: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` carries the override and `audit-core.ts:pair` is unchanged.
- [ ] Add `bun run test:audit-satellite-network` to `package.json:framework:verify:core`. Basis: D8. Verify: `rg -n "framework:verify:core" package.json` shows the script in the chain.

### W4 - Series correction
- [ ] Rewrite `issues/open/satellite-render-fidelity/SERIES.md` phase `01-rendered-output`: replace the `files_disjoint` line, set `Normalized dependency barriers` to name the layout-before-mobile barrier, and move `mobile-render-verification` to wave 2 depending on 01 serial. Basis: D7. Verify: `bun issues/.scripts/lifecycle.ts --self-test` passes and the phase states one barrier.
- [ ] Leave phase `02-brand-assets` unchanged. Basis: D7. Verify: no diff in `SERIES.md` lines 37-48.

### Regression and preservation
- [ ] `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` and `hash-css-classes.ts` are unmodified. Basis: D5. Verify: `git --no-pager diff --stat` names neither file.
- [ ] A `dev-build-astro` handoff with no layout-selection input renders the existing structure. Basis: D5. Verify: a generic-handoff fixture build is byte-stable against its pre-change output.
- [ ] No third bare `archetype` sense is introduced and no existing use is renamed. Basis: D6. Verify: `rg -n "layout.?archetype" .claude/` returns no matches, and gate id `archetype-intent` plus halt code `NONINDEXABLE_ARCHETYPE_MATCH_MODE` are unchanged.
- [ ] No per-workspace hand-authored layouts. Basis: D2.

## Execution Packets

### Packet P1 — Repair the network structural digest

grade: code — the structural digest is the payload codec whose output `per-site-comparison-payload.schema.json` carries between the per-site and network-comparison passes.
Basis: D1, D4, D9

#### Context

`structuralHash` hashes the joined tag sequence of a whole page, so copy-length differences change the digest and two sites sharing one skeleton produce disjoint hash sets. `structuralSimilarity` Jaccards those sets to 0 and `pair` compares `value > threshold`, so the uniform network passes the gate that exists to catch it. Replace the digest with a section-identity digest that is stable across copy and sensitive to structure.

#### Ground first

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `structuralHash`, `structuralSimilarity`, `pairwiseResults`, `pair`, and the `structural_digests` producer near the payload builder.
- [ ] `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html` — the rendered `<section data-section="...">` marker the new digest keys on.
- [ ] `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` — the Steps line that misstates the current digest.

#### Checklist

- [ ] Export `structuralHash` from `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` by adding it to the existing `export { readHandoff, sha256, stableJson }` line.
- [ ] Rewrite `structuralHash` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` to digest two joined parts: the ordered landmark skeleton and the ordered section sequence. Before: `sha256` over `[...html.matchAll(/<\/?([a-z0-9-]+)(?:\s|>)/gi)].map(m => m[1].toLowerCase()).join('/')`. After: `sha256` over `<landmarks>||<sections>`, where `<landmarks>` is each `header|nav|main|footer|aside` open tag as `tag@<nesting depth>` in document order, and `<sections>` is each `data-section` attribute value in document order.
- [ ] Leave `structuralSimilarity`, `pairwiseResults`, and `pair` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` unchanged.
- [ ] Add the acceptance test at `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts` from the source in `#### Acceptance`.
- [ ] Rewrite the Steps line at `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md:22` to name the landmark skeleton and section sequence.

#### Constraints

- Preserve the metric name `dom_structural_similarity`, the threshold key `dom_structural_similarity_threshold`, the `value > threshold` comparator, and the `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH` halt code. Basis: D1.
- Keep `structural_digests` computed from rendered `dist` HTML. Never read `ledger.schema.json:network_structural_variance_hash`. Basis: D4.
- Add no `all_members_one_skeleton` field or any second structural metric. Basis: D9.

#### Acceptance

Test path: `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`

Synthesis probe: `bun test .claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`
Gate: `git diff --exit-code -- .claude/skills/test-audit-satellite-network/test/structural-digest.test.ts && bun test .claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`

Verbatim source:

```ts
import { expect, test } from 'bun:test';
import * as auditCore from '../scripts/audit-core';

const page = (sections: string[], body: string): string =>
  `<html><body><header><nav>n</nav></header><main id="main-content">${sections
    .map((id) => `<section data-section="${id}"><p>${body}</p></section>`)
    .join('')}</main><footer>f</footer></body></html>`;

const digest = (html: string): string => {
  const fn = (auditCore as Record<string, unknown>).structuralHash;
  if (typeof fn !== 'function') throw new Error('audit-core must export structuralHash');
  return (fn as (html: string) => string)(html);
};

test('digest is stable across copy length', () => {
  expect(digest(page(['hero', 'faq'], 'short'))).toBe(digest(page(['hero', 'faq'], 'a much longer paragraph of copy')));
});

test('digest separates different section sequences', () => {
  expect(digest(page(['hero', 'faq'], 'x'))).not.toBe(digest(page(['faq', 'hero'], 'x')));
});

test('digest separates different landmark skeletons', () => {
  const sidebar = '<html><body><aside><nav>n</nav></aside><main id="main-content"><section data-section="hero"><p>x</p></section></main><footer>f</footer></body></html>';
  expect(digest(page(['hero'], 'x'))).not.toBe(digest(sidebar));
});
```

Reader-judged clause, which is why this packet is not `machine-covered`: the doc rewrite at `check-dom-uniqueness-deferred.md:22` must describe the same inputs the code hashes, and no test decides that.

#### Done

`structuralHash` is exported and section-identity based, the three authored tests pass, the identifier constraints above are unchanged, and the digest doc names the same inputs as the code.

### Packet P2 — Layout structure catalog and deterministic selector

grade: contract
Basis: D2, D3, D10

#### Context

The satellite build handoff carries no layout input, so every site renders the one skeleton in `pattern-layout-template.astro`. Add a catalog of structures and a deterministic per-site selector, seeded from config fields that already exist. This packet produces the catalog and the selector; P3 renders them.

#### Ground first

- [ ] `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `DevBuildAstroHandoffInputs` and `buildDevBuildAstroHandoffInputs`, the five-field handoff this extends.
- [ ] `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `picker_seed` and `layout_variance_seed_offset`, present as properties and absent from `required`.
- [ ] `.claude/workspaces/seo/satellite-network/phase-input-map.json` — `per-site-build`, the three-entry phase hash.
- [ ] `.claude/skills/dev-build-astro/scripts/lib/component-map.js` — the `scripts/lib/*.js` module shape the selector follows.
- [ ] `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` — the kit data-file shape the catalog follows.

#### Checklist

- [ ] Add `.claude/skills/dev-build-astro/kit/layout-structures.json` with a `structures` array of at least three entries, each carrying `id` and a body-region arrangement description. Suggested ids: `stacked-top-nav` (the current arrangement), `sidebar-left`, `split-masthead`.
- [ ] Add `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js` exporting `selectLayoutStructureId({picker_seed, layout_variance_seed_offset, site_id})`. Shape: read the catalog, compute `sha256(`${picker_seed}|${layout_variance_seed_offset}|${site_id}`)`, take its leading hex digits as an integer, reduce modulo the catalog length, return that entry's `id`.
- [ ] Add `layout_structure_seed` and `layout_structure_offset` to `DevBuildAstroHandoffInputs` in `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` as one all-present-or-all-absent group.
- [ ] Populate both fields plus the existing `project_name` site id in `buildDevBuildAstroHandoffInputs` in `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` from the network config.
- [ ] Move `picker_seed` and `layout_variance_seed_offset` into the top-level `required` array of `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`.
- [ ] Add `satellite-network-config.json` to the `per-site-build` array in `.claude/workspaces/seo/satellite-network/phase-input-map.json`.
- [ ] Declare the layout-selection input group in `.claude/skills/dev-build-astro/SKILL.md` under `inputs.optional`.
- [ ] Add the acceptance test at `.claude/skills/dev-build-astro/test/layout-structure-selector.test.ts` from the source in `#### Acceptance`.

#### Constraints

- No site ordinal, declared-order index, wall-clock, or run counter in the selection input. Basis: D3.
- `.claude/skills/dev-build-astro/kit/layout-structures.json` is the only new store this leaf creates; the 2026-08-25 operator waiver covers that file and nothing else. Basis: D10.
- Do not add a satellite pipeline phase, and do not invoke `design-pick-from-pool` or `design-create-compositions`. Basis: D2.
- A handoff supplying none of the layout-selection group leaves the generic build path unchanged. Basis: D5.

#### Acceptance

Test path: `.claude/skills/dev-build-astro/test/layout-structure-selector.test.ts`

Synthesis probe: `bun test .claude/skills/dev-build-astro/test/layout-structure-selector.test.ts`
Gate: `git diff --exit-code -- .claude/skills/dev-build-astro/test/layout-structure-selector.test.ts && bun test .claude/skills/dev-build-astro/test/layout-structure-selector.test.ts`

Verbatim source:

```ts
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';

const SELECTOR = '.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js';
const CATALOG = '.claude/skills/dev-build-astro/kit/layout-structures.json';

const selectLayoutStructureId = async (input: object): Promise<string> => {
  if (!existsSync(SELECTOR)) throw new Error(`missing selector module ${SELECTOR}`);
  const mod = (await import(`../../../../${SELECTOR}`)) as Record<string, unknown>;
  const fn = mod.selectLayoutStructureId;
  if (typeof fn !== 'function') throw new Error('selector must export selectLayoutStructureId');
  return (fn as (i: object) => string)(input);
};

const seed = { picker_seed: 'net-alpha', layout_variance_seed_offset: 0 };

test('catalog declares at least three structure ids', () => {
  if (!existsSync(CATALOG)) throw new Error(`missing catalog ${CATALOG}`);
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8')) as { structures: Array<{ id: string }> };
  expect(catalog.structures.length).toBeGreaterThanOrEqual(3);
});

test('selection is deterministic for the same site inputs', async () => {
  expect(await selectLayoutStructureId({ ...seed, site_id: 'site-1' })).toBe(await selectLayoutStructureId({ ...seed, site_id: 'site-1' }));
});

test('selection carries no site ordinal', async () => {
  const first = await selectLayoutStructureId({ ...seed, site_id: 'site-3' });
  await selectLayoutStructureId({ ...seed, site_id: 'site-1' });
  await selectLayoutStructureId({ ...seed, site_id: 'site-2' });
  expect(await selectLayoutStructureId({ ...seed, site_id: 'site-3' })).toBe(first);
});

test('a five-site network spans more than one structure', async () => {
  const ids = await Promise.all(['s1', 's2', 's3', 's4', 's5'].map((site_id) => selectLayoutStructureId({ ...seed, site_id })));
  expect(new Set(ids).size).toBeGreaterThan(1);
});
```

Reader-judged clause, which is why this packet is not `machine-covered`: the `SKILL.md` input-group declaration and the schema `required` promotion are contract prose no test decides.

#### Done

The catalog carries at least three structures, the selector is deterministic and ordinal-free, the four authored tests pass, the handoff and phase hash carry the seed inputs, and a handoff without the group is unchanged.

### Packet P3 — Render the selected structure in the layout template

grade: contract
Basis: D5, D10
after: P2

#### Context

`pattern-layout-template.astro` has one fixed body arrangement: skip link, `header.site-header` wrapping `nav.site-nav`, `main#main-content`, `footer.site-footer`. Branch that body region on the structure id P2 resolves, while every shared contract in the file stays common.

#### Ground first

- [ ] `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the `Props` interface at line 22 and the `<body>` region from line 157.
- [ ] `.claude/skills/dev-build-astro/kit/layout-structures.json` — the structure ids P2 produced.
- [ ] `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js` — the selector P2 produced.

#### Checklist

- [ ] Add an optional `layoutStructureId?: string` field to the `Props` interface in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`, defaulting to the current arrangement when absent.
- [ ] Branch the `<body>` region of `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` on `layoutStructureId`, one explicit semantic branch per catalog id. Before: one fixed `header` → `main` → `footer` sequence. After: one branch per id, each arranging the same landmarks differently — for example `sidebar-left` wrapping the nav in an `aside` beside `main`, and `split-masthead` moving primary nav into the footer.
- [ ] Keep the head region, global styles, `<slot name="head" />`, and the inline script block of `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` outside every branch.
- [ ] Add the acceptance test at `.claude/skills/dev-build-astro/test/layout-structure-render.test.ts` from the source in `#### Acceptance`.

#### Constraints

- Every branch preserves exactly one `main#main-content`, one navigation landmark, a skip link targeting `#main-content`, `transition:persist="header"` on the header landmark, `transition:animate="fade"` on `main`, and the named slots `head`, `nav`, `footer`, and default. Basis: D10.
- Take no diff in `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` or `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`. Basis: D5.
- An absent `layoutStructureId` renders the existing arrangement byte-identically. Basis: D5.

#### Acceptance

Test path: `.claude/skills/dev-build-astro/test/layout-structure-render.test.ts`

Synthesis probe: `bun test .claude/skills/dev-build-astro/test/layout-structure-render.test.ts`
Gate: `git diff --exit-code -- .claude/skills/dev-build-astro/test/layout-structure-render.test.ts && bun test .claude/skills/dev-build-astro/test/layout-structure-render.test.ts`

Verbatim source:

```ts
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const TEMPLATE = '.claude/skills/dev-build-astro/kit/pattern-layout-template.astro';
const CATALOG = '.claude/skills/dev-build-astro/kit/layout-structures.json';

const template = (): string => readFileSync(TEMPLATE, 'utf8');

test('every catalog id has a branch in the template', () => {
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8')) as { structures: Array<{ id: string }> };
  const source = template();
  for (const structure of catalog.structures) expect(source).toContain(structure.id);
});

test('shared layout contracts survive the branch', () => {
  const source = template();
  expect(source).toContain('id="main-content"');
  expect(source).toContain('transition:persist="header"');
  expect(source).toContain('transition:animate="fade"');
  expect(source).toContain('<slot name="head" />');
  expect(source).toContain('<slot name="nav">');
  expect(source).toContain('<slot name="footer">');
});

test('the template accepts a layout structure id', () => {
  expect(template()).toContain('layoutStructureId');
});
```

Reader-judged clause, which is why this packet is not `machine-covered`: whether each branch is a genuinely different arrangement rather than a cosmetic reshuffle is a judgment no assertion makes.

#### Done

Each catalog id has a semantic branch, the shared contracts hold in every branch, the three authored tests pass, and an absent id renders the pre-change arrangement.

### Packet P4 — Fixture coverage and gate registration

grade: contract
Basis: D1, D8
after: P1, P3

#### Context

`test:audit-satellite-network` exists in `package.json` and no aggregate script invokes it, so the gate P1 repairs runs in no chain that verifies it. The fixture HTML builder also emits no `data-section` markers, so the repaired digest needs fixture support before it can be exercised end to end.

#### Ground first

- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `siteFixtureHtml`, `makeSite`, and the case-list `run()` at the end of the file.
- [ ] `package.json` — the `framework:verify:core` chain and the existing `test:audit-satellite-network` script.

#### Checklist

- [ ] Extend `siteFixtureHtml` in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` to wrap its body content in `<section data-section="...">` elements driven by a new `SiteOptions` field.
- [ ] Add a case to `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` building two sites with the same section sequence and different `bodyText`, asserting `dom_structural_similarity` reports `fail`.
- [ ] Add a case to `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` building two sites with different section sequences, asserting `dom_structural_similarity` reports `pass`.
- [ ] Override `dom_structural_similarity_threshold` to `0.7` in those two cases in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` rather than changing comparator semantics.
- [ ] Append `&& bun run test:audit-satellite-network` to the `framework:verify:core` script in `package.json`.

#### Constraints

- Do not change `pair` or the `value > threshold` comparator in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`. Basis: D1.
- Do not register `.claude/skills/design-pick-from-pool/test/run-all.mjs`; the 2026-08-25 operator ruling keeps it out of this leaf. Basis: D8.

#### Acceptance

Synthesis probe: `bun run test:audit-satellite-network`
Gate: `bun run test:audit-satellite-network && bun run framework:verify:core`

The probe runs the existing fixture runner, which executes today and gains the two new cases here.

#### Done

Both new cases pass, the existing fixtures still pass, and `framework:verify:core` invokes `test:audit-satellite-network`.

### Packet P5 — Correct the series phase to a barrier pair

grade: contract
Basis: D7

#### Context

`SERIES.md` declares `01-rendered-output` `files_disjoint` because mobile owns the audit core, and places both leaves at wave 1 depending on none. P1 puts this leaf's primary repair in `audit-core.ts`, which is `mobile-render-verification`'s declared primary edit surface, so the two would write the same file concurrently.

#### Ground first

- [ ] `issues/open/satellite-render-fidelity/SERIES.md` — phase `01-rendered-output` at lines 22 to 35, and phase `02-brand-assets` at lines 37 to 48.
- [ ] `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/planning/plan.md` — `## Scope Of The Leaf`, which names `audit-core.ts` its primary edit surface.

#### Checklist

- [ ] Replace the `files_disjoint` line for phase `01-rendered-output` in `issues/open/satellite-render-fidelity/SERIES.md` with a statement that both leaves edit `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`.
- [ ] Set `Normalized dependency barriers` for phase `01-rendered-output` in `issues/open/satellite-render-fidelity/SERIES.md` to name the layout-before-mobile barrier.
- [ ] Change the `mobile-render-verification` wave line in `issues/open/satellite-render-fidelity/SERIES.md` to wave 2 depending on 01 serial.

#### Constraints

- Leave phase `02-brand-assets` in `issues/open/satellite-render-fidelity/SERIES.md` unchanged; its barrier already sits behind both leaves. Basis: D7.
- Do not edit `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/`; this packet corrects the series record only. Basis: D7.

#### Acceptance

Synthesis probe: `bun issues/.scripts/lifecycle.ts --self-test`
Gate: `bun issues/.scripts/lifecycle.ts --self-test`

Artifact state to inspect: phase `01-rendered-output` in `issues/open/satellite-render-fidelity/SERIES.md` states one barrier and no `files_disjoint` claim, and `mobile-render-verification` reads wave 2 depending on 01 serial.

#### Done

The phase declares the barrier, mobile sits at wave 2, `02-brand-assets` is unchanged, and the lifecycle self-test passes.

## Acceptance Criteria

A freshly built N-site network has members with materially different structural skeletons verifiable without inspecting class names or colors; the network gate scores rendered `dist` HTML and fails the all-members-one-skeleton case before go-live; assignment is deterministic from per-site inputs with no network ordinal; the repaired gate runs in `framework:verify:core`; the anonymizer and generic build path take no diff; and `archetype` gains no third sense.

## Constraints And Exclusions

Do not weaken or repurpose the anonymizer to fake structural variety. Do not make assignment random, wall-clock dependent, or network-ordinal. Do not edit `design-create-compositions` for this leaf - D2 shows it is off the satellite path. Do not add a second structural metric or a separate uniformity flag. Do not rename either existing `archetype` sense. Do not hand-author per-workspace layouts. Do not touch `audit-core.ts` concurrently with `mobile-render-verification`; D7's barrier is the coordination.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - `DevBuildAstroHandoffInputs` and `buildDevBuildAstroHandoffInputs`, the closed satellite build handoff that decides D2.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - `per-site-build`, the phase hash that confirms the same three inputs.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `structuralHash`, `structuralSimilarity`, `pairwiseResults`, `pair`; the digest contract D1 and D9 rest on.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` - the Steps line the digest doc overstates.
- `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs` - `buildLayoutPlan`, the deterministic sequencer and its seed inputs behind D3 and F1 O1.
- `.claude/skills/dev-build-astro/SKILL.md` - the input manifest that declares no layout-plan input.
- `.claude/skills/design-create-compositions/SKILL.md` - the input manifest D2 strikes from scope.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the shared skeleton the observed uniformity comes from, and F1 O2's edit surface.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - the route-segment `archetype` sense behind D6.
- `.claude/skills/dev-build-astro/verification-gates.json` - gate id `archetype-intent`, a machine identifier carrying that sense.
- `.claude/skills/dev-build-astro/scripts/verify-nonindexable-archetypes.js` - halt code `NONINDEXABLE_ARCHETYPE_MATCH_MODE`, the same.
- `.claude/skills/arch-define-entity/data/persona.schema.json` - `brand_archetype`, the second settled sense.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` and `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - the cosmetic layers D5 preserves.
- `package.json` - `framework:verify:core` and `test:audit-satellite-network`, the registration gap behind D8.
- `issues/open/satellite-render-fidelity/SERIES.md` - the `files_disjoint` assertion D7 corrects.
- `.claude/skills/design-pick-from-pool/test/run-all.mjs` - the unregistered layout-variance suite deferred to F1.

## Doc/Code Tensions

- `check-dom-uniqueness-deferred.md:22` says the digest hashes "tag names, class-list shape, and nesting depth"; `audit-core.ts:structuralHash` hashes tag names only, discarding both class-list shape and nesting depth. W1 corrects the doc in the same change as the code.
- `SERIES.md:25` asserts `01-rendered-output` is `files_disjoint` because "mobile owns the audit core"; D1 places this leaf's primary repair in the same file. W4 corrects it.
- `lanes/align.md` treats only a *substantive* `## Outside Frame` as owed an alignment row, while `issues/.scripts/lifecycle/decision-table-codec.ts:208` treats any non-empty body as substantive, so a frame reading `None.` blocked `decisions-merge` on this leaf. Repaired here by emptying the body; the codec divergence is a lifecycle defect outside this leaf's scope.

## Addendum Log

- 2026-08-24: materialized as leaf `satellite-layout-uniformity` of series `satellite-render-fidelity` from consolidated seed `issues/open/satellite-layout-uniformity.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
- 2026-08-24: scope lock (operator, slot A position interview 1-A): edit authority widened past `.claude/skills/dev-build-astro/kit/` to the layout-plan wiring path - `.claude/skills/design-create-compositions/` and `.claude/skills/dev-build-astro/` may take a `layout_plan_path` input and honor `layout-plan.json` `section_sequence`. Superseded in part by D2: the `design-create-compositions` half is struck as unreachable from the satellite build.
- 2026-08-24: scope lock (operator, slot A position interview 2-A): this leaf repairs the network structural digest in `audit-core.ts`. That file is `mobile-render-verification`'s declared primary edit surface, so phase `01-rendered-output` is no longer `files_disjoint`. Carried into D7.
- 2026-08-25: alignment repair before synthesis. Row `A2` carried no `response` though `planning/b.md` round-1 item 2 recorded a concede on `a-F2`; patched to `adopt`. `planning/b.md` `## Outside Frame` carried a `None.` body that `decision-table-codec.ts:208` reads as substantive, so `decisions-merge` demanded a `b:outside-frame` row that no pass had written; body emptied per operator choice. Both defects blocked dispatch, neither changed any judgment.
- 2026-08-25: planning synthesis. `## Frozen Fork Brief - A1`, `- A7`, and `- A9` replaced by structured disposition. A7 (`a-F5` "keep `section_sequence` / `structural_variance_hash` and decline a third `archetype` sense" against `b-F5` "restrict the term to the explicit field `brand_archetype`") ruled for slot A as D6 on the machine-identifier evidence; slot B had already conceded in round 1. A9 (`a-F7` "register the existing `design-pick-from-pool` test suite in `framework:verify:core`" against `b-F6` "blocking fixture coverage plus full framework verification") merged into D8. A1 (`a-F1` "reuse `layout-plan.json` `section_sequence`; author no layout archetypes" against `b-F1` "in one build-kit catalog and the existing layout template") was escalated rather than ruled, because the synthesis grounding pass established that the satellite build handoff reaches neither `design-pick-from-pool` nor `design-create-compositions`, invalidating the premise both round-1 positions converged on.
- 2026-08-25: operator ruling on the escalated A1 batch (1-B). `decline_new_stores` is waived for `.claude/skills/dev-build-astro/kit/layout-structures.json` only; no other new store is authorized. The scope lock still forbids a new satellite pipeline phase, closing slot A's corrected option. `b-F2`'s site-ordinal term is struck under D3, and `design-pick-from-pool` registration stays out of this leaf under D8. Recorded as D10; slot B's original `b-F1` is reinstated with the ordinal removed.
- 2026-08-25: `## Execution Packets` cut as P1 through P5 with authored acceptance. The executability check rejected the first P1 probe, which imported `structuralHash` as a named binding and could not load because `audit-core.ts` does not export it; rewritten to a namespace import so the body executes and the assertions fail red. All five packets are `llm-reviewed`; each names the clause a reader still has to judge.
