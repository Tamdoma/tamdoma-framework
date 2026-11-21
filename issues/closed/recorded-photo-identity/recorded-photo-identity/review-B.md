# Slot B review — recorded-photo-identity

Phase `check.review`, 2026-11-21. Verdict `fix`.

- Base `008cc396383522df9389de72bd87e676183e1326` (`origin/main`).
- Reviewed head `46f8dfbdcdf1d3068a0cd38c9898c796a0fad32e`.

## Fixes

- **F1. A valid recorded logo can halt the build (C1, D4).** Photo intake copies files from `media/photos/logos/` byte for byte, explicitly supports records whose dimensions Sharp cannot probe, and writes `kind: 'logo'` (`photo-intake-optimizer.ts:205–238`). The media selection instructions allow those assets in page logo sections (`resolve-assets.md:124–127`). The new lane unconditionally sets `kind: 'photo'` and calls `derivePhotoItem` (`site-media-publisher.ts:609–621`). I ran the actual intake, bundle staging, assign CLI and map CLI using a valid 32×32 ICO from that directory. With the bundle bound, both the recorded output path and source path passed the hash checks, then halted with `SITE_MEDIA_PHOTO_UNREADABLE`. No map or publish followed. Preserve copy-through for the logo record while retaining both hash checks, and prove both path forms reach publish with bytes matching `output_hash`.
- **F2. C4 has no case for a stale pool pick behind a valid reviewed fill.** A managed derivative can be re-encoded after assignment while its original bytes and `source_hash` stay the same. In a shared-key manifest the reviewed fill then passes and the ordinary pick must still fail its `output_hash` check. The shared-key test only corrupts the reviewed fill after reversing the slots (`site-media-publisher.test.ts:1140–1160`). The separate stale-pool test has no earlier reviewed fill under the same key. I added an early `seen.has(identity)` skip to the ordinary pool lane in a disposable snapshot and all 50 tests still passed. Exercise a valid reviewed fill first and a stale pool assignment second, and assert the pool assignment is refused.
- **F3. C2 has no assertion for the actual failing identity on mismatch or drift.** A re-encode or changed source can make the reviewed assignment stale. The error must identify the affected composition path so the build failure can be traced to its assignment. The three assertions for reviewed hash mismatches and derivative drift accept any non-whitespace token as the identity (`site-media-publisher.test.ts:1052–1065`). In the disposable snapshot, replacing the reported identity with `wrong-identity` for both error paths left all 50 tests green. Assert the exact assigned path after the error code while leaving the surrounding prose free.

## Verification

- The planned `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` ran before the product change and on the reviewed head. The intended red had 45 passing and all five new tests failing. The final run had 50 passing after the last test, fixture and implementation change. The log label changed from `plan-tests` to `impl-tests` and the runner command and scope matched. No runner, fixture, filter or configuration changes. [Planning red](implementation/check-plan-tests-1795246865332-1482377.log) · [Reviewed-head green](implementation/check-impl-tests-1795246985864-1514264.log)
- `akrogon verify` has a completed leaf receipt `a5eecc07-db10-46b5-9a6b-fc975c55cb95` on the reviewed head with setup and `cheap` exit 0. [Cheap log](implementation/check-cheap-1795246978072-1501482.log)
- The local CLI reproduction for F1 failed on both record paths as described. The separate disposable mutation run for F2 and F3 passed all 50 tests after both deliberate breaks. Initial harness attempts ended before exercising behavior due to input forwarding and an incomplete snapshot, respectively. The completed runs used a temporary script and the full dependency paths. [F1 CLI log](implementation/check-review-b-recorded-logo-1795247230226-1585602.log) · [F2/F3 mutation log](implementation/check-review-b-criterion-mutations-1795247319294-1602333.log)
- C3 exercises a bundle member kept in closure by a reviewed fill and a different managed WebP that claims the same destination. The existing collision guard rejects it. Bundle and brand resolution still precede the photo record, and managed identities stay outside the bundle closure. The assigner and composer files are outside the diff.
- The `site-media-map.md` entries contract describes both record paths, the corresponding hashes and verification of the derivative. F1 is the implementation mismatch with that contract. The current publish error table and skill index pointers remain accurate. No AREA or recorded stage changed.
- The leaf has no grants, covered operations or paid runs. I reconciled its implementation logs with timing records. `git diff --check` passed and the worktree was clean after the review probes.

## Test-Change trailers in origin/main..HEAD

Commit `d05d2d2da9bbcc4c47b19384f4c42616e099e917`:

> Test-Change: .claude/hooks/tests/site-media-publisher.test.ts recorded-photo-identity plan D1-D5 — adds cases for photo-map output_path and source_path reviewed fills publishing the recorded derivative (criterion 1), per-kind hash mismatch, byte drift and unrecorded paths keeping SITE_MEDIA_DERIVATIVE_MISSING (criterion 2), a bundle copy and re-encoded managed path colliding on one .webp destination under SITE_MEDIA_NAME_COLLISION (criterion 3), and a repair fill plus pool pick sharing one no-slash source_path publishing one canonical entry in both assignment orders (criterion 4).

