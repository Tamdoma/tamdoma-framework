# Position

The implementation should treat the planning synthesis as already decided and convert it into the smallest code path that uses the existing framework extension points: the shared section-shape contract, the write-content contract surfaces, and the existing `composition-coverage` verifier. The current implementation brief is still a scaffold, so Codex's implementation position is that synthesis should expand it into a concrete execution plan rather than re-open planning forks.

The right code shape is to extend `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, not to add a parallel verifier walker. That helper already owns section-role loading from `.claude/skills/_shared/schemas/section-shape-contract.ts`, exports `recordMessage`, derives declared roles from `content_atoms[].role` or legacy `shape`, and is called by `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` for both custom and template structured entries. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The first implementation detail should be reshaping the helper's contract loader from "required fields only" into a role-contract loader that exposes `fields`, `required_fields`, and `component_props` per role while preserving the existing `validateRequiredSectionFields` behavior. That keeps the new purity check and the old required-field check single-sourced against the same AST parse of `.claude/skills/_shared/schemas/section-shape-contract.ts`. `.claude/skills/_shared/schemas/section-shape-contract.ts`; `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`

The composition-prop reachability risk from planning is partly resolved by the docs: content extraction says composition `props` are merged onto the structured entry after parsing and before data-file write, and the dev-build contract shows `headingLine1` / `headingLine2` entering the structured entry that page assembly spreads into component props. Implementation should still confirm the code path while editing, but the execution plan can rely on the data-stage checker as the primary H1 inspection point. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/kit/contracts.md`

# Recommended Direction

1. Add role-local optional `disclaimer` to `client-gallery` and `child-listing` in both `fields` and `component_props`, with `required_fields` unchanged. Mirror the vocabulary table in `.claude/skills/_shared/schemas/section-shape-contract.md`. `.claude/skills/_shared/schemas/section-shape-contract.ts`; `.claude/skills/_shared/schemas/section-shape-contract.md`

2. Satisfy the planning synthesis's paragraph-role verdict by documenting why `body-prose` and `section-intro` do or do not receive `disclaimer` in this implementation. Codex's recommendation is not to add those fields unless an actual component-facing render lane for a dedicated disclaimer is confirmed, because a schema field with no render consumer would make the contract look safer than it is. `.claude/skills/_shared/schemas/section-shape-contract.ts`; `.claude/skills/_shared/schemas/section-shape-contract.md`

3. Implement `validateSectionContentPurity` beside `validateRequiredSectionFields`. It should accept the same contextual shape already available at the call sites (`scope`, `page`, `sectionId`, `section`, `entry`, `strict`, `violations`, `warnings`) and use `declaredSectionRoles(section)` plus the loaded role contract to decide which paths are narrative/card paths. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`

4. Wire `validateSectionContentPurity` immediately after `validateRequiredSectionFields` in the custom JSON structured-entry path and the template JSON structured-entry path. Do not wire it into the TS heuristic path as if it has deterministic structured-entry access; update docs or verifier output to name that limitation instead. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

5. Keep the disclaimer predicate complete-string and path-scoped: inspect narrative/card text paths such as `blocks[].content`, card/list descriptions, and equivalent role-declared copy fields; skip `entry.disclaimer`; HALT on a fully parenthesized whole entry or a framework-owned multi-word legal/privacy phrase. The phrase set should be an in-helper constant or fixture-owned helper data with no single-token entries. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`

6. Keep the H1 predicate data-driven: for hero entries, compare H1 candidates (`heading`, `headingLine1`, and deterministic `headingLine1 headingLine2` assembly when both are present) against label fields present on the same entry (`eyebrow`, `category`, `serviceCategory`, and any implementation-confirmed label prop). Normalize case and punctuation boundaries, but do not hardcode service/category word lists or literal prefixes. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/kit/contracts.md`

7. Add the fixture runner in the existing section-required-fields style: fixture directories under `.claude/skills/dev-build-astro/test/section-content-purity/`, a Node runner under `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js`, a `test:section-content-purity` package script, and `framework:verify` wiring next to `test:section-required-fields`. `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`; `package.json`

8. Put the full writer-facing rules in `.claude/skills/write-content/kit/contracts.md` beside the Render-Ready Field Contract and hero H1 canonical sources. Add only concise self-audit pointers to `quickref.md` and `templates.md`, because quickref is the default loaded behavior surface and templates carry the page skeletons. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/write-content/kit/quickref.md`; `.claude/skills/write-content/kit/templates.md`

