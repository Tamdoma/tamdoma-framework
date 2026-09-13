Changed files and reasons:
- .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts — extracted the paragraph line-loop into exported extractParagraphsFromLines(lines, file) (BodyLine also exported); extractWriterParagraphs now wraps it. No behavior change; all 21 mockup fixtures still pass.
- .claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md — contract doc mirroring the mockup INDEX.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts — report shapes, CoverageContext, RenderCoverageHalt (mirrors CoverageHalt); reuses ParagraphReport/WriterParagraph from the mockup library.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/html-files.ts — dist walk + routeFromFile, copied from image-slot-coverage.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts — walks src/data, skips shared/, _*, .ts, non-.json into skipped_files; collects blocks[].content recursively plus top-level content; strips inline markdown then reuses extractParagraphsFromLines.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts — D4 pairing: custom/<slug>.json page field (home.json also probes homepage.json), templates/*.json pages[] membership then final-segment match, final-segment fallback otherwise; home/homepage/index slugs also match '/'; 0 matches -> PAIRING_UNMATCHED_FILE, >1 -> PAIRING_AMBIGUOUS_ROUTE.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts — test-verify handoff -> producer handoff -> project_path/dist_path/composition_maps_path (image-slot pattern); no build fallback, missing dist -> MISSING_DIST.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts — orchestrates, reuses extractMockupCorpus + matchParagraph + paragraphReport, writes report via writeJsonReport to <log_path>.render-coverage.json.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts — --handoff CLI, exit 0/1/2.
- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts — materializes .tmp handoffs per fixture, compares report to expected.json, asserts report written and log_path untouched.
- .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/{fail-dropped-paragraph-nonfirst-route,pass-restored}/ — fixture pair per criterion 4.
- .claude/skills/test-verify/subroutines/verify/render-coverage.md — rewritten per criterion 5.
- package.json — added validators:verify-render-coverage-fixtures and appended it to framework:verify:core next to the mockup-coverage entry.

Tests run:
- bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts -> 21/21 PASS (refactor is behavior-preserving).
- bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts -> 2/2 PASS.
- Red/green via the CLI runner: fail-dropped-paragraph-nonfirst-route exits 1, report failed_routes ["/about/"] with missing_count 1 (non-first route named); pass-restored exits 0.
- bun run validators:verify-render-coverage-fixtures -> PASS (the new package.json script).
- AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity -> 36 pass, 0 fail.
- bun run contracts:verify -> contracts: ok (pre-existing warnings in test-audit-backlink-portfolio only).
- tsc --noEmit --strict on run-coverage.ts -> clean.

Known limitations:
- Paragraph report entries reuse the mockup ParagraphReport shape, so the per-paragraph file field is named writer_file though it holds the data JSON path.
- A data content string containing a literal '<!-- mockup-skip:' line would surface the mockup gate's marker halt (exit 2); data JSON does not produce such lines in practice.

Unverified criteria: none
