# Slot B review

- Base `83337098519237724d2114872a1cd7d8821bd3ed` (`origin/main`)
- Reviewed head `df7defe67711dbdef17803ec56fdcde7d2bd12d3`
- Verdict `fix`

## Fixes

- **F1 — C1 homepage misfit points at the wrong line.** The extractor CLI on the committed Buffalo homepage reports `COLLECTION_MIXED_UNITS core-pages/homepage.md:33`, reproduced in the snapshot boundary log. The brief and design M5 lock line 29, the services-grid heading. The check-mode test reads line 33 from `expected-outcomes.yaml:94`, so it accepts the wrong location. Fix the diagnostic and the oracle to satisfy C1. Update the README with the same location. Line 28 is the marker and line 29 is the heading.
- **F2 — C7 gallery alt fixture has the wrong provenance.** The snapshot README, edit b, records that all 18 alts came from Buffalo live data. The provenance log confirms that all 18 match the corresponding live consumer and slot, including `about-us/client-gallery/photo-1` through `photo-4`. The brief and design K5 require authored alts on those four gallery slots. Supply the four authored fixture values and list them in the fixture edit record. The two status manifest rows and the count of 18 nonempty alts already pass.
- **F3 — C1 successful custom N:1 slicing lacks a content assertion.** `buffalo-pages.test.ts:398` checks only the two output keys. Swapping or repeating the two slices across those keys would still pass. The fixture already contains distinguishable First Topic, Second Topic and Repairs units. Check that each output contains its assigned slice, with the full detail source preserved in the first consumer. The unresolved heading case already checks `N1_SOURCE_UNRESOLVED`.
- **F4 — C2 legal proof accepts duplicated or reordered content.** The `privacy` and `terms` tests at `buffalo-pages.test.ts:562` check containment in both directions. For example, duplicating Buffalo’s existing Information we collect paragraph would satisfy both loops and repeat that paragraph in the prose wrapper. Assert equality with the writer body after the documented marker and metadata removal. The snapshot boundary probe used that comparison, and both current outputs matched.
- **F5 — C4 status proof omits the one-section case and does not verify lookup values.** Both successful status fixture pages have two sections. The fixed-binding case at `buffalo-pages.test.ts:587` checks only the type of the thank-you meta title. An unconditional `block` and substituted metadata could pass the suite. The planned CLI case can use a temporary copy of Buffalo’s thank-you page without its Call Us section. The review probe confirmed that it writes no `block` and its title and description equal the lookup row. Commit that assertion at the existing test boundary. The missing-row and writer-refresh cases already run.

## Verification

- Planned `bun test --isolate ./.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` passed 25 cases on the reviewed head. `implementation/check-review-B-page-snapshot-1795552482949-2073697.log`
- Planned `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` passed unchanged, including default seeding and preservation of authored data. `implementation/check-review-B-status-selftest-1795552479614-2073695.log`
- `bun run test:extract-template-family` passed all golden fixtures and 53 tests across the three suites on the reviewed head. The package change adds the custom suite and keeps both previous suites. `implementation/check-review-B-family-suite-1795552638379-2080226.log`
- `akrogon verify` recorded green for `bb186d58733632cb309e8de05d46022c05c4cc55`, run `b1b11165-65ec-4113-a3a1-27552a55f86d`. Its tree `808214eae9ef28b2c49b422bbd424f7c9daa8126` is identical to the reviewed head’s tree. Read the latest kept green cheap output at `implementation/check-cheap-1795552347729-2049950.log`.
- Boundary probes confirmed the line 33 diagnostic, exact legal fixture content, and all five folded image fields on the four gallery photo records. The one-section probe confirmed the optional block and both lookup values. Provenance compared slot values by consumer against the local Buffalo checkout. `implementation/check-review-B-snapshot-boundary-1795552536132-2076722.log`, `implementation/check-review-B-one-section-status-1795552621646-2080228.log`, `implementation/check-review-B-alt-provenance-1795552652516-2083705.log`.
- The exact planned commands ran on the latest test, product and fixture inputs. The planning red log shows 23 failures on the unimplemented engine. The repaired proofs need the deliberate-break evidence for the behavior they assert. No paid runs or external operations were needed.

## Docs and scope

The derivation CLI header, generator and fixture README cover the changed surface. The existing status assembly Step 8 and image normalization contract were checked. Status panel guidance and build wiring are owned by page-data-spine-rerecord under the leaf design. The fixture README needs the F1 and F2 corrections. The diff contains no AREA.md changes.

