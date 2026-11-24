# Leaf review 2, slot C (page-data-by-script, 2026-11-24)

## 1. Leaf order and main coherence

1. **Main is incoherent between `page-data-spine-rerecord` (leaf 4) and `page-data-build-entry` (leaf 5).**
   - *Evidence:* `slots/leaves/page-data-spine-rerecord/brief.md` (`What`, `Done-criteria` 1 and 3) switches `page-assembly.md`, `dev-assemble-batch/SKILL.md`, `kit/contracts.md`, and `kit/pattern-page-template.astro` to derived typed-prop paths with no `_approved/` and runs `composition-spine.test.ts` stage 12 typed render coverage on derived paths, while `slots/leaves/page-data-build-entry/state.draft.yaml` places build wiring *after* `page-data-spine-rerecord` (`blocked-by: [..., page-data-spine-rerecord]`) and `remove-agent-extraction` (`Done-criteria` 1) keeps `_approved/` readers until leaf 6.
   - *Consequence:* Between leaf 4 and leaf 5, page-assembly guidance instructs assemblers to import derived typed-prop files with no `_approved/`, while `phases/content-extraction.md` and `finalize/coverage.md` still dispatch agent `dev-extract-batch` writing legacy `blocks[]` into `_approved/`.

2. **`page-data-build-entry` requires zero-unit extraction advancement in `advance-phase.ts`, which fails on main and is not in `Owned:`.**
   - *Evidence:* `slots/leaves/page-data-build-entry/brief.md` (`Done-criteria` 5) requires `prep/compute-content-batch-assignments.md` to assign zero units for derived pages (no `dev-extract-batch` dispatch) and `advance-phase.ts` to advance. In `.claude/workflow/scripts/advance-phase.ts` (`checkManifestRule`), `if (!generation.some((entry) => recordManifest(entry) === manifestAbs))` returns `--manifest <arg> matches no admitted record's inputs.manifest_path for phase <from>` when no generation dispatch ran. `slots/leaves/page-data-build-entry/design.md` (`## Leaf architecture`) omits `.claude/workflow/scripts/advance-phase.ts` (and `offer-scoping/run-fixtures.ts` from `Done-criteria` 3) from `Owned:`.
   - *Consequence:* A zero-unit `development-data-extraction` phase cannot advance on main, and plan synthesis has no ownership grant to edit `advance-phase.ts` or `offer-scoping/run-fixtures.ts`.

## 2. `page-data-derivation`

3. **"One new role" cannot hold `testimonials`, `office directory`, and `TV appearances` under `Done-criteria` 4.**
   - *Evidence:* `slots/leaves/page-data-derivation/brief.md` (`Done-criteria` 1) specifies *"one new role holds collections whose components read their own item members (testimonials, office directory, TV appearances)"*, and `Done-criteria` 4 halts any role whose `required_fields` names an item sub-field on an unmatched line. On Buffalo's working tree, those three components read mutually disjoint required item members: `website/src/components/layout/SectionTestimonials.astro` (`Review`: required `content`, `homepage.json` stores `{ quote, attribution }`), `website/src/components/layout/SectionOfficeDirectory.astro` (`Office`: required `name` + `address`/`phone`/`phoneHref`/`hours`/`rating`), and `website/src/components/layout/SectionTvAppearances.astro` (`Appearance`: required `heading` and `href` + `linkText`/`thumbnail`).
   - *Consequence:* One role cannot declare a single required item sub-field or item schema without halting two of the three components. They require distinct roles (e.g. `callout` for testimonials, plus separate roles for office directory and TV/media appearances).

4. **`Done-criteria` 5 wording breaks `check-extracted-entries.js` if read literally.**
   - *Evidence:* `slots/leaves/page-data-derivation/brief.md` (`Done-criteria` 5) says `splitTitleDescription` is deleted while `check-extracted-entries.js` *"keeps its own copy of the call"*, and `design.md` (`## Leaf architecture`) removes `splitTitleDescription` from `lib/composition/section-contract.js` exports. On main, `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` imports `splitTitleDescription` from `./lib/composition/section-contract.js`.
   - *Consequence:* Keeping only the call while deleting the export throws `TypeError: splitTitleDescription is not a function` on landing checks; `Done-criteria` 5 must specify inlining the helper implementation inside `check-extracted-entries.js`.

