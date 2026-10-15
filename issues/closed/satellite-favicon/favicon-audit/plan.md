# Plan: favicon-audit (slot A synthesis, debate off)

The favicon audit runs inside the existing audit engine: a per-site record/dist
agreement check in `runPerSite` and a held-set network check in
`runNetworkComparisonStrict`, before the `INSUFFICIENT_SITES` skip. Mark
identity, drawing and the record schema come from favicon-render's exports; this
leaf adds no second copy and no generation logic.

## Decisions

- **D1 Payload schema 3.2.0.** `Payload._schema_version` gains `'3.2.0'`;
  `buildPayload` emits it, adds `favicon_assignment_hash` to
  `source_artifact_hashes` (hashFile already returns the empty-string hash for a
  missing record — `audit-io.ts:57`), and `payloadSchemaVersions` becomes
  `{'3.0.0','3.1.0','3.2.0'}`. `runPerSiteStrict` calls `verifyFavicon` after
  `buildPayload` and writes the result as `payload.favicon` — so `buildPayload`
  itself never draws, matching `verifyPayloadFreshness`'s rebuild. The JSON
  schema `data/per-site-comparison-payload.schema.json` gains enum `"3.2.0"`,
  property `favicon_assignment_hash` under `source_artifact_hashes`, and
  property `favicon` (`{mark_id, linked_href, linked_sha256}` or `null`); both
  stay non-required because the enum still accepts 3.0.0/3.1.0 documents
  (required-if-3.2.0 cannot be expressed without splitting the schema).
- **D2 Held set.** `runNetworkComparisonStrict` derives held sites as every
  `config.sites` entry whose ledger row is not `archived`, plus configured sites
  with no ledger row (`satellite-ledger.ts:55` `current_state`). Held site root
  = `join(resolveRepoPathField(network_root), site_id)`. A held site with no
  `payload_paths` entry whose `inferSiteRootFromPayloadPath` equals that root,
  or whose file is absent, halts `FAVICON_PAYLOAD_MISSING <site>`; a held site
  without `07-build/favicon-assignment.json` halts `FAVICON_RECORD_MISSING
  <site>`. Both run per held site in config order, before any payload is read.
  Payload paths resolving to no held root (archived or foreign) are dropped.
- **D3 Comparison order** in `runNetworkComparisonStrict` (`audit-core.ts:601`):
  `preflight` → `auditContract(handoff)` (0.3.0 ledger → `AUDIT_CONTRACT_REFUSED`
  before any site artifact is read) → `MISSING_INPUTS network_root` when absent
  → held-set payload/record scan (D2) → `MISSING_INPUTS payload_paths` when the
  held payload set is empty (moved here from preflight `:350`) → existing reads,
  schema check, `verifyPayloadFreshness`, `networkQAChecks`,
  `assertUniquePhotoHashes`, `checkChromeRepeat` → favicon checks → `minSites`
  skip and pairwise.
- **D4 Favicon network checks.** Scan every held payload first: `favicon` null
  or `_schema_version !== '3.2.0'` → `FAVICON_RECORD_MISSING <site>`. Then
  `FAVICON_MARK_SHARED <a>:<b>:<mark_id>` on equal `mark_id`, then
  `FAVICON_HASH_SHARED <a>:<b>:<sha>` on equal `linked_sha256`, both before the
  `minSites` skip so two-site and below-minSites networks halt.
- **D5 `verifyFavicon(siteRoot, siteId)`** in audit-core (siteId parameter
  extends the design's `verifyFavicon(siteRoot)` so messages name the site even
  when the fixture root basename differs): absent record → `null`. Otherwise:
  schema-validate against
  `.claude/shared/favicon-marks/favicon-assignment.schema.json`; check
  `mark_id === markId(shape, accent, letter)`; redraw
  `drawFaviconPng({shape, accent, letter, recipe})` (a draw error is
  `FAVICON_RENDER_FAILED`); compare sha256 of the drawn PNG to `png_sha256`;
  require exactly one `rel="icon"` link per dist HTML page with `href ===
  record.png_href`; require the linked file at `dist<png_href>` to exist with
  bytes equal to the redraw. `linked_sha256 = sha256(png)`. Every failure halts
  `FAVICON_RECORD_MISMATCH` naming site, page where relevant, and recorded vs
  observed values. `site_id`, `svg_sha256`, `png_size`, `png_href` are enforced
  by the schema validation, not re-listed. The letter is read from the record
  only (design: persona letter is not re-derived).
