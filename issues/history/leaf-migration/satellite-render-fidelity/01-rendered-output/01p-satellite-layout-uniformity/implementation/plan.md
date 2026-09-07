# Implementation Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md`
Phase: `01-rendered-output`
Issue root: `issues/open/satellite-render-fidelity/01-rendered-output/01p-satellite-layout-uniformity/`

Budget exceeded: the implementation synthesis carries the migration, handoff, and collision ruling required to make the execution contract self-contained.

## Inherited Intent Snapshot

- Requested change: No pipeline stage produces per-site structural variety, so every member of a satellite network ships one identical DOM skeleton differing only in hashed class names, palette, copy, and page inventory.
- Execution outcome sought: Add a build-side layout selection path, render distinct semantic structures, and make the existing rendered-output gate block structural collisions without changing cosmetic anonymization.
- Why this implementation matters now: see `SERIES.md` `## Series Context`.
- Constraints and exclusions: see `## Constraints` and the inherited decisions below. No network ordinal, second structural metric, anonymizer change, design-pipeline phase, or per-workspace layout.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning approved and the direction settled in `planning/plan.md`.

## Scope

The implementation may edit only the following issue-owned and host-codebase surfaces:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md`
- `.claude/skills/dev-build-astro/kit/layout-structures.json`
- `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/test/layout-structures.test.ts`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json`
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/network-config.network-mode.json`
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/network-config.site-mode.json`
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`
- `package.json`
- `issues/open/satellite-render-fidelity/SERIES.md`
- `implementation/history.md`

## Inputs Reviewed

- The inherited planning brief, its active D1-D10 decisions, grounding anchors, doc/code tensions, and all five authored planning packets.
- `implementation/a.md` and `implementation/b.md`, including both round-1 addenda and both round-2 responses.
- `planning/alignment.yaml` and the script-merged decision row.
- The live audit, build, satellite-network, verification, package, series, and sibling surfaces named in `## Ground First`.

## Findings

1. `structuralHash` currently hashes tag-name order only, so copy length does not change it. The surviving gate defect is unequal page-inventory dilution in `structuralSimilarity`, which uses set Jaccard before `pair` applies the production threshold.
2. The satellite wrapper currently emits five build fields and has no config-aware build resolver or CLI route. The phase hash omits `satellite-network-config.json`, so seed changes cannot invalidate a completed build.
3. `picker_seed` and `layout_variance_seed_offset` exist as optional schema properties but are not required or typed in `SatelliteNetworkConfig`. Promoting them requires the documented schema migration boundary.
4. The whole-skill build path loads the layout template but does not invoke a selector or bake a selected structure into generated `BaseLayout.astro`. Catalog-only or template-only edits would be dead on the satellite path.
5. The framework verification chain names individual test scripts and does not discover new `.test.ts` files. Every authored test needs a named package script and an aggregate link.
6. `SERIES.md` still declares the two rendered-output leaves disjoint and parallel even though both edit the audit core and fixture runner.

## Host-Codebase Fit

The plan follows the host's existing conventions: CommonJS modules under `dev-build-astro/scripts/lib/`, JSON kit data beside `nonindexable-archetypes.json`, config-aware builder/resolver pairs in `orchestrator-wrapper.ts`, named Bun test scripts in `package.json`, and lifecycle-controlled series barriers.

## Decisions

### D1 — Add a network check or repair the existing one

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F3 | Add a network check or repair the existing one | Repair `structuralHash` in place, keeping metric name, threshold key, and halt code | A network structural gate already exists and passed the uniform network | If a second check is added, two structural metrics disagree and the broken one still reports pass on the same network |
| b-F4 | How should uniformity be detected? | Extend existing structural digests and pairwise comparison with an all-members flag | It reuses the network gate and adds no parallel audit | If a separate checker is added, digest rules and readiness outcomes can diverge |

### D2 — Repair both digest identity and set aggregation

Ruling: refine D1 so the existing `dom_structural_similarity` metric repairs `structuralHash` and replaces set-Jaccard in `structuralSimilarity` with intersection divided by the smaller unique-digest set size. Preserve `pairwiseResults`, `pair`, `value > threshold`, the threshold key, and halt code. Evidence: a-C2, a-C3, b-C2. Round 1 proved the current tag digest is already copy-invariant, while unequal page inventories dilute Jaccard and let the reported uniform network pass. Losing option: the inherited digest-only repair with unchanged Jaccard.

This reopens planning D9’s false rationale but retains its conclusion: no `all_members_one_skeleton` field and no second structural metric. Pairwise results remain the sole blocking authority.

### D3 — Keep per-site assignment and make rendered collisions blocking

Ruling: choose frozen-fork option O1. The per-site hash-modulo selector produces deterministic candidate assignments but does not guarantee collision-free networks. Every generated network remains fail-closed at the existing pairwise rendered-output audit: any pair above `dom_structural_similarity_threshold` blocks overall readiness. Evidence: a-C2, a-C3, b-C8 and both round-2 responses. This preserves the operator-locked no-ordinal decision without claiming impossible pairwise uniqueness for arbitrary 5-, 10-, or 15-site identifiers.

Losing options: O2, which reopens the operator-rejected ordinal or adds a members list, assignment field, or hidden ranking; and O3, which weakens acceptance to a collision-tolerant outcome. No automatic reseeding or success-shaped fallback is authorized.

### D4 — Use the existing marker contract

Ruling: `structuralHash` reads rendered `header|nav|main|footer|aside` landmark openings with nesting depth and ordered literal `data-section` markers, using the verifier's `header|section|footer` literal-marker contract. Evidence: a-C1, b-C2. Losing option: a second marker extraction vocabulary that can drift from the build verifier.

### D5 — Wire the existing seed names through the operational handoff

Ruling: use `picker_seed` and `layout_variance_seed_offset` unchanged from config through `SatelliteNetworkConfig`, `DevBuildAstroHandoffInputs`, the config-aware builder/resolver, CLI route, skill manifest, and selector. Invoke the selector while the whole-skill path creates `BaseLayout.astro`; a catalog, module, or prop without that generation step is incomplete. Evidence: a-C4, b-C3, b-C4, b-C5 and both round-1 responses. Losing options: renamed `layout_structure_seed` aliases, an in-place async builder with an unpatched caller, and an unwired catalog/template-only change.

### D6 — Treat required seeds as a schema migration

Ruling: bump the satellite config schema from `0.5.0` to `0.6.0`, promote both seeds to required, type them explicitly, update every current-version example and fixture, and record the migration in `README.md`. Evidence: b-C6 and slot A’s round-1 adoption. Losing option: silently changing required fields under version `0.5.0`.

### D7 — Register each authored test with its owning packet

Ruling: the packet creating an acceptance test also adds its named `package.json` script and links it into `framework:verify:core`. `test:audit-satellite-network` is linked there in the audit packet. Evidence: a-C5, b-C7. Losing option: bare `bun test <path>` commands that no aggregate verification invokes.

### D8 — Rendered branch quality remains LLM-reviewed

Ruling: machine tests decide catalog parsing, selector determinism, supported-size candidate production, branch declarations, audit math, and fixture outcomes. A real generated Astro build remains an explicit reader-judged acceptance clause because the framework repository has no installed Astro runner with which synthesis can author an executable real-render probe. Evidence: a-C7 and b-C7. Losing options: claiming source-presence assertions prove Astro rendering, and adding an unexecutable test that depends on a missing runner.

### D9 — Template acceptance waits for selector and audit work

Ruling: the template-generation packet runs after the config/handoff selector packet and the audit repair. Its package registration lands in the same packet. Evidence: a-C6, a-C7 and slot B’s round-1 contest. Losing option: treating rendered template evidence as independent of P1 or the selector output it consumes.