## Test-Change trailers

All listed paths are under `.claude/skills/dev-build-astro/test/` and match the path rule in akrogon `src/test-files.ts`.

| Commit | Path relative to test directory | Judgment |
| --- | --- | --- |
| `674a428eb1` | `buffalo-snapshot/compositions/custom/about-us.json` | C1 and design K2 support the TV appearances role. The writer has the H3 plus link form. |
| `674a428eb1` | `buffalo-snapshot/compositions/custom/contact.json` | C1 and design K2/M5 support the office-directory role and the named halt. |
| `674a428eb1` | `buffalo-snapshot/compositions/custom/homepage.json` | C1 and design K2 support the testimonials role for quote items. |
| `674a428eb1` | `buffalo-snapshot/compositions/custom/locations.json` | C1 and design K2 support the office-directory role for labeled rows. |
| `674a428eb1` | `buffalo-snapshot/expected-outcomes.yaml` | C1 supports the custom outcome inventory. The cited C1 contradicts the line 33 oracle. See F1. |
| `3d81a0d709` | `buffalo-snapshot/README.md` | D9 supports the writer copies and role edit inventory. F1 and F2 identify the documented discrepancies with C1 and C7. |
| `3d81a0d709` | `extract-template-family-fixtures/pass-three-families/expected/src/data/locations/harrison.json` | Design K2 supports enriching the existing template gallery photos by slot. The golden keeps the original headings and captions and adds the folded fields available in the fixture. |
| `df7defe677` | `buffalo-pages.test.ts` | Array refs, section scope and the custom N:1 heading ref match the fixture inputs and D2/D8. The real services composition uses hero-centered and requires image assignments for D3. The test setup changes exercise those paths. F3–F5 cover remaining proof gaps. |

## 2026-11-24 check.repair

Reviewed starting head `df7defe67711dbdef17803ec56fdcde7d2bd12d3`. Slot A recorded Nits and no additional Fixes.

### Handed to A

- F1. The homepage diagnostic and its oracle must change together. The existing test expects line 33, so there is no unchanged proof that accepts the required line 29. Carry the README location update with the product and oracle repair.

### Repaired in B

- F2, `67cb2c1cd7`. C7 and design K5 require four authored alts. The old fixture and README recorded 18 copied values. I inspected the four referenced Buffalo photos and wrote alt descriptions for those slots. The new README identifies the four slots and the 14 copied values. The review provenance log showed 18 live matches. The new comparison finds 14 matches and differences only on `about-us/client-gallery/photo-1` through `photo-4` (`implementation/check-repair-B-alt-provenance-1795552856064-2092734.log`). Omitting the projected photo alt made the existing gallery test fail (`implementation/check-repair-B-gallery-alt-break-1795552859511-2092733.log`).
- F3, `4188af7744`. The existing Bun CLI case for C1 used to check that `service-body` and `intro-again` existed. It now also checks that First Topic and the full Repairs item land in `service-body` and Second Topic lands in `intro-again`, from the fixture in the same test. Swapping the output lists failed that case (`implementation/check-repair-B-n1-break-1795552945939-2095530.log`).
- F4, `a48541a43c`. The two existing Bun CLI cases for C2 used to check containment in both directions. They now compare the whole output to the Buffalo privacy and terms bodies after removing their frontmatter, metadata and section markers. Appending one existing paragraph failed both cases (`implementation/check-repair-B-legal-break-1795552949747-2096260.log`).
- F5, `9a0247fe70`. The existing Bun CLI status binding case for C4 used to check that the thank-you title was a string. It now compares both pages' metadata with their respective lookup rows. Generic title and description values failed the case (`implementation/check-repair-B-status-meta-break-1795552957086-2097664.log`). The added CLI case removes the second section from a temporary thank-you copy, invokes the same extractor with the fixture lookup, and checks the four output keys. Emitting an unconditional block failed that case (`implementation/check-repair-B-status-block-break-1795552953415-2096971.log`).

On the reviewed starting head, all 25 original tests passed with the F3, F4 and F5 product breaks applied (`implementation/check-repair-B-old-proof-1795552827206-2091656.log`). Every case ran during each deliberate break. All temporary product edits were restored before the final runs. The worktree is clean at `9a0247fe70`.

