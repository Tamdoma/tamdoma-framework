# Planning Plan - canonical-route-lookup

## User Intent Snapshot

- Requested change: Create a real consult-issue root for the canonical route lookup leaf from `issues/P-draft-render-ready-producer.md`, replacing the temporary series seed materialization. The framework fix should make `dev-build-astro` components consume render-eligible URLs from canonical per-route data or an IA-derived route registry instead of synthesizing sibling-family routes inline.
- Outcome sought: Components emitted by `dev-build-astro` cannot create production links by string-replacing one slug family into another. The route source must come from upstream IA/content data that already owns the route.
- Why this matters now: A `local-business-website` blueprint walk shipped a section component that synthesized paths that did not exist. Recent commits improved adjacent canonical data and render coverage surfaces, but did not implement a general route-source discipline for component hrefs.
- Constraints and exclusions: No runtime URL-rewriting middleware, no consumer-app regex sweep, no Astro routing semantics change, and no fallback route generation. The fix belongs in producer contracts and verification gates.
- Decision trigger: Planning synthesis must choose the canonical route surface and the verifier shape that implementation will add.

## Scope

In scope:

- `.claude/skills/dev-build-astro/SKILL.md` Universal Rules and prohibited-operation language.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` where component props and hardcoded content rules are defined.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` where per-route data and composition sections are wired into pages.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` if a generated route registry or canonical route dataset is needed.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` and `verification-gates.json` for the blocking gate contract.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` or a sibling verifier if implementation adds a static check for inline URL synthesis.
- `.claude/skills/arch-create-ia/SKILL.md` and `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` if implementation needs to advertise a canonical route-registry output from IA.
- `.claude/docs/canonical-data-sources.md` only if implementation extends the existing canonical data vocabulary; do not overload it silently.

Out of scope:

- The render-ready text-field leaf.
- Rewriting the already-generated consumer component.
- Adding middleware or redirect logic to hide bad links.
- Changing Astro file-based routes.

## Deliverables

- A `dev-build-astro` rule that render-eligible URLs are data, not component-local derivations from sibling slug strings.
- A chosen canonical route source: per-route `route` fields, a constrained IA-derived route registry, or another explicit upstream artifact picked during synthesis.
- Component-build/page-assembly instructions that pass URLs as props from the selected source rather than deriving them inside components.
- A blocking verification check or fixture lane that catches inline URL synthesis patterns in emitted `.astro` components/pages.
- If a new route registry artifact is introduced, a clear boundary showing it is route metadata only and not a centralized multi-page content bundle.

## Inputs Reviewed

- `issues/P-draft-render-ready-producer.md` - source seed and leaf breakdown.
- `.claude/docs/reference-index.md` - framework lookup map and ownership anchor.
- `.claude/docs/llm-context.md` - vocabulary anchor for IA, writing, and Astro build skill roles.
- `.claude/docs/framework-overview.md` - vocabulary anchor for canonical data source and verification concepts.
- `.claude/docs/canonical-data-sources.md` - existing canonical `dataSource` pattern for navigation-resident inventories.
- `.claude/skills/arch-create-ia/SKILL.md` - confirms IA owns URL hierarchy and page taxonomy.
- `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` - confirms URL design returns a complete URL list and validates uniqueness.
- `.claude/skills/dev-build-astro/SKILL.md` - confirms content separation, render coverage, and composition-data vocabulary rules.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - confirms canonical datasets are generated from navigation/composition sources for specific projections.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - confirms components receive props and should not hardcode text.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - confirms page assembly imports per-route data and passes it to components.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` and `verification-gates.json` - confirms blocking verification exists but does not currently claim inline route-synthesis enforcement.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - confirms many component/page static checks exist, but no route-synthesis check is present.

## Findings

- `arch-create-ia` owns URL hierarchy and page taxonomy, and `structure/url-design` already produces a complete URL list with uniqueness checks.
- `dev-build-astro` content separation says text, links, images, and structured values live in per-route data files, but the live gates do not prohibit a component from computing a new href from a different slug family.
- The existing canonical `dataSource` contract is for navigation-resident structured inventories. It has one production projection family today and should not be treated as a generic route registry unless implementation deliberately extends that contract.
- `dev-build-astro` data granularity prohibits centralized multi-page content bundles. A route registry can be acceptable only if synthesis constrains it to route metadata and lookup keys, not copied page content.
- `verify-astro-architecture.js` already scans `.astro` files for architecture violations, content truncation, composition parity, and other patterns, which makes it the likely host for a small inline URL-synthesis check if AST or source scanning can be made precise.

