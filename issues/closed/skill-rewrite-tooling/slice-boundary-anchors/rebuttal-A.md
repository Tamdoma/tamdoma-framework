# Rebuttal A: slice-boundary-anchors

Read positions-A and positions-B. Verified live: `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` passes 7 tests / 43 expect() calls at baseline (B's F4 confirmed).

## Resolved forks

**F1. Helper shape: adopt B's void-checker, not my slice-returner.**
Positions agree the slice logic becomes a file-local function exercised identically by the live test and the mutated copies. B puts all assertions inside a `void` function; I proposed a slice-returning helper with call-site asserts. Resolve toward B with the slice returned for call-site use only if needed — better: assertions for start (`startsWith('- key: output_path')`) and content (`!includes('path_class')`) also live inside the check, so the function runs the complete guard end to end and every caller, live or counterexample, exercises the identical code path. A void `checkProducerOutputPathEntry(source)` with all five asserts inside is the strongest form of the design's "same check" requirement. My version left the content assert at the call site, which would let a counterexample skip it.

**F2. Boundary asserts as `expect` inside the helper, not thrown Errors.**
B's `expect(index >= 0, msg)` inside the helper registers expect() calls, which matters because the proof requires counts not to shrink (baseline 43). My `throw new Error` plus `captureThrownMessage` works behaviorally but adds nothing `expect` doesn't, and plain throws don't count as expects. Resolve: use `expect` inside the helper, `toThrow` with diagnostic substrings (not full prose) in the negative tests. Concede my captureThrownMessage proposal.

**F3. Fence bound: extend B's "keep the current extraction".**
My A flagged `indexOf('\n---', 4)` returning -1 making `slice(0, -1)` silently drop one char and scan the whole file. B keeps the extraction verbatim. Resolve by asserting the fence inside the helper before slicing: `expect(frontmatterEnd >= 0, 'closing --- required')`. Same silent-drift class as the two anchors, same mechanism B already endorses for them, one line. This is a completion of B's boundary-assert approach, not a competing design.

**F4. Counterexample correction: adopt B's F3.**
B is right that removing business_name alone is not a false pass under the old code — the slice still contains path_class, so the old check fails, just with the wrong diagnostic. The brief's criterion-1 counterexample (path_class injected plus business_name removed *or* moved) only passes falsely in the *moved* variant: end(1907) < start(1932) yields an empty slice. Resolve: the four-part proof's part 1 uses the moved-anchor mutation; the removed-anchor case is a separate diagnostic regression, exactly as B's D3 frames it. My position conflated the two; corrected.

**F5. Mutation-integrity asserts: adopt B's A2.**
Each counterexample must first prove its mutation took effect (e.g. the injected path_class is present in the constructed string) before the guard runs, so a no-op mutation cannot green a negative test. My position omitted this. Adopted; also raises the expect count.

**F6. Negative-case coverage: adopt B's three boundary cases.**
B covers missing output_path, missing business_name, and reversed order; I had only the latter two. The helper makes the first free. Adopted, plus the valid-anchors-injected-path_class case B lists (content diagnostic). Four negative inputs, one positive live input.

**F7. Proof mechanics: adopt B's `bun -e` probe for part 1.**
Evaluating the old unchecked expressions in a `bun -e` probe against the constructed counterexample proves the false pass without mutating the worktree or depending on git state. Cleaner than a revert-based demonstration. Adopted.

**F8. Checks enumeration: adopt B's list with a scope note.**
Run `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`. Selftest is the gate the design names for this leaf; parity/contracts come from the repo `checks.test` config and akrogon will run them regardless. No merge_checks or whole-suite additions.

## Remaining disagreement

None substantive. Positions differ in framing, not in the resulting change: one file, one helper, four boundary-plus-content asserts inside it, four negative inputs on mutated copies, four-part proof recorded. The only point where B explicitly narrows my scope (F3's "keep the current extraction") I resolve by adding the fence assert as the same mechanism, not by restructuring.

## Synthesis input for slot A

- One local function `checkProducerOutputPathEntry(source: string): void` in the test file, asserting in order: closing frontmatter fence present, `- key: output_path` present, `- key: business_name` present, business_name index > output_path index, slice startsWith `- key: output_path`, slice excludes `path_class`. Each assert carries a distinct diagnostic substring.
- Existing live test becomes `checkProducerOutputPathEntry(readRepoFile(SATELLITE_PRODUCER_SKILL))`.
- New negative test builds four mutated copies of the live text (missing output_path, missing business_name, business_name moved before output_path, valid anchors + injected path_class), asserts each mutation took effect, asserts `toThrow` on the matching diagnostic substring.
- Part-1 proof: `bun -e` probe running the original expressions on the moved-anchor mutation, showing the empty slice and false pass.
- Baseline recorded: 7 tests, 43 expect() calls.
