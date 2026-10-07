# Design: section-content-authority

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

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
- In this leaf: authority Q1 (declaration syntax, normalizer, per-edge consumer counts, slice binding, conditional combined sections), Q2 (props-only entry and Gate 8 extension) and Q3 (stable consumer IDs, migration of simple keys, media assignments joining on the consumer ID).
- Excluded: the authority Taken sentence "Shape-acceptance decides valid projections" and the extraction agent's projection of ordered groups belong to agent-content-extraction. This leaf only makes extraction read separate sources through the normalizer, keeping heading and unit boundaries, with the existing extractor.
- The standing lens binds every check this leaf adds: the normalizer rejects declarations that cannot work (function), never a structure choice (form).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or backend. Outside calls are the recorded composer and assembly worker runs only. (B)
- Each done-criterion is proven at the real boundary of the validator, extractor or assembly worker on fixture compositions. (B) Unit tests are allowed only for the normalizer's parsing logic.
- A bug fix (stale vocabulary, orphan exposure) shows its test failing before and passing after.
- This leaf changes composer instructions (declaration syntax). It runs one real composer call on a fixture family through the validator, names the property proved, and records the output as spine stage 2 with source, revision, date and capture command. (B)
- This leaf changes the assembly worker's input contract (entries read by consumer ID). It runs one real dev-assemble-batch worker on the fixture family, names the property proved (each entry lands in its declared section), and records it as spine stage 10. Both runs go through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (A,B)
- Writer and checker share one rule: the composer instructions state the normalizer's accepted forms, and the validator imports the normalizer.
- Fixtures that encode a single-source rule as an expectation are false after this change. Delete each with its reason.

## Leaf architecture
Owned surfaces:
- One normalizer module that every reader imports. Location is the implementer's choice inside `.claude/skills/`.
- `design-create-compositions`: kit/contracts.md and quickref (declaration forms, props-only marker, consumer IDs), page-composition.md and template-composition.md composer steps, finalize/composition-validator.md rules 13, 19, Gate 8 Props (:215-221, related-links and service-area framing ownership at :222,233 kept), Gate 11 and validateOrphan.
- `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (:64-65,75).
- `dev-build-astro` readers: extract-template-family.ts (source parsing only), coverage, vocabulary emission, page-assembly.md, and the composition fixtures they use.
- `dev-assemble-batch` SKILL.md (:57-61 worker reads and write turn) and its injected assembly contract, for the consumer-ID input join. (B)
- The composition spine test under `.claude/hooks/tests/` (stages 3 and 10, created here if absent). (B)

Interfaces:
- Declaration: `content_source: <id> | [<id>, ...]`, `content_mapping` the same, or the props-only marker. Exactly one branch per section.
- Normalizer output: `{ kind: 'writer', sources: string[] } | { kind: 'props-only' } | { kind: 'canonical', dataset: string }` plus the section's consumer ID.

Exclusions: agent extraction and projection rules (agent-content-extraction), candidate binding (candidate-binding-check), family membership (family-membership-resolver).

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
