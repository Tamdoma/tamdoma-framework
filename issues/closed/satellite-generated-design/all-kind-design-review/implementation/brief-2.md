# U2 — records module: P1-only reviews, kind/state variety pairs, package freshness (plan D2)

## 1. Goal

Rewrite the review record shapes in `.claude/skills/_shared/libraries/satellite-review-records.ts` (+ `site-review.schema.json`, `variety-findings.schema.json`) and add `sitePackageHashSync` to `site-design.ts`. Plan decision D2.

## 2. Numbered acceptance criteria

1. `SiteReview` drops `p2`; `parseSiteReviewValue` parses a P1-only review (committed test `all-kind-review.test.ts` case 'a review with no p2 array parses' passes). Old files carrying `p2` still parse (extra keys ignored — do NOT reject unknown top-level keys).
2. `site-review.schema.json` drops the `p2` required key and its block; `findings` enum/anyOf gains `design` with required `url_path`, `heading`, `failure` (all non-empty strings).
3. `ReviewFinding` kinds = `page_content | photo | chrome | design`. `kind:'design'` = `{url_path, heading, failure}`. Delete: `assignment`, `module_defect`, `FindingProfile`, `parseFindingProfile`, `requireProfileP2Entry`, `P2Result`, `P2Comparison`, `parseP2`, the `VARIANT_SLOTS`/`VariantSlot` imports, `comparedPeerHashes`, `peerManifestsFresh`, `peerManifestPath`.
4. `VarietyPair` gains `{state: 'default'|'desktop-chrome'|'phone-menu-open', page_kind?: PageKind}`; `page_kind` required iff `state==='default'`, absent otherwise. `variety-findings.schema.json` expresses this (oneOf: default requires page_kind; other states forbid it). `capture_manifest_hashes` binding unchanged.
5. `varietyCoverageComplete(findings, siteIds, kindsBySite: ReadonlyMap<string, ReadonlySet<string>>)`: for each unordered site pair, expected pair set = shared sitemap `page_kind`s (EXCLUDING `'not_found'`) × `state:'default'` + exactly one `desktop-chrome` + one `phone-menu-open` entry. Exact equality, dupes fail. `findings.sites` must equal `siteIds` set.
6. `DesignReviewRequest.source` literal → `'network-variety'`.
7. `reviewFreshness`/`reviewFreshnessSync`: delete the peer-hash leg entirely (`comparedPeerHashes` read), and add package drift: when `hasSitePackage(siteRoot)` and the site's capture manifest's `site_package_hash` is missing or !== `sitePackageHash`/`sitePackageHashSync(siteRoot)` → `'stale'`. A designed manifest carrying the live hash stays fresh.
8. `site-design.ts` gains `sitePackageHashSync(siteRoot): string` — a `readFileSync` twin of `sitePackageHash` producing byte-identical output (same name:len:bytes update order, same acceptance-null manifest hashing). Add it next to the async version; share `manifestDeclaredPaths` and the hashing shape.
9. The committed test `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` cases in describes 'site-review record: P1-only shape', 'variety findings: kind/state pair shape', and 'package drift staleness' pass.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` (whole file)
- `.claude/skills/_shared/libraries/site-review.schema.json`, `variety-findings.schema.json`
- `.claude/skills/_shared/libraries/site-design.ts` (`sitePackageHash` tail, `hasSitePackage`, `manifestDeclaredPaths`)
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (committed assertions — read it, do not edit)
- `ponytail.md`

Pattern: `homepageDesignHash`'s hashing shape in `homepage-design.ts` is the model `sitePackageHash` already follows.

## 4. Change list and needed interfaces

- Owns: `satellite-review-records.ts`, `site-review.schema.json`, `variety-findings.schema.json`, `site-design.ts`.
- Interfaces produced: `varietyCoverageComplete` new signature (consumers in `verify-rendered-review.ts` land in U5/W2 — a temporary type error there is expected and NOT this unit's job to fix); `sitePackageHashSync`; `parseFinding` accepting `kind:'design'`.
- Consumers you must not break at the TYPE level inside owned scope: `writeVarietyFindings` (serializes `VarietyFindings` — update its output to include `state`/`page_kind` fields), `parseVarietyFindings` (validates new fields), `writeSiteReview`.
- Lands first (W1): nothing. Shared test resource: `all-kind-review.test.ts` (run it; do not edit it — a wrong expectation returns a mismatch to A).
- Downstream code that will remain red until W2: `verify-rendered-review.ts`, `prepare-rendered-review.ts`, `run-fixture-network.ts`, recorder files, `check-homepage-line-bindings.ts`. Do not fix them.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-rendered-review.ts`, `prepare-rendered-review.ts`, `satellite-site-capture.ts`, `build-record.ts`, any doc or fixture.
- Do not bump `REVIEW_RECORD_SCHEMA_VERSION`/`VARIETY_FINDINGS_SCHEMA_VERSION` — the shapes evolve under 1.0.0; old files keep parsing.
- Do not add fields not listed above; do not keep `p2` as an ignored-but-parsed field — delete its parse entirely (the file may carry it, the type does not).
- `sitePackageHashSync` must produce the same digest as `sitePackageHash` for the same tree — no shortcuts (same update order: `manifest.json` with acceptance nulled first, then declared files sorted).
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read `satellite-review-records.ts` fully (1165 lines). Delete the P2/profile machinery first, then reshape `ReviewFinding`, `VarietyPair`, `varietyCoverageComplete`, `reviewFreshness`/`reviewFreshnessSync`.
2. Update both schema JSONs.
3. Add `sitePackageHashSync` in `site-design.ts`.
4. Run the test file; the three named describes must pass. The 'design repair routing' describe will still fail (verify-side merge lands in U5) — that is expected, not yours.
5. `git commit` the unit's files only.

Advisory size: 4 files, under 24 turns.

## 7. Commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`

## 8. Done-when, evidence and report

The three named describes green; pair shape and coverage semantics match the test file; commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