## Decision Framing

Planning synthesis should resolve three choices:

- Route source: consume existing per-route `route` fields only, add an IA-derived route registry, or extend canonical data-source projection vocabulary for route lookups.
- Consumer contract: require page assembly to resolve all sibling URLs and pass them as props, or allow components to read a typed route lookup object directly.
- Verification shape: extend `verify-astro-architecture.js`, add a dedicated route-source verifier, or extend canonical data-source fixture coverage if the route source becomes a canonical projection.

The current Codex-leaning path is a constrained route registry plus architecture verifier: IA/content extraction produces route metadata, page assembly passes route values into components, and emitted components may not call `.replace()` or template-build hrefs from sibling family slugs.

## Detailed Checklist

Planning phase:

- [x] Import the leaf as a real `P-draft-*` issue root instead of a portable series seed.
- [x] Preserve the source seed path in this plan's inputs.
- [x] Ground the issue in the reference index, framework vocabulary docs, IA URL design, canonical data-source docs, and live `dev-build-astro` verification surfaces.
- [ ] Obtain Claude's independent planning position.
- [ ] Complete one rebuttal addendum from each consultant.
- [ ] Synthesize the planning decision into this `plan.md`.
- [ ] Decide whether the canonical route source is per-route data only, a route registry, or a canonical data-source extension.
- [ ] Decide which verifier owns inline URL-synthesis detection.

Implementation input:

- [ ] Add the chosen route-source rule to `dev-build-astro/SKILL.md`.
- [ ] Update component-build instructions so components receive URLs as props instead of deriving them from slugs.
- [ ] Update page-assembly instructions so sibling route values are resolved from the selected canonical source.
- [ ] Update content-extraction or IA output instructions if the chosen source requires a route registry artifact.
- [ ] Add a failing fixture for inline sibling URL synthesis.
- [ ] Add a passing fixture for canonical route consumption.
- [ ] Wire the check into `verification-gates.md`, `verification-gates.json`, and any package script required by the existing framework verification pattern.
- [ ] Update `.claude/docs/reference-index.md` if new framework files are added or indexed file relationships change.

## Acceptance Criteria

- `dev-build-astro` advertises a rule that render-eligible URLs must come from canonical per-route data or a named upstream route source.
- Component-build/page-assembly instructions prohibit inline sibling-family URL synthesis such as string replacement against another slug family.
- The chosen route source is explicit enough that component authors know where sibling links come from.
- Synthetic fixture coverage fails on the observed inline URL-synthesis pattern and passes on canonical route consumption.
- The implementation does not introduce middleware, redirects, consumer sweeps, or centralized multi-page content bundles.

## Done Means

Planning is done when both consultant positions and rebuttals are complete, this plan records the chosen route source and verifier shape, and the implementation phase can execute without guessing whether route lookup belongs to IA, content extraction, page assembly, or components.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` - top-level build contract and Universal Rules.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - route/data artifact generation surface.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - component prop and hardcoded-content contract.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - per-route data consumption and prop-passing surface.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - gate contract.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - likely static verifier host.
- `.claude/skills/arch-create-ia/SKILL.md` - IA route ownership.
- `.claude/skills/arch-create-ia/subroutines/structure/url-design.md` - URL-list and uniqueness contract.

### Documentation

- `.claude/docs/reference-index.md` - required Tamdoma lookup surface.
- `.claude/docs/llm-context.md` - framework vocabulary anchor.
- `.claude/docs/framework-overview.md` - lifecycle and canonical-data vocabulary anchor.
- `.claude/docs/canonical-data-sources.md` - adjacent canonical inventory contract.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker and lifecycle context.

### Principles

- None consulted during this correction pass.

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.

## Doc/Code Tensions

- `dev-build-astro` says links live in per-route data files, but the current live verification gates do not prevent emitted components from synthesizing hrefs inline.
- `arch-create-ia` owns URL hierarchy and complete URL lists, but no downstream `dev-build-astro` contract currently requires components to consume that route surface for sibling-family links.
- `.claude/docs/canonical-data-sources.md` defines canonical `dataSource` for navigation-resident inventories, while the observed bug needs a route lookup contract. Reusing `dataSource` without a deliberate extension would blur the existing vocabulary.
- `dev-build-astro` prohibits centralized multi-page content bundles, so any route registry must be route metadata only, not copied content.

## Addendum Log

- (initial real issue creation) Replaced the temporary `issues/render-ready-producer/` leaf seed materialization with this real consult-issue root. Source seed remains `issues/P-draft-render-ready-producer.md`.