## 3. `page-data-spine-rerecord`

5. **`Done-criteria` 2 (`stage 2's recording shows a composer choosing [the new role]`) is unprovable on the composition-spine stage-2 fixture.**
   - *Evidence:* `.claude/hooks/tests/fixtures/composition-spine/family/content/writer/service-pages/plumbing.md` has only five sections (`intro`, `detail`, `extras`, `promise`, `cta`) and `.claude/hooks/tests/fixtures/composition-spine/family/component-library/sections/` has only `SectionContent.astro`, `SectionCta.astro`, and `SectionStats.astro` — zero testimonials, office directory, or TV appearances sections.
   - *Consequence:* Re-recording stage 2 on the existing fixture will never emit the new role, so `Done-criteria` 2 cannot pass without mutating the spine fixture across stages 1–12 (unbudgeted) or proving rule 14 separately.

6. **`Done-criteria` 2 names a non-existent `kit StatusPanel`.**
   - *Evidence:* `slots/leaves/page-data-spine-rerecord/brief.md` (`Done-criteria` 2) says *"`page-assembly-finalize.md` Step 8 and the kit `StatusPanel` read `homeHref` and treat `block` as optional."* On main `cd021adb3d`, `.claude/skills/dev-build-astro/kit/` has no `StatusPanel` file (only `kit/status-lead.js`), and `generate-status-pages.mjs` self-test A asserts no panel source exists in the generator because projects author `StatusPanel.astro` in Step 8.
   - *Consequence:* Plan synthesis targets a file that does not exist; only `page-assembly-finalize.md` (`Step 8`) owns the `StatusPanel.astro` contract.

7. **Off-by-one criterion references and duplicate ownership in `design.md` (`## Leaf architecture`).**
   - *Evidence:* `slots/leaves/page-data-spine-rerecord/design.md` (`## Leaf architecture`) writes *"Owned: the guidance files in criterion 2, the readers in criterion 3"*, whereas `brief.md` puts guidance in criterion 3 and readers in criterion 4. Criterion 4 also reclaims `generate-emdash-block-map.ts` and `verify-composition-coverage.js`, which `page-data-derivation` (`Done-criteria` 1 and 9) already owns.
   - *Consequence:* Ownership conflicts between leaf 2 and leaf 4 during planning.

## 4. `page-data-build-entry` and `custom-and-status-page-data`

8. **Committed model recordings on main already reference files edited in free leaves.**
   - *Evidence:* `slots/leaves/page-data-build-entry/design.md` (`## Leaf architecture`) and `slots/leaves/custom-and-status-page-data/design.md` (`## Leaf architecture`) leave as open questions whether any committed recording reads `finalize/coverage.md` or the targeted routes. On main `cd021adb3d`, `.claude/hooks/tests/fixtures/composition-spine/recordings/finalize/transcript-child.jsonl`, `.claude/hooks/tests/fixtures/apply-change-routes/recordings/` (`apply-change-routes.test.ts`), and `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/03-extract-1/transcript-child.jsonl` (`client-voice-spine.test.ts`) exist and reference those files / `dev-extract-batch`.
   - *Consequence:* Editing `finalize/coverage.md` and `targeted/apply-change.md` in free leaves risks breaking recording-based tests (`apply-change-routes.test.ts`, `composition-spine.test.ts`, `client-voice-spine.test.ts`) unless checked and moved to `page-data-spine-rerecord` or explicitly updated/deleted.

9. **Duplicate ownership of `finalize/coverage.md` and `prep/compute-content-batch-assignments.md` across leaves.**
   - *Evidence:* `finalize/coverage.md` is edited by `custom-and-status-page-data` (`## Leaf architecture`, `status` scope), `page-data-build-entry` (`## Leaf architecture`, no mirror write), and `remove-agent-extraction` (`Done-criteria` 1, mirror write gone). `prep/compute-content-batch-assignments.md` ("assigns no extraction units") appears in both `page-data-build-entry` (`Done-criteria` 5) and `remove-agent-extraction` (`Done-criteria` 2).
   - *Consequence:* The same removal criterion is claimed twice instead of sitting in exactly one leaf.

