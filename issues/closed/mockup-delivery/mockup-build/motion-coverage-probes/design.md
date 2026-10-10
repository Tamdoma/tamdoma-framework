# Design: motion-coverage-probes

## Binding decisions, verbatim

### mockup-delivery/forks/motion-analysis.md (Motion coverage recognition)

#### Taken
Operator 2026-10-06: "1a | 2a |"

Reason (operator): a narrow checker with one job, plus a real browser test of what the visitor sees.

- Common fix: scripts classified by the HTML spec before parsing (classic: absent/empty type, JS MIME labels case-insensitive, legacy `language`; plus module). Data blocks (JSON, JSON-LD, importmap, speculationrules, others) are not parsed and keep their own gates. `src` script bodies are not driver evidence. Real JS parse errors keep locations.
- Static checker scope (1a): declared `data-animate` reveals only, on both shared entry points (mockups and Astro/pitch checkers, index.js:758-763, verify-motion-coverage.js:30-32, verify-pitch-motion-coverage.js:30-32). The "hidden + transition = reveal" inference (index.js:142-145, inline hidden styles) is removed. Custom-reveal fixtures migrate. README states the scope and that undeclared motion is not statically checked.
- Rendered probes (2a) in initial rendered review via existing Blepsis/page-measure: inventory from the writer's content and requirements, independent of motion/ARIA markup; each required item maps to a rendered target and reachable state; per-item visibility covers opacity, zero scale, ancestor hiding and geometry; scroll for reveals, activate mapped controls for widgets (before/after state, aria-expanded, focus; modals open/close/focus return); fresh reduced-motion and JS-off loads. Collapsed content checked in its opened state. Unmapped or unsupported items stay unknown with a next action. Agent judges.
- Finalize records the structural result, review records behavior, both on the active set and bound to the selected revision. Complaints follow per-occurrence triage. Refine rounds keep their review exemption and do not claim probe evidence. No claim of complete page-motion coverage. Video playback probes stay separate.
- Done-criteria: font JSON beside a reveal; data-block vs executable classification; broken declared reveal fails; working and disconnected triggers; ancestor-state drawer; accordion; reduced-motion and JS-off states.

Foreclosed: ARIA-based widget exemption inside the static checker (1b); click-handler relationship analyzer (1c); manual click-through review (2b); Stopsol three-value script filter.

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
- selection belongs to selection-active-set. This leaf reads the active set and the selected revision only.
- motion-analysis "Video playback probes stay separate": video playback belongs to mockup-video-delivery.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface.
- #126 is a bug fix: show the JSON-block false failure before and the pass after.
- Script classification and the static checker are logic with many cases, so they get unit tests at the checker's CLI boundary. Rendered probes are browser behavior. Criteria 4-6 are accepted in consumer-local Playwright (headless Chromium, trace on, no video) on small fixture pages, per the standing design (A,B). The Taken chose blepsis page-measure for the product probe, so the probe itself runs on blepsis as a separate recorded stage whose records must match the Playwright states (A,B).
- Agent judgment of probe results is model-judged: one known-acceptable page and one known-unacceptable page are tested at real target size, and what stays unproven (complete page-motion coverage) is stated in the README.
- Judgment recording (A,B): the judgment run uses `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only. Property: the agent rejects the page with an unreachable required item and accepts the other. Replay: the recording is replayed in the blocking selftest. A later change to the review instructions triggers re-recording. Recordings are never hand-patched.
- Negative cases kept: disconnected trigger (consequence: content the visitor cannot reach), JS-off (consequence: blank page without scripts).
- Deleting the hidden-plus-transition fixtures states the reason: the inference is removed by the Taken. Fixtures for custom reveals migrate to declared `data-animate`.

## Leaf architecture
Owned surfaces:
- Script classification and static checker in `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (including :142-145 and :758-763), entry points `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js:30-32` and `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js:30-32`, and the library README.
- Rendered probes in the initial rendered review (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` and its scripts) through blepsis page-measure.
- Finalize structural result record and review behavior record, both keyed by active-set artifact and selected revision.

Exclusions: video playback probes (mockup-video-delivery), selection (selection-active-set), Astro gate binding (split-phase-gates leaves change only the motion gate's binding).

Dependencies: selection-active-set.