Accepted. The exact path matches `src/test-files.ts`. Its cited plan and brief support adding these cases, with the managed-path halt grounded in [#743](https://github.com/Tamdoma/tamdoma-framework/issues/743). The diff retains every existing assertion and fixture. F2 and F3 identify incomplete proof within the added cases.

## Check.repair — 2026-11-21

**F1 repaired.** Reproduction commit `d3540ef8c299151cd70db0a5f35540ea5c288502` added a real intake → stage → assign → map/publish case for both recorded ICO identities. Fix commit `e5d3cf421c3919e17bc1590fb3ce48fbb79656d7` honors the upstream logo kind when planning the managed record and its staged bundle copy. Both plan as assets at the same photo-pool destination, with byte verification and no photo decoding. The bundle classification is necessary when the approved mockup references the staged ICO. After fixing the photo-record lane alone, the same test still halted on the staged path.

- `check repair-b-logo-before: 1`. The reproduction failed `SITE_MEDIA_PHOTO_UNREADABLE` on the managed ICO and the 50 existing tests passed. [Pre-fix log](implementation/check-repair-b-logo-before-1795247476964-1923563.log)
- `check repair-b-logo-bundle-before: 1`. The focused diagnostic with the first lane fixed reached the referenced bundle copy and failed `SITE_MEDIA_PHOTO_UNREADABLE` on `assets/photos/logos/…ico`. [Bundle diagnostic](implementation/check-repair-b-logo-bundle-before-1795247496950-1943261.log)
- `check repair-b-logo-after: 0`. The planned full publisher test file passed on the committed repair, 51/51. This covers the original C1–C4 cases and the new regression. It verifies both recorded identities map to one URL and the published bytes match `output_hash`, with and without the staged copy referenced. [Repaired-head proof](implementation/check-repair-b-logo-after-1795247512423-1950995.log)

### Handed to A

- **F2 (C4, missing proof case).** Extend the existing shared-key case in `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` using its real assignment manifest and map call. Keep the reviewed fill valid and first. Give the second, ordinary pool pick a stale derivative hash and prove that the publisher refuses it even though its key was already planned. Show that the case fails with the early `seen.has(identity)` skip from the review diagnostic.
- **F3 (C2, test expectation correction).** In the existing mismatch and drift case with the same runner and fixture helpers, pin the three errors to their actual assigned paths after `SITE_MEDIA_DERIVATIVE_MISSING`. Show that a substituted identity fails the assertions.

## Check.review after repair — 2026-11-21

Verdict `ready`. Base `008cc396383522df9389de72bd87e676183e1326`, prior reviewed head `46f8dfbdcdf1d3068a0cd38c9898c796a0fad32e`, reviewed repair head `f233b126aa37dd8f415f5288d69db8836d559d24`. The reported refresh left the base unchanged. Range-diff shows the two original commits unchanged and the three repair commits added. I reviewed those commits only.

- **F1 closed.** Real intake, staging, assignment and map/publish exercise both recorded identities. Both now resolve to one destination and publish the recorded ICO bytes, including when the staged copy is referenced. The pre-fix runs show the decoder halt separately through the managed and staged paths. Photo derivation and hash checks still apply where required. [Managed red](implementation/check-repair-b-logo-before-1795247476964-1923563.log) · [Bundle red](implementation/check-repair-b-logo-bundle-before-1795247496950-1943261.log)
- **F2 closed.** The real manifest now puts a valid reviewed fill before the stale ordinary pick under the shared key. Early deduplication made map resolve and failed the new rejection assertion. [Deliberate break](implementation/check-fix-f2-red-1795247605542-1974311.log)
- **F3 closed.** Both mismatch cases and derivative drift assert the verbatim assigned path after the error code. A substituted path failed the assertion. The generic unrecorded-path case continues to exercise the existing verdict. [Deliberate break](implementation/check-fix-f3-red-1795247611609-1974741.log)

The planned unfiltered command `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` passed in A's repair pass and again on the committed reviewed head, 51/51, with C1–C4 covered. `akrogon verify` receipt `a4fabd37-5429-45fa-8afd-611d8183a938` matches that head and tree and records setup and `cheap` exit 0. The map and publish contracts still describe the resulting destinations, byte checks and photo candidates. The repair diff has no changed AREA, recording, or runner configuration. Its timed test runs are accounted for and there were no covered operations. The worktree was clean and `git diff --check` passed. No new blocking finding. [Committed-head test log](implementation/check-review-b-repair-tests-1795247715858-2003114.log) · [Cheap check log](implementation/check-cheap-1795247647830-1978608.log)

### Repair Test-Change trailers

`d3540ef8c299151cd70db0a5f35540ea5c288502`:

> Test-Change: .claude/hooks/tests/site-media-publisher.test.ts F1 and brief C1 — photo intake copies uploads from media/photos/logos into the photo map as logo records. Add the staged ICO CLI reproduction for both recorded path forms. Existing expectations are unchanged.

Accepted. Actual photo intake generates the record and the red CLI run reaches the failing decode.

`f233b126aa37dd8f415f5288d69db8836d559d24`:

> Test-Change: .claude/hooks/tests/site-media-publisher.test.ts brief done-criteria 2 and 4, review-B F3/F2 — the mismatch and drift assertions now name the exact assigned identity after SITE_MEDIA_DERIVATIVE_MISSING (shown red with a substituted identity), and the shared-key case adds a stale ordinary pool pick behind the valid reviewed fill, shown red with the early seen-skip break; no existing expectation weakened.

Accepted. The cited criteria require the error to name the identity and each assignment to be validated independently. The two deliberate breaks exercised those gaps separately. Both trailers name the existing path matched by `src/test-files.ts`.