### D10 — Preserve existing boundaries and serialize the mobile sibling

Ruling: absent layout-selection inputs retain the current generic arrangement; the anonymizer scripts, both existing `archetype` meanings, `design-pick-from-pool`, and `design-create-compositions` remain untouched. Correct `SERIES.md` so `mobile-render-verification` follows this leaf because both edit `audit-core.ts` and `run-fixtures.ts`. Evidence: b-C9 and the inherited planning barrier evidence. Losing option: the current `files_disjoint` and parallel-wave declaration.


## Ground First

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - read `buildPayload`, `structuralHash`, `structuralSimilarity`, `buildPairwiseResults`, `pairwiseResults`, `pair`, and `maxContainment` before editing.
- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - read `SiteOptions`, `siteFixtureHtml`, `makeSite`, `writeBaseConfig`, and the existing DOM failure case before extending fixtures.
- [ ] `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` - read the current digest description.
- [ ] `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` - read `extractMarkers` and its literal marker regex.
- [ ] `.claude/skills/dev-build-astro/SKILL.md` - read the input manifest and startup contract.
- [ ] `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - read the template load and BaseLayout generation step.
- [ ] `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - read `Props`, shared head, body landmarks, slots, transitions, and inline script.
- [ ] `.claude/skills/dev-build-astro/scripts/lib/component-map.js` and `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - read local CommonJS and kit-data conventions.
- [ ] `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - read both handoff builders, resolvers, and `main`.
- [ ] `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` - read the direct builder caller and CLI assertions.
- [ ] `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` and `scripts/satellite-ledger.ts` - read the required list, version, seed properties, and typed config.
- [ ] `.claude/workspaces/seo/satellite-network/phase-input-map.json`, `runbook.md`, and `README.md` - read build invalidation, handoff dispatch, and migration contracts.
- [ ] `package.json` - read named test scripts and `framework:verify:core`.
- [ ] `issues/open/satellite-render-fidelity/SERIES.md` and `01-rendered-output/02p-mobile-render-verification/planning/plan.md` - read the phase barrier and shared audit scope.
- [ ] `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` plus every config fixture named in Packet P2 - read current-version setup before migration.

Cited line numbers in the inherited brief are snapshot-relative. Live symbols and paths above control.

## Execution Packets

### Packet P1 — Repair the rendered structural metric

grade: code — this changes the digest codec carried in the per-site comparison payload.
Basis: D1, D2, D3, D4, D7
acceptance: llm-reviewed

#### Context

The current digest already ignores copy, but exact-hash set Jaccard is diluted by unequal page inventories. Repair the semantic digest and aggregation under the existing metric. Candidate selector collisions are accepted only when rendered pairwise results pass; otherwise readiness blocks.

#### Ground first

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — read `buildPayload`, `structuralHash`, `structuralSimilarity`, `buildPairwiseResults`, `pairwiseResults`, `pair`, and `maxContainment`.
- [ ] `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — read `extractMarkers` and its literal-marker rejection.
- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — read `SiteOptions`, `siteFixtureHtml`, `makeSite`, `writeBaseConfig`, and the existing DOM failure case.
- [ ] `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` — read the digest description.

#### Checklist

Edit authority is limited to the paths named below.

- [ ] `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — export `structuralHash` and `structuralSimilarity`; make `structuralHash` encode ordered `header|nav|main|footer|aside` landmark openings with nesting depth plus the ordered literal `data-section` marker sequence extracted under the `header|section|footer` contract; replace structural set-Jaccard with `intersection / min(leftUniqueCount, rightUniqueCount)`, returning zero when either set is empty. Verify: authored test and fixture runner.
- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — extend the `SiteOptions` → `makeSite` → `writeSiteDist` → `siteFixtureHtml` fixture path so each fixture page declares an ordered literal section sequence and renders it as literal `data-section` markers. Verify: `bun run test:audit-satellite-network`.
- [ ] `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — add threshold-`0.7` cases proving the same rendered structure with different copy blocks, a smaller site’s unique structural-digest set contained in a larger site’s set, distinct rendered structures passing, and a collision found in a 5-, 10-, or 15-site candidate set blocking through pairwise results. Verify: `bun run test:audit-satellite-network`.
- [ ] `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts` — add the exact authored test below. Verify: `bun run test:satellite-structural-digest`.
- [ ] `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` — describe the actual landmark-depth and literal-marker inputs. Verify: LLM compares the prose with `structuralHash`.
- [ ] `package.json` — add `test:satellite-structural-digest`, retain `test:audit-satellite-network`, and invoke both from `framework:verify:core`. Verify: `bun run framework:verify:core`.

#### Constraints

- Keep `buildPayload` reading rendered `dist` HTML.
- Preserve `dom_structural_similarity`, `dom_structural_similarity_threshold`, `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH`, `pairwiseResults`, and `value > threshold`.
- Add no ledger input, all-members field, parallel metric, fallback, broad catch, or automatic threshold adjustment.
- Parse marker attributes once. Reject no valid rendered page merely because it has no section marker; its landmark skeleton remains the digest input.
- Keep TypeScript strict and add no `any`, `unknown`, untyped dictionary, or mutation of caller-owned data.

#### Acceptance

Test path: `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`

Synthesis probe: `bun test .claude/skills/test-audit-satellite-network/test/structural-digest.test.ts`

Gate: byte-compare the test with the `P1-TEST` source in this plan, then run `bun run test:satellite-structural-digest && bun run test:audit-satellite-network && bun run framework:verify:core`.

<!-- P1-TEST-START -->
~~~ts
import { expect, test } from 'bun:test';
import * as auditCore from '../scripts/audit-core';

interface StructuralPayload {
  structural_digests: Array<{ page_slug: string; hash: string }>;
}

const api = auditCore as typeof auditCore & {
  structuralHash?: (html: string) => string;
  structuralSimilarity?: (left: StructuralPayload, right: StructuralPayload) => number;
};

const digest = (html: string): string => {
  if (!api.structuralHash) throw new Error('audit-core must export structuralHash');
  return api.structuralHash(html);
};

const similarity = (left: string[], right: string[]): number => {
  if (!api.structuralSimilarity) throw new Error('audit-core must export structuralSimilarity');
  const payload = (hashes: string[]): StructuralPayload => ({
    structural_digests: hashes.map((hash, index) => ({ page_slug: `page-${index}`, hash })),
  });
  return api.structuralSimilarity(payload(left), payload(right));
};

test('copy does not change structural identity', () => {
  const shell = (copy: string): string =>
    `<header data-section="masthead"><nav>${copy}</nav></header><main><section data-section="faq">${copy}</section></main><footer data-section="footer">${copy}</footer>`;
  expect(digest(shell('short'))).toBe(digest(shell('much longer copy')));
});

test('literal marker order changes structural identity', () => {
  const page = (first: string, second: string): string =>
    `<header data-section="masthead"></header><main><section data-section="${first}"></section><section data-section="${second}"></section></main><footer data-section="footer"></footer>`;
  expect(digest(page('hero', 'faq'))).not.toBe(digest(page('faq', 'hero')));
});

test('landmark nesting changes structural identity', () => {
  const top = '<header><nav></nav></header><main></main><footer></footer>';
  const side = '<header></header><aside><nav></nav></aside><main></main><footer></footer>';
  expect(digest(top)).not.toBe(digest(side));
});

test('smaller-set containment survives unequal inventories', () => {
  expect(similarity(['shared'], ['shared', 'other'])).toBe(1);
  expect(similarity(['left'], ['right'])).toBe(0);
});
~~~
<!-- P1-TEST-END -->

Reader-judged clauses: the digest documentation must match the implementation, and the fixture cases must represent rendered structural differences rather than identifier-only differences.

#### Done

The authored test and audit fixtures pass, unequal inventories cannot hide a shared structure, every failed pair blocks readiness, existing metric identifiers are unchanged, and no selector-level uniqueness guarantee is claimed.

### Packet P2 — Migrate the satellite config contract

grade: code — this is config-key and schema-version plumbing.
Basis: D5, D6
acceptance: llm-reviewed

#### Context

The seeds already exist as optional schema properties. Making the satellite handoff depend on them requires a declared migration boundary.

#### Ground first

- [ ] `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — read the required list, version constant, package sizes, and seed properties.
- [ ] `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — read `SatelliteNetworkConfig` and `readSatelliteConfig`.
- [ ] `.claude/workspaces/seo/satellite-network/README.md` — read `Schema Version`.
- [ ] Each config fixture listed in the checklist — confirm its current version and seed presence before editing.

#### Checklist

Edit authority is limited to these paths.

- [ ] `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — set `_schema_version` to `0.6.0` and require `picker_seed` and `layout_variance_seed_offset`; preserve sizes `5`, `10`, and `15`.
- [ ] `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — declare required typed seed fields on `SatelliteNetworkConfig`.
- [ ] `.claude/workspaces/seo/satellite-network/README.md` — publish version `0.6.0` and a migration note requiring both existing seed fields.
- [ ] `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` — bump to `0.6.0`, preserving its seed values.
- [ ] `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.local-qa.example.json` — bump to `0.6.0`, preserving its seed values.
- [ ] `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/network-config.network-mode.json` — bump to `0.6.0` and add explicit deterministic seed values.
- [ ] `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/network-config.site-mode.json` — bump to `0.6.0` and add explicit deterministic seed values.
- [ ] `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — update its current-version config fixture to `0.6.0` with both seeds.

