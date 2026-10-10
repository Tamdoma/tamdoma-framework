# Design: family-membership-resolver

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From composition-contract chart fork family-membership (Template family membership), Taken

Operator 2026-10-06: Round 17 "1a | 2a | 3a".

Reason (operator, recommended options): the approved composition says which pages use a template, writer labels never move a page, and a missing or doubled page stops before anything is built.

- Authority (1a): approved template composition `pages[]` owns family membership. The planner hands the composer the complete member list (template-composition.md:184-220 example gains `pages[]`, contract contracts.md:167-173). Custom compositions and an explicit SECONDARY list complete the assignment. Missing composition never means SECONDARY. Writer `page_type` and IA pageType never decide membership.
- One shared resolver feeds every reader: extract-template-family.ts:72-76,526-579 (or its agent-extraction replacement), compute-content-batch-assignments.md:81-89,132-147, compute-batch-assignments.md:51, composition-validator.md:59-65,204-207, verify-composition-rules-fixtures.js:80-104, verify-composition-coverage.js:187-197,797-809,1008-1029, coverage.md:55,68-74, page-assembly.md:129-136,308-313, whole-skill-default.md:356-370 (reads writer `units[]`),550-557,896-897, composition-checks.js:170-182,410-421. Folder names and data files never add members. Section vocabulary is scoped to resolved members.
- Key (2a): writer `units[].unit_id` (slug), path and route from the writer manifest (write-content kit/contracts.md:65-68,368-375). Family job IDs stay distinct from page IDs.
- Check (3a): one complete assignment check at composition finalize, rerun on the consumed revision before extraction dispatch. Census is the approved intended page inventory, not written or complete files. Every expected unit resolves to one artifact and exactly one custom, family or SECONDARY assignment. Duplicates, two-family, custom-plus-family, empty families, unresolved files and route/output collisions fail and go to their producer. Outputs reconciled afterward.
- Navigation family routes (shared-data-prepass.md:156-164) stay a separate navigation source. Generated 404/thank-you/form-error keep their finalize producer. A writer-authored 404 needs an assignment.
- Done cases: Stopsol decoy stays custom; listed page with no writer page, unassigned page, expected unit with neither artifact nor assignment, two-family, custom/family, duplicate ID or route fail; explicit SECONDARY passes; a moved member's old family file neither renders nor counts as coverage.

Foreclosed: page_type membership; plan-owned membership with a pages[] copy (1b); route keys (2b); partial dispatch with deferred defects (3b).

### Scope of these decisions in this leaf
- All of family-membership Taken is in this leaf.
- Navigation family routes (shared-data-prepass.md:156-164) stay a separate navigation source and are not rewired.
- If agent-content-extraction lands first, its replacement extractor is a reader on the Taken list ("or its agent-extraction replacement") and this leaf rewires it. If this leaf lands first, agent-content-extraction reads members through this resolver. File overlap does not order the two leaves.
- If candidate-binding-check lands first, its family-wide check is also a membership reader and this leaf rewires it.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or backend. Outside calls are the recorded planner and composer runs only. (B)
- Done cases are proven at the real CLI boundary of the assignment check and each reader on fixture compositions and writer manifests. The decoy case uses a fixture with the Stopsol shape (a custom page whose writer `page_type` matches a family).
- Negative cases are the Taken's done cases, each tied to a criterion.
- The planner instruction change (complete member list to the composer) is a prompt change. This leaf runs one real page-planner call and one real composer call on a fixture family larger than the shape sample, through `batch-lane.ts fit` and the assignment check. The property proved is that every member reaches the composer's `pages[]`. It records spine stage 1 and re-records stage 2. Both runs go through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (A,B)
- A hand-written complete family passed to the composer does not prove the planner transport. (B)
- Byte-identical golden fixtures stay only for deterministic checkers.

## Leaf architecture
Owned surfaces:
- One resolver module every reader imports. Location is the implementer's choice inside `.claude/skills/`.
- Readers from the Taken list: extract-template-family.ts (:72-76,526-579), compute-content-batch-assignments.md (:81-89,132-147), compute-batch-assignments.md (:51), composition-validator.md (:59-65,204-207), verify-composition-rules-fixtures.js (:80-104), verify-composition-coverage.js (:187-197,797-809,1008-1029), coverage.md (:55,68-74), page-assembly.md (:129-136,308-313), whole-skill-default.md (:356-370,550-557,896-897), composition-checks.js (:170-182,410-421).
- template-composition.md example and contracts.md (:167-173) gain `pages[]`.
- Planner handoff: design-create-compositions/subroutines/prep/page-planner.md (`template_types` :97-105, `content_files` :171, `_batch-assignments.candidate.yaml` and manifest :117-175) gains each template unit's complete member unit IDs, routes and source refs beside the samples. design-compose-batch SKILL.md `batch.units` reads (:22-24) gain the member list. (B)
- Writer manifest key: write-content kit/contracts.md (:65-68,368-375), read only.
- The spine test under `.claude/hooks/tests/` (stages 1 and 4). (B)

