# Position

The implementation should be a narrow repair to the existing content-quality lane, not a new validation subsystem. The approved planning decision already chose the host-codebase primitive: extend the existing `UnitSpec` parser/index, thread that index into proper-noun scope, and reorder `runContentQuality` so evidence is required only after authored candidate discovery has run. This fits the current runner shape because `runContentQuality` already resolves `unit_specs_path`, builds `Map<output_relpath, UnitSpec>`, and passes the index to `validateContentDepth`; the proper-noun rule should reuse that same relative-path keying instead of adding a parallel manifest or handoff input. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`

I would implement in four bounded lanes:

1. Extend `UnitSpec` with `content_origin?: 'authored' | 'preserved'`, plus a small exported resolver for proper-noun scope that treats absent origin as legacy unknown. The producer contract in `extract-unit-specs.md` must show generated specs emitting `content_origin`, while `readUnitSpec` must reject only present malformed values with `INVALID_UNIT_SPECS`; legacy specs without the field must continue through directory inference. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
2. Move spec-index construction before the proper-noun evidence decision in `runContentQuality`, then replace the current path-only `hasInScopeMarkdown(contentRoot)` predicate with a predicate that receives `markdownFiles`, `contentRoot`, `specIndex`, and the resolved `unitSpecsPath`. The predicate should require evidence only when an authored-or-legacy-in-scope file contains a qualifying proper-noun candidate. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
3. Change `validateProperNounSources` to receive the same spec context and apply the approved precedence per file: explicit `authored` is checked, explicit `preserved` is skipped, absent/no matched spec falls back to directory scope, and omitted `unit_specs_path` preserves current directory behavior. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
4. Tighten person extraction by making bare single-token honorifics ambiguous unless another signal exists: multi-token title names remain candidates, credential suffixes remain candidates, affiliation matches remain candidates, and an allowlist hit can still validate a short form. This accepts the approved bare-honorific limitation while preserving the deterministic "source proper nouns from business data" principle for stronger person/credential/affiliation claims. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/_principles/principles-write.md`

The important implementation detail is that candidate discovery must be usable both before and after evidence loading. Today `extractCandidatesFromMarkdown` does not depend on evidence, which is useful; the code should keep that property and add scope filtering around it. Evidence loading should remain only for matching/allowlisting, not for deciding whether evidence is required. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

# Recommended Direction

Make the smallest set of shared-code changes that let both the evidence gate and the final validation use the same scope decision.

Recommended concrete shape:

- In `content-depth-core.ts`, add `export type ContentOrigin = 'authored' | 'preserved'`, add `content_origin?: ContentOrigin` to `UnitSpec`, and parse `UnitSpecCandidate.content_origin?: string`. If absent, omit the field on the returned spec. If present and outside the enum, throw `ValidatorHalt('INVALID_UNIT_SPECS', ...)`. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- In `proper-noun-core.ts`, add a narrow exported scope helper, for example `isProperNounFileInScope(filePath, contentRoot, specIndex, unitSpecsPath)`, using `relative(contentRoot, filePath)` normalized exactly like `buildSpecIndex` keys. Keep `isInScope` as the directory fallback implementation rather than deleting it. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- In `proper-noun-core.ts`, replace `hasInScopeMarkdown(contentRoot)` with a candidate-aware function, for example `requiresProperNounEvidence(markdownFiles, contentRoot, specIndex, unitSpecsPath)`, that filters by proper-noun file scope and then checks whether `extractCandidatesFromMarkdown(file).length > 0`. This preserves HALT for authored candidate claims and passes no-evidence runs with no candidates. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- In `content-quality-core.ts`, compute `unitSpecsPath` and `specIndex` before proper-noun evidence resolution, then pass the same context into both `requiresProperNounEvidence` and `validateProperNounSources`. The resulting order should be: resolve content root, discover markdown files, resolve/build unit spec index, compute evidence requirement, optionally load allowlist, validate files. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- In `proper-noun-core.ts`, split title candidate matching into a helper that can distinguish "strong" title surfaces from ambiguous bare honorifics. A simple route is to keep `TITLE_PATTERN` broad, then filter title matches where the stripped honorific has one token, no credential suffix, and no allowlist context; the pre-evidence predicate should not count those ambiguous matches. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- In the fixture harness, add direct fixture helpers rather than many directory fixtures when that keeps assertions precise. The existing `run-fixtures.ts` already has direct helper lanes for content-depth and CLI halts; add proper-noun scope/evidence cases there where handoff shape and unit specs matter. `.claude/skills/test-content-quality/test/run-fixtures.ts`
- Update `proper-noun-source.md`, `run-content-quality.md`, and `extract-unit-specs.md` so the docs match the new contract: `unit_specs_path` may carry `content_origin`, evidence is conditional on authored qualifying candidates, preserved files are skipped, and the bare `Dr. <Surname>` limitation is intentional. `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`; `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

I would not add a brand registry in this implementation. The planning brief already confirmed that `inputs.business.name` and `inputs.brand.name` are currently reachable only through the evidence-loading path, so using them to decide whether evidence is required would recreate the circular dependency this issue is fixing. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

# Risks

The biggest regression risk is accidentally making legacy unit specs invalid. The parser must reject malformed `content_origin` when present, but absence must behave as unknown and flow into directory fallback. Otherwise every existing fixture or consumer that supplies older specs can HALT before content quality runs. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`

