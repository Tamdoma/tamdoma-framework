# Slot B review for site-chrome-once

- Phase: `check.review`, 2026-11-24
- Base: `4817c44c1bc1053c307c6b9806f711f01419c5c3` (`origin/main`)
- Reviewed head: `c39d8ce0b79c5bb7ac22f1e359d6a5f89270c56d`
- Verdict: `fix`

## Fixes

1. **F1. EmDash conversion drops the layout-mounted action bar (C3).** The static kit imports and mounts ActionBar at `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:24` and `:194`. The normal convert route runs `write-profile.ts`, which replaces the project's BaseLayout with the EmDash kit at `.claude/skills/dev-build-emdash/scripts/write-profile.ts:401`. The replacement renders only Header, MobileNav and Footer at `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro:126`. Its new comment identifies the map as the mount list without wiring it in. The fit check at `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:878` allows imports found in either kit, so adding ActionBar to the static kit makes the fit check accept a component that conversion drops. In a disposable copy of the existing convert fixture, I added the static kit's ActionBar import and mount and ran the real write-profile command. Conversion exited 0, left ActionBar.astro in place and removed its only mount. The first conversion of an otherwise eligible static site with a marked action bar loses it on every page. The reference Buffalo layout also mounts both overlays at body end. C3 requires both patterns to honor the marked set. The current form-related fit restrictions did not enter the action-bar reproduction. Evidence: `check review-b-emdash-layout: 0 implementation/check-review-b-emdash-layout-1795483280838-1339855.log`. The diagnostic's zero means it observed the loss successfully.
2. **F2. The national-brand blueprint still teaches per-template chrome (C3).** Phase 4d of `.claude/workspaces/website/blueprints/national-brand-website.md:1077` dispatches the real composition prep, writer and validator. Its output contract at `:1094` still describes `templates/[template-type].json` as “chrome zones + content area.” The blueprint, `design-compose-batch/SKILL.md` and the selected `build/template-composition.md` all exist. On a national-brand run the blueprint still tells the builder to produce the per-template chrome that the composition contract and validator no longer consume. Update this live contract to match the content-only template output.
3. **F3. The planned anchor proof omits the footer scenario (C2).** The brief names a link to an anchor inside the layout-mounted footer and asks for an own test. `template-anchor-pass/library.html:4` and its composition exercise `#site-nav` inside `comp-header-main`. `layout-id-collision` uses the same header and covers the collision outcome. The green CLI logs establish the generic header join and the collision. They would still pass if the checker excluded footer entries. Exercise a marked footer's inner anchor in the existing CLI runner and keep the collision proof. This is a proof gap, with no observed footer product failure.
4. **F4. The popup rule names a source that does not resolve the posted value (C4).** `.claude/skills/design-create-components/kit/contracts.md:208` says the popup posts a `form_name` that `forms/formspark` resolves for `site/quote`. The subroutine calls `form_name` a caller-supplied display name at `:25` and stores it as declaration `name` at `:133`. It resolves `form_id` from the receipt at `:45–59`, uses that ID to form the POST action, and writes `form_key` into the redirect at `:106–114`. Buffalo's BaseLayout follows those separate roles at `:53–58`, and ContactPopup hands that wiring to its form. A components worker following the new line cannot resolve the claimed value from the cited subroutine and can wire the display name where the canonical form key or provider ID belongs. Keep the quote-form reuse rule and name the actual sources for the display name, POST destination and redirect key where each applies.
5. **F5. Five captured component maps were amended in place (recorded-output rule).** D10a justifies putting the new marker in authored fixture inputs. In `cdda2fa600` it also hand-edits both declared-surfaces composer snapshots, both finished-site-review input snapshots and the image-slot-assignment repair input snapshot. The declared-surfaces recording README describes the capture as verbatim and the driver copies the consumed map at `.claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts:285` and `:301`. The finished-site-review README identifies its inputs as a snapshot of the tree the sessions read. The image-slot-assignment driver copies the map into its capture at `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts:526`. The edited snapshots now claim those real sessions saw model choices for `mount` that were absent during capture. Restore the recorded copies. The design's charting probe says these replays do not require a new recording for the live contract edits.

## Verification