## 5. `remove-agent-extraction` and Signpost 5a

10. **`remove-agent-extraction/design.md` omits `forks/derivation-inputs.md` `## Taken` and contradicts its own `brief.md`.**
    - *Evidence:* Unlike leaves 2–5, `slots/leaves/remove-agent-extraction/design.md` does not include `forks/derivation-inputs.md`. Its verbatim `## Binding decisions` still carry the superseded 2026-11-22 Q6 (`delete ... agent-output checks in check-extracted-entries.js`, `STATUS_COPY stays only for /404`, `SECTION_SHAPE_BY_ROLE stays`), directly contradicting `remove-agent-extraction/brief.md` `Done-criteria` 6 (landing keeps `splitTitleDescription`) and 7 (`targeted/missing-fields` kept for landing).
    - *Consequence:* An implementer reading `design.md` as binding authority deletes the landing-lane checks and `targeted/missing-fields` outright, breaking the landing lane.

11. **Signpost 5a: tests made redundant or broken by `remove-agent-extraction` (and `page-data-build-entry`) are missing from the drafts.**
    - *Evidence:* `slots/leaves/remove-agent-extraction/brief.md` (`Done-criteria` 1 and 5) names `verify-approved-page-data-fixtures.ts` and four workflow proof scripts, but omits committed tests in `.claude/hooks/tests/` that directly invoke `approved-page-data.js`, `_approved/`, `dev-extract-batch`, or extraction outcomes on main `cd021adb3d`:
      - `.claude/hooks/tests/approved-render-coverage.test.ts` (spawns `approved-page-data.js save` — redundant once `_approved/` is deleted; must be deleted under 5a);
      - `.claude/hooks/tests/page-map-data-pairing.test.ts` (tests `_approved/` pairing);
      - `.claude/hooks/tests/batch-lane-fixtures.test.ts` (tests `dev-extract-batch` create/repair/review_only fixtures);
      - `.claude/hooks/tests/unit-outcomes.test.ts` (tests extraction unit outcomes);
      - `.claude/hooks/tests/client-voice-spine.test.ts` (replays `fixtures/client-voice-spine/website/rewrite/03-extract-1/transcript-child.jsonl`, a recorded `dev-extract-batch` rewrite run);
      - `.claude/hooks/tests/validate-handoff-schema.test.ts`, `batch-library-map.test.ts`, `batch-size-fit.test.ts`, `blueprint-phase-split.test.ts`, `foundation-split-acceptance.test.ts`, `parallel-with-phase-flow.test.ts`, `repair-rule-text.test.ts`, `slot-render.test.ts`, `context-paging-walk.test.ts`, `inject-context.test.ts` (reference `dev-extract-batch` or `_approved/`).
      - In `page-data-build-entry`: no Signpost 5a test deletions are named for website-lane `image-prop-wiring` write fixtures (`verify-image-prop-wiring-fixtures.js` / `test/image-prop-wiring/`).
    - *Consequence:* `hooks:selftest` fails on `remove-agent-extraction` as drafted, and redundant `_approved/` / `dev-extract-batch` tests remain in violation of Signpost 5a.

## 6. Taken probes dropped from all six drafts

12. **Five probes locked in `forks/derivation-inputs.md` `## Taken` have no home in any leaf draft.**
    - *Evidence:* `forks/derivation-inputs.md` (`## Taken`, Q2 and `Probes before handoff`) locks five probes: (i) walk components rendering a text item as text (explicitly *"probe owned by the switch leaf"*, absent from `page-data-spine-rerecord`), (ii) `location-sanborn` `items` plus `groups` from one ref (absent from `page-data-derivation` / `custom-and-status-page-data`), (iii) template member image identity and `alt` where `by_page` has no reader (absent from `page-data-derivation` / `page-data-build-entry`), (iv) image `source` value set mismatch between `kit/contracts.md` and `image-prop-wiring.js` (absent from `page-data-spine-rerecord` / `page-data-build-entry`), and (v) zero-unit extraction behaviour (only partially addressed in item 2 above).
    - *Consequence:* None of the six leaf plans inherit these probes, leaving known unresolved contract gaps to fail during implementation.
