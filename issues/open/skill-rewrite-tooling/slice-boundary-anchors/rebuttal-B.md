# Slot B rebuttal: slice-boundary-anchors

## Agreement

Both positions support the locked design: one local text-taking helper, independent checks for both anchors and their order before slicing, an explicit slice-start assertion, retention of the path_class prohibition, and negative cases using copies of the real skill text. Neither requires skill edits or a production module. The four-part proof must exercise the same repaired logic as the live test and preserve existing test/assertion counts.

## Resolution of differences

D1. Reject position A's missing-frontmatter-fence fallback (`frontmatterEnd < 0 ? undefined : frontmatterEnd`). Searching the whole remaining document when the closing fence is absent does not repair the boundary. It allows body text to satisfy frontmatter anchors. The owned defect concerns the two input-entry anchors, and the user prohibits unrequested fallback behavior. Preserve the existing frontmatter extraction for this leaf. A separate closing-fence validation would require separately scoped acceptance evidence and is unnecessary here.

D2. Helper return shape is an implementation choice, not a behavioral fork. A string-returning slice helper can satisfy the design if the live and negative cases run the complete guard, including startsWith and the original path_class assertion. B prefers a void assertion helper because it gives all callers that complete check without duplicated assertions. No exported interface or extra label parameter is required.

D3. Concede A's local assertion-style point: `captureThrownMessage` already exists at lines 80–87 and is used by the file. Reuse is acceptable without changing that unrelated helper. Assert diagnostic substrings naming the missing anchor or required order rather than exact complete prose. A failed throw must still make the negative test fail. This preserves local style and proves the relevant outcome.

## Evidence corrections for synthesis

F1. The old-check false pass is the injected-path_class plus moved-business_name copy. B's planning probe measured start=1932, end=1907, sliceLength=0 and oldPass=true. Removing business_name from the injected copy gives end=-1, sliceLength=1615 and oldPass=false. Retain both cases, but describe the latter as a diagnostic repair, not an old false positive. Also cover missing output_path to prove both presence checks.

F2. A's suggestion to swap only key lines is sufficient to create reversed order, but the named proof copy must still contain path_class inserted into output_path before the anchor transformation. Check the copy's anchors and injected content so the proof cannot pass through a failed mutation. Permanent tests must call the repaired helper, not a copied replacement checker.

F3. Use the complete-file Bun summary plus source-diff review for counts. The observed baseline is 7 passing tests and 43 expect() calls from `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts`. Literal `grep -c 'test('` misses parameterized registrations and counts lines rather than calls. It can supplement review but cannot alone prove counts. Preserve every original test and assertion.

F4. The full hooks:selftest baseline was not established by B. Only the targeted baseline was run and passed. Record full-suite results when actually run. The final plan must include configured hooks:parity and contracts:verify checks as well as the design-required hooks:selftest, with no added framework:verify requirement.

## Remaining limitation

The guard still depends on the two protected textual anchors. Duplicate keys, general YAML validity, missing frontmatter fences, and unrelated slicing tests remain outside this repair. There is no operator blocker or required external resource.
