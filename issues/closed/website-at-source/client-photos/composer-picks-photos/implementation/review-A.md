# review-A — composer-picks-photos (initial check.review)

Base `6c71a5c918` (origin/main at rebase), reviewed head `aeb05337bf`
(leaf content head `5becd1fb14`; `aeb05337bf` is trailer-only).

## Evidence

- `akrogon verify` on `aeb05337bf`: green (implement pass receipt).
- `check changed-tests-post-rebase: 0`
  (`check-changed-tests-post-rebase-1795489772601-912601.log`), 187 tests
  isolated.
- `check typecheck: 0`, `check wiring: 0`, `check cheap-verify: 0` (kept
  logs under `implementation/`).
- Seat re-verification by inspection: the code diff deletes exactly the
  planned surface (`eligible`/`claimed`/`relSet`/pool pick block,
  `sharedIdentityGaps`, `'shared_identity'` member, `fills`/`reviewedKeys`
  lanes, `assign --pool-map`, `AssignmentManifest.pool_revision`); `check`
  retains `--pool-map`/`empty_pool`; `seen` dedupe still used; no
  `AREA.md` touched; `shared_identity` has no remaining code or doc
  reference except the stale `contracts.md` line recorded as F1.
- Doc live-surface check: `grep` over `design-create-compositions`,
  `design-compose-batch`, `test-audit-design-impeccable`, `dev-build-astro`
  for `skipped in batch`, `assignment_manifest_path`, `shared_identity`,
  `when the writer pages name`.

## Verdict: `fix`

### Fixes

F1. `dev-build-astro/kit/contracts.md:349` still claims "one
`source_identity` bound to the same slot across two pages halts
`IMAGE_SLOT_SHARED_IDENTITY`". Source: any live image-prop-wiring recheck —
the caller (`runImageSlotRecheck`) now records every gap as
`IMAGE_SLOT_UNASSIGNED` and the `check` never emits `shared_identity`, so
the documented halt is unreachable. Consequence: the kit's contract page
describes a halt that cannot exist; a reader relying on it (builder or
auditor checking for shared fills) holds a false invariant. Planned edit
(plan D4: "`kit/contracts.md` recheck text loses `shared_identity`") was
missed. Hits criterion 4 (`shared_identity` deleted from prose).

F2. `design-create-compositions/subroutines/build/template-composition.md:125`
retains "When the writer pages name per-member images for a slot, the
`images[]` entry emits `{ slot, by_page: … }` … the shared scalar
`media_path` stays a placeholder". Source: a real batch compose of a
template unit whose writer pages carry no per-member image names (the
default). Consequence: the writer-naming condition still gates `by_page`
emission, contradicting the preceding bullet's unconditional
pool-pick instruction and recreating defect #838 — client photos unused on
template pages. Design 2a (moved line, B F1) and plan D7 name this exact
condition for deletion. Hits the brief's done-criterion 1a behavior
(composer writes `by_page` from the map).

F3. `design-create-compositions/subroutines/build/page-composition.md`
Step 5: item 2 reads "Assign `media_path` … (direct only; in batch, when
`work.items[].mockup_path` is non-null, image slots come from Step 6b
mockup enrichment)" and item 3 reads "in batch, image sections keep
`suggestion` text only when `mockup_path` is null". Source: every batch
compose of a `custom` unit with `mockup_path: null` — the planner sets
`mockup_path: null` except when a mockup input arrives, and template units
always carry null. Consequence: a literal worker reading writes
`suggestion` text only and no `media_path` in batch, while item 1 tells it
to pick from `photo_map_path` — the "skipped in batch" semantics survive
renamed, so defect #838 persists exactly on the normal photo-present run
this leaf exists to fix. Hits done-criterion 2 and plan D7
("`media_path`/`by_page` writes are batch-capable").

F4. `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`
inputs table (~line 53) describes `assignment_manifest_path` as "attached
to every mapped `missing_slots` unit" while Unit Derivation now attaches
`photo_map_path`/`photo_notes_path`/`source_paths` instead — an internal
contradiction. The planned `photo_map_path`/`photo_notes_path` input rows
are absent from the table entirely (Plan D8: "the inputs table swaps
`assignment_manifest_path` for `photo_map_path` … and `photo_notes_path`").
Source: an operator or repair agent following the inputs table attaches a
key `reads.repair` no longer declares and omits the keys it does.
Consequence: `batch-missing-read` refuses the hand-built unit. Hits
criterion 3 (repair units no longer name `assignment_manifest_path`).

### Nits

N1. `finished-site-review.md` (~lines 161/164) lists the compose
`reads.repair` copies as only `content_files`, `component_map_path`,
`tokens_path`, `wireframe_path` — the photo keys are missing from the
enumerated list. Deferred: the doc tracks the reads list by reference and
its `design-compose-batch` entries are `producer: operator`, so nothing
executes this list mechanically; `batch-missing-read` refuses a unit
actually built from the four-key list. Promotion evidence: an operator
repair hand-off that emits a `missing_slots` unit lacking photo keys.

N2. `page-composition.md` Step 6b does not state where a batch composer
gets the real `media_path` bytes for mockup-derived `images[]` entries
(mockup supplies structure; the pool supplies paths per design). Deferred:
ambiguous only in the mockup-supplied lane, which is outside the planned
criteria; the recorded 6b mechanics were deliberately left untouched by
D7. Promotion evidence: a batch run with `mockup_path` non-null whose
composition carries a mockup placeholder path that resolves to nothing in
the pool or bundle.

N3. `page-planner.md` legend says the pool map "exists at compose time
because the audit creates it earlier in the pipeline" — the map is written
by photo intake, not the audit. Consequence today: none (the path is
correct); a reader misattributes the producer. Deferred as wording-only.

## Test-change trailers

N/A for slot A (B's rule); noted: `aeb05337bf` carries `Test-Change:` for
all eight touched `.test.ts` files, `capture.ts`, four pack files and the
deleted `slot-recheck-shared-identity` fixture.

## Model-choice check

No model-choice criteria in the plan; the new composer pick is the model
choice and is intentionally unproven (paid run cut at handoff, N5 denied,
recorded as plan open question Q1).