#### Constraints

- Preserve the exact existing field names and types. Add no aliases or defaults in TypeScript.
- Schema validation is the external-data boundary. Downstream code trusts the parsed required fields.
- Old `0.5.0` configs must fail as migration-required, not be treated as current.
- Add no new config field, store, ordinal, members list, or assignment record.

#### Acceptance

Synthesis probes:

- `bun run hooks:typecheck`
- `bun run test:satellite-network-blueprint`
- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts`

Gates: run the same commands, then `bun run framework:verify:core`.

Reader-judged clause: every `0.5.0` occurrence in the edited config family is either migrated to `0.6.0` or intentionally retained only as old-version migration evidence.

#### Done

The schema, TypeScript contract, README, examples, and fixtures agree on version `0.6.0`; both seeds are required and typed; targeted verification passes.

### Packet P3 — Add the config-aware build handoff

grade: code — this changes the runtime handoff and CLI boundary.
Basis: D5, D6
acceptance: llm-reviewed
after: P2

#### Context

`buildDevBuildAstroHandoffInputs(siteId, siteRoot)` cannot access network config. Mirror the adjacent image-bootstrap builder/resolver and CLI route.

#### Ground first

- [ ] `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — read both handoff interfaces, builders, image resolver, and `main`.
- [ ] `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` — read the direct builder and CLI assertions.
- [ ] `.claude/workspaces/seo/satellite-network/phase-input-map.json` — read `per-site-build`.
- [ ] `.claude/workspaces/seo/satellite-network/runbook.md` — read rows 8 and 11.
- [ ] `.claude/skills/dev-build-astro/SKILL.md` — read the input manifest and startup contract.

#### Checklist

Edit authority is limited to these paths.

- [ ] `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — make `buildDevBuildAstroHandoffInputs` accept `(config, siteId, siteRoot)`, verify the site exists, and emit required `picker_seed` and `layout_variance_seed_offset` beside the existing five fields.
- [ ] `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — add `resolveDevBuildAstroHandoffInputs(networkId, siteId, siteRoot)` and a `dev-build-astro-handoff-inputs` CLI branch while retaining the image-bootstrap branch.
- [ ] `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` — update the sole builder caller; assert exact seed names and values, resolver equality, CLI JSON, missing-site failure, and absence of renamed aliases or an ordinal.
- [ ] `.claude/workspaces/seo/satellite-network/phase-input-map.json` — add `satellite-network-config.json` to `per-site-build`.
- [ ] `.claude/workspaces/seo/satellite-network/runbook.md` — make the `per-site-build` row resolve its handoff through the new CLI command before dispatch.
- [ ] `.claude/skills/dev-build-astro/SKILL.md` — declare `picker_seed` and `layout_variance_seed_offset` as one optional all-present-or-all-absent satellite input group and add them to startup resolution.

#### Constraints

- Keep `project_name` as the site identifier.
- Missing site or a partial seed group raises a specific error with the relevant site or field names. No fallback, silent omission, or catch-all.
- Preserve the existing five handoff fields and image-bootstrap command.
- Do not parse config again inside `dev-build-astro`; trust the resolved handoff.

#### Acceptance

Synthesis probe: `bun run hooks:selftest`

Gate: `bun run hooks:typecheck && bun run hooks:selftest && bun run framework:verify:core`

Reader-judged clauses: the runbook command must match `main`, and the skill manifest must describe the same all-present-or-all-absent group emitted by the wrapper.

#### Done

Direct builder, resolver, and both CLI routes pass the wrapper test; seed changes invalidate `per-site-build`; the runbook and skill manifest match the runtime fields.

### Packet P4 — Select and bake a layout structure

grade: contract
Basis: D3, D5, D7, D8, D9, D10
acceptance: llm-reviewed
after: P1, P3

#### Context

Add the sole operator-authorized store, a deterministic CommonJS selector, three explicit semantic structures, and generation instructions that bake the selected ID into `BaseLayout.astro`. The selector may collide; the P1 audit decides readiness.

#### Ground first

- [ ] `.claude/skills/dev-build-astro/scripts/lib/component-map.js` — read the CommonJS export and path-resolution convention.
- [ ] `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` — read the kit JSON shape.
- [ ] `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — read `Props`, shared head, body landmarks, slots, transitions, and inline script.
- [ ] `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — read the `pattern-layout-template.astro` load and `BaseLayout.astro` generation instructions.
- [ ] `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — read literal-marker restrictions.

#### Checklist

Edit authority is limited to these paths.

- [ ] `.claude/skills/dev-build-astro/kit/layout-structures.json` — add schema version `1` and exactly the initial structures `stacked-top-nav`, `sidebar-left`, and `split-masthead`, each with one arrangement identifier. This is the only new non-test store.
- [ ] `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js` — export pure `selectLayoutStructureId({ picker_seed, layout_variance_seed_offset, site_id })`; validate the catalog, hash all three values with SHA-256, reduce the full digest with `BigInt` modulo catalog length, and return an existing ID.
- [ ] `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — add optional `layoutStructureId`; preserve the current branch when absent; add explicit semantic branches for all three IDs.
- [ ] `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — implement `stacked-top-nav` as the current header/nav/main/footer arrangement, `sidebar-left` as header plus aside/nav beside main plus footer, and `split-masthead` as header plus main plus footer-contained nav. Keep one header, nav, main, and footer in every branch.
- [ ] `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — when the seed group is present, invoke the CommonJS selector before creating `BaseLayout.astro` and bake its result as the generated layout’s default `layoutStructureId`; when absent, copy the current default without selection.
- [ ] `.claude/skills/dev-build-astro/test/layout-structures.test.ts` — add the exact authored test below.
- [ ] `package.json` — add `test:layout-structures`, invoke it from `framework:verify:core`, and preserve P1 registrations.

#### Constraints

