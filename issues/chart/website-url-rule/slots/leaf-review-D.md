# Leaf review: website-url-rule issue (slot D)

Disagreements only. Paths under `.claude/` unless stated. Facts read 2026-11-14, most through a read-only helper that returned quoted lines (marked h). No paid or model call run.

## Named points

### 1. Correction BR-1

Verdict: the reason is true. The correction is valid but keyed on the wrong thing.

- True: the recorded prep consumed `has_child_pages: true` for `/services/` and for `/` (h: `hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/.../unit-specs/services.yaml`, and `happy/01-prep/transcript-child.jsonl`). Both fixture IAs are flat `## Page Inventory` lists with no tree characters. No skill writes a `## Page Inventory` IA. All five arch-create-ia templates write `## Page Hierarchy`.
- Problem: criterion 5 switches on the heading ("when the IA has a Page Hierarchy tree", "only a Page Inventory list"). `parseIaRows` has a third input: neither heading, where it scans the whole text (`skills/write-content/scripts/map-unit-types.ts` `parseIaRows`). Real IAs land there. The Buffalo IA titles its tree "Site Tree Diagram" (my build-routes notes, Q3 evidence), and three arch-create-ia process checklists plus the audit pack ask for that heading (h: `kit/process-local.md`, `process-national.md`, `process-ecommerce.md`, `test-audit-deliverable/libraries/rules/architecture.md`). The criterion does not say what that input gets.
- Better fix, same size: switch on the rows, not the heading. If any parsed row carries a tree prefix, nesting decides. If no row carries one, URL descent decides. A flat list has only `- ` bullets, so the recordings keep their values, and a tree under any heading gets the tree reading.

### 2. Recordings left as they are

- url-rule, `site-architecture-guide.md`: sound, with the fact corrected. Only the `planning-national` route loads the guide, through `planning/content-cluster-mapping` (h: `skills/test-audit-technical-seo/SKILL.md` context_loading targets). The national recorded outputs hold no `/services/` URL, and the schema-spine trigger does not name libraries. The design says "the schema-spine producers load" it. That should read "the national producer".
- build-routes, `schema-recommendations-template.md`: not sound.
  - The recording's own trigger says "any change to the kit template" (h: `hooks/tests/fixtures/schema-spine/recordings/README.md`, Re-record trigger). The design admits the trigger names it and still leaves the recording.
  - Standing-design's recorded-output rule lists templates as a model-facing input that calls for a fresh call.
  - The edit touches what the producer-local output contains: `/services/drain-cleaning/` URLs and the breadcrumb parent.
  - Fix: either the leaf re-records the producers that load the template, with a grant, or the template edit moves out of this leaf. Rewording the README trigger to fit is weakening a pin and would be the operator's.
- build-routes, schema-spine worker and `page-assembly.md`: sound. The worker assembled static pages only and the changed steps apply to named families.
- context-delivery: sound. The test replays stored deliveries against a stored verdict and pins no file content.
- Missing from the design's check: it examines only schema-spine and context-delivery. These recordings also ran stages whose instruction files criterion 6 edits, and the design does not mention them:
  - composition-spine `page-planner`, `design-compose-batch` and `stage-2` (design-create-compositions `SKILL.md`, `kit/contracts.md`, `prep/page-planner.md`).
  - composition-spine `write-content` and client-voice-spine website `01-prep` (write-content `kit/templates.md`, `kit/quickref.md`, `prep/init-manifest.md`, `prep/extract-unit-specs.md`).
  - composition-spine `stage-6` (dev-build-astro `libraries/content-separation-patterns.md`, `prep/shared-data-prepass.md`, if that stage loads them).
  - Their READMEs carry no trigger, but standing-design says an input with unknown effect is investigated, never silently reused. The design needs one line per recording, as it gives for schema-spine. I did not verify which stage loads which file.

### 3. Recordings redone