- C1 and the generic C2 anchor/collision proof used the planned `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` runner and case set. The planning red `implementation/check-c2-anchor-collision-1795481773205-554319.log` shows the refusal and collision returned no findings and the header anchor was unresolved. The current runs `implementation/check-c1-layout-refused-1795482919453-920725.log` and `implementation/check-c2-anchor-collision-1795482923593-925831.log` passed all 61 cases. The deliberately broken mount check failed the three relevant cases in `implementation/check-c1-refusal-break-1795482971304-980952.log`. The restored run passed in `implementation/check-c1-layout-refused-post-break-1795482974529-984666.log`. These current runs postdate the checker and fixtures. No runner or case filtering changed.
- C3 and C4 used the planned cheap command. Its `implementation/check-c3-cheap-1795483009322-1001073.log` completed with exit 0. The configured `akrogon verify` receipt `7e040ec6-4dcd-4f77-b396-eb4495733cd9` records the same head and base, successful setup and cheap exit 0 in `implementation/check-cheap-1795483039502-1049872.log`. The cheap tests do not exercise the convert writer with the marked overlays. I read both kit layouts, the changed contracts, the composition units/validator and the Astro layout and page readers directly.
- `git diff --check` passed. No AREA.md changed. I followed the reference index into Skills and Hooks and traced the EmDash and national-brand entry points. The fixture rewrites preserve the existing findings and the sole checker read of `composition.chrome` is gone. The office, mobile strategy, section and link-style sibling behavior is outside this diff.
- No paid sessions. The review diagnostic made local writes only in a disposable copy that was removed after the run.

## Test-Change trailers

All 28 modified paths matched the installed `src/test-files.ts` rule and have one trailer. New fixture files do not need one. The eight pairs in `e057304c3e` cite the locked switch from composition chrome to the component-map list and preserve the original case expectations. The three teaching-fixture removals in `cdda2fa600` cite D5 and keep each fixture's original validation purpose. D10a supports the four authored fixture-map changes. The five trailers for snapshots under `recordings/` identify the edits correctly, but D10a does not establish that a capture contained the new field. Those five edits are F5.

```text
Test-Change: .claude/hooks/tests/fixtures/composition-spine/family/component-library/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/composition-spine/live/component-library/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/family/component-library/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/inputs/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/declared-surfaces/recordings/composer/output/component-library/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/design/component-map/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/design/component-map/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/component-library/_component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair/inputs/component-map.json site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/positive.json site-chrome-once: chrome object deleted from teaching fixtures per D5
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/geo-surface-multiple-negative.json site-chrome-once: chrome object deleted from teaching fixtures per D5
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json site-chrome-once: chrome object deleted from teaching fixtures per D5
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-conditional-absent/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-conditional-absent/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-missing-library/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-missing-library/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-orphan-member/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-orphan-member/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-pass/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-pass/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-unmounted/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-unmounted/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-when-present/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-when-present/composition.json kit-chrome 1a: per-template chrome object deleted
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-wrapper-only/component-map.json kit-chrome 1a: mount:layout marks layout-mounted components
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-wrapper-only/composition.json kit-chrome 1a: per-template chrome object deleted
```

## 2026-11-24 check.repair

Started at reviewed head `c39d8ce0b79c5bb7ac22f1e359d6a5f89270c56d` on base `4817c44c1bc1053c307c6b9806f711f01419c5c3`. Repaired head `d76626475df3cf56f2ecccfe5689876a8779afdf`.

### Repaired