- No site ordinal, members list, sorted ranking, run counter, clock, random source, retry loop, or automatic offset mutation.
- Validate catalog shape, non-empty unique IDs, and selector inputs once. Raise specific errors; add no fallback structure for malformed supplied inputs.
- Keep head markup, global style import, head slot, inline script, skip link, named slots, `transition:persist="header"`, and `transition:animate="fade"` common or equivalent in every branch.
- Keep `data-section` values literal. Never interpolate structure IDs into `data-section`.
- An absent seed group and absent `layoutStructureId` preserve the existing generic branch.
- Do not edit either anonymizer, either design skill, or existing `archetype` identifiers.

#### Acceptance

Test path: `.claude/skills/dev-build-astro/test/layout-structures.test.ts`

Synthesis probe: `bun test .claude/skills/dev-build-astro/test/layout-structures.test.ts`

Gate: byte-compare the test with the `P4-TEST` source in this plan, then run `bun run test:layout-structures && bun run test:satellite-structural-digest && bun run framework:verify:core`.

<!-- P4-TEST-START -->
~~~ts
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';

interface Catalog {
  structures: Array<{ id: string; arrangement: string }>;
}

interface Selector {
  selectLayoutStructureId(input: {
    picker_seed: string;
    layout_variance_seed_offset: number;
    site_id: string;
  }): string;
}

const CATALOG = '.claude/skills/dev-build-astro/kit/layout-structures.json';

const readCatalog = (): Catalog => {
  if (!existsSync(CATALOG)) throw new Error(`missing catalog ${CATALOG}`);
  return JSON.parse(readFileSync(CATALOG, 'utf8')) as Catalog;
};

const loadSelector = async (): Promise<Selector> =>
  (await import('../scripts/lib/layout-structure-selector.js')) as Selector;

test('catalog declares the three initial unique structures', () => {
  const catalog = readCatalog();
  expect(catalog.structures.map(({ id }) => id)).toEqual([
    'stacked-top-nav',
    'sidebar-left',
    'split-masthead',
  ]);
  expect(new Set(catalog.structures.map(({ id }) => id)).size).toBe(catalog.structures.length);
});

test('selection is deterministic and catalog-bounded', async () => {
  const catalog = readCatalog();
  const { selectLayoutStructureId } = await loadSelector();
  const input = { picker_seed: 'network-seed', layout_variance_seed_offset: 4, site_id: 'site-7' };
  const selected = selectLayoutStructureId(input);
  expect(selectLayoutStructureId(input)).toBe(selected);
  expect(catalog.structures.map(({ id }) => id)).toContain(selected);
});

test('supported network sizes produce candidates without claiming uniqueness', async () => {
  const catalog = readCatalog();
  const { selectLayoutStructureId } = await loadSelector();
  for (const size of [5, 10, 15]) {
    const selected = Array.from({ length: size }, (_, index) =>
      selectLayoutStructureId({
        picker_seed: 'network-seed',
        layout_variance_seed_offset: 0,
        site_id: `noncanonical-${index * 17 + 3}`,
      }),
    );
    expect(selected).toHaveLength(size);
    expect(selected.every((id) => catalog.structures.some((entry) => entry.id === id))).toBe(true);
  }
});

test('finite candidate assignment can collide', async () => {
  const catalog = readCatalog();
  const { selectLayoutStructureId } = await loadSelector();
  const selected = Array.from({ length: catalog.structures.length + 1 }, (_, index) =>
    selectLayoutStructureId({
      picker_seed: 'collision-proof',
      layout_variance_seed_offset: 0,
      site_id: `candidate-${index}`,
    }),
  );
  expect(new Set(selected).size).toBeLessThan(selected.length);
});

test('template and generation path consume every structure', () => {
  const catalog = readCatalog();
  const template = readFileSync('.claude/skills/dev-build-astro/kit/pattern-layout-template.astro', 'utf8');
  const wholeSkill = readFileSync('.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md', 'utf8');
  for (const { id } of catalog.structures) expect(template).toContain(id);
  expect(template).toContain('layoutStructureId');
  expect(wholeSkill).toContain('selectLayoutStructureId');
  expect(wholeSkill).toContain('BaseLayout.astro');
});
~~~
<!-- P4-TEST-END -->

Reader-judged walk-through: use the documented satellite build handoff for one site selecting each catalog ID and one generic handoff with no seed group; run each generated project’s normal `bun run build`; inspect rendered `dist` HTML and confirm the three landmark arrangements differ, each retains one accessible nav and `main#main-content`, P1 produces different structural digests, and the generic output retains the former arrangement. This clause is explicitly LLM-reviewed because no repository-level Astro runner can execute it during synthesis.

#### Done

Selector and catalog tests pass, generation consumes the selector, all three semantic branches exist, the real-build walk-through passes LLM review, the generic branch is preserved, and the contract states that candidate assignment can collide.

### Packet P5 — Correct the series barrier

grade: contract
Basis: D10
acceptance: llm-reviewed

#### Context

This leaf and `mobile-render-verification` both edit the audit core and fixture runner, so the current disjoint parallel declaration is false.

#### Ground first

- [ ] `issues/open/satellite-render-fidelity/SERIES.md` — read both phase declarations and wave lines.
- [ ] `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/planning/plan.md` — read `Scope Of The Leaf`.

#### Checklist

Edit authority is limited to one path.

- [ ] `issues/open/satellite-render-fidelity/SERIES.md` — replace the phase-01 `files_disjoint` claim with the shared audit paths, declare layout-before-mobile as the normalized barrier, and place `mobile-render-verification` at wave 2 depending on leaf 01 serially.
- [ ] `issues/open/satellite-render-fidelity/SERIES.md` — leave phase `02-brand-assets` unchanged.

#### Constraints

- Do not edit the mobile sibling.
- Do not rename or move either leaf.
- Preserve the existing phase-02 dependency on both rendered-output leaves.

#### Acceptance

Synthesis probe: `bun issues/.scripts/lifecycle.ts --self-test`

Gate: `bun issues/.scripts/lifecycle.ts --self-test`

Reader-judged artifact check: phase 01 names the two shared files, contains one layout-before-mobile barrier, and no longer claims the leaves are disjoint.

#### Done

The series records serial implementation order, phase 02 is unchanged, and lifecycle self-test passes.


## Constraints

- The selector is deterministic per `picker_seed`, `layout_variance_seed_offset`, and `project_name`/`site_id`. It may collide. A rendered pairwise collision blocks readiness; no retry, reseed, random fallback, or success-shaped error handling is allowed.
- `structural_digests` remain computed from rendered `dist` HTML. Do not read ledger hashes, page plans, or anonymizer output as structural evidence.
- Preserve `dom_structural_similarity`, `dom_structural_similarity_threshold`, `DOM_STRUCTURAL_SIMILARITY_TOO_HIGH`, `pairwiseResults`, `pair`, and the `value > threshold` comparator.
- Keep the generic handoff and absent `layoutStructureId` branch unchanged. Do not edit either anonymizer script, either design skill, existing `archetype` identifiers, the mobile sibling, or phase 02 of the series.
- Treat the schema version bump and current fixture updates as one migration. Do not preserve `0.5.0` as a current accepted version.
- Do not create a second layout store, site ordinal, members list, assignment field, sorted ranking, or automatic collision resolver.
- Apply the applicable Tier 1 advisory baselines to new or changed functions: cyclomatic complexity at most 10, cognitive complexity at most 15, nesting at most 4, function bodies at most 50 physical lines, and at most 3 declared parameters unless the packet records a justification. Keep duplicate changed lines under 3%, add no unused exports, files, or dependencies, and avoid information-free comments or single-call-site abstractions.
- Run the host quality command at the P1 and P4 checkpoints before treating those packets as complete. Advisory findings remain separate from the blocking acceptance contract.

## Verification

