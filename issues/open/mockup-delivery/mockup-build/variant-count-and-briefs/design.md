# Design: variant-count-and-briefs

## Binding decisions, verbatim

### mockup-delivery/forks/direct-route.md (Direct single-mockup build)

#### Taken
Operator 2026-10-06: Round 9 "1 - It has to be a part of the blueprint, inside of the blueprint mode. Why would it be direct mode? Direct mode should be allowed, But the default is always the blueprint mode. Inside of the blueprint mode, it can pick however many designs the operator wants to do. | 2a | 3a", Round 9b "1a |".

Reason (operator): blueprint mode is the default home for design builds, with any count the operator wants. Direct mode is allowed but not the default.

- No new route. The blueprints' existing mockup phases build N >= 1 designs (default 3): variant-planner -> design-variant-batch -> variant-finalize -> test-verify mockup-content -> rendered-variants.
- Count and supplied briefs: `inputs.variant_count` and `inputs.supplied_briefs` on the variant-planner handoff, validated before planning writes (positive count, readable nonempty briefs, supplied <= count, explicit vs default kept distinct). Each supplied brief becomes a prepared unit spec (verbatim text with provenance plus resolved section order, requirements, fonts, staged assets) delivered through the single spec_path injection, exempt from the structural-repeat rewrite. Review reads the same requirements.
- Direct mode (9b 1a): a design request outside a project run is served by an orchestrator-built mini-blueprint walk running the same phases. Prep, review and repair keep requiring real blueprint identity; none is fabricated. Mini-blueprint guidance (admin-design-mini-blueprint/SKILL.md:132) and the planner handoff example (variant-planner.md:344-374) are corrected to the explicit-route handoff contract.
- Edits (3a): review findings -> batch repair; operator edit -> targeted (mandatory external reference removed, at most one, required only when the change depends on it); Lens feedback -> mockup-refine. Edited revision refreshes selection identity through the guarded writer and reruns affected review and content coverage, keeping the refine-round review exemption (selection S4).
- Done-criteria: one-design blueprint walk with staged assets and real review; supplied brief kept verbatim; mini-blueprint walk for a direct request; targeted edit without reference; missing-target edit stays a repair failure.

Foreclosed: standalone variant-build route (1b, Stopsol patch); caller-prepared units (2b); combined create/edit route (3b); null-blueprint execution of prep, review and repair (9b 1b).

### phase-outcomes/forks/selection.md (Variant count and selection)

#### Taken
Operator 2026-10-06: "1 - I want to be able to build only one. There should be no limits. 3 should be default, but there's no reason to have a set number of them required. My reason is that sometimes I go outside of the framework boundaries when building the designs. I do them in a custom way, by custom prompting, in direct mode as well. | 2a - But it doesn't have to be like an exact deterministic command. I just have to be able to tell it to the orchestrator and then it will pick that one."

Reason (operator): designs are sometimes built outside the framework by custom prompting and direct mode.