A second risk is computing evidence requirement from a different scope than final validation. If `requiresProperNounEvidence` and `validateProperNounSources` each implement their own scope logic, preserved files could pass the precheck but still fail during validation, or authored files could avoid the HALT path. Share the scope helper so the precheck and validation cannot drift. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

A third risk is overfitting `Dr. <single token>` handling. The accepted limitation is narrow: ambiguous bare honorifics do not count, but credentialed, affiliated, multi-token, and evidence-backed names still must be checked. Tests should prove each side of that line. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/_principles/principles-write.md`

A fourth risk is documentation lag. `proper-noun-source.md` currently says evidence is required whenever the deliverable directory contains in-scope writer page types, and `run-content-quality.md` says the same at the full-gate level. Those docs must change in the same implementation so operators do not keep supplying fake evidence to satisfy an obsolete contract. `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`; `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md`

# Simpler Alternative

The simpler alternative is to implement only the ambiguous-honorific filter and conditional evidence predicate using directory scope, leaving `content_origin` for a later issue. I do not recommend that because it would fix the brand-shaped false-positive and no-candidate HALT, but it would leave preserved editorial under `resource-pages` or similar directories adjudicated by the same path-only scope that caused the original unsatisfiable gate. That would violate the approved planning decision and the user constraint that preserved units must not emit `proper-noun-source` violations. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `issues/open/proper-noun-scope/planning/plan.md`

# Checklist

## Implementation Edits

- [ ] Update `UnitSpec` / `UnitSpecCandidate` in `.claude/skills/test-content-quality/scripts/content-depth-core.ts` with optional parsed `content_origin?: 'authored' | 'preserved'`.
- [ ] Add parser validation that accepts absent `content_origin`, accepts exactly `authored` or `preserved`, and throws `INVALID_UNIT_SPECS` for any present malformed value.
- [ ] Add or reuse a single normalized `output_relpath` lookup path for proper-noun scope so the spec index key matches `relative(contentRoot, filePath)`.
- [ ] In `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`, add one shared proper-noun scope helper with the approved precedence: authored checked, preserved skipped, absent/no match directory fallback, omitted specs current behavior.
- [ ] Replace `hasInScopeMarkdown(contentRoot)` with a candidate-aware exported predicate that takes the discovered markdown files and the spec context.
- [ ] Change `validateProperNounSources` signature to include spec context and call the same scope helper before extracting candidates.
- [ ] Tighten title-name candidate extraction so ambiguous bare `Dr. <single token>` does not count as a qualifying candidate before evidence exists and does not fail final validation unless another accepted signal exists.
- [ ] Reorder `.claude/skills/test-content-quality/scripts/content-quality-core.ts` so unit specs are resolved and indexed before evidence requirement computation.
- [ ] Keep allowlist loading and matching unchanged except where short-form evidence-backed title handling needs the approved ambiguity rule.

## Documentation Edits

- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` templates to emit `content_origin` for generated unit specs.
- [ ] Update `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` to describe provenance-aware scope and candidate-driven evidence requirement.
- [ ] Update `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` to describe preserved-unit skipping, authored candidate HALT behavior, evidence formats, and the bare-honorific limitation.
- [ ] Resolve the planning Doc/Code Tension by either documenting the proper-noun contract at the linked validation surface or adjusting the reference-index routing if the implementation touches that doc route.

## Regression Fixtures

- [ ] Add a parser fixture proving legacy specs without `content_origin` still parse and use fallback behavior.
- [ ] Add a parser fixture proving malformed `content_origin` HALTs with `INVALID_UNIT_SPECS`.
- [ ] Add a run fixture proving explicit `preserved` under an in-scope directory is skipped and not re-included by directory fallback.
- [ ] Add a run fixture proving explicit `authored` in a normally out-of-scope or matched spec path is checked only if the approved scope rule says authored wins at the file level.
- [ ] Add a run fixture proving authored content with no qualifying candidates passes without `proper_noun_evidence_path`.
- [ ] Add a run fixture proving authored content with a qualifying unsourced person/credential/affiliation candidate still HALTs or fails according to whether evidence is missing or supplied but incomplete.
- [ ] Add title-shape fixtures for `Dr. <Brand>` pass, ambiguous bare `Dr. <Surname>` pass as accepted limitation, multi-token/credentialed person fail when unsourced, and evidence-backed short form pass.
- [ ] Preserve existing evidence-format fixtures: heading plus bullet records, frontmatter business/brand identity, and roster table records.