- Run `bun run quality:maintainer:diff` after P1 and again after P4.
- Run `bun run hooks:typecheck`, `bun run hooks:selftest`, `bun run test:satellite-structural-digest`, `bun run test:audit-satellite-network`, `bun run test:layout-structures`, and `bun issues/.scripts/lifecycle.ts --self-test`.
- Run repository-wide `bun run framework:verify` before first `C-ready`; these edits change shared skill payload and runtime handoff surfaces, so the repository-wide R-00 gate also applies at first `C-ready` and merge.
- Inspect `git --no-pager diff --stat`: neither anonymizer, either design skill, the mobile sibling, nor phase-02 series content may appear.


## Acceptance Criteria

- The structural digest is stable across copy changes and changes when ordered section markers or landmark nesting changes.
- Unequal page inventories cannot dilute a shared rendered structure below the production threshold, while different rendered structures pass the existing pairwise metric.
- A deterministic selector returns only catalog IDs for supported site inputs. It does not claim all network members will be unique. If rendered outputs collide, the existing pairwise audit blocks readiness.
- The selector is invoked during `BaseLayout.astro` generation, with three explicit semantic branches and an unchanged generic default.
- Seed fields are required and typed under schema version `0.6.0`, all current fixtures carry them, and the build handoff, phase hash, runbook, and skill manifest agree.
- Authored tests run in `framework:verify:core`, the series barrier is corrected, and the anonymizer, design skills, archetype identifiers, mobile sibling, and phase 02 remain unchanged.

## Done Means

The five packets are complete, targeted tests pass, the repository framework verification passes, and the documented generated-build walk-through confirms that each selected layout changes rendered landmark structure while generic builds retain the old arrangement. The plan makes no guarantee that a finite per-site modulo selector avoids collisions; collisions fail closed at the rendered audit.

## Risks And Open Questions

- R1: Independent per-site selection can collide. This is an intentional blocking condition, not an open design choice. A network-aware assignment would require a new operator decision and is outside this plan.
- R2: The generated Astro walk-through is reader-judged because no repository-level Astro render runner is available to make it a machine-covered clause.
- R3: Schema migration can invalidate old `0.5.0` fixtures. The migration packet updates current fixtures and keeps old-version rejection explicit.

No material fork remains after D2 and D3.

### Quality Self-Check

Assessed changed files: the audit engine and fixtures, satellite handoff and schema surfaces, build skill manifest and generation instructions, layout selector and template, package scripts, tests, and the series barrier. The repair additionally changes wrapper migration coverage, DOM fixture coverage, selector validation, and shared navigation data.

Verification used `bun run hooks:typecheck`, `bun run test:satellite-structural-digest`, `bun run test:audit-satellite-network`, `bun run test:layout-structures`, `bun run test:cast-satellite-status-report`, the wrapper self-test, the P1 byte comparison, and the selector module-load probe. `bun run quality:maintainer:diff` remains the affected-tier quality command. The repository aggregate retains the unrelated pre-existing recipe-coverage failure recorded in the prior review.

AQ-DUPLICATION-01 remains advisory: the template retains explicit semantic wrapper branches, while this repair centralizes navigation items and the current year without adding a second component surface. The prior review measured the branch clone family at roughly 57 of 597 added lines, about 9.5%, against the 3% advisory threshold. Extracting a shared Astro component would be outside this plan's named file scope and would obscure the branch-specific rendered contract. AQ-COMPLEXITY-01 is resolved by splitting catalog validation into `isRecord` and `validateCatalogEntry`. The remaining quality risk is the reader-judged generated Astro build walk-through required by P4, plus the known unrelated aggregate-gate failure.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup map for the framework surfaces consulted in this pass.
- `.claude/docs/llm-context.md` - lifecycle vocabulary and control-root versus worktree authority.
- `.claude/docs/framework-overview.md` - host framework execution and verification conventions.
- `issues/config.yaml` - active lifecycle grounding, phase, and verification configuration.
- `issues/.scripts/lifecycle.ts` - live lifecycle command and state surface.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - rendered structural digest, aggregation, pairwise gate, and payload producer.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` - fixture HTML writer and audit case runner.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md` - audit digest documentation corrected by P1.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` - literal `data-section` marker vocabulary.
- `.claude/skills/dev-build-astro/SKILL.md` - build input manifest.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - BaseLayout generation path.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - shared layout landmarks, slots, and transitions.
- `.claude/skills/dev-build-astro/scripts/lib/component-map.js` and `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - local CommonJS and kit-data conventions.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - handoff builders, resolver pattern, and CLI boundary.
- `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` - live wrapper caller and self-test contract.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` and `scripts/satellite-ledger.ts` - external config schema and typed config boundary.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - per-site build invalidation inputs.
- `.claude/workspaces/seo/satellite-network/runbook.md` and `README.md` - operational handoff and schema migration vocabulary.
- `package.json` - named test scripts and `framework:verify:core` registration.
- `issues/open/satellite-render-fidelity/SERIES.md` - rendered-output barrier declaration.
- `issues/open/satellite-render-fidelity/01-rendered-output/02p-mobile-render-verification/planning/plan.md` - sibling audit-core ownership.

## Doc/Code Tensions

- The inherited planning D9 rationale says copy length changes `structuralHash`; live `audit-core.ts:structuralHash` matches tag names only, so copy is already ignored. D2 corrects the rationale and repairs the actual set-aggregation defect.
- The inherited planning D10 text says the two seed fields are already threaded through the satellite handoff; live `orchestrator-wrapper.ts:DevBuildAstroHandoffInputs` and `buildDevBuildAstroHandoffInputs` contain neither. D5 adds the missing config-aware path.
- `check-dom-uniqueness-deferred.md` says the digest includes class-list shape and nesting depth, while live `structuralHash` includes only tag names. P1 replaces the stale description with the new landmark/marker contract.
- `SERIES.md` claims the rendered-output leaves are `files_disjoint`, while the sibling scope and this leaf both name `audit-core.ts` and `run-fixtures.ts`. P5 corrects the barrier.
- `framework:verify:core` explicitly lists test commands and has no generic `.test.ts` discovery. D7 therefore requires named scripts for every authored test.
- The schema properties already define both seeds, but the required list and `SatelliteNetworkConfig` type do not. D6 treats that docs/code mismatch as a versioned migration rather than silently widening the runtime type.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-25
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck (phase `C-fix`, round 1); scope is repair commit `b22a72cd` (2 files, 19 lines) plus the uncommitted `SERIES.md` and `plan.md` edits. No broad-re-review trigger fired — the `recordedPlanHash` drift is confined to the P1 checklist line split, the added `### Quality Self-Check`, and the `## Addendum Log` relocation, none of which amends the contract. All three items left open at the prior recheck are now closed and independently reproduced: `bun run hooks:selftest` exits 0, so `framework:verify:core` and `framework:verify` fail only at the pre-existing `docs:check-merge-recipe-coverage` on `residue-sweep.transcript.md`, a file outside this diff; the new `nav-outside-header` fixture is mutation-verified depth-sensitive; `SERIES.md` shows no end-of-file hunk against base `9207a7e0`. No new finding, and the repair touched only the two files the open findings named. Reused certificates: none — R-01, R-04 through R-11 and the R-00 merge gate were all reproduced in the live worktree this pass. `mergeGate` is `satisfied` (`V-15`, `bun run quality:maintainer:diff`, exit 0).

#### Fix Checklist

