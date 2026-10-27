# Plan: all-kind-design-review

Slot A synthesis. Sources: `brief.md`, `design.md` (leaf architecture + B-spread/B-scope/B-package from `site-design-producer`), live surfaces below. Both blockers are satisfied on disk: `site-design.ts`/`check-site-design.ts` packages exist, `site-packages/` fixtures are committed, and the chain spine renders packages. The leaf moves the network look-alike gate off pooled-slot P2 into the variety unit across every shared page kind and chrome state, routes verdicts to the design producer's repair lane, and deletes profile/slot review.

**Owned-surface reality check:** the owned list names three files that do not exist (`workspaces/seo/satellite-network/test/satellite-chain.ts`, `skills/test-audit-satellite-network/test/recorded-satellite-review-run.ts`, `skills/test-audit-satellite-network/scripts/report.ts`) and two under wrong paths (context-build tests = `workflow/scripts/check-unit-outcome-proof.test.ts`, `check-satellite-live-replay*` live under `workflow/scripts/` + `hooks/tests/`). No `run-skill-doc.ts`; the unit-outcome harness is `workflow/scripts/run-unit-outcome-proof.ts` + `lib/rendered-review-case.ts`. Work binds the real paths; the absence of the named files is treated as already-satisfied deletion.

## Decisions

- D1 `satellite-site-capture.ts`: manifest gains optional `site_package_hash` (sha256 of `sitePackageHash(siteRoot)`, designed sites only) written beside `build_record_hash`/`dist_tree_hash`; the inline write schema adds the key. `CAPTURE_SCHEMA_VERSION` stays `1.0.0` (optional key parses on old manifests; drift check treats it as missing). `stubDesignProfile` and its `loadProfilePool`-driven profile fields are deleted — stubbed measured JSON drops `design_profile` (page-measure.mjs live captures keep emitting it; it is unowned and ignored). `expectedAssignmentProfile` stays: pooled-only, file-existence gated, spec display. `loadProfilePool` import stays for it; `packageDesignFamilies`, `homepageDesignFamilies`, `fontStack` imports die.
- D2 `satellite-review-records.ts` + `site-review.schema.json` + `variety-findings.schema.json` (all owned):
  - `SiteReview` drops `p2`; schema drops the `p2` required key and block. P1 `state` stays optional. Old files keep parsing (extra keys ignored).
  - `ReviewFinding.kind` becomes `'page_content' | 'photo' | 'chrome' | 'design'`; `assignment`, `module_defect`, `FindingProfile`, `parseFindingProfile`, `requireProfileP2Entry`, `P2Result`/`P2Comparison`, `parseP2`, `VARIANT_SLOTS` import, `comparedPeerHashes`, `peerManifestsFresh`, `peerManifestPath` all delete. `kind:'design'` shape `{url_path, heading, failure}` — criterion 6's template-part heading defect.
  - `VarietyPair` gains `{state: 'default'|'desktop-chrome'|'phone-menu-open', page_kind?: PageKind}`; `page_kind` required iff `state:'default'`, absent otherwise (oneOf in schema). `capture_manifest_hashes` binding unchanged.
  - `varietyCoverageComplete(findings, siteIds, kindsBySite: ReadonlyMap<string, ReadonlySet<string>>)`: for each unordered pair, expected = shared sitemap `page_kind`s (excluding `not_found`) at `state:'default'` + one `desktop-chrome` + one `phone-menu-open` entry; exact set equality, no dupes.
  - `DesignReviewRequest.source` → `'network-variety'` (design-prep reads only `reasons`; the literal is our contract to rename).
  - `reviewFreshness`/`reviewFreshnessSync` drop the peer-hash leg (peers carry no `compared_with` anymore) and add package drift: designed site whose manifest `site_package_hash` is missing or != `sitePackageHash` → `stale`. `site-design.ts` gains `sitePackageHashSync` (readFileSync twin; not in owned list — required by the sync freshness path).
  - Envelope keeps `p2_coverage` (resolve-gate consumes it; verify synthesizes it, D5). `PairCoverage`, `REVIEW_REGIONS`, `writeVarietyFindings`, `BLOCKED_VARIETY_ROWS_SCHEMA` stay.