- **D6 render-sites call site.** `render-sites.ts:680` builds `payloadPaths`
  from every non-archived config site (`ledger.sites` states already loaded)
  without the `existsSync` filter, so a missing one reaches
  `FAVICON_PAYLOAD_MISSING`. `network_root` is already passed.
- **D7 Unit fixtures.** `run-fixtures.ts`: `siteFixtureHtml` emits the real
  `<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">`;
  `makeSite` stays sync; a new async `faviconize(siteRoot, siteId, opts)` draws
  `drawFaviconPng` for `markId(SHAPES[n % 6], 'ring', 'F')`-style distinct marks
  and writes record + dist png. `networkHandoff` gains `network_root: tempRoot`.
  `writeLedger`/`writeBaseConfig` gain an `archived` list for ledger rows.
  `writeReviewNetwork`/`reviewPageHtml`/`writePairSite` (rendered-pairs-test.ts)
  gain the link, record and PNG; direct `buildPayload` callers attach
  `payload.favicon` from `verifyFavicon`.
- **D8 Unrendered-peer seams in `render-fixture-run.ts`.** Under `--sites` /
  `--photo` restricted runs, configured non-target sites never gain 07-build
  artifacts; under the new held-set rule their first comparison halts
  `FAVICON_RECORD_MISSING`. The runner marks those unrendered config sites
  `archived` in the fixture ledger before the first render — the real world is
  unaffected since a real configured site always carries a ledger row and prior
  artifacts; archivals are excluded from comparisons by design. Fake held sites
  from `fabricateHeldSites` must be live to hold marks, so they gain a full
  minimal artifact set (skeleton + chrome + record + real PNG + `08-audit`
  payload via `buildPayload` with the `favicon` field); fabrication does not
  know which fakes get archived, so every fake gets the same full set. The
  two-version-upgrade lane's `pin-old` stage fails `NETWORK_BUILD_FAILED`
  (`FAVICON_RECORD_MISSING`) by design under the new audit — the lane treats
  it as the expected pinned-render outcome and assertions record it.
  `contact-page-e2e`'s unrendered site-5 keeps its deployed cycle row and is
  marked `archived` in the ledger so its draws stay reserved without entering
  the held set.
- **D9 Reshaped existing cases.** `INSUFFICIENT_SITES` case keeps single-site
  coverage with site-2 archived (or a one-site config). The
  empty-payload_paths `MISSING_INPUTS` case keeps its expectation with all
  config sites archived, and gains a `missing network_root` case.
  `downgraded 3.0.0 payloads` is rewritten to assert `FAVICON_RECORD_MISSING`
  on a held 3.0.0 payload (criterion 4's older-schema clause) — the old
  tolerated-schema goal no longer exists for held sites. `fav-oldpin` expects
  `first.ok === false` with `NETWORK_BUILD_FAILED` wrapping
  `FAVICON_RECORD_MISSING`, and keeps one ledger row archived to preserve the
  released-mark story.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`:212`
  Payload, `:288` versions, `:398` runPerSiteStrict, `:537` buildPayload, `:601`
  runNetworkComparisonStrict, `:959` assertUniquePhotoHashes, `:1459`
  inferSiteRootFromPayloadPath, `:1463` verifyPayloadFreshness)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` (`hashFile`
  `:57`, `readConfig`, `writeJson`)
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json`
- `.claude/shared/favicon-marks/draw.ts` (`markId`, `drawFaviconPng`,
  `FaviconDrawInput`, `SHAPES`, `ACCENTS` re-exports)