- **A F1 — Component map example, `ec60406ed7`.** Removed `"mount": "layout"` from the `comp-section-{root}` example. The field row and layout contract still teach the marker for the site-wide pieces in brief criteria 1 and 3. The unchanged refusal case confirms that setting the marker on a section renderer triggers refusal. The schema example was checked directly and the planned cheap proof passed.
- **A F2 — Navigation recipe, `2f427b9b60`.** The previous edit corrected the prose after the sample and left the `<slot name="nav" />` in the quoted recipe. The recipe now matches the static kit's literal `<Header />` and `<MobileNav />` mounts. The residue search covered active skill and blueprint docs and also exposed B F2. It was red before both doc fixes (`implementation/check-repair-b-docs-before-1795483479631-1582445.log`) and green after (`implementation/check-repair-b-docs-after-1795483522640-1631816.log`).
- **B F2 — National-brand blueprint, `1d74e86a2d`.** Phase 4d previously promised “chrome zones + content area.” It now describes the shared content area composition, matching brief criterion 3 and the actual composition unit. The same before/after residue logs identify the old blueprint line and show no remaining hits in active docs.
- **B F3 — Footer proof for C2, `d76626475d`.** Added `template-anchor-layout-footer` to the existing bindings fixture runner, using the existing link component. The template member links to `#office-hours` inside the marked footer and its composition has no `chrome` key. The original header and collision cases kept their expectations. Temporarily excluding `comp-footer-main` from the product's mounted set made only the new case fail with `unresolved-ref sectionHref=#office-hours` (`implementation/check-repair-b-c2-footer-break-1795483537788-1645678.log`). With that break removed, all 61 cases passed on the committed head.
- **B F5 — Captured maps, `af9a47f6ab`.** Restored the five snapshots under `recordings/` to the actual capture bytes preserved at `4817c44c`. The earlier commit added `mount: "layout"` to the captured bytes. The before comparison found five mismatches (`implementation/check-repair-b-recordings-before-1795483479639-1582441.log`), and the same comparison found five exact matches afterward (`implementation/check-repair-b-recordings-after-1795483522645-1631815.log`). This repair restores inputs without changing a test acceptance rule. No recorded session was rerun. The four authored fixture maps retain their markers.

### Verification on the repaired head

- Planned C1 and C2 both exited 0. Each ran all 61 cases including the footer, section refusal, and ID collision. Logs: `implementation/check-c1-layout-refused-1795483559374-1674068.log` and `implementation/check-c2-anchor-collision-1795483559432-1674066.log`.
- Planned C3/C4 function proof over the edited contracts and blueprint exited 0. Log: `implementation/check-c3-cheap-1795483576401-1674069.log`. The EmDash behavior and the popup's named source still require the repairs below.
- `git diff --check` passed and the worktree was clean. No paid or live actions.

### Handed to A

- **B F1 — EmDash drops the layout-mounted action bar (C3).** The converter needs a product repair and a regression proof that accepts it together. The existing write-profile runner can exercise the real conversion, but no unchanged case proves that the converted BaseLayout retains the action bar. The disposable reproduction and writer/fit trace are in the initial review.
- **B F4 — Popup form source (C4).** D10b records the chosen source and C4 assigns review of that choice to the seat. Redo the choice against the Formspark subroutine and Buffalo wiring cited above. The named harm is that the display name, submission action and redirect key play separate roles and the existing line tells a worker to resolve a display name from a subroutine that only receives it.

## 2026-11-24 check.review after check.fix round 1

- Base: `4817c44c1bc1053c307c6b9806f711f01419c5c3`. Repair range: `d76626475df3cf56f2ecccfe5689876a8779afdf..113d709b2e8d3df15c9e642585138a778c0fcfe1`. The base did not move.
- Verdict: `fix`.

### Earlier findings

- B F1: The converter now keeps an ActionBar mount for the simple fixture with a root-level component and no mount props. The repair introduced F6 below for the actual static overlay wiring. The original requirement is still open.
- B F4: Resolved. The contract distinguishes the action URL built from the provision receipt's `form_id`, the `site/quote` key carried in `_redirect`, and the caller-supplied `form_name`. This matches `forms/formspark.md:24–25,45–59,106–114,129–135` and the Buffalo layout's popup wiring.
- The earlier slot B fixes remain in the reviewed head. C1/C2 runner, checker, fixtures and package inputs are unchanged in this range.

### New Fix