- D3 `build-record.ts`: `variant_assignment`, `chrome`, `chrome_plan` input hashes emit `EMPTY_SHA256` when `hasSitePackage(siteRoot)` (criterion 5's record half; parser already grants those keys).
- D4 `prepare-rendered-review.ts`:
  - `ReviewUnit` drops `pinned_modules`; `resolveRendererVersion`/`loadVariantModuleTable`/`VariantModuleTable` imports die (criterion 5: nothing review reads modules/profiles even for pooled sites).
  - `VARIETY_UNIT_ID` = `'network-variety'` (`unit_id` + `unit_type`); emit rule changes from `anyDesigned` to `allSites.length >= 2` — peers are always comparison inputs, so pair coverage exists on pooled networks too. Variety spec entries gain `page_kinds: string[]` (sitemap kinds minus `not_found`) so the worker enumerates required pairs from the spec alone; spec schema gains the required key.
  - `requirementsFingerprint` designed/undesigned split collapses: every site entry carries `{build_record_hash, dist_tree_hash, sitemap_hash, capture_manifest_hash, site_package_hash|null}`; `CAPTURE_CONTRACT_VERSION` → `'6'`; `revision` and `homepage_variety` keys die (the package hash covers them).
  - `peerCaptureCurrent` gains the package-drift check (manifest `site_package_hash` vs live), shared with verify via a `manifestPackageHash`-reading helper in records (D5).
  - `objectiveText` loses "P2 distinctness per shared page kind"; the variety unit's objective line names kind/state pair judging.
- D5 `verify-rendered-review.ts` (the core rewrite):
  - Delete: `measuredProfileFailures`/`expectedDesignProfile`/`requireProfileMeasured`/`profileFinding`/`requireProfileP2Entry`/`readJudgedRepairRounds`/`writeJudgedRepairRounds`/`judgedRepairsPath`/`JUDGED_REPAIRS_SCHEMA`/`renderedRepairProfile`/`captureCurrent`/cycle-key block/`resolveRendererVersion`/`loadVariantModuleTable`/`hasSitePackage`-for-pinned/`VARIANT_SLOTS`/`VariantModuleTable`/`VariantSlot`/`FindingProfile` imports; halt names `REVIEW_PROFILE_BOUND`, `RENDERED_PROFILE_DEFECT`, `REVIEW_MODULE_NOT_PINNED`, `RENDERED_MODULE_DEFECT`, `ASSIGNMENT_CONFLICT`; the `08-review/judged-repairs.json` artifact; `pinned` map; `mergeRepairSlots`.
  - `mergeReviewFindings` (signature stays `(networkId, siteIds, reviews)`; `pinned` arg drops): per failed site — `page_content`→`PAGE_CONTENT_REPAIR_REQUIRED`, `photo`→`PHOTO_REPAIR_REQUIRED`, `chrome`→undispatchable repair entry `unit_id '<site>/chrome'` (unchanged), `design`→feed the design-request merge (below), else `REVIEW_FINDINGS_MISSING`.
  - Variety gate: required when `siteIds.length >= 2` (matches the unconditional unit emit). Existing `VARIETY_FINDINGS_MISSING`/`INVALID`/`COVERAGE_MISSING`/`FINDINGS_STALE` halts; coverage now calls the D2 signature with sitemap kinds. Staleness = `capture_manifest_hashes` vs live manifest bytes **plus** per-site `site_package_hash` vs live (criterion 4: a declared-package edit with no rebuild invalidates captures and every pair).
  - `mergeVarietyFindings` gains a `designFindings: ReadonlyMap<siteId, reasons>` input; `holdsAllowance` → `sites.has(siteId) && repairs_used < DESIGN_REPAIR_ALLOWANCE` — a pooled site can never hold an allowance, so any look-alike pair or `design` finding naming it produces a blocked row and never a request (criterion 3's "never a profile or slot change" made structural).
  - `p2_coverage` is synthesized from judged variety pairs: per unordered site pair per shared kind, `region:'main'` from `state:'default'` coverage and `region:'chrome'` from `state:'desktop-chrome'` coverage, `covered_by = pair.sites[0]`. Keeps `resolve-gate.ts`'s D15 approval lattice reading the real thing without re-adding P2 to site reviews.
  - `sameDesignNamed` also covers sites carrying `design` findings → acceptance withheld; request schema `source:'network-variety'`.
- D6 Deletions: `dev-render-satellite/scripts/apply-review-repair.ts`, `dev-render-satellite/test/profile-repair.test.ts`, `test-audit-satellite-network/test/design-review-profile.test.ts`, `test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md`. Nothing else imports them post-D5.
- D7 Subroutine/SKILL docs:
  - `phases/rendered-satellite-review.md`: P1-only model — every captured `(url_path, width, state)` judged; findings grammar `{page_content, photo, chrome, design}`; peers/`compared_with`/slots deleted; new `design` finding ground = a rendered heading printing a template part or element name (criterion 6 text).
  - `phases/rendered-satellite-variety.md`: full rewrite — for each unordered site pair, judge every shared kind's `state:'default'` captures at 360 and 1440 plus the `desktop-chrome` (1024/1440 header captures) and `phone-menu-open` (390 home) comparisons; emit the D2 pair shape with the four reason aspects; `capture_manifest_hashes` required.
  - `phases/rendered-review-verify.md`: rewritten for D5 halts/routes/acceptance/synthesized `p2_coverage`.
  - `phases/rendered-review-prep.md`: process text updated (variety unit unconditional, `network-variety` id, spec `page_kinds`, contract 6).
  - `test-rendered-satellite-batch/SKILL.md`: routes map `site` + `network-variety`; `batch.repairs` and the `repairs:` frontmatter block delete; `repair` unit reading text drops.
  - `test-audit-design-impeccable/SKILL.md`: `repairs/rendered-satellite-repair` frontmatter row and route-table row delete; satellite-review/variety table lines updated (P1-only, pair coverage, `network-variety` unit type).
  - `test-audit-satellite-network/SKILL.md`: review-prep/verify route descriptions updated (variety coverage replaces "P2 coverage" prose; envelope field stays named `p2_coverage`).
- D8 `homepage-lookalike.ts` + `record-homepage-chain.ts`: the planted-pair mechanism moves to packages. `instantiatePlantedLookalike` byte-copies `05-design-system/site-design/` → dest and rewrites the manifest `{direction, revision: caller, repairs_used: 0, acceptance: null}`; precondition guard: dest sitemap `page_kind`s ⊆ src `templates` keys (the chain sites' kind sets differ, so a naive rerun fails honestly rather than writing a package `check-site-design` would refuse). `displayLineOverruns` export stays (unowned `check-homepage-line-bindings.ts` imports it). `ensurePlantedPhotoSlots` deletes (no photo bindings in package templates; recorder call site goes with it). Recorder: `plantSite2` moves to package paths; `writeRecordingSet` emits only `s1-display-copy` + `spend.json` (s2/s3/r4/s5 writers delete — fixtures replaced them); `assertAcceptance` reads `site-design/`; `assertDesignRequest` expects `source:'network-variety'`; `snapshotRound1`/`Round1Snapshot`/`writeDispatchDirs` callers pruned to what remains. Its test file drops the deleted-export describes.
- D9 Chain fixture (the criterion-2/7 proof): new `homepage-chain/review/` committed tree replaces `recordings/s5-review-*`:
  - `review/negative/variety-findings.json` — 6 entries for the one pair (site-1/site-2 shared kinds: home, about, contact, thank_you × `default`, plus `desktop-chrome`, `phone-menu-open`); `{site-2,site-1,home,default,same_design:true}` is the planted verdict, all else `false`; `capture_manifest_hashes` zeroed (the leg rebinds).
  - `review/accept/variety-findings.json` — same 6, all `same_design:false`.
  - Per leg per site: `site-review.json` minimal valid P1-only (`result:'pass'`, one entry per `menu-open` + `header` tuple, `evidence:[]`; `replayChainReviewLeg` backfills the rest).
  - `run-fixture-network.ts`: `CHAIN_REVIEW_FIXTURES = homepage-chain/review`; `chainStage` gains a review-scoped resolver (or `replayChainReviewLeg` takes the `review/` path); step `chain-network-variety-review` becomes `run:{mode:'fixture', paths:[review/negative, review/accept, site-packages/site-2-repair]}`; `replayChainReviewLeg` drops the `review.p2` rebind loop and `chainRecordingsAbsent` stops gating the variety stage (s1 gating stays). `execRenderedReview` drops `p2`/`REGIONS` writes (P1-only reviews; its direct envelope keeps the synthesized-style `p2_coverage` it already computes). `execChainVarietyReview` asserts `source:'network-variety'`.
  - `chain-negative.ts`: fixture path, drop-all-`same_design` transform, same no-request assertion; `dropPlantedPairs` updated for the pair shape.
  - `homepage-chain-spine.test.ts`: `chain-network-variety-review` `mode:'fixture'`; asserts `review/` dirs exist and `recordings/s5-*` are deleted; `phases-run-fixture-network.test.ts` order unchanged.
  - `fixture-network/README.md`: `recordings/` bullet loses `s5-*`; step table `chain-network-variety-review` → fixture; homepage-chain section gains the `review/` bullet. (Doc-adjacent; U9 owns it.)
  - `check-satellite-live-replay.test.ts`: drop `p2`/`p2_coverage` fixture keys to match the new record shape.
- D10 Unit-outcome harness: `lib/rendered-review-case.ts` drops `ExpectedP2Fail`/`expected.p2_fail`; `assertCaseResult` asserts `result` only; `seedRenderedReviewCase` keeps case layout (peers still seed as capture inputs). `run-unit-outcome-proof.ts`/`check-unit-outcome-proof.test.ts`/`unit-outcome-spine.test.ts` lose p2 text/asserts; committed case `site-review.json` files get `p2`/`findings` stripped to P1-only so stored-output parse stays clean. `batch.test.ts` (the `context-build` repair-context cases) drops the rendered-review repair rows.
- D11 `satellite-review-spine.test.ts`: keeps the 4-stage harness (real prep emit, stub capture, replayed reviews, real verify) retargeted at the new contract — asserts emitted units include `network-variety`, feeds the new findings shape, and asserts envelope `p2_coverage` + operator `design` entries; the REVIEW_PROFILE_BOUND/RENDERED_PROFILE_DEFECT/applyReviewRepair proofs delete with the feature. `rendered-pairs-test.ts` extends past payload comparison into `verifyRenderedReview`: P1-only reviews + findings marking site-5/site-6 same-design → `homepage-design-blocked.json` rows for the pooled pair and no dispatchable repair units (the pooled-routing proof).

## Read-first

- `brief.md`, `design.md`, `readiness.yaml`, `state.yaml` (leaf folder)
- `.claude/skills/_shared/libraries/{satellite-site-capture,satellite-review-records,build-record,site-review.schema,variety-findings.schema,site-design,homepage-design}.ts/.json`
- `.claude/skills/test-audit-satellite-network/scripts/{prepare-rendered-review,verify-rendered-review}.ts` + `SKILL.md` + `subroutines/phases/rendered-review-{prep,verify}.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/{phases/rendered-satellite-review,phases/rendered-satellite-variety,repairs/rendered-satellite-repair}.md` + `SKILL.md`
- `.claude/skills/test-rendered-satellite-batch/SKILL.md`
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts`, `test/profile-repair.test.ts`
- `.claude/skills/test-audit-satellite-network/test/{verify-rendered-review.test,run-fixtures,design-review-profile.test}.ts`
- `.claude/workflow/scripts/{record-homepage-chain,run-unit-outcome-proof,check-unit-outcome-proof.test}.ts` + `lib/{homepage-lookalike,rendered-review-case}.ts` + `test/{lib-homepage-lookalike,record-homepage-chain}.test.ts`
- `.claude/hooks/tests/{satellite-review-spine,unit-outcome-spine,check-satellite-live-replay,context-loading-coverage}.ts/.md` + `hooks/tests/fixtures/unit-outcome/rendered-review/`
- `.claude/workspaces/seo/satellite-network/test/{run-fixture-network,homepage-chain-spine.test,phases-run-fixture-network.test}.ts` + `fixture-network/{phases/{chain-negative,rendered-pairs-test}.ts,homepage-chain/,README.md}`
- Unowned consumers constraining shape: `admin-satellite-approve/scripts/resolve-gate.ts` (envelope `p2_coverage`), `design-satellite-homepage/scripts/design-prep.ts` (request `reasons`, blocked-rows file), `workflow/scripts/check-homepage-line-bindings.ts` (`displayLineOverruns`), `_shared/scripts/gate-repairs.ts` (`REPAIR_OWNERS.design`).
- `learnings/LESSONS.md` — applied: leaf artifacts to the leaf folder; `bun test` with `./` prefix; `bun install` before checks (done in worktree).

## Waves

W1:
- U1 `satellite-site-capture.ts` + its test: manifest `site_package_hash`, `stubDesignProfile` deletion. Owns those two files.
- U2 `satellite-review-records.ts` + both schemas + `site-design.ts` (`sitePackageHashSync`): D2 record shapes, freshness leg, coverage signature, `source` rename. Owns those files.
- U3 `build-record.ts` (pooled-gated hashes) + deletions (`apply-review-repair.ts`, `profile-repair.test.ts`, `design-review-profile.test.ts`, `rendered-satellite-repair.md`). Owns those paths.

W2 (depends on W1 contract shapes for imports/types):
- U4 `prepare-rendered-review.ts`: D4 fingerprint/units/spec/objective + `peerCaptureCurrent` package check. Owns it.
- U5 `verify-rendered-review.ts`: D5 full rewrite. Owns it.
- U6 subroutine + SKILL docs (D7): the four `.md` subroutines, three `SKILL.md`s, `context-loading-coverage.md`. Owns them.
- U7 `homepage-lookalike.ts` + `record-homepage-chain.ts` + `test/lib-homepage-lookalike.test.ts` + `test/record-homepage-chain.test.ts`. Owns them.

W3 (depends on W1/W2 types the fixtures and executors must satisfy):
- U8 `rendered-review-case.ts` + `run-unit-outcome-proof.ts` + `check-unit-outcome-proof.test.ts` + `unit-outcome-spine.test.ts` + `hooks/tests/fixtures/unit-outcome/rendered-review/` (P1-only strip). Owns them. (No `batch.test.ts` exists — the owned list's context-build test names resolve to `check-unit-outcome-proof.test.ts`, owned here.)
- U9 `run-fixture-network.ts` + `fixture-network/homepage-chain/review/` (new) + `recordings/s5-*` delete + `chain-negative.ts` + `rendered-pairs-test.ts` + `fixture-network/README.md`. Owns them.
- U10 `verify-rendered-review.test.ts` + `run-fixtures.ts` + `check-satellite-live-replay.test.ts` + `homepage-chain-spine.test.ts` + `phases-run-fixture-network.test.ts` + `run-fixture-network.test.ts`. Owns them. (`satellite-site-capture.test.ts` belongs to U1 — it lands with the capture edit in W1.)

W4:
- U11 `satellite-review-spine.test.ts` rewrite + any fallout fixes surfaced by wave-end verification. Owns the spine test; edits to other units' files only as reviewed fixes.

Wave note: W2's U5 verify rewrite and U6's docs agree on the new halts/shape — joint verification at wave end. U9 writes fixture JSON files against W1's schema and U5's gate behavior; joint verification at W3 end (its tests run real `verifyRenderedReview`).

Serial-solo check: W2 listed 4 units — over the ≤3 cap. Rebalanced: **W1={U1,U2,U3}, W2={U4,U5,U6}, W3={U7,U8,U9}, W4={U10,U11}**. U10 asserts on W2/W3 behavior so its placement in W4 is correct anyway. All waves hold >1 unit → waves apply, not serial-solo.

Docs checklist: `fixture-network/README.md` (U9), `context-loading-coverage.md` (U6), `test-audit-design-impeccable/SKILL.md` + `test-audit-satellite-network/SKILL.md` + `test-rendered-satellite-batch/SKILL.md` (U6). Check `.claude/skills/AREA.md` for stale repair/p2 mentions during U6.

## Criteria → verification

| # | Criterion | Proof test/command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Every page kind + desktop chrome + phone menu-open captured; findings name kind/state; pass needs every shared kind/state pair judged | `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (coverage + pair-shape cases) + `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` (lattice over real chain sitemaps) | seconds | capture lib, records schema, prepare, verify, review/ fixtures |
| 2 | Hand-written verdict routes planted pair look-alike; differing pair passes; live-run gap recorded | `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` (planted verdict + accept leg) + `bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`chain-network-variety-review` requests, repairs, accepts) + `bun ./.claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts` (cleared verdicts → no request) | minutes (real chain render) | chain fixtures, run-fixture-network, verify merge |
| 3 | Look-alike → `design-review-request.json` (design-prep repair), never profile/slot; second verdict in cycle blocks | `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (request/pooled/allowance cases) + `rendered-pairs-test.ts` end leg (pooled pair → blocked rows) | seconds–minutes | verify, records |
| 4 | Repair or declared-package-file change → that site's captures + every peer pair involving it stale and re-reviewed | `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (package-drift staleness: drifted hash stale, live hash fresh) + chain accept leg (repair package → recapture → re-verify → acceptance) | seconds–minutes | capture manifest, freshness, fingerprint |
| 5 | Review binds only design package, sitemap, captures; modules/profiles/header-measurements/variant-assignment read only for pooled | `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (source guards + build-record gating) + `rendered-pairs-test.ts` pooled run | seconds–minutes | D3/D4/D5 sources |
| 6 | Template-part heading names a design defect (routes to design repair, not a content halt) | `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (design-kind parse + request routing) + `rendered-satellite-review.md` text check inside the same file's guard tests | seconds | review doc, parseFinding, merge |
| 7 | Spine registers `network-variety` fixture legs + negative route; only live phases remain | `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` + `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` + `bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` | seconds | step table, fixtures |

## Red output recorded at planning

`bun install` run; `akrogon guard own-modules` green; `bun run framework:verify:cheap` green on base (773-line log; the plan's changes are what turn these probes green). The criterion tests are new files `all-kind-review.test.ts` + `homepage-chain-review.test.ts` plus the `homepage-chain-spine.test.ts` expectation edit, committed on the leaf branch before product code:

- `check all-kind-review: 1` — 12/13 fail: P1-only review rejected (`p2: expected array`), `kind:'design'` unknown, `state`/`page_kind` absent from parsed pairs, `varietyCoverageComplete` signature lacks `kindsBySite`, pooled site emitted a request, design findings produce no request, fresh-on-live-package-hash assert red, `variant-assignment`/`REVIEW_PROFILE_BOUND`/`pinned_modules` present, `variant_assignment` hash ungated. (C1, C3, C4, C5, C6)
- `check chain-review-fixture: 1` — 8/8 fail: `review/` tree absent (ENOENT on both legs), step mode `recorded`, s5 stages present. (C2, C7)
- `check chain-spine: 1` — 2/8 fail: `chain-network-variety-review` mode `recorded` ≠ `fixture`, `recordings/s5-*` still exist. (C7)

Planning-time probes (pre-run-check notes, superseded by the check lines above): `implementation/red-p1-only-review.log`, `red-variety-coverage.log`, `red-manifest-package-hash.log`, `red-unit-shape.log`, `red-pooled-routing.log`, `red-verify-surface.log`.

No `env_names`/`env` in `akrogon status` — no credential gates.

## Notes

- `p2_coverage` (envelope field) survives as a synthesized view over variety coverage; `resolve-gate.ts` keeps working unchanged. Site reviews themselves carry no `p2`.
- `chrome` repair entries stay as today (written, undispatched). `kind:'design'` findings never produce dispatch entries — the request/blocked-row write plus `producer:'operator'` envelope rows carry the outcome; `REPAIR_OWNERS.design` already names `design-satellite-homepage` for the real repair lane.
- The `not_found` kind is captured but never judged (it is the renderer's 404, not a sitemap kind); coverage enumerates sitemap kinds only.
- `module_defect` dies with slot findings: under P1-only reviews a renderer bug lands as `page_content` (halt) or `chrome`, both blocking.
- Criterion-2 live-run gap: the planted verdict is hand-written; a real reviewer's catch stays unproven until an operator live run — the completion record must say so.
- Recorder scope is deliberately narrow: `record-homepage-chain.ts` keeps its launch/spend/s1 path; the review-wave recording writers are deleted because committed fixtures replaced them.
- `page-measure.mjs` still emits `design_profile` in live captures (unowned); nothing reads it after this leaf. The stub stops fabricating it so stub/live shapes agree on what matters.

## Implementation notes

- 2026-10-27: Resolve and view each site’s `07-build/dist/favicon.png` from its capture-manifest path and judge it with the visible logo in desktop-chrome variety; the brief’s What requires favicon/logo comparison across all sites, and the existing dist-tree hash already invalidates changed favicon evidence.
- 2026-10-27 (check.fix): Chrome repair entries restored to this plan's undispatched policy — `producer:'operator'` + `judgment:'chrome-repair'`, no `test-rendered-satellite-batch` dispatch — because `04-content/chrome.json` belongs to the design lane and the review subroutine forbids edits (A-F2/B-F2).
- 2026-10-27 (check.fix): A `review/favicon` committed leg was added — the B-F4 proof that a desktop-chrome verdict naming the favicon routes to a design request; `chain-negative` replays it, and the accept leg's imagery names differing favicon artwork.
- 2026-10-27 (check.fix, revised): The two `rendered-review` unit-outcome recordings keep their capture-time `source_revision` as session provenance; each `evidence.json` now carries a `re_derived` marker `{at, revision, reason}` recording the in-place P1-only re-derivation, and the rubric pin binds `re_derived.revision` for re-derived artifacts while `source_revision` remains the binding for live recordings (B-F3). A future rubric edit still demands a live re-record. (An earlier repair commit briefly repinned `source_revision` itself; that falsified capture provenance and was reverted under B-F3.)
- 2026-10-27 (check.fix): The `run-fixtures.ts` allowance case was corrected to assert the B-F1 contract — the repeated verdict blocks the repaired site and never repairs the unused peer (brief criterion 3).
