# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture; material fuzz: none.

### C1 — Require a CSS source and validate every local reference

**Recommendation:** Pass a page only when it has at least one CSS source and every local stylesheet reference resolves to a file beneath `dist`. A CSS source is non-whitespace `<style>` content or a stylesheet link. Inline CSS satisfies source presence but never excuses a dangling local link. Remote-only links satisfy source presence and remain outside local filesystem validation.

**Evidence:** `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` currently uses `some(Boolean)`, ignores `<style>`, and permits mixed valid and dangling links. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:localStylesheetPath` currently returns `null` for both remote links and local paths outside `dist`, although those cases require different outcomes.

**Smallest safe change:** Give `localStylesheetPath` an explicit outcome that distinguishes remote references, local paths beneath `dist`, and local paths escaping `dist`. In `stylesheetsResolvable`, detect non-empty `<style>` content, require source presence, and validate every local result with `isFile`.

**Verify:** Inline-only, sole resolvable local, and remote-only pages pass. Styleless, missing local, outside-`dist`, mixed resolving and dangling, and inline-plus-dangling pages fail.

### C2 — Preserve the check key and return actionable failure detail

**Recommendation:** Keep `stylesheets_resolvable` unchanged. Report styleless pages as `no applied inline style or stylesheet link`. Report unresolved local references with every failing original `href` in document order.

**Evidence:** `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` owns the existing check key and forwards check context. `.claude/skills/dev-anonymize-dom/libraries/halt.ts:haltPipelineFailed` merges that context into `AnonymizerHaltError.errorContext`, so `detail` requires no schema change.

**Smallest safe change:** Change only the context returned by `stylesheetsResolvable`; retain the existing halt wiring and all unrelated checks.

**Verify:** Failures retain `VERIFY_FAILED`, reason `stylesheets_resolvable`, page context, and a stable detail. Inline-only success never emits `no active stylesheet link`.

### C3 — Extend the existing regression surface

**Recommendation:** Add focused cases to the current post-anonymization validation test using its temporary fixture pattern. Cover the acceptance matrix and retain the existing traversal and pipeline checks.

**Evidence:** `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:AnonymizerHaltError.errorContext` already asserts the stylesheet reason and page context. `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` provides both applied inline CSS and a local stylesheet link, allowing minimal fixture mutations.

**Smallest safe change:** Mutate the shared fixture per case rather than adding a new test harness or changing unrelated fixtures.

**Verify:** Assert pass for inline-only and sole resolvable local pages; assert failure and exact href detail for sole dangling, mixed resolving and dangling, inline plus dangling, traversal, and genuinely styleless pages; assert the chosen remote-only pass behavior.

### C4 — Document supported delivery modes in the named skill contract

**Recommendation:** Document inline-only, local-link-only, and mixed CSS delivery in `SKILL.md`. State that every local link must resolve beneath `dist`, remote links are not filesystem-verified, and pages without inline CSS or any stylesheet link fail as styleless. Do not change the linked validation subroutine in this leaf.

**Evidence:** `.claude/skills/dev-anonymize-dom/SKILL.md:validation/post-anonymization` currently names validation without defining stylesheet behavior. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:build.inlineStylesheets` and `.claude/skills/dev-build-astro/libraries/performance-checklist.md:inlineStylesheets options` define `auto`, `always`, and `never` as build delivery modes.

**Smallest safe change:** Add one concise CSS delivery and verification section to `SKILL.md`; do not alter build guidance or broaden validation documentation.

**Verify:** The skill contract maps `always` to inline-only support, `never` to external local-link support, and `auto` to mixed support without claiming remote availability checks.

# Recommended Direction

Implement one source-and-integrity predicate:

1. Identify non-empty inline `<style>` content.
2. Collect stylesheet links and classify each as remote, local beneath `dist`, or local outside `dist`.
3. Require every local reference to resolve to a file beneath `dist`.
4. Require at least one inline style or stylesheet link.
5. Return styleless detail when no source exists, otherwise return all unresolved local `href` values.
6. Preserve `stylesheets_resolvable`, halt wiring, and every unrelated verification check.

# Simpler Alternative

