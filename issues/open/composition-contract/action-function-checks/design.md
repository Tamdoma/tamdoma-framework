# Design: action-function-checks

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From composition-contract chart fork cta-placement (CTA position), Taken

Operator 2026-10-06: Round 15 "1a |".

Reason (operator, recommended option): actions are checked for function, position and presence follow the approved design and the agent's purpose review.

- Remove CTA-terminal (rule 17) and CTA_TERMINAL_MISSING: kit/contracts.md:318, kit/quickref.md:52, build/page-composition.md:158, build/template-composition.md:179-182, finalize/composition-validator.md:241,301,326. No universal CTA presence rule replaces it. Revises delivered L05 compositions-rules D3 (closed issue website-build-contracts/compositions-rules brief (lines 4,11)). Geo, orphan and background checks keep their own forks.
- Function checks on every action the approved design shows, learned from approved evidence before output, on every dispatched family page:
  - Links: label and target kept as a pair, no blank or placeholder target, internal routes and fragments resolve, rendered activation reaches the destination. A real fragment is not a placeholder.
  - Phone/email match the business source. That does not prove calls or mail arrive.
  - Forms reuse form-integration stages (structure :24-32, provenance :63-79, consented delivery :81-123, browser :138-152). No provider call in composition finalize. Unproven delivery is recorded as unverified, not as an unwired form.
  - Conditional actions are checked where their condition applies. A required action must be present after conditions resolve. An optional action absent under its condition is not a defect.
- Agent review compares the design's actions with the page purpose. A missing needed action goes to the design owner or the operator. The composer never invents a closing CTA or certifies completeness from its own output.
- Landing pages keep their wireframe conversion path (arch-design-landing-wireframe path-mapping).
- Fixtures: verify-composition-rules-fixtures.js:55-63,126-130,163-185, verify-canonical-section-coherence-fixtures.js:174-179, test/aggregation.test.ts:58-69. Done cases: early form then details passes, action only in hero passes, policy page without sales CTA passes. Missing approved action, placeholder target, broken internal link and unwired form fail.

Foreclosed: universal next-step requirement (1b); CTA section anywhere (1c, seed #140 repair); presence HALT by page-type list.

### Scope of these decisions in this leaf
- All of cta-placement Taken is in this leaf except "Agent review compares the design's actions with the page purpose". That review belongs to finished-site-review (surfaces Taken 2a lists "missing needed actions (cta-placement Taken)"). This leaf waits for that review so that removing the form gate keeps the function it protected.
- Geo, orphan and background checks keep their own owners.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or outside calls. No provider call is made.
- "Rendered activation reaches the destination" is browser behavior. It is proven on a built fixture page with Playwright (headless Chromium, trace on, no video). The report records the artifact path. Other criteria are proven at the validator boundary on fixture compositions.
- This leaf changes composer guidance (CTA rule). It runs one real composer call through the check, names the property proved (no invented closing CTA), and re-records spine stage 2 through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (A,B)
- Fixtures that expect CTA_TERMINAL_MISSING are false after this change. Delete each with its reason: verify-composition-rules-fixtures.js:55-63,126-130,163-185, verify-canonical-section-coherence-fixtures.js:174-179, test/aggregation.test.ts:58-69.

## Leaf architecture
Owned surfaces:
- Rule removal: kit/contracts.md:318, kit/quickref.md:52, build/page-composition.md:158, build/template-composition.md:179-182, finalize/composition-validator.md:241,301,326.
- Action function check, reusing candidate-binding-check's module and `_shared/subroutines/validation/form-integration.md` stages (:24-32, :63-79, :81-123, :138-152).
- The spine test under `.claude/hooks/tests/` (stage 9). (B)

Exclusions: the agent purpose review (finished-site-review), landing wireframe path-mapping (kept as is), the closed L05 brief (revised by decision only, not edited, since a leaf may not touch the issue tracker).

Dependencies: candidate-binding-check, finished-site-review.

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
