# Fix-A report — candidate-binding check (B-F1..B-F6)

Base: db45a4b6a. Commits:

- 9300659aa test(candidate-binding): cover CTA, relation, identity, props and asset rules
- 55dad8794 fix(candidate-binding): enforce CTA, relation, identity, props and asset rules

Files: .claude/skills/design-create-compositions/scripts/lib/candidate-binding.js,
scripts/check-candidate-bindings.js, kit/contracts.md,
subroutines/build/{page,template}-composition.md,
subroutines/finalize/composition-validator.md,
.claude/hooks/tests/composition-spine.test.ts,
fixtures/composition-spine/family/component-library/sections/*.astro (new stubs),
fixtures/composition-spine/scripts/capture.ts (objective text only; run mechanism untouched).

## Per-fix changes

### R1 / B-F1 — CTA obligations and target values
- Link CTA block now runs for every HREF_PROP prop in componentProps that is bound OR required (was: required only). A bound-or-required href must be bound and non-blank (blank-shown), must resolve (unresolved-ref, "prop=value" for literals, "prop=<refs>" for ref-bound), and keeps its paired label prop bound and non-blank.
- Ref-bound href resolution: at least one claimed link unit's href resolves; when no link units are claimed, a resolvable "](href)" inside the joined resolved text suffices.
- {literal:'book-now'} and any bare literal on an *href prop is always checked; the looksLikeRef gate no longer applies to HREF_PROP props.
- Form CTA (Props carries an action/submit* prop): every such prop must be bound and non-blank (blank-shown); literal non-route href still reports unresolved-ref.
- New tests: form CTA binding only heading -> blank-shown x2; ctaHref:{literal:'book-now'} -> unresolved-ref; ctaText bound + required ctaHref absent -> finding on href; ref-bound href positive/negative.

### R2 / B-F2 — real price pairing and step order
- deriveRelations: each priced table-row emits part units <row-localId>.service / <row-localId>.price (kind table-row-part, container = row id); price-of runs service-part -> price-part within the same row. Row-to-row price-of removed. table-row units/localIds unchanged (pricing#table-row-2 refs still resolve).
- resolveRefTargets: claiming a row also claims its part units; claiming a part counts as claiming the row for unbound-unit purposes.
- New ref list form { "ref": ["intro", "detail"] }: propBinding accepts a non-empty string array; resolvePropValue concatenates per-ref units in array order (deduped by unit id); each element resolves independently and dangling elements join danglingRefs.
- Ordering: a single prop claiming >=2 ordered-step units must hold them in inventory.units document order; steps claimed by distinct numeric-suffixed props must ascend doc-index in suffix order; both emit broken-relation on the out-of-order step.
- price-of endpoints bound via different props must share the numeric prop suffix; mismatch emits broken-relation on the to (price) endpoint.
- contracts.md binding schema + rule 21 and both producer subroutine docs document the ordered list form and the one-key-per-real-prop rule.
- New tests: crossed svc1/price2-style props -> broken-relation; matching suffixes -> clean; reversed suffixed props and reversed ref list -> broken-relation; ordered list -> clean.
- Note: a wholly dropped priced row now reports unbound-unit (no endpoint bound); part-level imbalance still reports broken-relation. The existing dropped-row test was updated accordingly.

### R3 / B-F4 — identity, source and prop-name validation
- options.authority = { consumerId?, component?, sources? }: mismatched binding.consumer_id, binding.component, or ordered binding.sources each emit binding-invalid; every ref element whose source is not in binding.sources emits binding-invalid (rule 21) unconditionally. Deduped per target.
- Prop-name membership: when componentProps is non-empty, any key in binding.props or binding.shown absent from the map emits props-misfit (kills the phantom detail prop).
- CLI builds authority per section from normalizeContentAuthority + consumerId (expected sources = normalized writer sources, else []).
- checkPage mirror: siblings derive from normalized sources (shared_with lookup removed); authority and assetRoot passed.
- capture.ts stage-2 objective now requires one props key per real rendered prop, ordered {"ref": [...]} lists for multi-source consumption, and forbids phantom props.
- Stage-2 assertion updated: binding.props keys must be a subset of the component's loaded Props; service-body blocks.ref asserted deep-equal ['intro','detail'].

### R4 / B-F5 — scalar types and hard failure on missing Props
- loadComponentProps records tsType ('string'|'number'|'boolean'|null) per member and returns null on unparseable source (was {}; {} now unambiguously means "no Props interface").
- propsMisfit scalar checks: number rejects non-numeric strings/non-number literals; boolean rejects non-boolean literals not 'true'/'false'; string rejects object/array literals.
- CLI: missing astroComponent file, unparseable source, or a declared interface Props yielding zero props emits props-unavailable (producer design-create-compositions, target <component>:<astroComponent>); absent Props interface in a parseable file stays legitimate {}.
- Fixture stubs created: SectionContent.astro (blocks: string[]), SectionCta.astro (heading, ctaText, ctaHref), SectionStats.astro (heading?, stats: Array<{value,label}>). The test's COMPONENT_PROPS loads the real stubs via loadComponentProps against _component-map.json.
- New tests: scalar misfits; loadComponentProps positive/null/{}; CLI props-unavailable for a missing file.

### R5 / B-F6 — asset existence
- options.assetRoot (absolute) or injected options.assetExists; default unchanged (prefix-only).
- refValueResolves(value, media, routes, assetExists): media values must exist under assetRoot after the /.spec// /public/ prefix gate; claimed image-ref src checked the same way.
- CLI signature: <composition> <content-root> <component-map> <asset-root> [ia-path]; asset-root required, ia-path accepts "-" for none. Gate 12 docs updated (signature + binding-invalid/props-unavailable rules).
- Tests: tmp asset root (present/missing literal + claimed image-ref src); CLI negative for a /public/ literal absent under the family root.

## Test counts

- Spine: before 34 pass / 0 fail (173 assertions); after 50 run, 47 pass / 3 fail (181 assertions) — the 3 failures are PENDING-RERECORD only.
- bun run hooks:typecheck: clean. bun run contracts:verify: ok (pre-existing backlink-portfolio warnings only).
- bun run hooks:selftest: 2297 pass / 3 fail across 154 files — the only failures are the PENDING-RERECORD spine tests.

## PENDING-RERECORD (stale stage-2 recording, expected until parent re-records)

1. stage 5 "unmodified recording produces zero findings on every member page" — recorded binding uses phantom props (detail, promise, headline, body) now caught by props-misfit.
2. stage 5 "negative: an emptied source reports blank-shown on that member page only" — second leg checkPage('plumbing') hits the same phantom props.
3. stage 2 "every recorded section carries a contract-shaped binding" — asserts props subset of Props and blocks.ref === ['intro','detail']; stale recording has a scalar ref and phantom keys.

Parent action: re-run capture.ts --stage 2 then --stage 10 (regenerates stage-10 inputs via the extractor). No recordings or stages.json were modified here.

## End-to-end CLI proof (synthetic, TMPDIR)

- Missing astroComponent -> "svc ... props-unavailable comp-...:sections/NotThere.astro", exit 1 (also covered by test).
- consumer_id mismatch -> "binding-invalid consumer_id=wrong-consumer", exit 1 (test covers).
- "/public/no-such-image.png" literal with asset root -> unresolved-ref, exit 1 (test covers).
- Crossed svc/price suffixes -> broken-relation on both price endpoints, exit 1; corrected pairing -> no relation findings (verified manually).

## Deviations

- D1: asset-root is the 4th positional arg (required); [ia-path] follows as optional 5th ("-" skips). A required arg cannot follow an optional positional.
- D2: part localIds are <row-localId>.service|.price -> pricing#table-row-2.service (row localIds kept table-row-N per instruction; the spec's row-2 example adjusted).
- D3: new unit kind table-row-part; inventory kind list extended.
- D4: loadComponentProps returns null on unparseable source so the CLI can distinguish "no Props interface" ({}, legitimate) from broken/missing contracts (props-unavailable).
- D5: unresolved-ref target for a ref-bound unresolvable href is "prop=<comma-joined refs>"; literal targets keep "prop=value".
