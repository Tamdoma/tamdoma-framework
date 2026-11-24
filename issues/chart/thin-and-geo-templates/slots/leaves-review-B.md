# Leaf review B, thin-and-geo-templates, 2026-11-22

Prefixes: `S/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `FX/` = `.claude/hooks/tests/fixtures/`. Code read on framework main today. LOW marks a claim I did not fully open.

## 1. Final-shape check of A's picks

- FS1 geo-stem: the removal list (`ia-plan.ts`, `stamp-page-plan.ts`, `wireframe.ts`, `plan-units.ts`) does not reach "facts-only (`no_read`)". Geo entries also carry model-written `reads`. See G1.
- FS2 split-gate, Charting observation: two of the four named dirs hold a writer manifest, not the planner's. `FX/composition-spine/family/content/manifest.yaml` and `FX/composition-spine/finalize-inputs/content/manifest.yaml` hold no `wireframe_path` line. The other two do not have the `wireframes/<stem>.md` shape (see T1). The mechanism holds on a real project: Buffalo's `compositions/buffalo-exterminators/manifest.yaml` sits beside `templates/` with `/.spec/.../wireframes/buffalo-exterminators/wireframes/home.md`.
- FS3 thin-state, Charting observation: `EXPR_STRUCTURE` is already in `S/_shared/libraries/page-measure.mjs` on main (const, evaluated in the measure run). No move is needed.
- FS4 thin-state, "No paid re-record of the components recording": I accept this over my map P4, on one condition stated in TS3.
- framing-plus-items: no contradiction with my rebuttal item 8 or main.

## 2. Leaf review

### template-files-are-stems (hands off now)

- T1 Criteria 4 and 5 leave three committed `wireframe_path` shapes undefined. Criterion 4 says a path that does not resolve fails and is never skipped.
  - `null` on a non-landing site: `FX/finished-site-review/recordings/review-acceptable/inputs/design/compositions/manifest.yaml` (4 units). `page-planner.md` only says landing units carry `null`.
  - flat layout: `FX/image-slot-assignment/pack/compositions/manifest.yaml` has `/.spec/workspaces/isa/deliverables/architecture/wireframes/custom.md`.
  - no `wireframes/` segment: `FX/composition-spine/oversized/manifest.yaml` has `.../oversized/wireframe.md`.
  The brief must say what each means. My pick: `null` on every unit keeps today's behaviour (criterion 5), any other unreadable shape refuses. Recordings cannot be hand-patched to fit.
- T2 The key rule has a hole and a comparison it does not need. A split stem `service-location-a` with no base file passes as `service-location-a.json` plus `service-location.json` (key equals the lowercase `templateType`, one stem each). Simpler rule with one right answer: every template's members resolve to one stem, and no two template files hold the same stem. This drops the file-name and case comparison. LOW: I found no valid case of one stem in two template files.
- T3 Criterion 1 has no committed passing dir. `T/family-membership-spine.test.ts` passes `FX/composition-spine/recordings/design-compose-batch/artifacts/compositions`. That recording keeps `manifest.yaml` one level up, with a dead `/.temp/composition-spine-3255017/...` path, so the rule never runs there. The brief should say the passing case is a hand-built dir with a manifest and a wireframe set.
- T4 No criterion covers a template member whose route has no brief. `joinRoute` in `S/_shared/libraries/wireframe/wireframe.ts` throws `ROUTE_STEM_MISSING`. State the result (I would refuse, naming the route).
- `blocked-by: []` is real.

### thin-state-in-capture (hands off now)

No disagreement on criteria or `blocked-by` (review-capture-by-unit is at phase implement). Two notes for the plan:
- C1 Criterion 3 needs no code. In that leaf's worktree `site-capture.ts`, `REVIEW_EVIDENCE_FIELDS` includes `structure_signature`, and the prior-look comparison reads the same field. "Unchanged-render comparison" under Owned is no edit.
- C2 The (section, state) pairing only tells components apart if the thin root keeps the component's own `data-section`. See TS4.
- Other readers are safe because the key is absent without the attribute: `S/_shared/libraries/satellite-site-capture.ts`, and `S/test-audit-design-impeccable/kit/scripts/review-variants.mjs` checks only `section_order`.

### geo-pages-own-stem (waits on N2)

- G1 Criterion 1 fails after the listed deletions. `S/arch-create-ia/subroutines/mapping/local-pages.md` tells the model to write `reads` on geo entries ("the parent office home read"). `ia-plan.ts` enforces it (`READS_MISMATCH`, `readsOf(borrowing ? lender.pages : entry.pages)`). `plan-units.ts` `evidenceOf` returns `kind: read` when `entry.reads[0]` is an ok read. The committed scope has `reads: [buffalo-new-york-united-states--pest-control]` on Alden. So geo pages stay `read`, not `facts_only`.
  - `reads` is not in `STAMPED_KEYS`, so it is model output in `FX/ia-spine/ia/buffalo/run/page-plan.yaml` (25 geo entries). `FX/ia-spine/README.md` allows a free rerun only for a stamp change.
  - Free route: the stamp drops `reads` on geo roles, and the mapping prose stops asking for it. Otherwise the stage 4 Buffalo IA recording joins the paid grant. The brief must pick one.
- G2 Owned misses the committed plans that hold `borrows` and that criterion 2 refuses: `FX/ia-spine/ia/buffalo/run/page-plan.yaml`, `FX/ia-spine/evidence/buffalo/scope.yaml`, `FX/ia-spine/wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml`.
- G3 The Buffalo scope and plan hold no `geo_service` page (0 of 42 and 0 of 83 entries). Criterion 1's `service-area-combo` half is empty, and no recording will hold that stem. State it as unproven, or prove the stem and evidence on a hand-built entry at the script boundary.
- G4 Criterion 3 pins a model's choice. `S/arch-create-wireframe/subroutines/finalize/pool-stems.md` lets the model split a stem into `<base>-<suffix>`, and Q1a keeps that. "Every geo page brief under `briefs/service-area/`" fails on an allowed split. Reword: every geo page sits in a sidecar whose `base_stem` is `service-area`.

### thin-states-declared (waits on N3 and page-data-by-script)

- TS1 Owned misses the code that renders the state. The Astro component is model-built per site by `dev-build-astro` (`S/dev-build-astro/kit/pattern-section-container.astro`, `subroutines/phases/component-library-analysis.md`). That guidance is model-facing and has its own recordings.
- TS2 Criterion 1 proves a hand-written fixture component, not a generated one. One right answer exists on the real build: where page data gives a declared-state collection 0 or 1 items, the built section root carries the matching `data-state`. Nothing else catches a generated component that ignores the state.
- TS3 `FX/declared-surfaces/recordings/components/output/_component-map.json` holds no states and is read by `T/client-voice-spine.test.ts`, `composition-spine.test.ts`, `landing-composition.test.ts` and `receiving-contract-draft.test.ts`. "No paid re-record" (FS4) holds only if the state field is optional and absence means no declared state. Criterion 4's "requirement" reads as required. State which.
- TS4 Interface gap: which `data-section` a thin root carries. Buffalo's `SectionNote.astro` root is `data-section="note"`. If every default thin form renders that root, capture sees (`note`, `single`) for all components and the sample can cover one and miss the rest. Say the root keeps the component's own `data-section`.
- TS5 Criterion 3 cannot pass on a Buffalo snapshot as recorded. Buffalo's component map declares no states, so once `blankShownCovered` is gone its thin members (41 of 123 halt under main's rule) are findings. LOW: the snapshot is not on main yet.
- TS6 Criterion 4's "`_component-notes.md` holds no render rule" is a proxy for what a model writes in a per-site file. Keep the schema field, drop that clause.

### canonical-list-binding (waits on page-data-by-script)

No disagreement. One gap: the list for a `geo_service` page is not defined (sibling towns, or the same service in sibling towns). Buffalo has none, so criterion 1 cannot show it.

### composition-contract-by-prop (waits on N2 and canonical-list-binding)

- CP1 Criterion 2 cannot pass inside the leaf and is a grep count. The three names also sit in transcripts the leaf does not re-record: 16 under `FX/client-voice-spine/{website,local,ecommerce}`, plus `FX/declared-surfaces/recordings/composer`, `FX/context-delivery/recordings/new-site`, `FX/image-slot-assignment/recordings/repair`. Reword to live skill and script text.
- CP2 Consumer missing: `S/write-content/kit/templates.md` and `S/write-content/subroutines/prep/extract-unit-specs.md` name these keys. Writer guidance is model-facing, so its recordings (client-voice-spine prep) are a second paid set or stay out of scope by name.
- CP3 `normalizeContentAuthority` has four callers: `check-candidate-bindings.js`, `verify-composition-coverage.js`, `extract-template-family.ts`, `check-extracted-entries.js`. The brief names none.

## Most important

G1 and T1. G1: the geo leaf does not reach facts-only until geo `reads` leave the plan, and the free route is the stamp. T1: the gate that hands off now has no defined result for the `wireframe_path` shapes already committed.