## Verification

- [ ] Run `bun .claude/skills/test-content-quality/test/run-fixtures.ts`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Confirm the generated report still lists `proper-noun-source` in `checked_rules` for files that are actually checked.
- [ ] Confirm a no-evidence/no-candidate run writes normal PASS reports and logs rather than silently skipping the whole content-quality run.

## Rebuttal Addendum

Claude's implementation position strengthens the execution plan in three places, and I would carry those refinements into synthesis.

First, Claude checked the live fixture shapes instead of treating the bare-honorific limitation abstractly. The current fail fixtures do not depend on a bare single-token honorific as the only failing candidate: `proper-noun-fail-name` uses `Dr. Maya Stone`, `proper-noun-fail-credential` uses `Dr. Lee, DDS`, `proper-noun-fail-affiliation` fails through the affiliation surface, and `proper-noun-ner-augmenter-hit` uses `Prof. Mara Vale`. That means the title-pattern change is safe if implementation preserves multi-token title names, single-token credentialed title names, and affiliation candidates. `.claude/skills/test-content-quality/test/run-fixtures.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Second, I accept Claude's parser refinement with one boundary condition: normalizing an absent on-disk `content_origin` to an internal parsed `'unknown'` state is cleaner than leaving the parsed field optional, as long as the public unit-spec contract still exposes only `authored | preserved` and treats absence as legacy fallback. That gives the scope helper an exhaustive three-way decision - authored checked, preserved skipped, unknown/no match directory fallback - without making `unknown` an allowed producer value. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

Third, Claude is right that fixture wiring should be explicit: the existing `handoff(name)` helper supplies `proper_noun_evidence_path` when `business-data/` exists, but it never supplies `unit_specs_path`, so existing proper-noun fixtures naturally keep the no-spec current-behavior branch. New provenance fixtures should opt in by adding `fixtures/<name>/unit-specs/`, and the harness should pass that path only when present. This proves the authored/preserved path without accidentally changing every existing proper-noun case. `.claude/skills/test-content-quality/test/run-fixtures.ts`; `.claude/skills/test-content-quality/scripts/content-quality-core.ts`

The main risk Claude surfaces is real: producer emission can become a paper contract if preserved units never receive a framework-readable spec. The implementation plan should make the producer rule concrete but should not import the consumer app's `content_mode` vocabulary. `extract-unit-specs.md` should emit `content_origin: authored` for writer-authored generated units and define the framework-facing rule for any preserved unit specs the prep surface creates; the regression fixture should then prove a preserved spec under an in-scope directory is skipped. If the framework currently has no source for some consumer-preserved files, this issue should still land the parser/consumer contract and document that no-spec files intentionally fall back to legacy directory behavior. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

I would not adopt only one part of Claude's regex proposal without the fixture guard. Rewriting `TITLE_PATTERN` as "multi-token OR credentialed-single-token" is a good concrete implementation path, but it must be paired with tests that preserve `Dr. Maya Stone`, `Dr. Lee, DDS`, affiliation extraction, and the accepted bare `Dr. <token>` pass. The evidence requirement predicate must use the same tightened candidate extraction as final validation, otherwise a bare brand-shaped title could stop failing in final validation while still HALTing before evidence loads. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`

On module shape, Claude's type-only `UnitSpec` import into `proper-noun-core.ts` is acceptable because `content-depth-core.ts` does not import `proper-noun-core.ts`, but synthesis should keep the dependency type-only. If implementation prefers to avoid even that coupling, deriving `authored` and `preserved` relpath sets in `content-quality-core.ts` is also viable, but it is more plumbing. The type-only import is the smaller implementation for this repo. `.claude/skills/test-content-quality/scripts/content-depth-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Net: I agree with Claude's parser normalization, fixture sequencing, and producer-risk callout. I would preserve my original insistence that the precheck and final validation share one scope helper and one candidate classifier, because that is the simplest way to prevent the no-evidence HALT path and the per-file violation path from drifting. `.claude/skills/test-content-quality/scripts/content-quality-core.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live framework surfaces. Claude's implementation position was intentionally not read for this independent pass.
- Codex rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal addendum, if present, was intentionally not read.