- **F6 — EmDash conversion writes a broken overlay import and removes its props (C3).** `.claude/skills/dev-build-emdash/scripts/write-profile.ts:409–418` recognizes a source overlay import even when the file is under a subdirectory, then emits the EmDash kit's fixed `../components/ActionBar.astro` and `<ActionBar />` at `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro:28,150`. The normal convert route uses this writer. The fit check at `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:878–887` accepts the same basename under a subdirectory. The verified source for this leaf, Buffalo's `website/src/layouts/BaseLayout.astro:15,110`, imports from `../components/overlays/ActionBar.astro` and supplies `phone` and `phoneHref`; the component requires them at `website/src/components/overlays/ActionBar.astro:10–18`. Two disposable copies of the existing eligible conversion fixture exercised that import shape and prop shape independently. Both ran the real write-profile CLI and exited 0. The nested case emitted an import whose target file did not exist. The root-path case emitted a mount with neither supplied prop, which would remove the call label and link from a component that reads them without defaults. This creates an unbuildable or broken converted layout from supported static layout wiring. The existing overlay regression at `write-profile.test.ts:224–234` asserts only that the name occurs, which the import satisfies by itself. It cannot catch a missing mount, missing import target or dropped props. Exercise the source import and live mount binding in the existing write-profile runner and retain the absent-overlay check. Diagnostic: `check recheck-b-overlay-binding: 0 implementation/check-recheck-b-overlay-binding-1795484915476-3001105.log`; zero means the diagnostic observed both failures.

### Proof and trailers