The planned page snapshot command passed all 26 tests on the repaired head (`implementation/check-repair-B-page-snapshot-1795552972122-2098610.log`). The family entry point passed all golden fixtures and 54 tests across three suites (`implementation/check-repair-B-family-suite-1795552985598-2098611.log`). The prior generator self-test still applies because its code and inputs were untouched. F1 remains open for slot A. No operator actions are open.

## 2026-11-24 check.review after check.fix

- Base `83337098519237724d2114872a1cd7d8821bd3ed`
- Prior reviewed head `df7defe67711dbdef17803ec56fdcde7d2bd12d3`
- Reviewed head `a71c8f10114d91f0424f193863e1304710f0a26a`
- Verdict `ready`

The range comparison from the same base showed the four B repair commits and the two A commits. The six initial commits matched by SHA.

- F1 is closed. The writer fixture places the services-grid H2 at line 29. A's `6a7b9ac124` updates the oracle and fixture README, and both `Test-Change` trailers cite that location under brief C1 and design M5. The corrected test failed with line 33 before the product fix (`implementation/check-f1-red-1795553096237-2114630.log`) and passed after `a71c8f1011` (`implementation/check-f1-green-1795553102500-2114801.log`). The direct extractor probe confirmed `COLLECTION_MIXED_UNITS` at `core-pages/homepage.md:29` and `OFFICE_ROWS_UNLABELED` at `core-pages/contact.md:32` (`implementation/check-recheck-B-locked-diagnostics-1795553254298-2140687.log`). The fixture README and test oracle agree with both locations.
- F2–F5 remain closed. The repaired fixture and assertions ran against the handed-off head. The planned custom snapshot suite passed 26 tests (`implementation/check-f1-suite-1795553106115-2115568.log`). The configured family entry point passed the golden fixtures and all 54 tests across the custom, template and item-stability suites (`implementation/check-recheck-B-family-entry-1795553271024-2140686.log`). The recorded generator self-test remains current for its inputs (`implementation/check-status-selftest-1795552085666-2011454.log`).
- Configured leaf verification passed on the reviewed SHA and tree `7dedbccef7c22e115c3caf909db79b43a1e41474`. Receipt `23a90789-0677-412b-88e7-7cbe8079b408` has exit 0 and the kept cheap check is `implementation/check-cheap-1795553156536-2119302.log`.

## 2026-11-24 check.repair after red merge

The merge exit records `red`, run `ca2acdc2-8fb2-4b41-a682-24ff7d0ee563`, and top `a71c8f10114d91f0424f193863e1304710f0a26a`. The run ledger records base `83337098519237724d2114872a1cd7d8821bd3ed`. The completed merge-scope receipt `07f85fa3-39fd-4814-836c-04ea9d3ef810` is green at that base.

**F6, leaf-caused.** The merge run and its named rerun failed the existing extraction-spine test, “extracted data matches the recorded goldens and passes render coverage” (`implementation/check-verify-1795553672666-2146688.log`, `implementation/check-verify-1795553677164-2146688.log`). The recorded drain-cleaning writer fixture has `### Schedule Drain Cleaning` at line 39. The leaf added H3+ units to the shared scalar claimant for custom prose, so the template CTA unexpectedly prepended that heading to its `body`. The earlier green family and leaf checks did not exercise the recorded composition spine. Tracing `deriveBoundEntry` found the one product call from `derivePage` and the shared scalar claimant. The template/custom kind is already resolved by the CLI.

Commit `018d88fe15ab7cee7961cf8a4c2e4fcb72f106bb` passes that kind into the derivation context to scope the new scalar subheading rule to custom pages. The existing recorded-spine test and goldens are the reproduction and acceptance proof. The same narrow command, `bun test --isolate ./.claude/hooks/tests/extract-template-family-spine.test.ts`, reproduced the one failing case on the rejected head (`implementation/check-repair-B-spine-red-1795553744616-2513588.log`) and passed all 3 cases on the committed repair (`implementation/check-repair-B-merge-spine-1795553826171-2530223.log`). Render coverage ran successfully after the golden comparison.

The planned custom snapshot passed 26 cases (`implementation/check-repair-B-merge-snapshot-1795553831043-2530227.log`), including the custom about-story case. The family entry point passed its golden fixtures and all 54 tests (`implementation/check-repair-B-merge-family-1795553846575-2530226.log`). Configured leaf verification passed on the repaired head, receipt `85ee4355-eed6-4649-b6ec-f4fed2ee3475` (`implementation/check-cheap-1795553848145-2530541.log`). The full merge suite runs in Akrogon's land turn.
