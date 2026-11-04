# Final-shape and leaf review B
2026-11-04. Disagreements only.

## Part 1
- S1: Taken 3b adds rank-scope prose without accounting for numeric claim checks. An introduction saying "ranks 3 through 5" can fail when 3 or 5 is a dossier value, although list markers themselves are masked.
  Evidence: content-weaver-contract.ts/assertClaimBindings masks numbered-line prefixes only; assertNumberCoverage requires bindings and citations for matching numeric prose.
  Exact replacement for "its introduction says which ranks it shows": "its introduction states the displayed rank range in words, such as third through fifth, so rank scope does not require a provider-fact citation."
  Carry that wording into ranked-list-window's brief, design and writer/repair instructions. This avoids a new exception in the shared claim checker.

## Part 2
- L1: ranked-list-window misses a direct consumer whose precondition changes. arch-plan-satellite-network/test/one-client-link-e2e-runner.ts/main calls rankedListItems(root) and selects items[clientRank-1].
  Changing the locator to require expected providers breaks that call; accepting non-1 windows makes its absolute index wrong.
  Exact addition to owned surfaces and consumers: "arch-plan-satellite-network/test/one-client-link-e2e-runner.ts/main: supply the canonical provider order to the shared locator and select the client item by absolute client rank minus the list start."

- L2: derived-criterion-label done-criterion 4 asserts repair routing after proving only a methodology refusal. That does not prove the carried dissent's acceptance condition.
  Evidence: verify-network.ts/repairBrief replaces stored provider_context with site.geography; its main verification flow emits repair briefs only when verdict is not halt. A unit refusal alone proves neither emission nor successful reassembly.
  Exact replacement: "Through the real content-verify entry on a framework fixture with valid generation hashes, workflow state and bound verdict, a topn_list or comparison body containing the raw criterion without the derived label emits a review repair and a repair brief containing the derived label. A corrected repair draft assembles and re-verifies without methodology_note_missing, with no client dossier edit. Document content-review as the required re-entry."
  This explicitly excludes provider_review from the methodology requirement, matching content-weaver-contract.ts/runReviewPageChecks.

- L3: The label leaf's consumer description names the wrong allowlist function and implies assembly directly reads a stored label.
  Evidence: content-weaver-contract.ts/sourcedProperNouns calls parseRanking; buildReviewProperNounAllowlist delegates to sourcedProperNouns. assemble-page.ts/assemble calls that helper before review checks.
  Exact replacement: "assemble-page.ts/assemble reaches parseRanking through buildReviewProperNounAllowlist -> sourcedProperNouns for stored provider_context, and runReviewPageChecks parses the label again for methodology validation."

No hidden dependency between the leaves identified. The rank-range wording in S1 avoids adding a shared content-weaver-contract.ts change to ranked-list-window.