- `.claude/shared/favicon-marks/favicon-assignment.schema.json`
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`
  (`FaviconRecord` `:61`, `faviconRecordPath` `:95`, `verifyFaviconRecord`
  `:262` — naming/message shape precedent)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`:674-700`
  payloadPaths + comparison handoff, `RenderNetworkHalt` `:79`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
  (`SiteLedger.current_state` `:55`)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
  (`siteArtifactRoot` `:24`)
- `.claude/hooks/infrastructure/paths.ts` (`resolveRepoPathField` re-export)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
  (`makeSite` `:531`, `siteFixtureHtml` `:432`, `writeLedger` `:328`,
  `writeBaseConfig` `:354`, `networkHandoff` `:1044`, `writeReviewNetwork`
  `:1719`, `stageReviewNetwork` `:1905`, payload cases `:2093-2200`,
  `:2460-2580`, `:3430-3550`)
- `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`
  (payload snapshots, if it loads fixture payloads)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`
  (`fabricateHeldSites` `:259`, `archiveHeldSite` `:312`, photo lane `:725`,
  `--sites` flow `:980`, direct comparison rerun `:923-950`)
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`,
  `run-render-sites.test.ts`, `chrome-copy-e2e-run.ts` `:629`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`
  (`writePairSite` `:124`, buildPayload loop `:375-390`)
- `.claude/skills/test-audit-satellite-network/scripts/run-network-comparison.ts`,
  `kit/quickref.md` halt table, `SKILL.md` inputs table,
  `subroutines/phases/network-comparison.md`

## Needed interfaces

- `verifyFavicon(siteRoot: string, siteId: string): Promise<{mark_id, linked_href, linked_sha256} | null>` — exported from audit-core for fixture use.
- `Payload.favicon?: {mark_id: string; linked_href: string; linked_sha256: string} | null`; `Payload.source_artifact_hashes.favicon_assignment_hash?: string`; `_schema_version` gains `'3.2.0'`.
- `AuditHandoff.inputs.network_root`: required in network-comparison mode (type stays optional; runtime halt `MISSING_INPUTS network_root`).
- New halt codes (no registry enumerates them; docs updated): `FAVICON_RECORD_MISSING`, `FAVICON_PAYLOAD_MISSING`, `FAVICON_RECORD_MISMATCH`, `FAVICON_MARK_SHARED`, `FAVICON_HASH_SHARED`, `FAVICON_RENDER_FAILED`.

## Units and waves

Wave 1 (all units depend on it):
- **U1 audit core.** `scripts/audit-core.ts` (D1-D5), `data/per-site-comparison-payload.schema.json`,
  `scripts/render-sites.ts` payload set (D6), docs lines in `run-network-comparison.ts`,
  `kit/quickref.md`, `SKILL.md`, `subroutines/phases/network-comparison.md`.