Interfaces:
- `resolveFamilies(compositions, writerManifest) -> { families: Record<familyId, unitId[]>, custom: unitId[], secondary: unitId[] }` or a named assignment error listing every failing unit and its producer.
- Family job IDs stay distinct from page IDs.
- Planner template unit: `{ unit_id, unit_type: template, members: { unit_id, route, source_ref }[], content_files: <2-3 samples> }`. (B)

Exclusions: navigation sources, generated status pages, extraction method.

Dependencies: none.

## Composition chain spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort. Sonnet 5.5 passed the tier check and Haiku fails it (record: the 2.1.292 launcher proof (verifier-boundaries chart)). Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched. (B)

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Planner handoff: manifest and batch assignments carry each family's complete member unit IDs, routes and source references, separate from the 2-3 shape samples (B) | family-membership-resolver (B) | Replay of a recorded real page-planner run on the fixture family, with `batch-lane.ts fit` context accounting. Until it lands, the committed manifest fixtures stand in and are labelled hand-written. (B) |
| 2. Writer and composer output: writer manifest `units[]`, section content, approved compositions with authority declarations, consumer IDs, template `pages[]` and candidate bindings | outside (model) | Replay of output recorded from one real writer and composer run on the fixture family. The composer reads the stage 1 handoff. Until the first leaf that changes writer or composer instructions records that run, the committed composition fixtures stand in and are labelled hand-written. (A,B) |
| 3. Authority normalizer: every declaration becomes one union (writer sources, props-only, canonical), consumer counts per writer-source edge | section-content-authority | real (B) |
| 4. Family resolver and complete assignment check | family-membership-resolver | real (B) |
| 5. Design-time function check over every family member page: independent source inventory and relationships, resolved N:1 bindings, Props fit, no blank shown value, links, assets and paths resolve (B) | candidate-binding-check | real |
| 6. Extraction agent writes component entries | agent-content-extraction | Replay of output recorded from one real extraction run. Until it lands, the current script extractor runs here as the stand-in. (B) |
| 7. Post-extraction function check: the same contract as stage 5, applied to extracted entries (B) | agent-content-extraction invokes candidate-binding-check's contract (B) | real |
| 8. Hero checks: shown-required hero values present, bound H1 purity, H1 rendered as H1 | hero-role-fields | real (B) |
| 9. Action function checks: link label and target pairs, internal routes and fragments resolve, phone and email match the business source | action-function-checks | real (B) |
| 10. Assembly worker (dev-assemble-batch) reads entries by consumer ID and writes pages (B) | section-content-authority (B) | Replay of a recorded real assembly worker run on the changed consumer-ID input contract. Until it lands, committed page fixtures stand in and are labelled hand-written. (B) |
| 11. Fixture Astro build of the stage 10 pages. The build publishes its output folder as `inputs.dist_root` through dist-root-binding's contract. (B) | agent-content-extraction (B) | real build (B) |
| 12. Rendered typed-payload coverage: render-paragraph-coverage, extended to typed payloads, reads the stage 11 output through `inputs.dist_root` (B) | agent-content-extraction (B) | real. A scalar that disappears during rendering turns the spine red even when the extraction data passes. (B) |

Rule owners:
- section-content-authority owns the authority declaration union, the consumer ID rule and the assembly input join. Composer instructions, assembly worker instructions and the validator change in that leaf. (A,B)
- family-membership-resolver owns the planner-to-composer member handoff and the resolver. (B)
- candidate-binding-check owns the candidate binding shape, the required-means-shown rule and the complete common function-check contract, including the independent source inventory and relationships used at both stages. agent-content-extraction produces extracted entries, invokes that contract after extraction, and its worker instructions state the same rule. (B)
- agent-content-extraction owns the typed rendered coverage check (stages 11-12). (B)
- hero-role-fields owns the small-H1 hero rule. Writer guidance and the hero check change in that leaf.
- action-function-checks owns the action function rule. The composer instruction never to invent a closing CTA changes in that leaf.

Built-site checks (declared-surfaces-contrast, finished-site-review) read `inputs.dist_root` from the build owner. They are not stages of this spine and prove themselves at the browser boundary.