9. Reuse the existing blocking `composition-coverage` gate registration. Update `verification-gates.json` and `.claude/docs/validation.md` only to keep the responsibility description current after the new checks are inside the same gate. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/docs/validation.md`

# Risks

- The biggest implementation risk is false confidence around paragraph roles. If `body-prose` or `section-intro` get a `disclaimer` field without a real component-facing render path, generation will think it has a safe home while the built page may still drop or misplace the text.
- The second risk is predicate drift. A phrase list with single tokens, route-family words, or brand/service labels would recreate the false-positive class the planning synthesis rejected.
- The H1 checker must avoid becoming a second rendered-H1 gate. `verify-h1-meta-content.js` already owns rendered H1 count and emptiness; this issue's H1 check is about same-entry label duplication before render. `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`
- TypeScript data modules remain a coverage boundary for deterministic structured-entry inspection. The implementation should say that plainly instead of implying the new checker covers surfaces the verifier cannot inspect. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

# Simpler Alternative

The simplest viable alternative is documentation-only hardening: add the write-content contract rules, add the `disclaimer` vocabulary field for the two card roles, and skip the build gate. I do not recommend it because the user specifically wants future generation batches to fail verification instead of shipping the same defects, and the existing `composition-coverage` gate already provides the right blocking host.

# Checklist

- [ ] Confirm the implementation branch still starts from `I-draft` and that no peer implementation position was read before this independent pass.
- [ ] Expand the section-contract helper loader to expose full role contracts while preserving current required-field behavior.
- [ ] Add `disclaimer` to `client-gallery` and `child-listing` in TypeScript and markdown contract mirrors; leave `required_fields` unchanged.
- [ ] Record the `body-prose` and `section-intro` eligibility verdict with the concrete render-lane reason.
- [ ] Implement and export `validateSectionContentPurity`.
- [ ] Wire the helper into custom JSON and template JSON structured-entry validation immediately after required-field validation.
- [ ] Add disclaimer fixtures: array/card HALT, `entry.disclaimer` pass, phone-number parenthesis pass, fully parenthesized whole-entry HALT, non-parenthetical legal/privacy phrase HALT.
- [ ] Add H1 fixtures: eyebrow-prefixed H1 HALT, bare H1 with separate label pass, no-label silent pass, custom path coverage, template path coverage.
- [ ] Add package script and `framework:verify` wiring for the new fixture runner.
- [ ] Update write-content contracts, quickref, templates, reference index, and gate/validation descriptions only where those surfaces now carry new behavior.
- [ ] Verify with `bun run test:section-content-purity`, `bun run test:section-required-fields`, `bun run hooks:typecheck`, and the relevant verifier invocation or `bun run framework:verify` if practical.

## Rebuttal Addendum

Claude's implementation position is broadly compatible with mine, and I would carry several of its details into synthesis. The strongest addition is resolving planning residual risk R1: the content-extraction contract says composition `props` are applied to the structured entry after parsing and before data-file write, with `composition props > parsed content > component fallback`, and the dev-build contract shows `headingLine1` and `headingLine2` present on the final structured entry. That supports a single data-entry inspection point for the H1 duplication check instead of a second composition-JSON pass. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/kit/contracts.md`

I also agree with Claude that the new helper should share the `validateRequiredSectionFields` call signature and be invoked directly after that helper in both structured JSON paths. The live verifier has exactly those two deterministic JSON-entry call sites today, while the TypeScript lane is heuristic and already emits an unverifiable warning for deterministic image inspection. This makes the JSON-path-only limitation a real implementation boundary, not just documentation caution. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/scripts/lib/composition/ts-extraction.js`

Claude's paragraph-role verdict should be adopted: do not add `disclaimer` to `body-prose` or `section-intro` in this issue. Those roles expose `heading`, `body`, and `blocks` as component props; adding a `disclaimer` prop without a proven render consumer would create dead vocabulary. That satisfies the planning requirement to make an explicit eligibility verdict while keeping the actual schema change limited to `client-gallery` and `child-listing`. `.claude/skills/_shared/schemas/section-shape-contract.ts`; `.claude/skills/_shared/schemas/section-shape-contract.md`

The one place I would soften Claude's recommendation is `NARRATIVE_FIELD_PATHS_BY_ROLE`. A role-local path registry is the right shape, but synthesis should not require registering every role with remotely narrative text in this issue unless a fixture or current contract needs it. The planning decision is about disclaimer contamination in narrative/card projection lanes, and the smallest safe implementation is to cover the paths named by the contract and fixtures (`blocks[].content`, `items[].description`, and any implementation-confirmed equivalent) rather than turn this into a whole-vocabulary content taxonomy pass. Future roles can join when the vocabulary rule changes.

I would accept Claude's H1 exact-equality refinement. A hero H1 that exactly equals a label field is not necessarily a duplicated prefix; the predicate should require a label prefix plus a non-empty remainder after a separator boundary. Add a pass fixture for exact equality so the checker does not punish a legitimate page whose category and canonical title are intentionally identical. `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`

For the phrase set, I agree it should be single-sourced, but I would prefer either a module-local constant tested by the fixture runner or an exported constant only if another test surface actually imports it. A runtime guard over a hand-authored constant is not necessary for production behavior; a fixture or self-test assertion that the set contains only multi-word phrases is enough to lock the planning rule without adding another execution branch.

On docs, I agree with Claude's stronger recommendation to refresh the `composition-coverage` description now that the gate would own content purity and H1 label-duplication checks. The existing `verification-gates.json` description currently says enriched `props` script enforcement is a follow-up, so leaving it untouched after adding these checks would make the gate registry stale. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/docs/validation.md`

Net: Claude resolves R1 and adds useful fixture precision; Codex's main constraint still stands. Keep implementation small, use the existing section-contract helper and composition-coverage gate, document the TS boundary plainly, and do not broaden the schema or path registry beyond the proven defect and agreed fixtures.

## Addendum Log

- 2026-07-06 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live framework grounding; Claude implementation position intentionally not read.
- 2026-07-06 - Codex implementation rebuttal written against Claude's independent implementation position; Claude's rebuttal addendum intentionally not read.