- Kept red-first log `implementation/check-bf1-overlay-red-1795483899462-2687649.log` shows the regression case failing against the old layout. The worker checkout logs were no longer present when reviewed. I reran the full write-profile test file with configured setup on `113d709b2e`. All 57 passed, including the new regression: `check recheck-b-write-profile: 0 implementation/check-recheck-b-write-profile-1795484947290-3001066.log`. The two realistic overlay variants above remain outside that test's assertions.
- Configured leaf receipt `0a4fc909-756c-4121-bf0c-e38fe3a06c0d` is green on the reviewed head and base. Read back `implementation/check-cheap-1795484742218-1978049.log` and planned `implementation/check-c3-cheap-1795484695200-1591414.log`. Both record the current head. `git diff --check` passed. No AREA.md changed. No paid or live actions.
- The three `Test-Change:` trailers in `af8f0c9b31` cite the actual earlier conversion losing ActionBar. The two modified paths and the added fixture are all named. The source justifies using an overlay in the conversion proof. F6 records why its assertion is still insufficient.

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts site-chrome-once check.fix: added overlay-retention case, no existing expectation changed (review-B F1, real write-profile run dropping ActionBar)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro site-chrome-once check.fix: fixture mounts ActionBar so the converter has an overlay to drop (review-B F1)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/ActionBar.astro site-chrome-once check.fix: new fixture component the converted layout must keep mounted (review-B F1)
```

## 2026-11-24 check.repair round 2

Reviewed head `113d709b2e8d3df15c9e642585138a778c0fcfe1`, base `4817c44c1bc1053c307c6b9806f711f01419c5c3`. F6 is the only open Fix from the latest review.

The first repair replaced a dropped overlay with a fixed, prop-free mount. It checks whether the source imports the component, then throws away the actual import and render binding. I searched the converter and both kit layouts. `write-profile.ts:401–418` is the sole writer of the EmDash kit layout, and the same loop and fixed template affect both ActionBar and ContactPopup. The fit check reasons about basenames, so it does not detect the mismatch. The re-check diagnostic confirmed the nested ActionBar import and the lost phone props independently. The current 57-test file passes on that same head because the overlay test checks only for the name, which also appears in an import. The two kept logs cited above establish that the existing proof cannot accept a correction of this behavior. The worktree was clean and the evidence still applies to this head.

### Handed to A

- **F6 — Preserve EmDash overlay wiring (C3).** This needs a product repair and its accepting proof together. Use the existing `write-profile.test.ts` CLI runner to exercise Buffalo's nested ActionBar path and prop-bearing mount shape. Check that the emitted mount uses a real import and retains working props, and keep the absent-overlay assertion. Confirm the new assertion fails on `113d709b2e` and when the repaired output loses only the mount. Address the common conversion path for the two overlays. Preserve any bindings the accepted static mount needs so the converted layout has no unresolved import or unbound render expression.

## 2026-11-24 check.review after check.fix round 2

- Prior range: `4817c44c1bc1053c307c6b9806f711f01419c5c3..113d709b2e8d3df15c9e642585138a778c0fcfe1`.
- Rebased range: `4080c5686b73bee96fadf72f13aa2e56d62256d4..799a824e252825a396199f1138b1bd184d9cfe81`.
- Verdict: `fix`.

The range-diff pairs the thirteen earlier commits without patch changes. I reviewed the two added commits, `b813e06562` and `799a824e25`. Evidence: `implementation/check-recheck-b-round2-range-1795486661103-3822768.log`.

### Earlier findings

- F6: The strengthened fixture confirms that the nested ActionBar import, the prop-bearing mount, and constant-backed phone wiring survive conversion. Its expected absent ContactPopup also stays absent. The new carry logic still fails on the two source layouts below. The popup contract and previous slot B fixes are unchanged in this repair diff.

### New Fixes

- **F7 — A type-only import makes EmDash remove a mounted ActionBar (C3).** Buffalo's verified `website/src/layouts/BaseLayout.astro:14,51–52,110` imports `FooterOffice` as an inline type, annotates the office values, and passes the office's phone and phoneHref to ActionBar. The new `statementBoundNames` excludes inline type specifiers at `.claude/skills/dev-build-emdash/scripts/write-profile.ts:254–256`, but `freeIdentifiers` and the dependency walk still treat the annotation as a required binding. The new failure branch at `:677–679` drops the overlay and lets conversion succeed. In a disposable copy of the eligible conversion fixture, I used the same inline type import and typed office mount shape with the fixture's supported Footer path. The CLI printed `dropped ActionBar overlay: unbound identifier: FooterOffice` and `write-profile: ok`. The converted layout had no ActionBar. A static site using that ordinary TypeScript wiring loses the call bar on all converted pages. The previous test's plain string constants never enter this branch.
- **F8 — The overlay dependency walk carries static data imports into the EmDash runtime (C3 and the convert contract).** Buffalo's layout reads `../data/shared/footer.json` and uses the office data for the mount at `:23,51–52,110`. The fit gate admits existing JSON imports in a layout it will replace (`.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:881–891`). The repair now copies those imports into the generated layout via `write-profile.ts:668–675,686–695`. In a second disposable eligible fixture, the source layout took an office from that same shared JSON path and used it in the ActionBar props. The converter returned success and kept the static JSON import in the output. The documented `DATA_IMPORT_REMAINS` contract in `dev-build-emdash/subroutines/convert.md:74` removes source-data imports from this surface, and EmDash supplies the runtime chrome from its site entry through `kit/emdash/adapters.ts:157–165`. The emitted bar reads the static source value after conversion instead of using that runtime data boundary. Keep the mount with supported runtime wiring, or surface incompatible wiring to the fit gate before conversion writes. Accepting the import because the old layout was being replaced only works when replacement removes it.

Both findings are reproduced by the real CLI in `check recheck-b-overlay-office: 0 implementation/check-recheck-b-overlay-office-1795486636378-3703762.log`. The diagnostic exited 0 after observing both failures. It copied the existing conversion fixture and applied the cited Buffalo source shapes. It did not run Buffalo as an EmDash project.

### Verification and trailers

- The repair's old-head red `implementation/check-bf6-overlay-red-1795485277462-4006189.log` failed on the nested import. The full-file green `implementation/check-bf6-write-profile-file-1795486257437-2269946.log` shows 57 passing tests. The mount-only deliberate break failed on the mount assertion in `implementation/check-bf6-break-1795486303076-2391210.log`, and the restored case passed in `implementation/check-bf6-overlay-post-break-1795486309627-2399147.log`. The base refresh did not change those inputs.
- The planned cheap proof `implementation/check-c3-cheap-1795486450861-2764755.log` and configured leaf receipt `cdd48487-3acd-4cb3-9c25-594fad6b8206` with `implementation/check-cheap-1795486493261-2937389.log` are green on the new head and base. The C1/C2 proof inputs did not change. `git diff --check` passed. No AREA.md changed. No paid or live operations.
- The four trailers in `b813e06562` cover the exact modified test and layout paths and both paths of the fixture move. Buffalo's nested import and required phone props justify these changes.

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts site-chrome-once check.fix: overlay case asserts real import path and prop-bearing mount (review-B F6, Buffalo overlays/ActionBar + phone props)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro site-chrome-once check.fix: overlay import nested and props bound (review-B F6)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/ActionBar.astro site-chrome-once check.fix: moved to overlays/, props required (review-B F6)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/overlays/ActionBar.astro site-chrome-once check.fix: moved to overlays/, props required (review-B F6)
```

## 2026-11-24 check.repair round 3

Reviewed head `799a824e252825a396199f1138b1bd184d9cfe81` on base `4080c5686b73bee96fadf72f13aa2e56d62256d4`. F7 and F8 are the only open Fixes.

