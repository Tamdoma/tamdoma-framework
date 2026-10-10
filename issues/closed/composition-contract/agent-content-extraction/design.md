# Design: agent-content-extraction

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

### From log-contract chart fork log-template (Where the log contract lives), Taken

Operator 2026-10-06: Round 22 "1a | 2a".

Reason (recommended, A,B): scripts read machine facts from one structured place, never from prose layout.

- Machine facts live in the existing log frontmatter (skill-log-template.md:1-11): coverage (complete, or residue with named obligations), per-unit results where phase-outcomes requires them, actual local-plan references. Requested route comes from the handoff. Body is free prose.
- One shared reader feeds completion (skill-completion.ts:152, log-coverage.ts) and phase sequence (validate-phase-sequence.ts:321,372). validate-log-route.ts drops the ## Summary heading, Coverage-last and Route-before-Summary rules (:81-129,158-168). It keeps function checks: skill resolves, referenced route and subroutines exist (:147-153,187-215), outcome valid, residue names obligations. Missing or contradictory facts are unresolved with a visible repair request, never treated as complete.
- One facts contract is injected through buildContext (context-build.ts:203-238,278-281,337-345, slot rendering included) and delivered to positional skills and script writers through their own paths (invoke-contract.md:129,133). Templates stop restating it: design-shape-extraction-batch SKILL.md:67-84, composition-slot-audit.md:126-134, the six batch skills and the impeccable phase subroutines in the intake, the skill authoring template.
- In-flight logs in the old format get an explicit conversion boundary.
- Composes with phase-outcomes close-rule, review-outcome, accepted-residue: accepted residue is not complete, no parallel acceptance store.

Foreclosed: body-line facts with a tolerant parser (1b); template-only fixes keeping form HALTs.

### Scope of these decisions in this leaf
- From shape-acceptance: who fills blocks (1a), function checks after extraction, removal of SECTION_SHAPE_MISMATCH (extract-template-family.ts:438-447, together with the new checks) and the selector gate, dynamic content (2a), repairs inside the leaf (#165), saved data. Excluded: the design-time candidate binding check and the common function-check contract (candidate-binding-check). This leaf invokes that contract on extracted entries and owns the rendered typed-payload check. (B) "Pending their own forks" items are settled elsewhere: CTA position (action-function-checks), background parity and Check 16 (declared-surfaces-contrast), required eyebrow (hero-role-fields).
- From authority: extraction parses each listed source separately, keeps heading and unit boundaries, then projects the ordered groups into one component entry. Scalar conflicts need an approved framing value or a named projection. Declaration syntax and the normalizer belong to section-content-authority.
- From log-facts: this leaf only consumes per-unit results through the shared reader. The reader, frontmatter contract and log-route rules belong to log-facts-reader.
- Pending pre-handoff measurement: the operator deferred it on 2026-10-06 ("Stopsol R2 discard and the composition-contract extraction measurement: not now"). The implementation report records source preservation, repair rate, tokens and elapsed time from this leaf's real run against the script on the same fixture family, as information, not as a pass rule.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or secrets. One real extraction model run, and writer prompt changes.
- This leaf changes the extraction prompt, writer guidance and the worker's reads. It runs one real extraction call and one real writer call through their consumers and checks, names the property proved (structured content preserved through extraction and rendering), and records them with source, revision, date and capture command. Both calls run through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (A,B)
- The rendered stage is real: a fixture Astro build of the assembled pages, published through dist-root-binding, then render-paragraph-coverage over `inputs.dist_root`. (B) They are replayed in the spine, and re-recorded, never hand-patched.
- Writer and checker share one rule: the extraction worker instructions state the function-check rules, and the post-extraction check calls candidate-binding-check's `checkBinding` with the same inventory. (B)
- Hand-written negative inputs (dropped blocks, broken relationships) stay allowed.
- Byte-identical golden fixtures stay only for deterministic checkers (verify-extract-template-family-fixtures.ts:97-115). Fixtures that pin regex projector output are deleted with their reason.

## Leaf architecture
Owned surfaces:
- `dev-extract-batch` SKILL.md (:21-24,51-57) allowed reads and worker steps.
- `dev-build-astro`: compute-content-batch-assignments.md (:99-107), extract-template-family.ts (shape mismatch and selector removal, agent dispatch replacement), finalize coverage.md (:59-64 census replaced, :76-78 hero by role).
- `_shared/libraries/render-paragraph-coverage` (INDEX.md:19-23,45-47) typed payloads, read from `inputs.dist_root` after dist-root-binding migrates its handoff. (B)
- `write-content` kit/contracts.md:331-342 and kit/templates.md:289-296, plus writer guidance examples.
- The spine test under `.claude/hooks/tests/` (stages 6, 7, 11 and 12), including the fixture Astro build. (B)

Interfaces:
- Worker input: normalized sources, component Props, overrides, image bindings, candidate binding, per consumer ID.
- Worker output: one component entry per consumer ID, plus per-unit results in log frontmatter in the log-facts-reader contract.
- Finding: `{ unit_id, consumer_id, kind, source_ref, producer }`.

Exclusions: declaration syntax, family membership, candidate binding, hero and action rules, built-site checks.

Dependencies: section-content-authority, candidate-binding-check, log-facts-reader, dist-root-binding (published build record and `inputs.dist_root`). (B)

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
