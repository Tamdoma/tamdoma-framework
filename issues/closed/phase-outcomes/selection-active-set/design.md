# Design: selection-active-set

## Binding decisions, verbatim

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
- "Moved to forks/close-rule.md": retiring excluded obligations, signals and running workers belongs to excluded-worker-stop.
- S6's route repair (lens-client-review `route: default`) belongs to lens-review-hub-publish. This leaf only keeps the no-selection path judging all planned variants.
- Variant count and supplied briefs as handoff inputs (`inputs.variant_count`, `inputs.supplied_briefs`) belong to variant-count-and-briefs. This leaf removes every fixed count and ceiling and owns the active set they plan into.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or network surface. The guard on selection fields is a real hook decision proven through the hook selftest, not a mocked caller.
- Each done-criterion uses the smallest real boundary: the selection script and active-set reader as CLI or function calls against a fixture project, and the Write/Edit guard through `bun run hooks:selftest`.
- The pairing.ts cap is a bug fix: show the two-digit failure before and the pass after. N = 12 still matches the two-digit rule, so the failing case is `variant-100` at the real pairing boundary with a declared active-set fixture, not a hundred-variant walk (A,B).
- The import negative cases (missing local file, failed import keeps the previous selection) each guard a named consequence: a half-imported design shown to the client.
- Writer and checker share one rule: the active-set reader is the single definition every consumer imports. A consumer keeping its own census is a defect, not a second copy.
- Chain: the selection record and active-set reader are the trigger for downstream leaves. Their own scripts run real in this leaf's tests.

## Leaf architecture
Owned surfaces:
- Active-set reader: one module under `.claude/skills/_shared/` exporting the active set for a project walk (artifact path, hash, provenance, missing flag). Mockup consumers switch to it: content pairing (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts`), review (`.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`), finalize, batch repair inputs, and refine input selection.
- Selection script: the only writer of the selection fields (selected path, hash, selection log with verbatim words and date) in workspace runtime state. It refuses forked callers by host agent_id (`.claude/hooks/infrastructure/hook-logger.ts:152-155`).
- Guard in `.claude/hooks/validation/` refusing Write/Edit on the selection fields for every caller, ordered before the orchestrator-path allowance (`validate-orchestrator-work.ts:324-334`), same pattern as `validate-progression-tuple.ts:87-90`.
- Operator-artifact admission and outside import: source-root to destination mapping, full dependency closure (HTML, CSS url(), module imports), isolated staging then pointer swap, matching `stage-publish-set.ts:44-60,116-127` and `review-variants.mjs:75-97` evidence coverage.
- Re-entry clearing in `hook-state-checkpoint.ts:761-777` alongside the extension fields.
- Removal of every fixed count: planner defaults, gate checks, pairing name parsing.

Interfaces:
- Selection record fields: `selected_artifact_path`, `selected_artifact_hash`, `selection_log[]` of `{words, date, source}`. Field names may follow existing state naming, but there is one writer.
- Active set: ordered list of `{path, hash | null, provenance: planned | operator, missing: boolean}`.

Exclusions: excluded-worker stop and signal retirement (excluded-worker-stop), phase close rule (phase-close-obligations), Lens publication and route repair (lens-review-hub-publish), `inputs.variant_count` and supplied briefs (variant-count-and-briefs).

Dependencies: none.
