# Seeded Framework Issue

## User Intent Snapshot

While working in a consumer project, the operator found that every page using the
canonical related-links section rendered an empty cross-link rail — a heading and prose,
but no clickable links. The operator hand-populated the links in the downstream data layer
to ship the fix, then asked for the *underlying pipeline gap* to be captured as a portable
framework issue. Scope requested: the framework pipeline/contract side only; the specific
cross-link content is app-owned and already applied, and is explicitly out of scope here.

## Observed Symptom

Every section built from the canonical `related-links` role (`comp-block-related-link`)
shipped with an empty `links[]` array. The component rendered its heading and body prose,
then an empty chip list — the role's entire cross-linking purpose produced nothing. No
build gate, extraction HALT, or content-quality check flagged the empty rail; the pages
passed verification and deployed with dead "Related …" sections.

## Expected Behavior

A canonical section role whose defining prop is a link list should not be able to travel
the full IA → write → extract → build pipeline and render nothing. Either:

- the pipeline supplies and enforces the role's defining prop (the writer emits the
  declared link-list pattern from a real cross-link source, and extraction projects at
  least the intended links), or
- the empty case is caught by a deterministic gate, or
- the role is explicitly optional and the component suppresses the rail when empty.

What should not happen is the current silent middle: a role that *declares* it cross-links
but is *honored* as "may render nothing."

## Violated Framework Intent

The content pipeline's intent is that each canonical section role carries a declared
`writer_pattern` (how the writer authors it) and an `extractor_projection` (how
content-extraction maps writer output into typed composition-data-v1 props), and the
component renders those props. The `related-links` role is defined exactly this way —
`writer_pattern: 'H3 plus unordered list of links'`, `extractor_projection: 'Project
linked list items into link records'`, `component_props: ['links', 'blocks']`. The intent
is that the role's defining prop (`links[]`) is reliably produced by the writer→extraction
path. That intent is not upheld: nothing guarantees the pattern is authored, nothing
projects a fallback, and nothing rejects the empty result.

## Why This Is Framework-Owned

The defect lives entirely on framework-owned surfaces:

- the `related-links` role definition (its `required_fields` and optionality) in the shared
  section-shape contract,
- the writer skill that is supposed to emit the role's `writer_pattern`,
- the content-extraction projection stage,
- the absence of any verification gate for an empty role-defining prop,
- the IA / internal-links authoring stage, which has no obligation to emit related-section
  cross-link targets (its `internal_links` are route+anchor pairs woven into inline prose,
  a different mechanism from a section-level link list).

A consumer project cannot repair any of these without editing framework skills and schemas.
Any consumer that uses the `related-links` role inherits the empty rail. The framework can
fix the defect without needing consumer-app internals — the definition of framework-owned.

## Broken Systemic Contract

A canonical section role declares a defining prop plus a `writer_pattern` and an
`extractor_projection`, but the pipeline does not guarantee the defining prop is populated.
Concretely, for the `related-links` role:

- `required_fields: []` — the defining `links[]` prop is optional, so extraction and build
  gates accept a zero-link related-links section.
- `writer_pattern` is advisory — nothing verifies the writer actually produced "H3 plus
  unordered list of links" rather than plain prose.
- there is no bridge from IA cross-link intent into the role's `links[]` source, so even a
  compliant writer would have no target list to render.

The net contract failure: a role whose sole reason to exist is cross-linking can be
authored as prose, project to `links: []`, and pass every gate.

## Scope Of The Framework Problem

In scope (framework):

- the `related-links` role's shape contract (optionality of `links[]`, writer_pattern
  enforcement),
- a verification gate for a `related-links`-role section that ships empty `links[]`,
- the writer→extraction source path for the role's link list,
- an IA / internal-links obligation (or optional field) to carry related-section cross-link
  targets distinct from inline `internal_links`.

Out of scope: the specific cross-link content for any consumer, the visual design of the
related-links component, and the same "defining prop may be empty with no gate" pattern as
it might apply to *other* roles (worth a follow-up scan, not this issue).

