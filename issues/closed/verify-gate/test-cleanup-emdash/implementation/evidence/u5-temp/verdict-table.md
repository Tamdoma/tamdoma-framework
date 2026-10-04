# conversion-b verdict table

Verdict question (locked 1a): if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| unit/block-mapping.test.ts | "hyphenated offer plus hyphenated role prefixes the block type" (7 asserts) | keep | admin schema contract: grouped offer collections get prefixed block types so each offer owns its blocks; wrong slug = wrong schema = data lands wrong | bun test unit/block-mapping.test.ts |
| unit/block-mapping.test.ts | "ungrouped pages collection keeps shared block slugs" | keep | ungrouped collections share unprefixed blocks; regression would rename live block types | same |
| unit/block-mapping.test.ts | "hero fields become collection fields with snake slugs" | keep | pageFields rows map to collection fields, not block types; snake slug + catalog label are the schema contract | same |
| unit/block-mapping.test.ts | "unknown role throws ROLE_UNMAPPED" | keep | silent skip would drop a section's schema = data loss | same |
| unit/block-mapping.test.ts | "duplicate roles produce one block type" | keep | dup block types would emit duplicate schema members | same |
| unit/block-mapping.test.ts | "null urlPattern means no seo support" | keep | seo support list drives fill-local's seo payload; site collection must not claim seo | same |
| unit/block-mapping.test.ts | "real kit block map row maps without drift" | keep | real block-map.json input -> prefixed slug + repeater; catches kit-map drift | same |
| unit/capture.test.ts | "capturePage fetches a real local server plus image sha1" | keep | capture feeds every compare aspect; sha1 is computed from fixed bytes "fake-image-bytes", not derived from code | bun test unit/capture.test.ts |
| unit/capture.test.ts | "capturePage records 404 status without throwing" | keep | /404 parity relies on recording status instead of throwing | same |
| unit/compare.test.ts | "identical pages have no issues and every issue names route and aspect" | keep | baseline + report-shape contract (issue.route/aspect consumed by crawl-compare report and stdout) | bun test unit/compare.test.ts |
| unit/compare.test.ts | "changed heading is a mismatch" | keep | headings aspect catches rendered-content regressions | same |
| unit/compare.test.ts | "dropped script is a mismatch" | keep | scripts aspect catches missing functionality | same |
| unit/compare.test.ts | "changed image digest is a mismatch" | keep | image-digest catches wrong binary served | same |
| unit/compare.test.ts | "missing alt is a mismatch" | keep | image-alt is an accessibility/content guarantee | same |
| unit/compare.test.ts | "prose only on EmDash is TEXT_NOT_ON_STATIC" | keep | priority code for the conversion-only-content failure mode | same |
| unit/compare.test.ts | "prose only on static is a mismatch in the other direction" | keep | missing-content direction must report COMPARE_MISMATCH | same |
| unit/compare.test.ts | "origin swap equalizes but must not hide path diffs" | keep | normalization must not mask real link changes (anti-overfit pair) | same |
| unit/compare.test.ts | "media content equalizes same digest with different src" | keep | mediaMap normalization contract | same |
| unit/compare.test.ts | "json key order equalizes but value diffs still mismatch" | keep | JSON-LD normalization + real-diff catch | same |
| unit/compare.test.ts | "whitespace collapses outside pre but pre diffs still mismatch" | keep | whitespace rule + pre/code preservation | same |
| unit/compare.test.ts | "dev nodes strip but real diffs still mismatch" | keep | vite dev-node strip must not mask real scripts | same |
| unit/compare.test.ts | "island runtime on deployed side only still passes" | keep | motion-island allowlist prevents false parity failures | same |
| unit/compare.test.ts | "island runtime on both sides still passes" | keep | same, both-sided case | same |
| unit/compare.test.ts | "other inline module scripts still mismatch" | keep | anti-overfit: single-marker or unrelated module scripts must still flag | same |
| unit/compare.test.ts | "asset map equalizes verified hashes" | keep | assetMap normalization contract | same |
| unit/labels.test.ts | "croatian lookup returns croatian labels" | keep | admin UI language contract (consumer: acceptance-labels test) | bun test unit/labels.test.ts |
| unit/labels.test.ts | "missing language falls back to english" | keep | fallback prevents missing-label schema | same |
| unit/labels.test.ts | "html lang selects the catalog with en fallback" | keep | lang detection wiring | same |
| unit/labels.test.ts | "extractHtmlLang reads the lang attribute" | keep | lang parse incl. case/region | same |
| unit/labels.test.ts | "normalizeLang strips region and defaults to en" | keep | lang normalization | same |
| unit/labels.test.ts | "resolveLabel prefers catalog then humanized fallback" | keep | label precedence order | same |
| unit/labels.test.ts | "humanizeLabel handles hyphens underscores and camel" | keep | readable fallback labels | same |
| unit/normalize.test.ts | all 19 tests (origin/media/json/whitespace/dev-strip/asset-map equalize + must-not-hide pairs; "nothing else is normalized") | keep | every rule is a parity guarantee with a paired anti-overfit check; "nothing else is normalized" pins the narrow-by-design contract | bun test unit/normalize.test.ts |
| unit/redirect-split.test.ts | "split constant uses the file-like regex": .source pin | merge | the contract is routing behavior, not regex text; pin fails on any equivalent-pattern rewrite | surviving proof: same-test isFileLikeSource asserts + "file-like source goes to worker" + "independent table covers every disposition" |
| unit/redirect-split.test.ts | file-like/off-site detection + seed/worker routing tests (11) | keep | export data-loss guarantee: file-like and off-site rows must reach the Worker table, seed rows the seed list; a wrong split writes broken redirects | bun test unit/redirect-split.test.ts |
| unit/redirect-split.test.ts | duplicate/loop/chain throw tests (4) | keep | coded failures prevent broken redirect deployments | same |
| unit/step-record.test.ts | "recordStep appends name, argv, exit code and timing" | keep | conversion receipt's per-step telemetry (data guarantee) | bun test unit/step-record.test.ts |
| unit/step-record.test.ts | "recordStep records a thrown step with exit code and rethrows" | keep | failed-step exit codes 2/1 feed receipt | same |
| unit/step-record.test.ts | "recordStep without --project records nothing" | keep | no stray writes outside a project | same |
| unit/step-record.test.ts | "resetStepRecords drops a previous run's records" | keep | stale records must not leak into next receipt | same |
| unit/step-record.test.ts | "removed paths round-trip and absent file reads empty" | keep | removed-paths persistence (F7/F10) | same |
| unit/step-record.test.ts | "writeRemovedPaths merges persisted removals across reruns" | keep | targeted-rerun removal persistence guarantee | same |
| unit/step-record.test.ts | "writeRemovedPaths drops paths that exist again" | keep | false removal listing would corrupt receipt | same |
| contrast.test.ts | all 8 tests (WCAG anchors, oklch parse, threshold boundary, coded errors, svg fill, negative fixture) | keep | contrast ratio is an accessibility boundary: assertLogoContrast is the gate the e2e depends on; fixture anti-drift asserts pin colors.min=3 and svg fill to colors.json | bun test contrast.test.ts |
| markdown-roundtrip.test.ts | "root emdash devDependency is exact and equals EMDASH_BASELINE.emdash" | keep | drift net: wrapper checks bind the same converter the kit ships | bun test markdown-roundtrip.test.ts |
| markdown-roundtrip.test.ts | "wrappers match emdash/client output" | keep | thin wrappers must not diverge | same |
| markdown-roundtrip.test.ts | round-trip tests (multi-line, table, non-ascii, nested list, empty/blank) | keep | LOSSY_MARKDOWN guards silent content damage in seed data (data guarantee) | same |
| markdown-roundtrip.test.ts | "normalize drops blank lines and trailing spaces" | keep | normalization rule pins | same |
| markdown-roundtrip.test.ts | "ordered-list renumbering fires LOSSY_MARKDOWN" | keep | known-lossy input must fire | same |
| markdown-roundtrip.test.ts | "star bullets firing LOSSY_MARKDOWN" | keep | same, second shape | same |
| fill-local.test.ts | "fill-local fills through a real local server" (all asserts) | keep | end-to-end fill proof: no token leak (ec_pat_ absent from out/entry-ids/page-map), seed.json deleted, wrangler.jsonc hash unchanged (DEPLOYED_CONFIG_CHANGED), evidence copy byte-equal to project map (verify-sitemap consumer), API read-back of media/manifest/blocks | bun test fill-local.test.ts |
| fill-local.test.ts | "fill-local rerun publishes edited seed content to the live page" | keep | data freshness guarantee: rerun must PUT regenerated seed | same |
| fill-local.test.ts | "fill-local fails MANIFEST_COLLECTION_MISSING on a ghost collection" | keep | coded failure on schema/seed drift | same |
| crawl-compare.test.ts | "remote pinned crawl keeps the HTTPS hostname through curl" | keep | hostname preservation under --resolve; extended with read-only argv asserts | bun test crawl-compare.test.ts -t "remote pinned" |
| crawl-compare.test.ts | "crawl-compare is read-only and uses redirect-sources" (3 source-grep asserts) | replace | guarantees real (crawl read-only; redirect manifest driven by redirect-sources) but source-text greps are change-detectors that miss argv-level mutations and flag rewrites | replacements land in same commit: pinned-test argv asserts (-X/--data absent, no /_emdash/ path) + existing manifest 301 asserts ("crawl-compare crawls local") |
| crawl-compare.test.ts | "crawl-compare crawls local and --base-url on a filled project" | keep | e2e parity: report.issues=[], route file forms, manifest status/location pins, build-origin record | same |
| crawl-compare.test.ts | "crawl-compare exits TEXT_NOT_ON_STATIC with priority and still writes files" | keep | priority exit code + artifacts still written on failure | same |
| export.test.ts | "export writes the package and conversion receipt" all asserts except listed | keep | receipt is the conversion's audit record: digest shape, step names/order, timing math, no token leak, gitignore discipline, snapshot diff catches unlisted writes, F7 removal listing | bun test export.test.ts |
| export.test.ts | expect(receipt.written_paths).toEqual(computeWrittenPaths(projectDir)) | merge | computes its expected from the code under test (criterion 10 tautology; receipt.written_paths IS computeWrittenPaths output) | surviving proofs: snapshot-diff missing check + written_paths toContain pins in same test |
| removal-persistence.test.ts | "targeted rerun keeps conversion removals in the receipt" | keep | F10 data guarantee: rerun must persist first-run removals; expected list read from first-run artifact, not code | bun test removal-persistence.test.ts |
| negative/logo-contrast-low/ | colors.json + files/.../logo.svg | keep (fixture) | owned fixture feeds contrast negative test; pinned #f2f2f2 vs oklch white | consumed by contrast.test.ts |
