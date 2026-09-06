# Chunk 02: Declare motion execution globals and preserve drift fixtures

## Goal

Clear the 23 no-undef findings across the twelve motion files below. Address the eight unused-variable findings and one unused-expression finding in the same bounded fixture group without changing what the motion analyzer detects.

Plan directly from brief.md and design.md. No consult or approval hold. Implement only this chunk's bounded group, inspect each changed artifact and its consumer before advancing, and preserve earlier completions and QA evidence. Required independent machinery review remains in force.

All commands run from the worktree root unless stated otherwise. Verification input declarations are intentionally omitted because these commands have transitive repository, dependency, and process inputs. Machinery must treat their inputs as unknown and rerun them at each completed repair snapshot. No live or paid checks belong in Verification.

Read first: every owned source, `.claude/skills/_shared/libraries/motion-vocabulary/index.js`, its `scripts/verify-fixtures.ts` and each drift directory's `expected-error.json`, `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`, `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`, and the lint config from chunk 01.

Symbols to change: file-level lint global declarations for the actual `document`, `window`, and `IntersectionObserver` references. Inspect `motionSelector`, `visibleClass`, `delayAttribute`, `reducedMotionQuery`, the intentionally bare `document.body.dataset.delay` expression, and their uses in `extractObserverContract`. Trace both kit consumers and both coverage fixture runners before editing.

D2 (advisory): Keep exact read-only browser global lists local to each browser-executed file. This resolves environment mismatches without granting browser globals to Node scripts.

## Owned paths

- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-class/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-delay/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-reduced-query/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-selector/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-delay/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-reduced-query/observer.js`
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/fail/src/scripts/motion-observer.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass/src/scripts/motion-observer.js`
- `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`
- `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/fail/src/scripts/motion-observer.js`
- `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/pass/src/scripts/motion-observer.js`
- `.akrogon/framework-lint-environments/chunk-02.md`
- `.akrogon/framework-lint-environments/qa/chunk-02.md`

## Must not change

Preserve observer runtime statements, reduced-motion behavior, classes, selectors, delay handling and kit equivalence. Preserve masked constants, misleading expressions and modified contracts that make the drift fixtures negative. Do not remove a supposedly unused fixture constant before checking the extractor. Do not broaden allowed globals, disable no-undef globally, change expected errors, or repair unrelated analyzer complexity.

## Verification

- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`
- `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test`
- `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test`

## Acceptance criteria

A4. Each owned path has zero no-undef findings under existing ESLint configuration. Declare only names actually supplied by the browser and referenced in that file. Both kit templates remain equivalent in executable behavior.

A5. Verify separately the six drift artifacts: masked-class, masked-delay, masked-reduced-query, masked-selector, modified-delay, modified-reduced-query. Every original expected CONTRACT_DRIFT outcome remains. The eight unused variables and bare expression intentionally test misleading source shapes. Prefer preserving the exact fixture program with a documented statement-specific rule directive where a semantics-preserving repair would erase the test premise. No file-wide or shared rule suppression.

A6. Verify each Astro and pitch pass/fail fixture individually through the existing runners, and each canonical kit through the vocabulary runner. Inspect each diff before advancing to the next artifact. Existing parser-error location and malformed-input coverage stays intact. Touched production code meets existing mechanical rules, and any intentional fixture exemption is named with its path, rule and preserved negative premise.

The implementer fills Completion only after implementation, with `### Premises to examine, weakest first`, `### Preserved invariants`, `### Alternatives rejected`, `### Decisions made` (reasons shared with the checkpoint), `### Done`, `### Next`, `### Surprises and gotchas`, `### Verification state` (one Status/Proof row per work item), and a harness-sourced `spend:` line. Keep the decisions record within 8192 bytes. Commit the machinery QA certificate with the completed chunk. Do not fabricate approval or spend.

## Ownership

agent-owned

## Completion