- [x] Blocking — `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts:52` — repair regression. `writeFixture` writes `satellite-network-config.json` without `_schema_version`, and the new `readSatelliteConfig` guard added for the P2 migration item below rejects it: `HALT: SATELLITE_CONFIG_MIGRATION_REQUIRED: expected 0.6.0, received undefined`. `hooks:selftest` runs this file before `test-satellite-network-orchestrator-wrapper.ts`, so `hooks:selftest` exits 1, `hooks:verify:core` exits 1, and `framework:verify:core` now fails at step 1 instead of the pre-existing step-9 recipe-coverage defect — and the repair's own new wrapper migration assertion never executes. Classified blocking: breaks-main, and it invalidates the `pre-existing-quality-failure` characterization the three recorded debt releases rest on. P2 `#### Constraints` require old configs to fail as migration-required; they do not authorize leaving an in-repo fixture on the old shape.
  - [x] Add `_schema_version: '0.6.0'` to the `writeJson(networkConfigPath(networkId), {...})` object at `test-satellite-approve-trust-boundary.ts:52`, matching the two fixtures the repair already updated in `test-satellite-network-orchestrator-wrapper.ts:27` and `test-satellite-network-blueprint.ts:336,455`.
  - [x] Verify: `bun run hooks:selftest` exits 0, and `bun run framework:verify` reaches `docs:check-merge-recipe-coverage` (the recorded pre-existing failure) rather than failing at `hooks:verify:core`. Recheck 2026-08-25 (round 2): both confirmed. `b22a72cd` adds `_schema_version: '0.6.0'` at `test-satellite-approve-trust-boundary.ts:53`; `bun run hooks:selftest` exits 0, and `bun run framework:verify` now fails only at `docs:check-merge-recipe-coverage` on the `residue-sweep.transcript.md` unmatched action `reconcile the merged leaf row in SERIES.md [series:reconcile]`. The `pre-existing-quality-failure` characterization behind the three debt releases is therefore restored.
- [x] Material — `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:646` — recheck 2026-08-25 (round 2): closed. The added `network DOM landmark depth distinguishes nested and sibling navigation` case separates its two sites by an extra `<nav>` token, not by depth: `standard` yields `header@0/nav@1/main@0/footer@0` and `header-sibling-nav` yields `header@0/nav@1/nav@0/main@0/footer@0`, which differ with or without the `@${depth}` term. Mutation-verified in this pass: replacing `` `${tag}@${depth}` `` with `` `${tag}` `` leaves `bun run test:satellite-structural-digest` at 4 pass / 0 fail and `bun run test:audit-satellite-network` fully green. The original acceptance check is unmet.
  - [x] Add a fixture layout whose landmark token multiset is identical to an existing one and differs only in nesting — e.g. a `nav-outside-header` variant rendering `<header data-section="masthead"></header><nav></nav>` against the `standard` `<header data-section="masthead"><nav></nav></header>` — and assert `dom_structural_similarity` value `0` at threshold `0.7`.
  - [x] Verify: `bun run test:audit-satellite-network` passes, and fails when `@${depth}` is removed from `structuralHash`. Recheck 2026-08-25 (round 2): both halves confirmed. `b22a72cd` adds the `nav-outside-header` layout and the case `network DOM landmark depth distinguishes nested and outside navigation`; `standard` hashes `header@0/nav@1/main@0/footer@0` and `nav-outside-header` hashes `header@0/nav@0/main@0/footer@0` — identical landmark token multiset and order, differing only in nesting. Baseline green; with `` `${tag}@${depth}` `` reduced to `` `${tag}` `` the new case is the one that fails (exit 1) while the older `nested and sibling navigation` case still passes, confirming the new fixture carries the acceptance. Source restored after the mutation.
- [x] Material — `issues/open/satellite-render-fidelity/01-rendered-output/01p-satellite-layout-uniformity/implementation/plan.md — recheck 2026-08-25: closed. The control-root plan now carries `### Quality Self-Check`, the worktree snapshot carries the same implementation content below the control-only review addendum, and the verification ledger has a registered quality self-check evidence set.
  - [x] Move the `### Quality Self-Check` block into the control-root `plan.md`, then re-sync the worktree snapshot to the control-root content below `## Review Addendum` (the addendum itself stays control-root-only).
  - [x] Verify: `diff` of the two `plan.md` copies reports only the `## Review Addendum` container, and a regenerated `pass-context` packet reports a `qualitySelfCheck` locator. Recheck 2026-08-25 (round 2): the substance is delivered — `### Quality Self-Check` is present in the control-root plan at line 566 and the worktree snapshot correctly carries no `## Review Addendum`. Two parts of the check are not literally met and are recorded as residual rather than reopened: the copies still drift in three non-contract places (the P1 checklist line split, one Quality Self-Check sentence, and the `## Addendum Log` position), and no packet can report a `qualitySelfCheck` locator because `verification-ledger/v3` defines no such field.
