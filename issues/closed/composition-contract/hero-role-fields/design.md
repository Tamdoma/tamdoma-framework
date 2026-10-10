# Design: hero-role-fields

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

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

### Scope of these decisions in this leaf
- From role-fields: small-H1 hero (14b 1a), display line source (14b 3a), eyebrow restraint (14b 2a), producers (14 2a), existing designs (14b 4a). Excluded: required fields (14 1a) belong to candidate-binding-check. The #155 targeted route (14 3a) belongs to apply-change-routes in workflow-point-repairs.
- The closed hero-subheadline design.md:14-16 is revised for the two writer values named in the Taken.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or outside calls besides one real writer and composer run.
- Heading semantics, contrast and 200% zoom are browser behavior. They are proven end to end on a built fixture page with Playwright (headless Chromium, trace on, no video), and the report records the artifact path.
- This leaf changes writer and composer instructions. It runs one real call of each through their consumers and checks, names the property proved (hook as display line, literals carried by prop name), and re-records spine stage 2 through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (A,B)
- Writer and checker share one rule: the writer guidance states the H1 and display-line rule that the hero check enforces.
- Fixtures that require eyebrows are false after this change. Delete each with its reason.

## Leaf architecture
Owned surfaces:
- `write-content`: kit/contracts.md:254-256 (H1), service-page.md:184-198 (hook, value proposition, CTA line), extract-unit-specs.md:200-226, templates.md:310-357.
- `design-create-compositions`: page-composition.md custom Step 6b and :124-125, template worker evidence, composition-validator.md:233.
- Canonical sections client-gallery.md (:18-29,75) and service-area-grid.md (:19-26,75,92), docs/canonical-data-sources.md:52-54, section-shape-contract.ts (:119,125-129) and .md (:53-55,65), verify-canonical-section-coherence-fixtures.js:72-101.
- `dev-build-astro` section-contract.js:175,182-193,221-230 and docs/validation.md:59 (H1 purity).
- `test-audit-design-impeccable` craft-floor.md:34, finish-reviewer.md:30, documenter.md:27, routing.md:23.
- The spine test under `.claude/hooks/tests/` (stage 8). (B)

Exclusions: required-field rule and binding shape (candidate-binding-check), extraction method (agent-content-extraction), revision of existing approved designs.

Dependencies: candidate-binding-check.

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