The last repair added a shared dependency walk for both overlay mounts. Its passing local fixture covers plain string constants, so it does not exercise inline type imports or dependencies the original fit gate allowed on the assumption that BaseLayout would be replaced. I traced the binding index and import emission in `write-profile.ts:605–703`, the BaseLayout exemption in the route family's data-import skips, and the corresponding checks in `convert-fit.ts`. Both overlays use the same dependency walk and output path. The existing data-import refusal test exercises a retained component's import. It does not check imports that conversion introduces into the generated BaseLayout. No existing proof could accept either code repair. The diagnostic and 57-test pass recorded in the review above are on this same head.

### Handed to A

- **F7 — A type-only import drops a mounted ActionBar (C3).** The dependency resolver and its accepting test need to change together. Use the existing write-profile CLI test with Buffalo's inline type import, typed office value, and phone props. Prove that the source produces a working mount without requiring a type annotation to resolve as a runtime value. Keep the nested import and prop coverage.
- **F8 — Conversion copies static data imports into the EmDash layout (C3 and the convert contract).** The converter and its accepting test need to change together. Exercise the shared JSON dependency from the reproduced source through the existing CLI runner. If the wiring can use the EmDash runtime, prove the mount uses that data and emits no `src/data` import. If the wiring is unsupported, prove the existing fit gate reports the incompatibility before replacing BaseLayout or writing generated files. Keep the rule through the shared import path for both overlays.

## 2026-11-24 check.review after check.fix round 3

- Prior range: `4080c5686b73bee96fadf72f13aa2e56d62256d4..799a824e252825a396199f1138b1bd184d9cfe81`.
- Rebased range: `6c71a5c918089a72cbb7843b95b78d6477efb35d..ba87e2b45b4892c301b64d328d3428a1bc5bdd1a`.
- Verdict: `fix`.

The range-diff pairs all fifteen earlier commits without patch changes. I reviewed `9c5175bde6` and `ba87e2b45b` as the repair. Evidence: `implementation/check-recheck-b-round3-range-1795488770103-1772707.log`.

### Earlier findings

- F7: The repaired fixture keeps the mounted ActionBar when the office type is imported on the same line as ActionBar. The real Buffalo source imports its office type from the footer, and that shape still fails the site's type-check contract as F9.
- F8: A static relative import declaration flowing from `src/data` into the mount now returns `DATA_IMPORT_REMAINS` through fit before replacing the source layout. The new check misses an equivalent import expression as F10.
- F6: The current output preserves the nested import and phone props on the fixture. Its previously exact path assertion was weakened in this repair (F11).

### Fixes

- **F9 — EmDash emits an unbound office type when the source imports it from the footer (C3).** Buffalo's `website/src/layouts/BaseLayout.astro:14,51–52,110` imports `FooterOffice` alongside the footer component and applies it to the ActionBar's office binding. The repair skips type-node subtrees at `overlay-bindings.ts:131–141` and emits the picked declarations verbatim. The strengthened fixture avoids the loss because its type specifier is on the overlay import, which is always copied. I ran the real converter on its eligible fixture with the same footer type import shape as Buffalo. It returned success and emitted `const barOffice: FooterOffice` without a binding for `FooterOffice`. The local TypeScript CLI on the generated frontmatter reported TS2304. The site package exposes `check: astro check` and the Astro post-build contract requires it to pass. A converted layout following Buffalo's shape keeps the mount but fails that check. Preserve the type binding or emit a declaration that does not reference it, with the same working phone props.
- **F10 — A dynamic source-data import bypasses the new overlay check (C3 and the convert contract).** `.claude/skills/dev-build-astro/subroutines/phases/islands.md:66–73` gives site builders the real Astro pattern `await import('../data/tabs.json')` for component props. The normal fit scanner already recognizes literal dynamic imports via `convert-shared.ts:42`. For the replaced layout the new `overlayDataImportSpecifier` in `overlay-bindings.ts:324–334` inspects only import declarations, although the writer copies the picked variable statements too. I applied the documented dynamic import shape to the review fixture's mounted ActionBar, loading the same office JSON as the static refusal case. The real converter returned success and emitted `await import('../data/shared/office.json')` in the converted runtime. The overlay still gets its phone from static source data, violating `DATA_IMPORT_REMAINS` at `dev-build-emdash/subroutines/convert.md:74`. Analyze the emitted overlay bindings with the same source-data rule for both import forms and exercise the fit refusal before writes.
- **F11 — The new ActionBar assertion stopped checking the nested import path (C3, F6 proof regression).** The previous `write-profile.test.ts` assertion required `../components/overlays/ActionBar.astro`. At `:235` it now matches only `ActionBar.astro'`. Buffalo mounts the nested component and the fixture stores it only at that nested path. The original F6 reproduction showed a converter writing the wrong root path. The new diagnostic also replaced the emitted nested path with that missing root path and confirmed the changed assertion still passes. An inline type specifier justifies loosening the import clause, with the specifier itself still checked. Restore coverage of the actual module path or its resolved target.