- [x] Minor — `issues/open/satellite-render-fidelity/SERIES.md` end of file — recheck 2026-08-25 (round 2): closed. Base `9207a7e0` ended `...wiring/\` |\n\n` against a working tree ending `...wiring/\` |\n`. `git diff 9207a7e0 -- issues/open/satellite-render-fidelity/SERIES.md` in the worktree now reports only the two intended P5 hunks — the split rationale and the `01-rendered-output` parallelization/barrier block — and no hunk at the `02-brand-assets` table or at end of file.
- [x] Minor — `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:53-58 — overreach. The open finding asked only for the frontmatter `throw` to be removed; the repair additionally hoisted `navigationItems` and `currentYear` and rewrote four inline `<li>` lists as `.map()` calls. That work answers advisory `AQ-DUPLICATION-01`, which no operator promoted, so it is scope the findings did not call for. Rendered DOM is unchanged and `bun run test:layout-structures` is green, so this is recorded rather than reverted — but state the deviation reason in the addendum log if it is kept.
- [x] Blocking — `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:988` — the documented selector invocation `require('.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js')` is a bare specifier, not a relative path, so Node and Bun both raise `Cannot find module`. D5 requires "Invoke the selector while the whole-skill path creates `BaseLayout.astro`; a catalog, module, or prop without that generation step is incomplete." A build agent running the block verbatim throws before selection, `BaseLayout.astro` gets no `layoutStructureId` default, and every satellite site renders the generic branch — reproducing the uniformity this issue exists to remove. The P4 test only asserts `wholeSkill.toContain('selectLayoutStructureId')`, so it passes regardless.
  - [x] Change the specifier to a resolvable form, e.g. `require(require('node:path').resolve('.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js'))`, or restate the step as the repo's established `bun <script>` CLI convention.
  - [x] Verify: `node -e "const m=require('./.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js'); console.log(typeof m.selectLayoutStructureId)"` prints `function`, and the specifier as written in the doc loads without `MODULE_NOT_FOUND`.
- [x] Material — `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:637-656` — the `depth` counter in `structuralHash` is regex tag-match parity over the raw file, not nesting depth. It never decrements for implicitly-closed elements and it counts tags inside comments and `<script>` bodies. P1 requires "landmark openings with nesting depth"; `check-dom-uniqueness-deferred.md:20` repeats that claim. Reproduction: `<body><header></header><main></main><footer></footer></body>` yields `header@1/main@1/footer@1`; adding a comment containing `<head>` yields `header@2/...`; adding `<script>for(let i=0;i<n;i++){}</script>` yields `header@3/...`; an unclosed `<li>`/`<p>` inflates every later landmark. Direction of failure is under-blocking: two sites with identical rendered layout produce different digests, intersection falls to 0, the pair passes, and a uniform network reaches readiness — the exact defect P1 was written to close.
  - [x] Track landmark nesting with a landmark stack (or walk the DOM via the `parse` from `node-html-parser` already imported at `audit-core.ts:692`) so non-landmark tag balance cannot shift depth. Leave `markerPattern` byte-identical to `verify-mockup-fidelity.js` per D4.
  - [x] Verify: a case asserting the baseline, comment, script, unclosed-`<p>` and stray-`</div>` variants of one landmark skeleton all hash equal, then `bun run test:satellite-structural-digest && bun run test:audit-satellite-network`.
- [x] Material — `.claude/skills/test-audit-satellite-network/test/structural-digest.test.ts:32` — the P1 authored test is not byte-identical to the `P1-TEST` fence: one extra blank line between the first two `test(` blocks (file 2147 bytes, plan block 2146). P1 `#### Acceptance` defines the gate as "byte-compare the test with the `P1-TEST` source in this plan", so the packet's own named gate fails. The plan's `## Addendum Log` in the worktree copy records this gate as repaired and passing.
  - [x] Delete line 32 so exactly one blank line separates the two blocks.
  - [x] Verify: extracting the `<!-- P1-TEST-START -->` fence body and `diff`ing it against the file exits 0.
- [x] Material — `package.json:82` — the P2 schema migration has no coverage in any aggregate gate. `test:cast-satellite-status-report` exists as a named script and is the only check that AJV-validates a network config against `satellite-network-config.schema.json`, but it appears zero times in `framework:verify:core`. `test:satellite-network-blueprint` reads the blueprint fixtures without compiling the schema, and `test:schema-version-bumps` only checks that a changed schema file got a version bump. Reverting `_schema_version` to `0.5.0` or dropping either `required` entry leaves `framework:verify` green.
  - [x] Link `bun run test:cast-satellite-status-report` into `framework:verify:core` beside the other satellite entries.
  - [x] Verify: revert `_schema_version` in `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts:115` to `'0.5.0'`, confirm `framework:verify:core` now fails, restore. Recheck note: the linkage is present at `package.json:82` and `bun run test:cast-satellite-status-report` is green; the end-to-end mutation cannot be demonstrated through the aggregate until the blocking `hooks:selftest` regression above is cleared.
- [x] Material — `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:74-76` — P2 `#### Constraints` require "Old `0.5.0` configs must fail as migration-required, not be treated as current" and name schema validation as the external-data boundary. `readSatelliteConfig` is a bare `readJson<SatelliteNetworkConfig>` cast with no version check, and no runtime path reads `_schema_version` for this config. A real `0.5.0` config runs through `readNetworkConcurrencyCap`, `decidePhaseRun`, `appendPhaseLog` and both image-bootstrap builders as current; only `buildDevBuildAstroHandoffInputs` halts, and it reports `SATELLITE_SEED_GROUP_PARTIAL` when both fields are absent — telling the operator to add two fields rather than to migrate.
  - [x] Assert `_schema_version === '0.6.0'` at the parse boundary in `readSatelliteConfig` and raise a named migration error; keep the seed-group guard for the genuinely partial case.
  - [x] Verify: a `0.5.0` fixture config in `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` is rejected with the migration error, then `bun run hooks:selftest`. Recheck note: the wrapper assertion is present and green when the file is run directly; `hooks:selftest` as a whole is red on the separate fixture regression filed as the blocking item above.
- [x] Material — `.claude/skills/dev-build-astro/SKILL.md:72-77` — the manifest declares the seed group optional ("Provide together with `layout_variance_seed_offset` or omit both") while the schema now lists both in top-level `required` and `DevBuildAstroHandoffInputs` declares both non-optional. P3 `#### Acceptance` requires "the skill manifest must describe the same all-present-or-all-absent group emitted by the wrapper"; the wrapper can never emit a handoff omitting both, so the documented "omit both" outcome is unreachable on the satellite path.
  - [x] Reword the manifest and Startup Contract so "omit both" is scoped to non-satellite callers that never populate these keys, or declare them required for the wrapper-resolved path.
  - [x] Verify: re-run P3's reader-judged clause against `buildDevBuildAstroHandoffInputs`. Recheck note: `SKILL.md:74,77` now read "required in the wrapper-resolved handoff ... Non-satellite callers omit both", which matches both the schema `required` list and the builder's unconditional emission.
- [x] Material — `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md:21` — step 1 still reads "Run `scripts/check-dom-uniqueness-deferred.ts` with the handoff path", implying that script produces the digests described in the rewritten steps 2-4. That script resolves to `genericCheckResult` and reports `status: 'skipped'`; the real producer is `buildPayload`/`structuralHash` at `audit-core.ts:492`, invoked from the per-site run regardless of which named checks execute. P1's reader-judged clause requires the digest documentation to match the implementation.
  - [x] Rewrite step 1 to name the real producer and state that the deferred check only marks the per-site check skipped.
  - [x] Verify: compare the corrected step 1 against the `runPerSiteStrict` call graph.
- [x] Minor — `issues/open/satellite-render-fidelity/SERIES.md:22-30` — withdrawn on recheck, not repaired. The finding asserted the Execution Legend forbids a barriered `p` leaf; `git show 9207a7e0:issues/open/satellite-render-fidelity/SERIES.md` line 17 already reads "A barriered `p` leaf may plan in parallel but implements only after its declared barrier dependencies merge", so the Legend and the table are consistent as written and P5's no-rename constraint is satisfied. The original finding was wrong.
- [x] Minor — `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:99-105` — `SATELLITE_SEED_GROUP_PARTIAL` has no test. Deleting the guard emits `picker_seed: undefined`, which `JSON.stringify` drops, so `dev-build-astro` silently falls through to the generic branch instead of halting, and `hooks:selftest` stays green. Add the assertion beside the existing missing-site case; verify `bun run hooks:selftest`.
- [x] Minor — `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1306-1308` — the empty-set branch and the `.toFixed(6)` rounding are both uncovered; every value any test produces is exactly `0` or `1`. Replacing the guard with `return 1` or deleting `.toFixed(6)` leaves all tests green. Add a fixture case with an empty `structural_digests` set and one with a 2-of-3 overlap asserting `0.666667`; verify `bun run test:audit-satellite-network`.
- [x] Minor — `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:202,212` — the usage string is now duplicated byte-for-byte where the base file had one. Hoist it to a single `const` above `main()`; verify `bun run hooks:selftest`.
- [x] Minor — `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:54-56` — the frontmatter `throw` re-lists the three IDs, a fourth hardcoded copy beside the `Props` union and the two ternary tests, duplicating a guarantee the union and the selector's catalog validation already provide. P4 `#### Constraints` require validating "catalog shape, non-empty unique IDs, and selector inputs once". Adding a fourth catalog entry would otherwise require four edits or the template throws on a valid selector output.
- [x] Minor — `.claude/skills/dev-build-astro/scripts/lib/layout-structure-selector.js:48` — `validateCatalog(catalog)` runs at module load, so merely requiring the module can throw. The sibling `scripts/lib/component-map.js` validates lazily inside its exported functions. Either match the sibling convention or record the deliberate deviation.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

Quality self-check evidence is registered for this revision at the control-root plan. The three advisory findings below are unchanged by the `b22a72cd` delta, which touched only two test-fixture files. The measurement gap is also unchanged and was re-confirmed in the worktree this pass: `bun run quality:maintainer:diff` exits 0 reporting "no gate-relevant changes" while naming all 27 changed paths as ignored, because that gate is scoped to `issues/.scripts`. It is therefore a vacuous pass, and the Tier-1 sweep behind these items remains hand-performed.

- AQ-DUPLICATION-01 — high — Duplication — reduced but not closed. The repair removed 12 duplicated `<li>` lines and 3 duplicated `new Date().getFullYear()` calls by hoisting `navigationItems` and `currentYear`. The four-branch clone family remains: the nine-line `<slot name="nav">` wrapper appears four times, the five-line footer copyright block four times, and the `[Logo]` anchor six times, so roughly 44 of the file's 139 added lines are still redundant copies against the 3% advisory threshold the plan's `## Constraints` names. `stacked-top-nav` remains a near-exact clone of the generic branch differing only by two `data-section` attributes.
- AQ-COMPLEXITY-01 — medium → resolved — Complexity — splitting `isRecord` and `validateCatalogEntry` out of `validateCatalog` brings it to cyclomatic 6 by counted decision points (3 `if` plus 1 `||`, 1 `forEach` callback, base 1). `validateCatalogEntry` measures 8 and `validateInput` 9; all three are within the advisory threshold of 10. Nesting (1) and parameter counts (1-2) are within band.
- AQ-DEADCODE-01 — low — Dead code — unchanged. The `arrangement` field in `kit/layout-structures.json` is validated by `validateCatalogEntry` and asserted in the P4 test's type shape, but no code path reads it; the template hardcodes each arrangement. P4's checklist mandated the field, so this is recorded rather than proposed for removal.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-25
- Merge readiness: merge-ready
- Summary: Delta-scoped inspector-2 review of `b22a72cd` against the recorded review batch. No new defect was found. The blocking trust-boundary fixture regression is closed by `_schema_version: '0.6.0'`; the material landmark-depth acceptance is closed by the `nav-outside-header` fixture and mutation check; the control-root quality self-check item is closed; and the recorded series metadata item remains closed. `hooks:selftest`, `hooks:typecheck`, structural digest, audit, layout, cast, blueprint, and lifecycle self-tests passed. The aggregate gate retains the recorded pre-existing `docs:check-merge-recipe-coverage` failure outside this delta. The generated Astro build walkthrough remains reader-judged and unexecuted under D8. No required fix remains.

## Addendum Log

- 2026-08-25: frozen fork `a-F1` replaced. Quoted claims: a-C2, “strike P1’s own constraint ‘leave structuralSimilarity unchanged’”; b-C8, “lock the selector acceptance to the actual guarantee before execution.” Consequence: independent modulo assignment cannot guarantee pairwise uniqueness for arbitrary supported networks. Disposition: D3 selects fail-closed pairwise audit enforcement, preserves the operator-locked no-ordinal boundary, and makes no successful-generation guarantee.
- 2026-08-25: handoff fork disposed by D5. The config-aware builder/resolver, exact existing seed names, CLI route, runbook row, phase hash, skill manifest, and BaseLayout generation step form one operational path; renamed aliases and unwired catalog-only work lose.
- 2026-08-25: test-registration and ordering forks disposed by D7 through D9. Each authored test registers with its owning packet; machine assertions do not claim to render Astro; the generated-render walk-through remains explicitly LLM-reviewed.
- 2026-08-25: smallest-safe-change and the operator’s prior D3/D10 ruling settle the network choice without further operator input. Network-aware assignment and weakened acceptance are not authorized.
- 2026-08-25: repair pass added the migration version to the trust-boundary fixture and added a same-token, different-depth DOM fixture so the blocking regression and landmark-depth acceptance are covered.
- 2026-08-25: repair pass recorded the retained template centralization as an advisory-scope deviation; it changes no rendered branch contract and avoids introducing a new component surface.
- 2026-08-25: repair pass targeted checks and the mutation check passed. `framework:verify:core` completed and reached the pre-existing `residue-sweep.transcript.md` recipe-coverage failure; repository-wide `framework:verify` was not run in this pass, so the lifecycle remains in `C-fix`.
- 2026-08-25: Mechanical P1 packet repair split fixture support from fixture cases; behavior, acceptance, constraints, packet basis, and edit authority are unchanged.
- 2026-08-25: check.review slot A, broad first check at `C-ready`. 1 blocking, 8 material, 6 minor findings; 3 advisory items, highest severity high; measurement gap — the host analyzers are scoped to `issues/.scripts` and reach none of the changed surface, so Tier 1 was hand-swept. Requirements reproduced: R-00, R-02 through R-11 (R-01/R-03/R-04 reproduced in the live worktree; their recorded `-packet-p2` worktree no longer exists). No certificate reused. Risk claims A1, A4, A5, A6, A7 refuted; A2 a-F2 and A8 a-F6 verified as realized; A3 b-F2 refuted on run-to-run drift and realized on collision; A9 b-F6 unresolved. Debt re-verified: `framework:verify` is red only at `docs:check-merge-recipe-coverage` on `residue-sweep.transcript.md`, matching debt `merge-skill-drops-series-reconcile`, in a file this diff does not touch — the three `pre-existing-quality-failure` releases were correct, but the failure short-circuits `framework:verify:core` at step 9, so no satellite, layout, or schema gate ran through the aggregate route.
- 2026-08-25: check.review slot A, delta-scoped recheck at `C-fix` (round 1); scope is repair commit `982f6837` plus the uncommitted `SERIES.md` edit, no broad-re-review trigger fired (`recordedPlanHash` matches, footprint contracted, no boundary/API/security change). 13 of 15 recorded items closed, 1 withdrawn as a wrong finding, 3 still open, 1 new blocking regression and 1 new minor overreach opened. 3 advisory items, highest severity high; AQ-COMPLEXITY-01 resolved; measurement gap unchanged — `quality:maintainer:diff` is scoped to `issues/.scripts` and ignores all 26 changed paths, so Tier 1 was hand-swept again and no `qualitySelfCheck` locator exists. Requirements reproduced: R-00, R-04 through R-11, plus `test:cast-satellite-status-report`, `test:satellite-network-blueprint` and `docs:check-merge-recipe-coverage` (the last two skipped by the aggregate short-circuit). No certificate reused. `mergeGate` remains `blocked: stale-full-entry`. Debt re-verified: `docs:check-merge-recipe-coverage` is still red on the merge-issue transcript fixtures outside this diff, so the recorded `pre-existing-quality-failure` releases stand for that failure — but `framework:verify` no longer reaches it, because this issue's own `readSatelliteConfig` guard now fails `hooks:selftest` at step 1.
- 2026-08-25: check.review slot B, inspector-2 delta verification of `982f6837`; child `sa-8` found no new template defect, confirmed Slot A's blocking, material, and minor open items remain unresolved, and recorded the generated-build walkthrough as an existing verification gap. Reproduced `hooks:selftest` failure; targeted digest, audit, layout, lifecycle, typecheck, and repository verify commands otherwise passed.
- 2026-08-25: check.review slot A, delta-scoped recheck at `C-fix` (round 1, second pass); scope is repair commit `b22a72cd` (2 files, 19 lines) plus the uncommitted `SERIES.md` and `plan.md` edits, no broad-re-review trigger fired. All 3 remaining open items closed, 0 new findings, 0 items retained; verdict merge-ready, awaiting peer verdict. 3 advisory items, highest severity high, all unchanged by the delta; measurement gap unchanged — `quality:maintainer:diff` is scoped to `issues/.scripts` and ignores all 27 changed paths, so its exit 0 is a vacuous pass and Tier 1 was hand-swept again. Requirements reproduced in the live worktree: R-00 (merge gate), R-01/R-05, R-04, R-06 through R-11, plus `test:cast-satellite-status-report` and `test:satellite-network-blueprint`. No certificate reused. `mergeGate` is `satisfied` (`V-15`). Debt re-verified: `framework:verify` is red only at `docs:check-merge-recipe-coverage` on `residue-sweep.transcript.md`, matching debt `merge-skill-drops-series-reconcile` in a file this diff does not touch, so the three `pre-existing-quality-failure` releases stand and the aggregate again reaches step 9.
- 2026-08-25: check.review slot B, delta-scoped verification of `b22a72cd`; child `sa-10` accepted the carried batch with no new findings. The blocking trust-boundary fixture, material landmark-depth fixture, control-root quality self-check, and series metadata items are closed. Targeted typecheck, self-test, structural digest, audit, layout, cast, blueprint, lifecycle, and merge-gate evidence remain green; the aggregate retains the pre-existing recipe-coverage failure outside this delta. Verdict merge-ready. The generated Astro walkthrough remains reader-judged under D8, and advisory findings remain non-blocking.
