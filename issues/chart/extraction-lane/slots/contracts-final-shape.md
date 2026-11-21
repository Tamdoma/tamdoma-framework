# Proposed final shape: extraction-lane contracts (A's picks, round 1)

A's picks under full autopilot after slots/map-merged.md and rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md. Lines marked **[changed]** differ from the merged map.

## Picks

1. #746: add `contracts: kit/contracts.md` under dev-build-astro `kit:`. The existing `context-paging-walk.test.ts` guards route renders; real batch headroom stays with `batch-lane.ts fit` at prep and create (B R1) **[changed: no claim that the suite proves every batch size]**.

2. #749 items 1 and 7: one shared predicate in `_shared/libraries/binding-resolution/index.js`, called by `check-extracted-entries.js` and `section-contract.js` `shownFieldErrors`. A blank ref-bound shown non-heading prop passes only when another prop of the same section carries non-heading body text from the same source; a blank shown heading always fails. The writer-backed caller (entry checker) also keeps #749.1's obligation that the writer's H1/H2 text appears in an entry prop outside `blocks`, so a wrong heading with a valid body fails (B R2) **[changed]**. Each caller builds the predicate's evidence from what it has; the coverage gate runs on data finalize already certified. **[changed]** Gate 12 `checkBinding` is not a call site: at composition time a ref resolves to the whole section text (#749 Observation), so Gate 12 never sees the member shape, and an omitted shown binding still fails there (B R2). The design kit sentence Buffalo added to `design-create-compositions/kit/contracts.md` is not ported: the composer's checker does not change, and that sentence describes extraction behavior to a composer who does not extract. The rule is stated where the extraction worker reads it: `dev-build-astro/subroutines/phases/content-extraction.md` Step 3c (which still HALTs `SECTION_FIELD_EMPTY` on any blank shown prop, D Q8) and dev-build-astro `kit/contracts.md` section G. Proof table: prose member pass, list member pass, heading-only fail, blank heading + prose fail, blank heading + list fail, intro repeats heading fail, wrong heading text + valid body fail (entry checker), all blank fail, wrong-source body fail, literal and `outside` props per-prop rule.

3. #749 items 2 to 6: one leaf each (B R4, signpost 5a one leaf per independently checkable outcome) **[changed]**:
   - `media-value-assets` (item 2): root-relative media value resolves under the public root; missing sibling still fails.
   - `loader-props-forms` (item 3): loader reads `type Props = {...}`; an unresolved named member's shape is unknown, not object. **[changed]** A Props form the loader cannot read (`A & B` with a named part, `import type { Props }`, `interface Props extends Base`) yields the existing `props-unavailable` routed to `dev-build-astro`, never a silent `{}` pass (B,D). Writer and checker share the rule: `phases/component-build.md` Step 2 states which Props forms the loader reads.
   - `variant-component-lookup` (item 4): both checkers resolve through existing `sectionComponent`; no fall-through to base Props when the selected file is bad.
   - `path-like-copy` (item 5): both classifiers, `candidate-binding.js` `looksLikeRef` and `check-extracted-entries.js` `checkLeafTargets`, use `/^(\/|\.\.?\/|#)/`; prose starting with "..." passes and a real bad target still fails through each entry point (B R3) **[changed]**. Only that hunk of Buffalo's candidate-binding.js; its #742 and #748 hunks belong to composition-contracts.
   - `joined-step-order` (item 6): `{title, body}` steps join inside one array item, order kept; reversed and swapped steps fail; `joint-step-order.test.ts` stays green.

4. #749 item 8 `check16-used-imports`: any map entry for an imported file counts used; a declared wrapper naming a map component marks it used; a genuinely extra import still fails.

5. #758 `check16-layout-follow` **[changed, B R5]**: for each composition section, check 16 resolves where it renders: in the page body, or inside a local `.astro` layout the page renders (one hop). That layout's imports and render order scope the sections it renders. Page-local import diagnostics (unresolved page imports) stay reported. Check 17 overflow reads the section file from the same scope. Fixtures: family route importing sections; member page rendering a layout that imports sections; mixed page with a direct hero and a layout-owned FAQ; layout missing a section fails; wrong order fails; layout imported but not rendered does not count; correct layout with an unresolved page import still reports it.

