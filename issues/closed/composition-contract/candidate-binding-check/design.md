# Design: candidate-binding-check

## Binding decisions, verbatim

### From composition-contract chart fork shape-acceptance (Accepted writer shapes), Taken

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.
- Who fills blocks (1a): the extraction agent writes each component entry from the normalized authority sources, the component Props, overrides and image bindings, all injected into the worker's allowed reads (dev-extract-batch SKILL.md:21-24,51-57). No per-role regex projector. Every page unit is dispatched (script dependency and review-only rule retired, compute-content-batch-assignments.md:99-107). Authority Taken rules for ordered sources, scalar conflicts, canonical ownership and consumer IDs stay.
- Function checks after extraction: independent source inventory (comments and authoring metadata excluded) bound to consumer and payload fields, keeping relationships (price to service, step order, link targets, caption to image). A missing unit is a finding to repair or an operator disposition, never self-certified. Resolved N:1 unit bindings, missing/overlap/ambiguity fail. Props type fit. No blank shown value. Rendered check extended to typed payloads (render-paragraph-coverage INDEX.md:19-23,45-47). The 50%/90% key census (finalize coverage.md:59-64) is replaced for this purpose.
- Design time (1a from Round 13): the composer supplies a candidate binding per section and the same function check runs on it, across every page in a family, not 2-3 samples (template-composition.md:62-69). Build rechecks real output.
- Removed or turned into agent findings: SECTION_SHAPE_MISMATCH (extract-template-family.ts:438-447, only together with the new checks), writer-pattern selector as a gate. Pending their own forks under this lens: CTA position, background parity, Check 16 background substring, required eyebrow.
- Dynamic content (2a): writer chooses the structure the content needs (tables, feature rows, gallery framing, lists), wireframe role is a hint. write-content/kit/contracts.md:331-342 and kit/templates.md:289-296 change with the consumer contract. Writer guidance uses a few canonical examples, not a mandatory pattern table. Composer picks approved blocks around the written structure. A real library gap routes to the design owner, never flattened into prose.
- Repairs inside the leaf: section H2 kept when H3 follows directly (#165), anchor comments never content, hero found by declared role (finalize coverage.md:76-78), H1 never the subheadline.
- Saved data: downstream consumes the approved saved revision. Re-extraction shows a diff and reruns checks. No promise of identical regeneration. Byte-identical golden fixtures stay only for deterministic checkers (verify-extract-template-family-fixtures.ts:97-115).
- Pending pre-handoff measurement (chosen prototype, scratch code discarded): agent extraction on Stopsol's 21-page SERVICE family, measuring source preservation, rendered structured content, repair rate, tokens and elapsed time against the script.

Foreclosed: strict canonical patterns (2b, Round 13); per-role regex projectors as the extraction method (13b 1b); plan-decided format (13b 2b); self-certified omissions; flattening structured content to prose to fit a block.

### From composition-contract chart fork role-fields (Required eyebrow and CTA fields), Taken

Operator 2026-10-06: Round 14 "1 - I like the eyebrows on service pages, because we can make h1 titles small and make them eyebrows. Then the main headline can be something persuasive ... What I don't like is those eyebrows everywhere, because that screams AI designed this | 2a | 3a |", Round 14b "1a | 2a | 3a - They don't have to be just catchy sentences. It can be something short that can even contain keywords, it just has to be more persuasive and not bland. | 4a |".

Reason (operator): a small keyword H1 with a persuasive display line reads better than a bland title, and labels on every section look machine-made.

- Required fields (14 1a): what the approved design shows is required, learned from the approved source by the composer before output and recorded in the candidate binding. An optional Prop shown in the approved design is required on that page. Link CTA needs label and target. Form CTA needs submit label and action, never a fake href. Replaced: role-wide hero eyebrow/subheadline and cta ctaText/ctaHref requirements, §G table (dev-build-astro kit/contracts.md:336-346), finalize coverage.md Step 4.1 page-type logic, key-based hero lookup. Readers change together (section-contract.js:134-142, generate-emdash-block-map.ts:137-148, block-map.json:221-229,363-375, scan-section-shape-alignment.test.ts:101-105). Unrelated checks stay (other roles' payloads, unreadable data, approved hero presence). L06 purpose kept by the page-specific check.
- Small-H1 hero (14b 1a): on any detail page with a keyword H1 (service, location, industry, solution) when the design picks it. The H1 is the canonical title (write-content/kit/contracts.md:254-256) rendered small. The display line is a paragraph styled large, optionally inside hgroup, never an H2 for size. The approved component must render the bound title as H1. Function checks: real heading semantics, 4.5:1 contrast for small text, usable at 200% zoom. H1 and display line clearly about the same page (Google may use prominent text as the title link). H1 purity checks the bound H1 value, not prop names (section-contract.js:175,182-193,221-230, docs/validation.md:59). A prop named eyebrow stays legal.
- Display line source (14b 3a): the writer's hero hook becomes the display line, the value proposition the supporting text, the CTA line the button label when the design shows a button (service-page.md:184-198). Operator: it can be short and may contain keywords, it must be persuasive, never bland. Writer guidance changes accordingly. Props never replace a missing writer line, revising closed hero-subheadline design.md:14-16 for these two writer values. page-composition.md:124-125 keeps the approved split treatment with words per page.
- Eyebrow restraint (14b 2a): the framework stops forcing section eyebrows. Writer prep no longer emits client-gallery and service-area-grid eyebrows (extract-unit-specs.md:200-226, templates.md:310-357). Service-area-grid framing no longer requires one (composition-validator.md:233, verify-canonical-section-coherence-fixtures.js:72-101, canonical-sections client-gallery.md:18-29,75 and service-area-grid.md:19-26,75,92, docs/canonical-data-sources.md:52-54, section-shape-contract.ts:119,125-129 and .md:53-55,65). Canonical framing ownership otherwise stays. The impeccable ban (craft-floor.md:34, finish-reviewer.md:30, documenter.md:27) allows the small-H1 hero. Extra labels are a design-review finding, never a HALT. routing.md:23 detector hits are judged against approved use.
- Producers (14 2a): writer owns H1, display line, supporting copy and any CTA it authors. Composer carries approved visual literals by the component's real prop names (custom Step 6b gains eyebrow-label and CTA, template workers receive approved component/design evidence). Shared family literals allowed, per-page copy stays per page. Literals built into the approved component stay there. Extraction reports missing or conflicting values, never invents. First markdown link is never automatically the CTA.
- Existing designs (14b 4a): the new hero and restraint apply to new designs. Approved designs, including Stopsol, stay unless the operator orders a revision.
- #155 targeted route (14 3a): new fork in workflow-point-repairs.

Foreclosed: page-type required-field table (14 1b); extraction deriving literals from the design (14 2b); route fix in this chart (14 3b); service-only small H1 (14b 1b); hard eyebrow ban (14b 2b); separate writer headline field (14b 3b); silent revision of approved designs (14b 4b); H2 used for size.

### From composition-contract chart fork authority (Section content authority), Taken

Operator 2026-10-06 Round 12 verbatim: "q1 a | q2 a | q3 a |".

Reason (operator): recommended options. Smaller change for existing plans, one render path, data keys that never move.

- Q1 (1a): `content_source` (custom) and `content_mapping` (template) accept one ID or an ordered nonempty list of writer section IDs. A props-only marker is a third exclusive branch beside `dataSource`. Empty list is invalid. Writer and canonical never mix.
- One shared normalizer turns each declaration into one internal union (writer sources | props-only | canonical). Every reader uses it: rules 13 and 19, Gate 11, validateOrphan, vocabulary emission, composition-slot-audit (test-audit-design-impeccable composition-slot-audit.md:64-65,75, telling missing from conflicting), extraction, coverage, assembly.
- Extraction parses each listed source separately, keeps heading and unit boundaries, then projects the ordered groups into one component entry. Scalar conflicts need an approved framing value or a named projection. Shape-acceptance decides valid projections.
- Consumer counts are per writer-source edge. Props-only counts zero. A shared source inside a combined consumer needs a resolved slice binding, ambiguity reported before projection. Real N:1 checks stay.
- Conditional combined section with one source present and one missing is a named problem, never a silent skip.
- Q2 (2a): a props-only section gets a normal component entry (consumer key, component, resolved props, blocks may be empty). Gate 8 Props check (composition-validator.md:215-221) is extended to props-only inputs with item fields and count. Related-links and service-area framing ownership rules still apply (:222,233).
- Q3 (3a): each local writer or props-only composition section gets a stable consumer ID, unique per page or template. Extraction, coverage, vocabulary and assembly store and read by it. Sources and H3 slices are input bindings. Existing simple keys are kept as IDs at migration. Canonical sections keep their shared dataset identity. Media assignments join on the consumer ID.
- Done-criteria: two-source component renders both bodies in order, reversed order flips them, unknown or duplicate source fails, removed assignment exposes the orphan, props-only stats band beside a real consumer leaves one consumer, empty stats payload fails Props validation, writer-plus-override stays a writer consumer, combined consumer sharing a source with another consumer, two instances of one component, stale vocabulary mapping fails.

Foreclosed: one source per section; merged_sources annotation; props-only inferred from required_fields; separate authority object (1b); props-only rendered without an entry (2b); source-derived keys (3b).

### Scope of these decisions in this leaf
- From shape-acceptance: "Design time (1a from Round 13)" and the complete function-check contract from "Function checks after extraction" (independent source inventory, relationships, resolved N:1 bindings, Props fit, no blank shown value), which the same check applies at both stages. (B) Excluded to agent-content-extraction: who fills blocks, producing extracted entries and invoking this contract on them, the rendered typed-payload check, SECTION_SHAPE_MISMATCH and selector removal, writer dynamic content, #165 repairs, saved revisions. (B)
- From role-fields: only "Required fields (14 1a)". Excluded to hero-role-fields: small-H1 hero, display line source, eyebrow restraint, producers, existing designs.
- From authority: consumer IDs key the binding. Everything else in authority belongs to section-content-authority.
- This leaf owns the candidate binding shape, the source inventory builder and the shared function-check module. agent-content-extraction, hero-role-fields and action-function-checks consume them. (B)
- Proposed as a prerequisite leaf by the door (shapes.md: a part the producer can merge with its own proof). It lets hero and action checks proceed without waiting on log-facts-reader.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets, backend or outside calls besides one real composer model call.
- This leaf changes composer instructions. It runs one real composer call through the check, names the property proved (shown props learned from the approved source, every inventory unit bound with its relationships kept), and records spine stage 2. The call runs through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). Recordings are re-recorded, never hand-patched. (A,B)
- The inventory is built from the writer sources, never from the binding. A binding cannot certify its own completeness. (B)
- Writer and checker share one rule: the composer instructions state the required-means-shown rule, and the check imports the same definition.
- The family-wide check is group-size dependent. It is tested on a real-size fixture family where every page passes, and on the same family with one page missing a shown value, which must fail on that page only.
- Fixtures that encode the role-wide table are false after this change. Delete each with its reason. The L06 purpose stays covered by the page-specific check.

## Leaf architecture
Owned surfaces:
- `design-create-compositions`: page-composition.md and template-composition.md (:62-69) composer steps, kit/contracts.md binding shape, finalize/composition-validator.md calling the check.
- One function-check module, exported for agent-content-extraction. Location is the implementer's choice inside `.claude/skills/`.
- Required-field readers: dev-build-astro kit/contracts.md:336-346 (§G table), finalize coverage.md Step 4.1, section-contract.js:134-142, generate-emdash-block-map.ts:137-148, block-map.json:221-229,363-375, scan-section-shape-alignment.test.ts:101-105.
- One source inventory builder over normalized writer sources, exported beside the check. (B)
- The spine test under `.claude/hooks/tests/` (stage 5), created here if absent. (B)

Interfaces:
- Binding: `{ consumer_id, sources, component, props: { <prop>: <source ref | literal> }, shown: string[] }`.
- `SourceInventory: { consumer_id, units: { id, kind, source_ref }[], relations: { kind: price-of | step-order | link-target | caption-of, from, to }[] }`, built by `buildInventory(normalizedSources)`. (B)
- `checkBinding(binding, inventory, componentProps, page) -> Finding[]`, where a finding names page, consumer ID, prop or unit, rule and producer. Rules: unbound unit, broken relationship, N:1 missing, overlap or ambiguity, Props misfit, blank shown value, unresolved link, asset or path. agent-content-extraction calls the same function with an extracted entry in place of the candidate props. (B)

Exclusions: extraction, hero rendering, action reachability, family membership.

Dependencies: section-content-authority (normalizer and consumer IDs).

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
