# Implementation report — page-data-derivation

## Refresh

- Prior base `9948b97f87` (test commit `4a73f6cc2c` on top); fetched `origin`, `main` moved to `5351fc6f3f`; rebase clean (only conflict-free file overlap). New base `5351fc6f3f`, branch head `4a73f6cc2c` rebased.
- `AKROGON_BASE` at implement start: `9948b97f87` -> `5351fc6f3f`.

## Waves

- W1 U1 (vocabulary): worker commit `2d9dea0cb1` cherry-picked as `bc1f10f6a6`. Greens: field-roles 0, scan-align 0, canonical-ds 0, required-fields 0, emdash-kit 0 (145/145), block-map-check 0. Mismatch resolved by A, not the worker:
  - `section-content-purity` red (3 fixtures expect `items[].description`/`blocks[].content` narrative paths; D3 deletes both). A corrected the three `expectIncludes` + data to the D3 names (`items[].content`) — commit `e4fe03eed5` with `Test-Change:` trailers, `check section-purity-u1: 0 check-section-purity-u1-1795526270251-136213.log`.
  - `section-field-roles.test.ts` TS2345 (`byRole.get(string)` under typed `Map<SectionRole>`): A widened the map key type — commit `5f5dc166a5`, `hooks:typecheck` clean, test 7/7.
- W2 U2 (extractor): in flight.
- W3 U4 (readers+selftests), U5 (check-review-edit): pending U2.

## Commands kept

| Label | Exit | Log |
|---|---|---|
| section-purity-u1 | 0 | `check-section-purity-u1-1795526270251-136213.log` |

## Notes

- Misfit line contract pinned for U2: `PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>`; `SECTION_FIELD_EMPTY` detail carries the legacy `SECTION_FIELD_EMPTY: <page>/<sid>:<field>` colon form so existing `expectIncludes` fixtures still match.
- Planning-era red evidence and check logs: see `plan.md` "New tests written at planning" and the `check-*.log` files beside this report.

## W2/U2 — landed + 3 A-side defect fixes

Worker commit `d778deaa8` (extractor rewrite + lib/page-data/{writer-units,item-grammar,derive,images}.ts + 16 goldens). Post-cherry-pick review found three defects the regenerated goldens had masked; worker was done, so A fixed:

