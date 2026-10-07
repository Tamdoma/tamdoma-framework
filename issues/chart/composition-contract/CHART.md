# Chart: composition-contract

## Destination
Writers use whatever structure the content needs and approved compositions build around it without halts: each section's content authority is explicit, an agent projects writer content into props under function checks, required fields are guaranteed by their producer, CTA and surface rules match approved designs, and an agent review of the finished site judges form.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `composition-contract` (sources #139, #140, #141, #153, #154, #155, #157, #163, #165, #171):
  - `section-content-authority`, blocked-by none
  - `family-membership-resolver`, blocked-by none
  - `candidate-binding-check`, blocked-by `section-content-authority`
  - `hero-role-fields`, blocked-by `candidate-binding-check`
  - `agent-content-extraction`, blocked-by `section-content-authority`, `candidate-binding-check`, log-contract `log-facts-reader`, verifier-boundaries `dist-root-binding`
  - `declared-surfaces-contrast`, blocked-by verifier-boundaries `dist-root-binding`
  - `finished-site-review`, blocked-by verifier-boundaries `dist-root-binding`
  - `action-function-checks`, blocked-by `candidate-binding-check`, `finished-site-review`

## Spine

### Composition chain spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort. Sonnet 5.5 passed the tier check and Haiku fails it (record: [launcher proof](../verifier-boundaries/slots/launcher-proof-2.1.292.md)). Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched. (B)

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

## Forks taken
- [Section content authority](forks/authority.md): existing source fields take one ID or a list, plus a props-only marker, read through one shared normalizer (1a); props-only sections get a normal entry (2a); stable consumer ID per section (3a).
- [Accepted writer shapes](forks/shape-acceptance.md): agent fills blocks, scripts check function only (1a); writer picks the structure, composer builds around it (2a); function-vs-form is the lens for every remaining fork (3a).
- [Required hero and CTA fields](forks/role-fields.md): required = what the approved design shows (1a); values from their owner (2a); small keyword H1 plus persuasive display line on keyword pages, no forced section eyebrows, writer hook as display line, new designs only (14b).
- [CTA position](forks/cta-placement.md): CTA-last rule removed, no universal presence rule, every shown action checked for function, agent flags missing needed actions (1a).
- [Section backgrounds](forks/surfaces.md): no hardcoded colors, design declares its own backgrounds, sections inherit / use a named background / let the component paint (16); measured contrast on every built page (1a); agent review of the finished site owns all form judgments (2a); satellites unchanged (3a).
- [Template family membership](forks/family-membership.md): composition pages[] through one shared resolver (1a); writer unit_id key (2a); complete assignment check before dispatch (3a).

## Open forks
None.

## Fog
None.

## Off route
- Image owner (A D8): settled by media-delivery media-copy 3a (every image slot assigned before the composition audit).
Handed off 2026-10-07
