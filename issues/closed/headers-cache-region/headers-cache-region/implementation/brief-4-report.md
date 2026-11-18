# Unit 4 report — csp-compiler test rewrite + docs

Changed files and reasons:
- .claude/hooks/tests/csp-compiler.test.ts — the two shape tests and the formspark whole-file pin (line ~317) now assert the marked region: startsWith begin marker, endsWith end marker, and headerBlocks runs on a regionSlice so only the three owned blocks are checked (/* CSP + 4 baselines, workers.dev noindex, /_assets/* immutable). Names/comments reworded to the region contract.
- .claude/skills/dev-build-astro/subroutines/phases/setup.md (:88) — "--out-headers writes the whole public/_headers" rewritten to the region contract: region contents, foreign lines kept byte-exact, unmarked files adopted by legacy signature, collisions refused before writing; freshness sentence updated to region compare.
- .claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md (:131-136 csp-freshness bullet, :179 pre-check, :335 HEADERS_STALE row) — region compare with reasons missing/no_region/malformed_markers/drift; noncolliding foreign changes pass.
- .claude/skills/dev-build-astro/libraries/csp-security-guide.md (:76 --out-headers paragraph and its freshness sentence) — same region contract and freshness wording.

Tests run:
- `akrogon run-check --name 'u4-compiler' -- bun test ./.claude/hooks/tests/csp-compiler.test.ts` → check u4-compiler: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u4-compiler-1795022817072-1052288.log (27 pass, 0 fail)
- `akrogon run-check --name 'u4-materialization' -- bun test ./.claude/hooks/tests/csp-build-materialization.test.ts` → check u4-materialization: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u4-materialization-1795022819390-1056301.log (15 pass, 0 fail)
- Sanity (not owned by this unit): bun test csp-headers-region.test.ts csp-headers-freshness.test.ts → 22 pass, 0 fail.

Commit: 8956351daa9dac0ae7c6504079a9a281dab38b46 "feat(headers-cache-region): compiler test region asserts + docs" (Test-Change: trailer citing plan lock 4a). One commit, only unit files.

Known limitations: none.

Unverified criteria:
- build-verify.md:140 "HEADERS_STALE row" — that file contains no HEADERS_STALE text (brief reference is stale; the row lives only in post-build-gate.md:335, which was updated). Line 140 is the restore-on-dropped-source sentence about public/_headers, which is still accurate under the region contract and was left unchanged.