1. `derivePage` spread section entries at data top-level; contract is `sections: {}` (live data + D9). One-line fix; all 24 goldens re-nested + candidates-compact serializer matched.
2. Leaf-parity dedupe treated heading text as verbatim copy: `### 2. Repair` lost its `title` because item 1's content ends "...price the repair" (whole-word containment). Fix: only paragraph/list-line/quote units dedupe; heading/table/group-label lines write structured fields and survive coincidental echoes.
3. `Label: value` office-row children counted as leafless (label lands nowhere) -> neighbor fold re-copied the raw line into `content` (#806 shape). Fix: coverageOf retries on the value part; officeItem `content` hack removed; `rating` moved to copyable in both NON_COPY sets.

Test-side corrections (commit `aed31ead3`, Test-Change trailers): snapshot oracle splits heading (>=1) vs text (==1) coverage and strips `Label:` for office-directory; MISFIT_RE unescaped literals from planning commit `4a73f6cc2c` restored; goldens nested under `sections`.

Evidence: check u2-verify-r3:0 (56/56 fixtures), u2-snapshot-r4:0 (19/19), u2-itemstab-r5:0, u2-roles-r5:0, u2-reqfields-r6:0, u2-canon-r6:0, u2-gate-r6:0, u2-typecheck-r6:0.

## W3 — spawned

u4 (Aragorn, sa-3): readers verify-composition-coverage.js + check-extracted-entries.js, 7 selftests. u5 (Gimli, sa-4): check-review-edit.ts website-lane derivation. Both at aed31ead3, disjoint paths.

## W3/U4 — landed

Worker commit `f6a202f41` (readers + 7 selftests + fixture/golden migration). One boundary touch to flag: a one-line fix inside U1-owned `lib/page-data/writer-units.ts` — paragraph units stored the raw line while every other `unitize` branch stores the approved-marker-stripped `trimmed`, so inline `<!-- approved -->` spans leaked into extracted copy (website-writer-context D9 pin caught it). Kept as the minimal fix; alternative was rewriting the test to accept the leak.

Reader lane decisions:
- `verify-composition-coverage.js` treats `pageType: 'TEMPLATE'` + object `sections` as the new envelope; `blocks[]` requirement dropped on that lane; orphan-key sweep iterates `entryData`; `makeAuthorityResolver` prefers `binding.consumer_id` over consumer derivation.
- `check-extracted-entries.js` reads `pageData.sections` when the file is `pageType TEMPLATE` or the composition is `composition-v1`; legacy flat template files keep the flat path.
- Composition-spine recordings untouched (criterion 10): `extract-template-family-spine.test.ts` migrates the committed recording to a temp copy (`blocks->items`, `headline->heading`) at the boundary.
- Frag-bound `shown` props cannot resolve on blocks-free typed entries (`entryInventory` heading units came from `blocks[]`); heading-only fixture keeps `steps` bound but drops it from `shown`. Same plan Limitation class as firstLink/groups.
- `by_page` image members need `alt` + a media-map `source_identity` key (no leading `/`); emitted as `{slot, src: <entry.url>, alt, source: 'composition'}`.

Greens: u4-spine-final:0, u4-heading-4:0, u4-reader-final:0, u4-shared-final:0, u4-intake-full:0 (20), u4-writerctx-3:0 (27), u4-regress-3:0 (8), u4-baseline-final:0 (all extract-template-family fixtures), u4-emdash:0, u4-canonical:0, u4-cs-final:0 (110 composition-spine), u4-isa-suite:0 (28 image-slot), u4-typecheck-2:0.

## W3 — landed

- U4 (Aragorn): `f6a202f41` -> cherry-pick `3c4fbb8429`. Coverage/entries readers take `sections:{}` typed-prop envelope on the TEMPLATE lane; landing lane byte-identical. One flagged boundary touch: writer-units paragraph push used `raw` not `trimmed` — real leak, accepted. 7 selftests + goldens migrated; spine recordings untouched.
- U5 (Gimli): `37a80203b` -> cherry-pick `7ede55f677`. `check website` runs extractor `--check` per family over reviewed members, classes copy_shape/binding_drift per D6. One file, 135 LOC. 8/8 derivation spec green.

## Final lane sweep (all `akrogon run-check`, exit 0)

check final-fixtures: 0 — 56/56 extract-template-family fixtures
check final-snapshot: 0 — buffalo-snapshot 19/19 (write+check modes, 4 locked misfits)
check final-reviewedit: 0 — derivation 8/8 + selection 3/3
check final-emdash: 0 — emdash-kit 145/145
check final-remaining: 0 — item-stability 6, field-roles 7, membership-gate+scan-align 13
check final-readers: 0 — required-fields + canonical-ds fixtures
check final-blockmap: 0 — regenerated block-map --check
check final-typecheck: 0

All plan criteria covered; no open mismatches. Worktrees u1/u2/u4/u5 removed; lane at 7ede55f677.

## Implement-end verify pass (2026-11-24)

`akrogon verify` on committed head surfaced three defects the lane's own check runs missed; all repaired and committed:

- `f04e73eca` — verify-aliases `unwired` red: buffalo-snapshot.test.ts + page-data/item-stability.test.ts ran under no framework:verify step; wired into `test:extract-template-family` (verify:rest-b). check wired-tests: 0.
- `b8b6bb8e1` — `skills:typecheck` red (6 errors, a tsconfig the lane sweeps did not cover): `UnitKind` gained `table-header` (emitted at writer-units:121, consumed in derive), `ItemRecord` gained `attribution` (written by quote/testimonial items, read by the reader's own `quoteAttribution`). check skills-typecheck: 0.
- `6d2367b8f` — `lint` red (4 biome `useIterableCallbackReturn` errors, all in leaf files): forEach callbacks returning `.set()/.add()/delete` converted to loops/brace bodies.

Verify receipt: `verify leaf 6d2367b8f07361c1f96ab130bd5fa675fda8d38c: green` — the check.review receipt required by the move.

Final head: `6d2367b8f`. Worker worktrees removed. No unverified criteria, no open mismatches, no known limitations beyond plan "Limitations" (entryInventory/firstLink stay; custom+status pages are the next leaf).

## check.fix pass (2026-11-24) — slot A repairs of review-B/A findings

B's check.repair landed `0cc18b91f`/`2fddcca18` (snapshot family coverage, recorded media input preserved) and handed 11 items to A. Repaired in four worker units:

- `a87ef4c71a` (U6) — wired `assertItemStable` at `deriveBoundEntry`'s output boundary incl. `groups[].items` (`ITEM_NOT_NORMALIZED` at the producing unit); H3 item bodies route through `linkBody` (link-only → `href`, link-led → `LINK_LED_BODY`); leaf-parity claims kind-match so linked prose can no longer claim `heading`; attribution regex `\s*` typo fixed; `stripOrdinal` scoped to process-steps normalization (verbatim text elsewhere); `shownErrors` returns `Misfit` with `file`/`line`.
- `95a64c8eb0` (U7) — write mode exits non-zero on ANY member misfit; N:1 matched slices now rewrite a sliced consumer's whole-source refs to its slice fragments before derive; `binding.props` literals under image-typed keys get the same ignore as `section.props`; `PROP_DUAL_SOURCE` emits once at the bound-text line; `SECTION_FIELD_EMPTY` merges into the misfit line format carrying `file:line`. New fixtures `fail-partial-write`, `pass-template-shared-source-whole-source`.
- `9117758bd8` (U8) — coverage reader counts a non-empty typed item array as satisfying `shown` (restores `heading:steps` contract); emdash block-map generator restores the listing-role text-only carve-out (keeps vocabulary renames); regenerated `block-map.json`, dead label keys removed.
- `dff7045dc9` + `d0e0c417a6` (U9) — `check-review-edit` keys misfits per member slug so another member's misfit no longer suppresses the selected member's halt; `SECTION_FIELD_EMPTY` `file:line` preserved in findings; snapshot write-mode expects non-zero for families with locked misfits; oracle strips ordinals only inside process-steps H3s and checks per-prop kind coverage; `expected-outcomes.yaml` gains the now-reported lancaster/gasport/youngstown `LINK_LED_BODY`+`ITEM_NOT_NORMALIZED` misfits.

Lane sweep on committed head: check fix-fixtures: 0 (60/60 + 28/28), check fix-reviewedit: 0 (11/11), check fix-readers: 0 (52/52), check fix-blockmap: 0, check fix-typechecks: 0, check fix-emdash: 0 (146/146, ~119s), check fix-lint: 0.

`akrogon verify` on committed head: `verify leaf d0e0c417a6b71731ff7b10de67f9744a60ebcb4c: green` (check-cheap log implementation/check-cheap-1795542174538-3112585.log).

Final head: `d0e0c417a6`. All 11 handed items repaired; no open mismatches. Remaining nit from U9: contract-level `SECTION_FIELD_EMPTY` lines (non-shown provenance) still print without file:line — shown-sourced lines carry it.

## check.fix pass 2 (2026-11-24) — re-check findings F11–F13 (F14 repaired by B at `428b9c0be0`)

- `bdc14ac437` (U10, F11) — `memberHalt` emits `HALT: CODE: <slug> <file>:<line> <detail>` for member-scoped structural failures (UNRESOLVED_CONTENT_SOURCE, CONTENT_AUTHORITY_*, CONSUMER_ID_*, N1_SOURCE_UNRESOLVED) anchored at the failing section's declared-source marker → page's first marker → 1; family-wide halts unchanged. `check-review-edit` parses member halts into `binding_drift` findings only when that member is reviewed; unselected-member halts no longer fail the selection; `section_markers_changed` findings carry `file:line`.
- `20c6a62421` (U11, F12) — `tableRowItem` cell two routes through `linkBody`: link-led cells report `LINK_LED_BODY` at the unit line instead of writing a shape `normalizeItem` rewrites. `expected-outcomes.yaml` locks youngstown `LINK_LED_BODY` + `ITEM_NOT_NORMALIZED` at `location-pages/youngstown.md:32`.
- `a4dbda7971` (U12, F13) — `shownFieldErrors` non-empty-array exemption now requires the shown field to be bound in `targeted.props`; populated-but-unbound `steps` reports `SECTION_FIELD_EMPTY` again (red-proven against pre-fix product).

Sweep on committed head: check fix2-fixtures: 0 (60/60 + 28/28), fix2-snapshot: 0 (20/20), fix2-reviewedit: 0 (28/28), fix2-readers: 0 (47/47), fix2-typechecks: 0 (hooks+skills+lint), fix2-emdash: 0 (146/146).

`akrogon verify`: `verify leaf a4dbda797170b8fb548ced17815f6185caefab98: green`. Final head: `a4dbda7971`. No open mismatches.

## check.fix pass 3 (2026-11-24) — re-check finding F15 (F12-proof repaired by B at `4fb3ca12c`)

- `558f6ae189` (U13, F15) — member-scoped structural failures (N1_SOURCE_UNRESOLVED, CONTENT_AUTHORITY_*, UNRESOLVED_CONTENT_SOURCE, CONSUMER_ID_*) degrade to located `PAGE_DATA_MISFIT` lines anchored via `sectionAnchor` and skip only that member; later members still derive. INVALID_INPUT/COMPOSITION_IGNORED keep hard `halt`. `check-review-edit` now tracks `DERIVED` completion per member; a reviewed member with no misfit and no outcome gets `binding_drift MEMBER_UNCHECKED` at its first marker — a skipped selected page can no longer pass silently. Fixture `fail-partial-write` gains member `alarm` exercising a member-scoped failure with a following derivable member; review test gains the red-first early-sibling case and a duplicate-marker `MEMBER_UNCHECKED` case.

Sweep: check fix3-fixtures: 0 (60/60 + 28/28), fix3-reviewedit: 0 (30/30), fix3-snapshot: 0 (20/20), fix3-typechecks: 0 (hooks+skills+lint), fix3-emdash: 0 (146/146).

`akrogon verify`: `verify leaf 558f6ae1896205ccb039a18c29e9ffcf8f3ac68b: green`. Final head: `558f6ae189`. Residual worker-noted behaviors recorded in `implementation/w13-report.md` (COMPOSITION_IGNORED selected member yields family finding + MEMBER_UNCHECKED — consistent, not a false pass).

## check.fix pass 4 (2026-11-24) — post-merge-exit finding F17 (F16 repaired by B at `9623e31307`)

Merge run `67bc4de0` red on `framework:verify` (rebased leaf): section-reader byte mismatches + emdash Playwright gallery failures. B repaired F16 (quote item typing keeps the ported reader byte-identical). A repaired F17:

- `ca6fb0a4b` — fixture renderers migrated to the declared C1/D3 fields: `ClientGallery.astro` reads `headline`/`subhead`/`photos[]{heading,caption,src,alt,width,height,candidates}` (src accepts a stored media value or file-route string); `BodyProse.astro` reads `content`/`items[]` (same staleness class — caught by the same failing spec). Seed declares the two block fields and `cg-home-1` carries `headline`/`subhead` with the asserted strings; `photos[].src` uses the local media file route (local `/_image` srcset — `$media` download at fill proved non-deterministic). e2e repeater assertions now check the declared fields (heading items render; the removed `disclaimer` field drops out). `seed-fill.json` mirrored (deep-equal fixture). 16/16 e2e pass.

Sweep: check fix4-fixtures: 0 (28/28), fix4-emdash: 0 (146/146), fix4-e2e: 0 (16/16 — one flaky astro-boot red rerun green), fix4-typechecks: 0 (hooks+skills+lint).

`akrogon verify`: `verify leaf ca6fb0a4bbba02a489628d7c6c12d464a57427a8: green`. Final head: `ca6fb0a4b`.

### F17 post-merge reproduction and rerun

Both runs use patch base `4055186fd75299694419d32b64f1521391346843`. The reproducing command is `bun run test:e2e:emdash-kit` with no forwarded arguments. The package script runs `playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --config .claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts --output="$out"`, with a fresh per-run output directory.

| Run | Head | Command and result | Kept output |
|---|---|---|---|
| Rejected merge `67bc4de0-b112-4a8d-9280-8514c6bcd94f` | `0ea27ad5accf35d37d565cb35c1fc2ad8a29d8ea` | `bun run framework:verify` exited 1. The two canonical reader byte checks and the gallery E2E lane failed. | [Initial merge output](check-verify-1795545409095-3840724.log) |
| Gallery reproduction in the merge rerun | `0ea27ad5accf35d37d565cb35c1fc2ad8a29d8ea` | `bun run test:e2e:emdash-kit` exited 1 with 14 passing and 2 failing. `image markup and media cache headers` found 6 tags with 8 expected. `home renders the repeater block content` could not find `alt="Fixture dice two"`. | [Merge rerun](check-verify-1795545488370-3840724.log) |
| Repaired gallery rerun `4e90ce5d-1073-4956-b571-d15c52eb2892` | `ca6fb0a4bbba02a489628d7c6c12d464a57427a8` | `bun run test:e2e:emdash-kit` exited 0 with all 16 passing, including the two cases named above. The preceding attempt on this head exited during Astro startup, with 15 cases unrun. | [Green rerun](check-fix4-e2e-1795547639908-572697.log), [Startup error](check-fix4-e2e-1795547578514-566902.log) |
| Leaf receipt `2ba96253-b29e-4215-a74b-1ce0f707409c` | `ca6fb0a4bbba02a489628d7c6c12d464a57427a8` | `akrogon verify` recorded `bun run framework:verify:cheap` exit 0 on tree `c2f070364ebc20fd51efe9d76df341b3b9c52e3d`. | [Cheap receipt log](check-cheap-1795547663793-574527.log) |

Slot B's F18 probe on the repaired head followed both gallery image URLs and their underlying file routes. Each returned HTTP 404. The green Playwright rerun covers the markup and the hero's media response. F18 requires proof that the two gallery images also load. [Gallery response log](check-recheck4-b-gallery-media-1795547811385-596169.log)

## check.fix pass 5 (2026-11-24) — re-check finding F18

- `1a83bc6d3` — gallery `photos[].src` switched from the synthetic `probe-string.png` path (404s — B's recheck4 probe) to `image`-typed `$media` refs on the thumb.wikimedia URL the plain-image block already downloads every run (media-cache dedupes to one row). e2e `image markup` case now fetches each gallery image's `/_image` URL and its wrapped media-file route requiring 200. Red proof: `check fix5-gallery-red: 1 implementation/check-fix5-gallery-red-1795548393246-632352.log` (404 on dead src); green: `check fix5-gallery-green: 0 implementation/check-fix5-gallery-green-1795548433896-635331.log` (16/16). Deep-equal `seed-fill.json` mirrored.

Sweep: check fix5-emdash: 0 (146/146). `akrogon verify`: `verify leaf 1a83bc6d3eba0c2f3c033f105e0b9d4e431c3555: green`. Final head: `1a83bc6d3`.
