# Slot B position: emitter-crosscheck

## Recommendation

D1. Repair the emitter inventory at the existing checker, require emitter text as a `string`, and explicitly report a missing emitter in `runAll`. Preserve the current string-array failure interface. Change only the checker and its tests. The locked design and brief agree.

D2. Match a code at the beginning of a string passed to `.push`, supporting backticks and either quote, followed by `:` or the matching closing delimiter. Recommended pattern: `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`, code capture 2. Deduplicate the codes. Factor this extraction into one small exported pure helper in the same file so the literal inventory test exercises the extraction actually used by `checkMetaContentCoverageSpec`, rather than duplicating its regex in a test. This helper belongs only to this cross-check, with no generic parser or new dependency.

D3. Delete the optional-input skip branch in `checkMetaContentCoverageSpec`. An empty inventory returns a diagnostic identifying the emitter and absence of META codes. In `runAll`, replace only `readOr(emitterPath)` with an explicit presence branch: if absent, append a failure naming the path; otherwise read it and invoke the checker. Keep the hook's existing `readOr` behavior unchanged. Filesystem read errors other than absence propagate rather than becoming successful skips.

## Read first

- Authoritative leaf `brief.md` and `design.md`.
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/README.md`.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`.
- `.claude/skills/test-verify/test/spec-contracts.test.ts`.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` (read only).
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (read only).
- `package.json` entries `test:meta-content-coverage` and `test:verify-spec-contracts`.
- `learnings/LESSONS.md`, with verified evidence in `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` and `learnings/history/2026-10-03-bun-hidden-test-path.md`.
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

## Live evidence

F1. The actual emitter uses `findings.push` with `META_H1_EMPTY:${record.route}` and `META_H1_DUPLICATE:${record.route}:${record.h1_count}`. Both are declared by the real spec. The existing regex requires a closing backtick immediately after the code, so neither matches.

F2. A read-only invocation of the current exported checker returned `[]` for `failures.push(\`META_H1_BOGUS:${route}\`);` and for empty emitter text. `runAll('/nonexistent-emitter-crosscheck-fixture')` returned only the missing-hook failure, with no emitter failure. These independently reproduce all three silent skips without altering the real emitter.

F3. `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` passed with 17 tests and 19 `expect()` calls. All current checker callers supply emitter text, so making the parameter required needs no unrelated caller changes. The current real-spec test alone does not establish that extraction ran.

## Concrete changes and acceptance evidence

A1. First add the undeclared-code, no-code, and missing-file regressions in `spec-contracts.test.ts`, using the existing checker/runner exports. Run them against the old implementation before changing it and record the expected red results. The undeclared-code fixture is literal emitter text passed to the checker, never an edit of `verify-h1-meta-content.js`. Assert the failure names `META_H1_BOGUS`. Include prefix-bearing backtick and quote cases and a code with a closing quote and no payload to cover D2's supported string shapes.

A2. Apply D2 and D3 in `verify-spec-contracts.ts`. Add an inventory assertion using the production extractor, with the independent literal expected list `['META_H1_EMPTY', 'META_H1_DUPLICATE']`. Preserve the existing valid-real-spec assertion. Also test a real spec with both the H1 FAIL declaration and its repairs row removed: the cross-check must name the still-emitted H1 code even though fail/repair consistency remains satisfied. Assert the removal changed the fixture.

A3. Exercise missing-file behavior through `runAll` using a temporary root that contains a copy of the real hook but no emitter. Existing specs/corpus resolve relative to the checkout, so do not change cwd or refactor all path handling. The fixture isolates the emitter failure from the unrelated missing-hook failure. Assert the diagnostic names the emitter path and that `runAll()` still returns `[]`. Clean the temporary root in `finally`, with no return in cleanup. Empty string and nonempty code-free emitter text both fail through the exported checker.

A4. Record the four-part scripted proof in the implementation report: old checker accepts the named undeclared-code fixture, repaired checker rejects the same fixture naming its code, repaired checker accepts the real emitter/spec, and test/assertion counts do not shrink below 17/19. Record the exact command and observed result for each part. Preserve a runnable old-checker probe from the inspected baseline revision using an isolated temporary copy, not a hand-reimplemented old regex. Keep all existing tests. Delete any proof helpers or temporary copies after recording results.

A5. Verify with `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts`, `bun test ./.claude/skills/test-verify/test/`, `bun run test:verify-spec-contracts`, and the configured blocking `bun run hooks:parity` and `bun run contracts:verify`. These local runs take seconds to minutes and need no credentials or outside service. Rerun the targeted tests after checker/test changes, the directory suite after either owned file changes, and configured checks before handoff. No new whole-suite or merge-check requirement. The future rewrite harness consumes the existing test-verify suite through its register, whose implementation is outside this leaf.

## Risks and simpler alternative

R1. A lexical `.push` matcher is not a JavaScript parser. It can see a matching commented example and does not support computed or concatenated code prefixes. The pinned real inventory and no-code refusal expose drift in the current emitter shape. This leaf does not promise arbitrary JavaScript emission analysis.

R2. Testing absence by deleting the live emitter risks corrupting shared checkout state. Use A3's temporary root. Do not mutate the emitter or spec markdown.

R3. The sibling `spec-mutation-anchors` leaf also owns nearby tests in this file. Keep additions inside the meta-content and runner groups, preserving report-coverage and invariant-adherence tests. No execution dependency is needed, but the eventual merge must resolve any overlap without dropping either leaf's tests.

O1. The smallest code-only alternative keeps extraction inline and proves only an undeclared-code rejection plus the existing real-spec pass. It leaves criterion 2's exact observed inventory weak or forces a duplicate test regex. D2's one shared extractor gives direct independent inventory evidence at minimal additional scope.

No agent or human documentation is affected. No operator prerequisite, missing resource needed for this repair, or secret is involved. This pass reads no peer position and changes no implementation code.