6. #750:
   - `finding-producer` (item 1): each finding names the producer of the wrong artifact, judged by which artifact must change (B F10): correct Props + wrong extracted value → `dev-extract-batch`; invalid authored binding → `design-create-compositions`; unreadable or wrong component → `dev-build-astro`. No `REPAIR_OWNERS` row: no dispatch sets `inputs.repair.kind: composition` (`context-build.ts` checks only when `inputs.repair` is a record; `design-create-compositions/subroutines/targeted/apply-change.md` declares no `repair` input) (A,D) **[changed]**.
   - `producer-defect-stop` (item 2, blocked by `finding-producer`, consumes its producer labels) **[changed: own leaf]**: coverage.md branches on the artifact, not the skill name (B R6): data findings stay in the data repair flow; composition and component findings stop finalize under the existing HALT protocol (`halt.md` `## Producer-Defect HALT`, `common-boilerplate.md#halt-protocol`) carrying the finding lines and the producing operation; no new HALT code; after repair the unfinished coverage operation reruns before saving.
   - `checker-command` (item 3) **[changed: own leaf]**: coverage.md states the checker command with every flag value from a declared input or named handoff field, including `--asset-root <output_path>`. Open for the plan (D X4): the checker has no unit filter, so a manifest mixing custom and template units needs either the checker to resolve each unit's composition and batch log from the manifest row, or one invocation per cohort over a cohort manifest prep publishes. Done when the stated command, run on a mixed fixture (one custom page, one template family, two batch logs) and on the offer fixture, checks every manifest unit with no input the worker invents. Proof by functional invocation, not by parsing the Markdown (B R7) **[changed]**.
   - Item 4 declined: component build runs parallel with extraction, finalize already checks built Props, and the rerun needs four undeclared inputs (A,B,D).

7. #753 `extraction-manifest-path`: extraction manifest beside `_content-batch-assignments.yaml` in the context dir, carrying top-level `output_dir: /<output_path>` on both the plain and offer branches; assembly keeps `<output_path>/manifest.yaml`; prep declares the path it publishes; `parallel.md` rewrite step and `skill-partitioning-migration.md` "Always" line name the lane path; `run-extract-worker-reads-proof.ts` reads the new path. **[changed, D X5]** The `content-extraction-coverage.md` fallback derivation is deleted: the verified finalize handoff already requires `manifest_path`, and the derivation needs workspace and project the gate does not declare. `render-coverage.md`'s derivation is correct for its lane and stays. Offers are isolated by `project_binding: offer_slug` (B R8, D Q1). Proof: `batch-lane.ts create` fixture, plain and two-offer, rendered `inputs.output_path` is the project; one unit id in both lanes keeps distinct JSON and Astro paths after assembly prep. A resumed walk needs a freshly bound extraction handoff; no lane detection is promised (B R8).

## Recordings [changed, B R9 R10, D X1 X2 X3]

Rule (A's): a family owes a re-record when its replay asserts content of model output that a changed text instructs; a family whose replay asserts a mechanism independent of that text keeps its recording as historical evidence, with the reason recorded. Changed texts in this chart: dev-build-astro kit (pick 1 adds `contracts.md`, pick 2 edits section G), `content-extraction.md` Step 3c (pick 2), `component-build.md` Step 2 (pick 3 loader), extraction prep prose (pick 7). The design kit is unchanged (pick 2).

| Family | Recorded session | Owes re-record | Leaf, blocked by |
|---|---|---|---|
| internal-gate-function (fidelity, pre-page) | dev-build-astro direct | yes | `internal-gate-function-rerecord` here: kit-contracts, shown-rule-one-definition, loader-props-forms, plus assembly-finalize status-page-schema-graph, forms-declared-by-script, form-component-wiring |
| writer-proof extract | dev-extract-batch | yes, asserts extracted structure | `writer-proof-rerecord` here: kit-contracts, shown-rule-one-definition |
| composition-spine stage-6, stage-10 | dev-extract-batch, dev-assemble-batch | yes | held assembly-finalize draft `composition-spine-rerecord` widens to stage-6 then stage-10 and adds kit-contracts, shown-rule-one-definition |
| schema-spine worker | dev-assemble-batch | yes | held draft `schema-spine-rerecord` adds kit-contracts, shown-rule-one-definition |
| gate-route-binding build-verify | dev-build-astro | yes | held draft `gate-route-binding-rerecord` adds kit-contracts, shown-rule-one-definition, loader-props-forms |
| context-delivery | dev-build-astro, batch slot | no: replay asserts the classifier accepts or refuses real deliveries, independent of kit content | none |
| unit-outcome extraction-review | extraction handoff | no: asserts outcome-store mechanics | none |
| composition-spine stage-2 and other design stages, apply-change-routes, image-slot-assignment, declared-surfaces | design-create-compositions, design-compose-batch | no: design kit unchanged | none |

Grant per re-record leaf (N1, operator-only, pending): at most 2 recorder invocations, counting every invocation that reaches a paid session whatever its outcome; at most 2 paid sessions per invocation for two-stage recorders; launcher pin unchanged; clean worktree at the head holding the blockers; one fresh evidence directory; commit only a verified set (B R10). Drafts stay in `slots/leaf-drafts/`; all wait on N1.

## Split

- `batch-kit-contracts` (#746): kit-contracts
- `extracted-entries-truth` (#749): shown-rule-one-definition, media-value-assets, loader-props-forms, variant-component-lookup, path-like-copy, joined-step-order, check16-used-imports
- `extraction-finding-owners` (#750): finding-producer, producer-defect-stop (blocked by finding-producer), checker-command
- `lane-manifest-paths` (#753): extraction-manifest-path
- `layout-import-closure` (#758): check16-layout-follow
- `extraction-recordings` (unsourced, held on N1): internal-gate-function-rerecord, writer-proof-rerecord
