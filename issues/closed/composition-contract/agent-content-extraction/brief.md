# Brief: agent-content-extraction

## What
The extraction agent writes each component entry from the normalized authority sources, the component Props, overrides, image bindings and the section's candidate binding, all injected into the worker's allowed reads. Scripts check function only:
- After extraction this leaf invokes candidate-binding-check's common contract on each extracted entry: independent source inventory with relationships, resolved N:1 bindings, Props fit, no blank shown value. (B)
- The rendered check covers typed payloads on a real fixture build read through `inputs.dist_root`. (B)

Every page unit is dispatched. The writer picks the structure its content needs. SECTION_SHAPE_MISMATCH and the writer-pattern selector stop being gates. The #165 repairs land. Downstream consumes the approved saved revision.

It consumes:
- From section-content-authority: the shared normalizer and consumer IDs. Extraction parses each listed source separately and stores entries by consumer ID.
- From candidate-binding-check: the candidate binding each worker receives, and the common function-check contract and source inventory builder invoked after extraction. (B)
- From dist-root-binding: the published build record and `inputs.dist_root` of the fixture build, the only built folder the typed rendered check reads. (B)
- From log-facts-reader: per-unit results in log frontmatter, read through the shared reader. A missing unit becomes a finding, never a self-certified completion.

## Why
#139, #153, #154, #157, #165: regex projectors and strict writer patterns reject or flatten real content (price lists, feature rows, galleries), halt on form mismatches, and skip units through a review-only rule.

## Done-criteria
1. Every page unit is dispatched to dev-extract-batch. The script-dependency and review-only dispatch rule is gone.
2. A price list, feature rows, a table and gallery framing written by the writer reach the page data as structured entries, never flattened into prose.
3. After extraction, each of these fails with a named finding: a dropped source block, a price detached from its service, reordered steps, a lost link target, a caption separated from its image, a missing, overlapping or ambiguous N:1 binding, a Props type mismatch and a blank shown value. Comments and authoring metadata are not counted as source content.
4. A unit missing from the worker's log facts appears as a finding to repair or an operator disposition.
5. A case that used to raise SECTION_SHAPE_MISMATCH or a selector gate now completes extraction, and its form question appears as an agent finding.
6. Each #165 repair shows a failing case before and a passing case after: a section H2 kept when an H3 follows directly, anchor comments never become content, the hero is found by its declared role, and an H1 never becomes the subheadline.
7. Downstream phases read the approved saved revision. Re-extraction shows a diff against it and reruns the checks.
8. Writer guidance lets the writer choose tables, feature rows, gallery framing and lists, using a few canonical examples instead of a mandatory pattern table. A real component library gap is routed to the design owner.
9. One real extraction run on the fixture family is recorded through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), and replayed as spine stage 6. Stage 7 runs real. The script-extractor stand-in is deleted from the spine (`bun run hooks:selftest`). (A,B)
10. render-paragraph-coverage reads typed payloads (price list items, feature rows, table cells, gallery captions, scalar props) from built HTML, not only prose blocks above the prose floor. In the spine it reads a real fixture Astro build of the stage 10 pages through `inputs.dist_root` (stages 11 and 12). (B)
11. A scalar that the extraction check passes but the page drops during rendering turns the spine red at stage 12. (B)