## Recommended Direction

1. Decide the intended contract for `related-links`: is a non-empty `links[]` mandatory? If
   yes, promote `links[].label`/`links[].href` toward `required_fields` (or add a dedicated
   non-empty check) so a zero-link related-links section HALTs or WARNs during
   content-extraction or build verification.
2. Enforce or wire the `writer_pattern`: either make the writer reliably emit "H3 plus
   unordered list of links" for `related-links`-role sections from a real cross-link source,
   or accept prose bodies and add a structured field that feeds extraction.
3. Bridge IA cross-link intent to the role: give the IA / internal-links map an obligation
   (or optional field) to emit related-section cross-link targets, kept distinct from inline
   `internal_links` (route+anchor prose links) so the two link systems actually meet.
4. Add a deterministic gate (in the build verification-gate registry or the content-quality
   gate) that flags any `related-links`-role section rendering an empty `links[]`.

Stop here — this is diagnosis plus direction, not a planned implementation.

## Acceptance Criteria

- A `related-links`-role section authored without a link list is caught by a deterministic
  gate with a clear code, not silently shipped empty.
- The writer→extraction path has a defined, tested source for the role's `links[]` (writer
  emits the declared pattern from a cross-link map, or a structured field feeds extraction).
- Fixtures cover: a populated related-links section (pass), a prose-only related-links
  section with empty `links[]` (flagged), and — if "explicitly optional" is the chosen
  contract — an empty case that passes with the component suppressing the rail.
- Docs and the role's shape contract state unambiguously whether `links[]` is required and
  where its values originate.

## Constraints And Exclusions

- Excludes authoring the specific cross-link content for any consumer project; in the
  originating project that content is already applied downstream and would not survive a
  content-pipeline regeneration — which is the motivation, not the scope.
- Excludes redesigning the related-links component's visual treatment.
- Excludes generalizing the fix to other section roles in the same pass; note the pattern,
  do not expand scope.

## Sanitized Evidence Summary

During content extraction, sections built from the canonical `related-links` role projected
their bodies as prose paragraphs and yielded an empty `links[]` link record set. Because the
role's shape contract marks `links[]` optional and enforces no writer_pattern, the empty
sections passed every verification gate and rendered dead cross-link rails across the whole
page family. Populating the links in the downstream data layer restored the render but sits
below the framework's writer→extraction boundary and would be overwritten by a content
regeneration — confirming the defect is in the pipeline contract, not the consumer content.

## Framework Context Anchors

### Skills
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — the `related-links` role
  definition consulted for `fields`, `required_fields: []`, `writer_pattern`,
  `extractor_projection`, and `component_props`.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — the
  composition-driven extraction/projection stage that maps writer output into
  composition-data-v1 section props.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — unit-spec and
  internal-links-map authoring, where `internal_links` (route + anchor) originate as inline
  prose links.

### Documentation
- `.claude/docs/reference-index.md` — used to route from the symptom to the writer,
  extraction, and section-shape surfaces.
- `.claude/docs/framework-overview.md` — content-pipeline intent (writer fills section
  content; canonical data sources versus writer copy).

### Workflow
- None consulted.

### Principles
- None consulted.

### Root Artifacts
- None consulted.

## Doc/Code Tensions

- `section-shape-contract.ts` describes the `related-links` role with a `writer_pattern`
  ("H3 plus unordered list of links") and an `extractor_projection` ("Project linked list
  items into link records") — framing links as the role's whole point — yet sets
  `required_fields: []`, making the defining `links[]` prop optional and its authoring
  pattern advisory. The contract reads as "this role cross-links" but is honored as "this
  role may render nothing." Nothing verifies the writer produced the pattern or that
  extraction yielded ≥1 link.
- The writer's IA-sourced `internal_links` (route + anchor, woven into inline prose per the
  extract-unit-specs contract) are a distinct mechanism from the `related-links` role's
  section-level `links[]`. No documented bridge carries IA cross-link intent into a
  related-links section's link list, so the two link systems never meet.