Binding decisions:
- S1 count: default 3, the operator may ask for any N >= 1, no upper limit. No gate holds a fixed count or a hidden ceiling (includes pairing.ts:20 two-digit variant names). Reopens variant-brief-planner/design.md:16-19 (Q4-A "configurable count" foreclosure) by this answer.
- S2 active artifact set (B R01): every mockup consumer (review, content pairing, finalization, repairs, publication, refine input) reads one active set, never a directory census or a count. Without a selection it is the full declared plan, missing outputs included. With a selection it is the selected artifact only. Single-candidate distinctness (P2) records an explicit not-applicable outcome, never fabricated `distinct`.
- S3 selection source (B R02): the selection names a batch variant or an operator-made design under the project's mockups directory. An operator-made design enters through an explicit operator-artifact admission branch that binds path, hash and operator provenance, discharges generation inventory without a fake dispatch record, feeds real content requirements into a single-artifact review (absent plan requirements never pass vacuously), and is accepted as an initial refine source.
- S4 evidence (B R04): selection is not proof of passing. Review freshness reuses the existing evidence set (HTML plus local asset hashes, review-variants.mjs:161-174, check-review-evidence.ts:105-131). A change to the selected artifact or its assets before refine voids that evidence and the review reruns. The delivered refine-round review exemption (rendered-variant-review/design.md:55) is unchanged. The refined final.html becomes the active artifact as today.
- S5 recording (B R05): the operator states the pick in plain words to the orchestrator, no fixed syntax. Selection fields (selected artifact path and hash, selection log with the operator's words verbatim and date) change only through one selection script, the same ownership pattern as the progression tuple guard (validate-progression-tuple.ts:87-90). Write/Edit to those fields is refused for every caller, and the script refuses forked callers (host agent_id, hook-logger.ts:152-155). The guard runs before the orchestrator-path allowance (validate-orchestrator-work.ts:324-334). The selection belongs to the active project walk and is cleared on blueprint re-entry like the extension fields (hook-state-checkpoint.ts:761-777).
- S6 no selection: all planned variants are judged and the client picks at lens-client-review. This path depends on mockup-delivery's lens-client-review route repair (local-business-website.md:91-94) (B R06).
- Moved to forks/close-rule.md (B R03): how a selection retires excluded obligations, including pending HALT/verification/effort/deferred signals and still-running excluded workers.

Foreclosed: fixed count of 3; keep-3-built-plus-selection only (1a); worker-written `chosen` in summary.json (2c); exact command syntax (2a as proposed); added checkpoint phase (2b).

#### Correction 2026-10-06
Operator (with the close-rule answer): "Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Restates S1 (3 is a non-binding default) and S3 (operator-made designs). Adds: the design may come from any source (outside the repo, direct mode or blueprint mode). Proposed shape pending B check: locking in a design given by a path outside the project's mockups directory copies its HTML and local assets into the mockups directory first; admission binds the copied bytes, never the outside path.
- B check (slots/selection-correction-check-B.md F1-F3), accepted and binding: import resolves the outside design's relative and root-absolute references through an explicit source-root and destination mapping (query strings and fragments kept) and fails admission when a required local file cannot be resolved (review-variants.mjs:86-94, stage-publish-set.ts:44-60); the importer establishes the full local dependency set including files referenced from copied CSS and modules, and review/publication freshness covers that same set (review-variants.mjs:75-97); the import is assembled and hashed in an isolated destination, then the guarded selection writer points at the completed snapshot, and a failed import leaves the previous selection and assets untouched (stage-publish-set.ts:116-127).

Exclusions from these decisions:
- selection S1-S6 and the correction belong to selection-active-set (free count, active set, selection writer, operator-design import). This leaf consumes them.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface.
- Handoff validation is proven through the real handoff validator (`bun run hooks:selftest`) and the planner's own CLI, refusing before writes.
- The one-design walk and the mini-blueprint walk (criteria 1, 4) involve model workers. They are proven by one real walk each, with the worker outputs recorded (source, date, capture command) so the scripted parts (prep, finalize, coverage, review gates) replay real on that recording in blocking checks. No merge requires a live model run.
- Changed instructions in those runs (A,B): the criterion 1 walk carries one supplied brief, so the recording proves the planner and worker use it verbatim. The targeted edit without a reference (criterion 5) gets its own recorded run. All runs use `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. A later change to the planner or targeted instructions triggers re-recording. Recordings are never hand-patched.
- Writer and checker share one rule: the supplied-brief validation rules are stated once in the handoff schema and the planner instructions point at them.
- Negative cases kept: oversupplied briefs (consequence: truncated operator briefs), null blueprint (consequence: unchecked prep and review), missing-target edit (consequence: an edit applied to the wrong design).

## Leaf architecture
Owned surfaces:
- Handoff inputs `variant_count` and `supplied_briefs` in `.claude/hooks/validation/validate-handoff-schema.ts:756-845` and merged by `.claude/hooks/infrastructure/handoff-resolver.ts:671-710`.
- Planner (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`, including :167-196 and :344-374) and its scripts preparing supplied-brief unit specs.
- Mini-blueprint guidance `.claude/skills/admin-design-mini-blueprint/SKILL.md:132`.
- Targeted edit route in design-create-mockup without a mandatory reference, and the post-edit selection refresh call to selection-active-set's writer.

Exclusions: count ceilings and active set (selection-active-set), Lens publishing (lens-review-hub-publish), asset staging (mockup-asset-bundle).

Dependencies: selection-active-set.
