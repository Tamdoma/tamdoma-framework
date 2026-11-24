# image-source Final-Shape Check — Slot C

Five concrete defects against HEAD:

1. **1a — `design-compose-batch` "can open the image files" contradicts `SKILL.md:51-57` and `pretool-read.ts:72-92`.**
   - *Evidence:* `design-compose-batch/SKILL.md:51-57` enforces a strict 2-turn loop (*"Do not read any file other than the paths named in `work.items` ... use exactly two turns ... Never read or write the ... business folder ... unless a `work.items` field names them"*). Individual `.webp` paths live inside `photo-map.json`, not in `work.items`. Also `pretool-read.ts:72-78` (`hook-state-tracking.ts:2640`) blocks any subagent business-folder read not in `read_business_paths` when any live window sets it (e.g. a concurrent writer batch).
   - *Consequence:* Workers obeying `SKILL.md` cannot open image files discovered via `photo-map.json`; workers that do need a 3rd turn, an explicit `SKILL.md` exception for `output_path` files listed in `pool_map_path`, and hook compatibility when `read_business_paths` is active.

2. **1a — `composition-slot-audit.md:94` omits photo inputs from `missing_slots` repair units.**
   - *Evidence:* Line 5 says `missing-slots.md` repair chooses from the same photo inputs instead of `assignment_manifest_path`, but `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:94` copies only `content_files`, `component_map_path`, `tokens_path`, `wireframe_path`, and `assignment_manifest_path` onto `missing_slots` repair units.
   - *Consequence:* `design-compose-batch` repair workers receive no `pool_map_path` or photo-notes path unless `composition-slot-audit.md:94` copies both onto emitted repair units.

3. **1a — `media-intake-spine.test.ts:341-373` (Stage 3b) breaks when `assign` stops pool-picking.**
   - *Evidence:* Stage 3b runs `image-slot-assignment.ts assign` live on `fixtures/image-slot-assignment/pack` (unfilled template slot) and asserts `assignOut.assigned > 0` and `s.assigned.pool_revision === 'isa-pool-r1'` (`:360,372`).
   - *Consequence:* `composer-picks-photos` fails merge verify unless it updates `pack/` and Stage 3b assertions to reviewed fills (synthetic, no paid launch).

4. **1a gallery — `gap-analysis.md:168` and `kit/contracts.md:112,118` still skip ALL local-business coverage outside the four trades.**
   - *Evidence:* `design-create-components/subroutines/analysis/gap-analysis.md:168` exits Step 3.7 early if `industry` is not `plumbing|hvac|electrical|roofing`, and `verify-local-business-coverage.ts:139` checks `localBusinessIndustries.has(industry)` before per-row triggers.
   - *Consequence:* Changing only the gallery row in the table still skips `comp-section-client-gallery` for pest control unless `gap-analysis.md:168` and `kit/contracts.md:112,118` move the four-trade gate onto the `comp-section-service-area-grid` row alone and `verify-local-business-coverage.ts` evaluates per-row `Industry Trigger` (accepting `*`/any for gallery).

5. **1a gallery — `mediaSource` deletion omits three live consumers.**
   - *Evidence:* Line 6 omits `design-create-compositions/subroutines/finalize/composition-validator.md:157,167,183,318` (Gates 3, 4, Gate 9 `CANONICAL_MEDIA_MANIFEST_EMPTY`), `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:86`, and `_shared/schemas/section-shape-contract.md:19`.
   - *Consequence:* Stale `mediaSource` / `CANONICAL_MEDIA_MANIFEST_EMPTY` rules survive in active validator and schema docs after `client-gallery.md` and fixtures remove them.