- url-rule grant: bounds and pin are right (opus 5.5 medium, at most 3 sessions, matches `keyword-intent/meta.json`).
- Missing recording: the national route. The rule's largest behaviour change is there (3 to 4 levels down to 2, feature pages at `/solutions/<s>-<feature>/`), and no criterion shows a model following it. Signpost 5a asks for a recorded run for model behaviour. Either add one national recording and raise the bound, or name national as unproven in the brief.
- build-routes grant: bound is right. The pin (sonnet medium, the script's own) is a reading of the operator's N1 answer, which asks for opus 5.5 medium. The reading is defensible, since another pin makes a different recording, but it should be shown to the operator, not settled by A.
- build-routes criterion 4 pins a model-written file name, `src/pages/[...SERVICE].astro`. The stage-10 inputs hold two spellings of the family: `template_type: SERVICE` in a yaml and a lowercase `templateType` starting `service` in `composition.json` (command: grep over `hooks/tests/fixtures/composition-spine/recordings/stage-10/inputs/`). Criterion 1 says "the template type" without naming the record. Name the record in criterion 1, and let criterion 4 say "the step-2 file for the fixture's family".
- `hooks/tests/fixtures/composition-spine/scripts/capture.ts` names the old path `services/[...slug].astro` in its stage-10 block (final log line; I did not read its copy step). It is not in the leaf's owned surfaces. Add it, or the re-record may store nothing.

### 4. url-rule criterion 2 and its test

Verdict: not provable as worded.

- "States a URL depth number" cannot be told apart from text that stays. Hits from one grep over `skills/arch-create-ia` (`[0-9] levels`, `depth`): 60 lines, including
  - nav and layout: `kit/quickref.md` "consistent depth", `kit/contracts.md` "same depth level should align vertically";
  - taxonomy depth, which Q6 keeps: `libraries/ecommerce-ia-guide.md` "Flat, 1 level", "4 levels", `subroutines/mapping/product-catalog.md` "subcategory depth to one level";
  - content depth: `libraries/content-hub-guide.md`, `national-keyword-guide.md`;
  - click depth, which Q7 keeps: `site-architecture-guide.md` Site Depth, and `r1-r7-execution-method.md` "site depth mostly within 4 levels".
- "Hybrid" also names a business model (`subroutines/detection/business-scope.md`), not only the product URL strategy.
- `kit/process-national.md` and `process-ecommerce.md` "IA Depth: 3-4 levels" and "3-5 levels" are ambiguous. The brief must say whether they go.
- "Each file that stated one of these carries a pointer" needs a list of which files stated one. That is the hand-copied list the design forbids.
- Fix: the criterion names the exact forms the test refuses: `max_depth`; "N-level URL"; "URLs max N levels"; a path with a segment after `/services/`; `/shop/[cat]/[product]`; the Hybrid and Hierarchical rows of the URL strategy table. The pointer clause becomes "every file that mentions URL depth points to the URL Rule". The kept-URL example is safe only because `kit/contracts.md` is exempt, so the criterion should say kept examples live only there.

### 5. Parallel with no `blocked-by`

Verdict: one dependency is missed. url-rule should be `blocked-by: [build-routes]`.

- The url-rule design says an IA with root services built before build-routes lands "stops at the href gate". That makes every new local build fail between the two merges.
- It also says the hub's `has_child_pages` is then false, "the same as today". That is wrong. Today a `/services/` hub over `/services/<x>` gets true (h: recorded `has_child_pages: true` in the client-voice-spine `services.yaml`). With root services and URL descent it gets false, and the hub page silently loses its Overview section (`skills/write-content/subroutines/units/custom-page.md` Step 6).
- build-routes alone on main is harmless: the rest route file emits writer-manifest routes, which works for today's shape too. Landing it first removes both gaps at no cost.

## Other disagreements

- Criteria that name a test file, an assertion or repo health (shapes.md, Preflight and validation, implementer-audit paragraph):
  - url-rule 6: "`keyword-intent.test.ts` passes ... a new assertion there".
  - url-rule 7 and build-routes 7: lists of test files plus `bun run hooks:verify`.
  - build-routes 4: "`composition-spine.test.ts` stage 11 builds from the new file".
  - build-routes 5: "A new case in `hooks/tests/map-unit-types.test.ts`", "The existing inventory hub case keeps passing".
  - Each needs restating as the observable result. Criteria 7 claim repo health outside the leaf.
- build-routes criterion 2 cannot be met inside ownership. `skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` builds `/${collection}/{slug}` and belongs to the excluded EmDash leaf. `test/route-source-fixtures/fail-template-href-from-slug/` holds `/services/${other.slug}/` on purpose. The criterion needs both exclusions.
- build-routes criterion 1, "a later family whose param clashes gets a numeric suffix": not in build-routes Taken Q1. It adds an order-dependent rule that parallel batches must apply the same way. Taken's final check asked only for names that stay distinct, and a clash already fails loudly as two files with one name.
- BR-1 changes a Taken answer. The fork record needs the correction, not only the design.