Changing `some(Boolean)` to `every(Boolean)` and allowing an empty candidate list is insufficient. It would pass genuinely styleless pages through vacuous truth and would retain the ambiguous `null` result for remote links and local traversal. Counting any `<style>` while keeping `some(Boolean)` is also unsafe because one valid link would continue to hide dangling links.

# Checklist

- [ ] Read `localStylesheetPath`, `isFile`, and `stylesheetsResolvable` before editing. Introduce only the classification and predicate needed to separate remote, valid local, and invalid local references. Basis: C1.
- [ ] Read `verifyPostAnonymization` and `haltPipelineFailed`. Preserve the reason key and add only stable `detail` context with original hrefs. Basis: C2.
- [ ] Read the existing validation tests and shared fixture. Add fixture mutations for the acceptance matrix without creating a parallel harness. Basis: C3.
- [ ] Read the current `SKILL.md` validation reference and Astro delivery-mode definitions. Add one scoped contract section and leave build ownership unchanged. Basis: C4.
- [ ] Run the targeted Bun test, then the repository’s existing hook typecheck and verification commands.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Verification predicate | Require a CSS source and require all local links to resolve beneath `dist` | Inline-only passes while any dangling local reference still fails | Empty `<style>` must not count as applied CSS | C1 |
| F2 | Path classification | Distinguish remote, beneath-`dist` local, and outside-`dist` local outcomes | Current `null` conflates skipped remote links with invalid traversal | Helper return-type changes must remain local to its callers | C1 |
| F3 | Remote-only page | Pass as sourced but not locally filesystem-verified | A remote stylesheet link makes the page non-styleless and is outside the local invariant | Remote availability remains unchecked | C1, C4 |
| F4 | Failure diagnostics | Use a distinct styleless detail and list unresolved original hrefs in document order | Meets the distinct-report and actionable-context requirements | Exact strings become regression contracts | C2 |
| F5 | Check wiring | Preserve `stylesheets_resolvable`, `VERIFY_FAILED`, page context, and halt flow | Existing consumers and checks remain unchanged | None beyond the predicate change | C2 |
| F6 | Regression coverage | Test inline-only, local-only, styleless, remote-only, dangling, mixed, inline-plus-dangling, and traversal cases | Covers each decision boundary and prevents `some(Boolean)` regression | Fixture mutation order must not leak between tests | C3 |
| F7 | Documentation scope | Update `SKILL.md` only | It is explicitly in scope and can document all supported delivery modes | The linked subroutine continues omitting this check | C4 |

## Outside Frame

No build configuration, parser preservation, anonymizer transforms, audit transport, SVG synthesis, brand wiring, or unrelated validation contract changes.

## Rebuttal Addendum

### Rebuttal Round 1

- **a-F1:** Partial agreement. Adopt universal resolution for every local stylesheet link, but retain b-F1's source requirement. Amend the invariant to require at least one non-empty `<style>` or stylesheet link, with every local link beneath `dist` resolving. Zero local links pass only with inline or remote CSS. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` currently rejects zero candidates and incorrectly permits mixed resolving/dangling links.
- **a-F3:** Retain disagreement. `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:runPipeline` checks count preservation against the input, so an originally styleless page still passes that gate. It does not establish the post-anonymization source invariant. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` exposes boolean checks and failure halting, not a notes channel. Keep b-F3/F6: styleless fails `stylesheets_resolvable` with distinct detail and existing `VERIFY_FAILED` context.
- **a-F4:** Concede documentation placement. Amend b-F5/F7: document the detailed stylesheet invariant, resolution scope, and reporting contract under `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md:## Checks`. Limit `.claude/skills/dev-anonymize-dom/SKILL.md` to one delivery-mode sentence or pointer, avoiding duplicate check documentation.
- **a-F5:** Concede inversion of the current missing-link case because `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` retains non-empty inline CSS after links are removed. Amend b-F4 to make that an inline-only pass, then add an explicit styleless failure by removing both sources. Retain focused local-only, remote-only, dangling, mixed, inline-plus-dangling, and traversal cases, including ordered original-href diagnostics where links fail.

Response A8: adopt
Reference-index coverage is broader than this leaf and should remain unchanged.

## Addendum Log

- 2026-08-23 — Placeholder file created during series materialization (anonymizer-pipeline-integrity).