Diagnostics: `check recheck-b-round3-overlay-closure: 0 implementation/check-recheck-b-round3-overlay-closure-1795488920446-2281977.log`. Zero means the diagnostic observed all three problems. The first diagnostic invocation used a TypeScript flag unavailable in the installed 5.9.3 CLI. The corrected invocation ran both conversions and the frontmatter type check. The review used local fixture copies, not a live Buffalo conversion.

### Verification and trailers

- The old-head `implementation/check-bf78-red-1795487493717-1833039.log` shows both tests failing. The full `implementation/check-bf78-write-profile-file-1795488287160-4162167.log` shows 58 tests passing. The two deliberate breaks show the expected failures in `implementation/check-bf78-gate-break-1795488329325-135041.log` and `implementation/check-bf78-type-break-1795488344434-181017.log`; the restored pair passes in `implementation/check-bf78-post-break-1795488353549-195718.log`. The relevant test and helper inputs were unchanged by the rebase. C1/C2 inputs also stayed unchanged.
- The planned cheap run `implementation/check-c3-cheap-1795488460896-438065.log` and configured receipt `a28bec4e-b798-461e-ad03-43b7ace77151` with `implementation/check-cheap-1795488497518-520055.log` are green on the repaired head and base. `git diff --check` passed. No AREA.md changed. No paid or live operations.
- The three trailers in `9c5175bde6` cover every changed test path. Buffalo's type and JSON dependency justify the added cases and fixture changes. That source does not justify losing the nested-path assertion flagged in F11.

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts site-chrome-once check.fix: F7 typed-binding case strengthened + F8 fit-refusal case added (review-B F7/F8, Buffalo inline type import + shared office JSON)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro site-chrome-once check.fix: office value typed via BarOffice inline type specifier (review-B F7)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/overlays/ActionBar.astro site-chrome-once check.fix: exports BarOffice type (review-B F7)
```

## 2026-11-24 check.repair round 4

Reviewed head `ba87e2b45b4892c301b64d328d3428a1bc5bdd1a`, base `6c71a5c918089a72cbb7843b95b78d6477efb35d`. Repaired head `f539ef89381768e02957ee10b1f11aa76b1587cb`.

### Repaired

- **F11 — Verify the real ActionBar import path, `f539ef8938`.** The prior fixture change added an inline type specifier, so the old full import declaration no longer matched. It replaced the entire assertion with `ActionBar.astro'`, which also accepts the old broken root path. I searched the EmDash test tree for ActionBar import path assertions and found only this one. The repaired test checks `from '../components/overlays/ActionBar.astro'`, the module specifier used by the verified Buffalo layout at `website/src/layouts/BaseLayout.astro:15` and by the fixture. The prop and absent-overlay assertions stay in the same case. With the writer deliberately emitting the missing root path, the old assertion passed (58/58, `implementation/check-repair-b-f11-before-1795489046329-2569040.log`). With the new assertion and the same deliberate break, the exact-path assertion was the only failure (57/58, `implementation/check-repair-b-f11-path-break-1795489082734-2703947.log`). I removed the break and reran the same full `write-profile.test.ts` file on the repaired head (58/58, `implementation/check-repair-b-f11-green-1795489126573-2819449.log`). `git diff --check` passed. The only committed diff is the test assertion.

