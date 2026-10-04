# conversion-b report (brief-5)

Commit: 146e0a1d0e6621dbe5e785d1ffa0a85df99b5335 (detached HEAD on 3fc2f0ef0)

Verdict question (locked 1a): if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?

## Verdict table

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| unit/block-mapping.test.ts | all 7 tests (offer prefixing, shared slugs, hero fields, ROLE_UNMAPPED, dedupe, seo support, real kit map) | keep | schema contract: grouped collections get prefixed block types, heroes map to collection fields, unmapped roles fail loudly; wrong output = wrong schema = data loss | bun test unit/block-mapping.test.ts |
| unit/capture.test.ts | capturePage fetches real server + image sha1 | keep | capture feeds every compare aspect; IMAGE_SHA1 computed from literal fake-image-bytes, not code | bun test unit/capture.test.ts |
| unit/capture.test.ts | capturePage records 404 without throwing | keep | /404 parity relies on recording status | same |
| unit/compare.test.ts | all 16 tests | keep | parity aspects (title/meta/headings/sections/links/forms/scripts/images/text directions, TEXT_NOT_ON_STATIC) + anti-overfit pairs for every normalizer + issue shape contract consumed by report | bun test unit/compare.test.ts |
| unit/labels.test.ts | all 7 tests | keep | admin UI label contract (consumer: acceptance-labels suite): catalog hit, en fallback, lang detection, humanize | bun test unit/labels.test.ts |
| unit/normalize.test.ts | all 19 tests | keep | every normalization rule is a parity guarantee with a paired must-not-hide check; nothing-else-is-normalized pins narrow-by-design | bun test unit/normalize.test.ts |
| unit/redirect-split.test.ts | FILE_LIKE_SOURCE_PATTERN.source pin | merge | contract is routing behavior, not regex text; pin fails on any equivalent-pattern rewrite | surviving: same-test isFileLikeSource asserts + file-like-goes-to-worker + independent-table (SB1 red) |
| unit/redirect-split.test.ts | detection/routing/throw tests (12 tests) | keep | export data loss: file-like and off-site rows must reach worker table, seed rows the seed list; dup/loop/chain throws prevent broken redirects | bun test unit/redirect-split.test.ts |
| unit/step-record.test.ts | all 7 tests | keep | conversion receipt telemetry + removed-paths persistence (F7/F10 data guarantees) | bun test unit/step-record.test.ts |
| contrast.test.ts | all 8 tests | keep | accessibility boundary: assertLogoContrast is the gate; fixture anti-drift pins colors.min=3 and svg fill to colors.json | bun test contrast.test.ts |
| markdown-roundtrip.test.ts | all 10 tests | keep | LOSSY_MARKDOWN guards silent content damage in seed data; baseline-pin ties wrapper checks to shipped converter | bun test markdown-roundtrip.test.ts |
| fill-local.test.ts | fills through real local server | keep | e2e fill proof: token leak guard, seed.json deleted, wrangler.jsonc hash unchanged, evidence copy byte-equal to project map (verify-sitemap consumer), API read-back | bun test fill-local.test.ts |
| fill-local.test.ts | rerun publishes edited seed content | keep | data freshness: rerun must PUT regenerated seed | same |
| fill-local.test.ts | MANIFEST_COLLECTION_MISSING on ghost collection | keep | coded failure on schema/seed drift | same |
| crawl-compare.test.ts | remote pinned crawl keeps HTTPS hostname | keep | hostname preservation under --resolve; extended with read-only argv asserts (replacement proof) | bun test -t remote pinned |
| crawl-compare.test.ts | is read-only and uses redirect-sources (source-grep) | replace | guarantees real but source greps are change-detectors missing argv-level mutations | replacements: pinned argv asserts (no -X/--data, no /_emdash/ path) + manifest 301 asserts (SB2-SB4 red) |
| crawl-compare.test.ts | crawls local and --base-url on filled project | keep | e2e parity: report.issues=[], file forms, manifest status/location pins | bun test crawl-compare.test.ts |
| crawl-compare.test.ts | exits TEXT_NOT_ON_STATIC with priority, still writes files | keep | priority exit + artifacts written on failure | same |
| export.test.ts | receipt test minus tautology | keep | receipt audit record: digest shape, step order, timing, token-leak guard, gitignore discipline, snapshot diff, F7 removals | bun test export.test.ts |
| export.test.ts | written_paths toEqual(computeWrittenPaths(projectDir)) | merge | expected derived from code under test; assert cannot fail | surviving: snapshot-diff missing check + toContain pins (SB5 red) |
| removal-persistence.test.ts | targeted rerun keeps removals in receipt | keep | F10 data guarantee; expected list read from first-run artifact, not code | bun test removal-persistence.test.ts |
| negative/logo-contrast-low/ | fixture | keep | feeds contrast negative test | consumed by contrast.test.ts |