Wave 2 (need U1's exports/behavior; disjoint paths, no shared fixture):
- **U2 unit fixtures.** `test/run-fixtures.ts` only: faviconize helper, ledger
  archive support, network_root in `networkHandoff`, faviconize call sites,
  reshaped cases (D9), all new criterion cases (below).
- **U3 render e2e infra.** `dev-render-satellite/test/render-fixture-run.ts`
  (archive unrendered peers; full live-held fakes), `run-render-sites.test.ts`
  (payload favicon assertions in "renders all sites"), `favicon-e2e.test.ts`
  (`fav-oldpin` expectation), `chrome-copy-e2e-run.ts` only if its sites lack
  records (verify, likely untouched).
- **U4 spine phases.** `fixture-network/phases/rendered-pairs-test.ts`
  (record/PNG/link per pair site + `payload.favicon`). `run-fixture-network.ts`
  already passes `network_root` and every site payload path — verify, likely
  untouched.

## Criterion → test/proof map

Proof commands exist today; planned tests are new cases in the named files
(red before product code).

| # | Proof | Command | Catches | Size | Rerun trigger |
|---|-------|---------|---------|------|---------------|
| 1 | e2e render + comparison + payload favicon fields; spine network-comparison | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (+ `favicon-e2e.test.ts`); `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | payload missing `favicon` triple; spine halt on record drift | minutes | audit-core.ts, render-sites.ts, spine fixture, rendered-pairs |
| 2 | new cases: shared `mark_id` names both sites/mark, colors differ; same at `min_sites:3` | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | mark uniqueness skipped or after skip | seconds | audit-core.ts, run-fixtures.ts |
| 3 | new cases: forged equal `linked_sha256` halts `FAVICON_HASH_SHARED` naming both + hash; below-minSites variant | same | byte backstop missing | seconds | same |
| 4 | new cases: no record → `FAVICON_RECORD_MISSING`; 3.0.0 held payload → same; no path/missing file/no held payloads → `FAVICON_PAYLOAD_MISSING` before any read | same | held-set scan missing/late | seconds | same |
| 5 | new `runPerSite` cases: 0/2 icon links, wrong href, missing linked file, PNG vs recipe drift, forged `mark_id`, non-home page only → `FAVICON_RECORD_MISMATCH` naming site/page/values | same | verifyFavicon branch missing | seconds | same |
| 6 | new case: mutate only `favicon-assignment.json` after audit → `STALE_PAYLOAD_DETECTED` naming the hash | same | `favicon_assignment_hash` not in source hashes | seconds | same |
| 7 | new cases: archived site excluded (unlisted, then listed-but-deleted path dropped); `halted` state stays held → `FAVICON_PAYLOAD_MISSING`; unledgered config site held | same | archived not dropped | seconds | same |
| 8 | covered by c2-c4 at two-site and `min_sites:3` sizes; new cases: relative and absolute `network_root` pass, missing `network_root` → `MISSING_INPUTS`; `fav-oldpin` halts the network build | same | order or resolution wrong | seconds | same |
| 9 | new case: `writeLedger('0.3.0')` + `runNetworkComparison` → `AUDIT_CONTRACT_REFUSED` even with no favicon artifacts | same | auditContract skipped in comparison mode | seconds | same |

Observed reds (pre-product run of `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` and `bun test` of the render dir):

- c1: `renders all sites` failed "Expected: \"3.2.0\" Received: \"3.1.0\""; `renderer contract payload` failed its 3.2.0/`favicon` assertion; `fav-oldpin` failed "Expected: false Received: true"; spine `rendered-pairs` failed "PAIR_PAYLOAD: site-5 payload missing tag shingles" (expected 3.2.0).
- c2-c7: each new case failed `runNetworkComparison did not halt` (mark/hash shared, record missing, payload missing, record mismatch, assignment-only edit, archived-exclusion) or the null-favicon assertion.
- c8: `network_root required and resolved` failed (no `MISSING_INPUTS` halt, and relative/absolute `network_root` was ignored).
- c9: `AUDIT_CONTRACT_REFUSED` case failed `runNetworkComparison did not halt` — 0.3.0 ledgers passed in comparison mode.

Existing-checks coverage: leaf `checks` (`test_changed`, `selftest`, `cheap`)
all run the audit/render suites via `test:audit-satellite-network` /
`test:render-satellite` / `test:satellite-network` (marked `always` in
`test-changed-ownership.json`). No merge_checks additions.

## Docs affected (one line each)

- `subroutines/phases/network-comparison.md`: five new `FAVICON_*` halt rows.
- `subroutines/phases/per-site.md`: `FAVICON_RECORD_MISMATCH` halt row.
- `scripts/run-network-comparison.ts` header comment: new halt codes.
- No changes needed: `SKILL.md` checklist (no halt enumeration), `runbook.md`,
  rendered-review subroutines, network-comparison schema JSON (`halt_code` is
  a free string).

## Notes for review

- Brief/design conflict: none found; the design is followed as written except
  `verifyFavicon` takes `siteId` for message naming (D5).
- Open limitation preserved: a record consistently forged in letter, mark id,
  recipe and PNG is outside the check (design); cross-pair precedence of
  PAYLOAD vs RECORD missing is config order, not specified by the brief.