The current overlay regression still puts its type specifier on the overlay import that the writer copies directly, so it does not accept an F9 repair. The source-data refusal case still uses a static import declaration. It does not exercise an import expression inside a hoisted binding, so it cannot accept an F10 repair. Both need product changes and accepting proof in the existing runner. The previous CLI and TypeScript diagnostic reproduces both on the reviewed product code, which this test-only commit preserves.

### Handed to A

- **F9 — Keep generated overlay frontmatter type-correct (C3).** The code change needs a proof together with it. Exercise Buffalo's `FooterOffice` type import alongside the footer, separate from the ActionBar import, using the real write-profile CLI. Prove the emitted ActionBar retains its phone props and every type the emitted declaration references resolves. Treat type references separately from runtime binding needs.
- **F10 — Apply the source-data refusal to dynamic imports (C3 and the convert contract).** The code change needs a proof together with it. Exercise the documented `await import(...)` form in the overlay dependency at the existing write-profile fit boundary. Prove the conversion refuses `DATA_IMPORT_REMAINS` before writing and retain the static-import refusal. The existing `convert-shared.ts` import scan already recognizes both literal forms. The fit gate and layout writer should enforce the same rule on dependencies they would emit for either overlay.

## 2026-11-24 check.review after check.fix round 4

- Base: `6c71a5c918089a72cbb7843b95b78d6477efb35d`. Repair range: `f539ef89381768e02957ee10b1f11aa76b1587cb..01f50c2f4d36df586e12e6cbab69d19a43d312fc`. The base did not move in this pass.
- Verdict: `ready`.

### Findings resolved

- **F9:** The source's office type is now a type dependency, separate from the overlay's runtime dependencies. The converter emits a reduced import for the exported `FooterOffice` type from the footer module, avoiding a second footer component binding. Its emitted declaration and single ActionBar mount keep both phone props. The fixture follows Buffalo's separate-footer import shape.
- **F10:** The fit gate and writer scan the overlay import, mount expression and emitted dependencies through the existing import-specifier scanner. Both static and literal dynamic `src/data` imports now produce `DATA_IMPORT_REMAINS` at the fit gate before conversion writes.
- **F11:** The exact nested ActionBar specifier assertion stays in the exercised regression. The phone-prop mount and absent-overlay assertions also stay in place.

### Verification

- `implementation/check-bf910-red-1795489455232-150525.log` shows the missing type-import and dynamic-refusal failures on the prior product code. On the reviewed code, `implementation/check-bf910-write-profile-file-1795492362081-2372758.log` shows all 59 tests passing. Breaking type carry and dynamic-import detection separately failed the intended tests in `implementation/check-bf910-type-break-1795491907731-2094362.log` and `implementation/check-bf910-dynamic-break-1795491931898-2232343.log`. All three overlay cases passed again in `implementation/check-bf910-post-break-1795491944056-2294675.log`.
- Planned C3/C4 proof `implementation/check-c3-cheap-1795492423633-3862466.log` and configured receipt `512d68c3-8690-4f6e-ad03-43b7ace77151` with `implementation/check-cheap-1795492458215-3983957.log` are green on the reviewed head and base. C1/C2 proof inputs did not change. `git diff --check` passed. No AREA.md changed. No paid or live actions.
- Independent CLI check `implementation/check-recheck-b-round4-overlay-1795492887279-73577.log` passed in disposable copies of the existing fixture. The valid case emitted the separate type import and one ActionBar with both phone props. The static and dynamic source-data cases both exited 1 with `DATA_IMPORT_REMAINS`. A before-and-after path and byte comparison, excluding step telemetry, confirmed that refusal did not replace or write project files.

### Test-Change trailers

The four trailers in `260d54b6c9` cover the modified test and fixture paths. Buffalo's mixed footer import justifies moving the fixture type to Footer and changing the positive assertion. The documented Astro dynamic import form justifies the added fit case. The static-import and exact nested-path expectations are preserved.

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts site-chrome-once check.fix: F9 cross-import type assertion + F10 dynamic-import refusal case (review-B F9/F10, Buffalo footer type import + documented await import pattern)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro site-chrome-once check.fix: office typed via FooterOffice on the Footer import (review-B F9)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/Footer.astro site-chrome-once check.fix: exports FooterOffice type (review-B F9)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/overlays/ActionBar.astro site-chrome-once check.fix: drops BarOffice (type now via Footer import, review-B F9)
```
