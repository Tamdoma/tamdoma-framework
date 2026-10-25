# Direct URL pattern coverage

Date: 2026-10-24

Case: spaced-checkout-shrink review B, head 5bcb27a90963932e9c40461ae039f527c85e34e9.

Evidence: implementation/report.md says the Biome plugin catches aliased URL variables. .claude/scripts/file-url-pathname.grit explicitly excludes alias tracing and matches direct new URL(...).pathname syntax only. The reached readers use direct syntax, and their kept per-reader planted-defect logs fail as required, so this report overclaim is nonblocking.

Learning: judge a coverage claim from the implementation and the exercised construction. A direct syntax pattern does not demonstrate variable/dataflow coverage. This is a review judgment lesson, not a request for a broader lint rule or additional tests.
