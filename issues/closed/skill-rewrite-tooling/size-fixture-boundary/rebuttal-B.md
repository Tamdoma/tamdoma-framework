# Slot B rebuttal: size-fixture-boundary

## Agreement and corrections

D1. Agree on the locked copied-tree architecture, fixed parent/worker, genuine pool pins and batch mappings, copied hook modules, unchanged production code and preserved real-worker coverage. `batch-lane.ts` and `check-batch-reads.ts` both resolve paths through Git, so the copy needs its own `git init` and aligned cwd. The copy also needs aligned CLAUDE_PROJECT_DIR and a private spec root.

D2. Concede the temp-location preference. A unique `mkdtemp` directory under the checkout's ignored `.temp/` is simpler than OS temp plus a dependency link because installed node_modules resolves through ancestors. A local Git root prevents discovery of the checkout's Git root. Verify `git rev-parse --show-toplevel` equals the copy root, clean up the copy, and keep the shared helper inside the owned fixture tree rather than adding a separate harness-owned file. Dynamic imports of all copied slot modules are sufficient when environment changes are restored and copied root caches are initialized consistently. A child process is an implementation choice, not a requirement.

D3. Correct my position's "two pages" wording to the existing assertion: each equality batch spans **at least two pages**. The live case at batch-size-fit.test.ts:192 asserts `n >= 2`, not `n === 2`. An approximately 80 K fixed shared render spans roughly three pages and preserves this multipage proof. Exact two-page sizing would add an acceptance restriction the original assertion does not impose. Also agree that bigger spec files cannot create this size boundary: write-batch declares reads but no batch.inject, so the renderer does not inject those files.

## Substantive resolutions

D4. Accept A's additional singleton repair case on the same fixture. My original recommendation to retain every other refusal case would leave the same shorter-text failure in the owned test file. `repairEntry(big1, 44 * 1024)` puts five notes into one emitted repair item, roughly 225 K before envelope overhead. `fitSlot` in batch-size-fit.ts serializes that handoff, builds the real slot render and maps a one-item fit failure to unit-over-limit. With small shared context it can fit, so the current refusal assertion depends on the same shared size as the 3+2 case. Move this existing case without adding a new feature or changing its refusal assertions. It must remain red when the scratch limit mutation permits the oversized singleton. In A's text, this is a false test failure on a valid rewrite, not a false pass.

D5. Fix automatic principles in the isolated fixture environment. A's proposed `test-` worker automatically loads the copied production principles-test.md through context-build.ts:210. Fixed parent padding alone therefore does not make all size-bearing context fixed. Install fixture-owned fixed principles into that copy, or choose another proven mechanism that excludes mutable production prose while preserving registry discovery. Keep original principles for real-worker cases. This is setup inside the disposable root, not a production principle edit.

D6. Replace A's global PAGE_COUNT mutation with a mutation of the refusal condition only. Both tests import PAGE_COUNT and loop against it, so raising it can move the sought crossing rather than remove the block. Disable checkFit's context-over-limit push, leaving pager constants unchanged, and require failure at the slot's specific refusal assertion. Independently force repair's effective chunk cap to two to produce 2+2+1 and fail the existing 3+2 assertions. A reordering alone does not necessarily produce 2+3. For the equality case, deliberately report an incorrect fit page count and require its independent render comparison to fail. Each mutation runs separately on scratch and is discarded.

## Acceptance and remaining measurement

F1. Keep baseline evidence: 24 tests, 133 expect calls across the two files. Record final counts without shrinking either total. Preserve the real-worker pool loop and unchanged context-paging-walk fixture-batch coverage at :293.

F2. The shorter-text proof needs valid retained frontmatter, mapped subroutines and ten ordered inject lines. Use identical shortened production text for old and repaired tests. Record old size/assertion failures and repaired success, not missing-file failures or timeout. Shrink rendered parent/library/principle prose when needed because worker-body shortening alone does not control every old size dependency.

F3. Run targeted tests, the scratch counterexamples and named mutations, then hooks:parity, contracts:verify and hooks:selftest. Add no whole-framework requirement. Record mutations and proof outcomes in the implementation report.

Exact padding and slot item count remain implementation-time measurements. A's size equations are estimates, not acceptance evidence. Assert actual real-pager boundaries and select fixed sizes with margin once. A larger fixed loop bound is acceptable if necessary, but runtime padding must never adapt until the code under test passes. No other substantive fork remains after these resolutions.
