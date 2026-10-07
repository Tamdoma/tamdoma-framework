# verifiers: A view (before reading B)

HEAD 09f8b8047, 2026-10-06.

## Q1 schema
- The verifier's graph checks are function (JSON-LD parses, required entity types, dangling ids, residual tokens, one block per route, verify-schema-conformance.js:156-230). Only its input reader is wrong (:39-66 JSON.parse on a .md).
- 1a (recommended): the producer's Markdown stays the one artifact. It already carries fenced JSON fragments; the verifier reads those fenced blocks. Zero blocks or a parse error stays SCHEMA_SPEC_UNCONSUMED. Fixtures become .md copies of real producer output.
- 1b: producer also writes schema-recommendations.json. Two artifacts that can disagree.
- #169: the emission owner is schema-graph-rendering.md:11. Batch handoffs lack the schema binding (batch-size-fit.ts:67-75). Under 20b the parent injects it. Sharp enough to decide: the parent puts the schema-recommendations path and the rendering subroutine into the assembly worker's context, and assembly emits; finalize only verifies.

## Q2 dist root
- 2a (recommended): inputs.dist_root is the one key in every verifier and runner. Missing means a named failure, never a fallback to deliverable_dir (the Astro project root).
- 2b: accept dist_path and dist_root. Two names for one fact.

## Q3
- Plain fixes: sitemap URL from build.format/trailingSlash; consent matches loader URLs only; Check 5 ignores script/style bodies; image coverage includes video poster and source.
- Check 5 (hardcoded page copy) judges form. Under the lens it becomes a finding for the rendered review, not a HALT. Check 6 warning on tags in script comments is noise.