## Mapping table (non-keep rows)

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| FILE_LIKE_SOURCE_PATTERN.source pin | isFileLikeSource behavioral asserts + file-like-goes-to-worker + independent-table | already in same test file; proven red on SB1 | yes, commit 146e0a1d0 |
| read-only/redirect-sources source-greps | pinned-curl argv asserts (no -X/--data, no /_emdash/ path) + manifest 301 asserts | landed in same commit before removal; green on real run | yes, commit 146e0a1d0 |
| written_paths toEqual(computeWrittenPaths) tautology | snapshot-diff missing check + written_paths toContain pins | already in same test; proven red on SB5 | yes, commit 146e0a1d0 |

No splits needed: every non-keep row is a single assert inside an otherwise-keep file; no fixture moves.

## Seeded breaks (red, revert, green)

SB1 redirect-split FILE_LIKE_SOURCE_PATTERN {1,10} to {1,2}:
  red: 3 fail incl. "file-like source goes to worker" and "independent table covers every disposition" (surviving proofs catch it)
  reverted via git checkout: 13 pass / 0 fail; pin then removed: 13 pass / 0 fail

SB2 crawl-compare fetchManual method DELETE:
  red: expect(argv).not.toContain("-X") fails; argv shows [ ..., "-X", "DELETE" ]
  reverted: pass

SB3 crawl-compare UNKNOWN_ROUTE to /_emdash/api/unknown-probe:
  red: pathname.startsWith("/_emdash/") expected false received true
  reverted: pass

SB4 crawl-compare redirectSources() returns []:
  red: manifest /old-about status expected 301 received undefined in "crawl-compare crawls local"
  reverted: pass

SB5 export computeWrittenPaths drops page-entry-map.json:
  red: expect(missing).toEqual([]) fails with +["page-entry-map.json"]; the removed tautology assert passed silently before this failure, proving it caught nothing
  reverted: 1 pass / 0 fail; tautology removed: still green

## Post-change runs (all exit 0)

- unit/ seven files: 72 pass / 0 fail
- contrast.test.ts: 8 pass / 0 fail
- markdown-roundtrip.test.ts: 10 pass / 0 fail (worktree needed bun install; emdash@1.0.1 then resolves; base red was missing deps only)
- fill-local.test.ts: 3 pass / 0 fail (61s)
- crawl-compare.test.ts: 3 pass / 0 fail (68s)
- export.test.ts: 1 pass / 0 fail (22s)
- removal-persistence.test.ts: 1 pass / 0 fail (22s)
- AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity: 17 pass / 0 fail
- bun run contracts:verify: contracts: ok (pre-existing warnings in test-audit-backlink-portfolio, untouched)

## Report

Changed files and reasons: three test files only - crawl-compare.test.ts (argv read-only asserts added, source-grep test removed), export.test.ts (tautology assert and import removed), unit/redirect-split.test.ts (regex .source pin removed).
Tests run: bun test on all 13 owned files, all exit 0; seeded breaks SB1-SB5 each red then green on revert.
Known limitations: the read-only argv asserts cover requests made through the crawl's fetch/curl path; a mutation issued through a channel outside makePinnedFetch/fetchManual would escape argv inspection, same blind spot the source-grep had, now proven at request level.
Unverified criteria: none.
