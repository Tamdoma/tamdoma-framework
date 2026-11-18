# Slot D final-shape check: serp-wireframing forks

Read 2026-11-15: `## Taken` in the four fork files, plus `## Proofs` and `## Correction 2026-11-15` in `forks/stops-locks-trust.md`. Framework files opened are cited per defect. Eleven defects, ordered by how much they block a leaf.

## Blocking

### F1. Unit set contradicts itself (wireframe-unit Q1 vs stops-locks-trust Q1 and Q4)

- Wrong: wireframe-unit Q1 gives a page brief to "every page with a read or with route facts (locks, client facts, trust gaps)". stops-locks-trust Q1 says "Each read page is a unit" and sends CAPTCHA-skipped and accepted-thin pages to the stem brief. A GBP landing page with no read or an accepted thin read then has no page brief, so its lock has no `{key, section_id}` record. The gate reports `UNADDRESSED_LOCK` and the lock has no anchor. Q4 fails "that page's unit" for a missing disclosure, but a disclosure page without a read has no unit.
- Cited: the three `## Taken` texts above. No framework file needed.
- Repair: units = every page with a read or with route facts. A skipped or thin page that has route facts still gets a facts-only page brief: locks and client facts kept, SERP fields empty, punish result `inconclusive`. Only a page with neither reads the stem brief.

### F2. One run round cannot produce briefs keyed by section id (wireframe-unit Q1 and Q2, stops-locks-trust Q1)

- Wrong: a page unit writes a brief keyed by section id, but section ids come from the pooled stem list, and the stem list pools every page's topic map. Workers run in parallel and never see each other's output. The stem list also has one writer.
- Cited: `.claude/workflow/orchestrator/parallel.md` § The Batch Model (prep in parent, execution in forked workers, finalize single-writer).
- Repair: page units write topic-keyed evidence cards. Finalize pools the stem lists, then a script assembles each page brief through the sidecar's section-to-topic map. Brief gates run on the assembled briefs. No second round, no new mechanism.

### F3. THIN_READ gate as described does not exist and runs in the wrong route (stops-locks-trust Correction, Q1)

- Wrong: the Correction emits `THIN_READ` from "the wireframing phase's checker gate (the traceability gate run through the existing verification-gate path with the unit id)". `arch-create-wireframe` has no `verification-gates.json`. Its traceability script is called by the prose subroutine `finalize/section-traceability`, in the finalize route. P-R1 shows only a gate-bound checker problem covers a failed unit, and the binding needs `inputs.manifest_path`, the outcome request and unit ids. So the run phase must close before the gate that would let it close runs.
- Cited: `.claude/hooks/infrastructure/verification-gates.ts` `bindingsFor`. `.claude/skills/write-satellite-content/verification-gates.json` (gates carry `routes`, `blocking`, `type: script`). Seven skills declare this file, the wireframe skill is not one.
- Repair: add `arch-create-wireframe/verification-gates.json` with one script gate bound to the run route. It emits `THIN_READ` and the missing-disclosure finding per unit id. Every unit-failing finding comes through that gate. Leaf criterion: extend the P-R1 test case with a wireframe unit closed by accepted `THIN_READ`.

### F4. Rank is not hidden from the model (evidence Q2 vs Q3)

- Wrong: Q2's digest lists `position` and mark, and "the model reads digests only". Q3 says the model maps headings to topics "with rank hidden". Both cannot hold.
- Cited: the two `## Taken` texts.
- Repair: the digest the model reads carries an opaque page id. Position and mark stay in the script's index and are joined after mapping. Gate criterion: no `position` key in any model-read digest.

### F5. Lock host "single-source" check cannot be evaluated by the wireframe gate (stops-locks-trust Correction, Q2)

- Wrong: "the gate refuses a lock hosted by a sliced or multi-source section". Slicing, multi-source and the `consumer` override are decided in the composition JSON, in the design phase, after wireframing. Q2 also has `check-candidate-bindings.js` read section ids "from the bound markup that renders them". That script runs at composition time, before the dev build, so no rendered markup exists.
- Cited: `.claude/skills/dev-build-astro/kit/contracts.md`, `sectionId` row and the consumer-ID rule. `check-candidate-bindings.js` fragment sources (writer heading slugs, single-page mockup ids, component-library inner ids).
- Repair: move the check to `check-candidate-bindings.js`. Its new fragment source is the composition's section consumer ids. A lock whose host section is sliced or multi-source fails there as an unresolved fragment. Rendered-id proof stays a dev built-output criterion.

## Needs a decision before handoff

### F6. `word_ceiling` cannot feed `target_word_count` (wireframe-unit Q2)

- Wrong: the slot is one scalar per unit spec, and the ceiling is per section. The name "target" also invites padding, which the pick rules out with "no minimum".
- Cited: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, unit-spec templates (local, national, e-commerce), `target_word_count: [number|null]`.
- Repair: ceilings travel inside the brief block copied into the unit spec. `target_word_count` stays null. That part of the pick is mine from round 1, and it was wrong.

### F7. The `fix` route names `targeted`, which cannot do the job (stops-locks-trust Q1)

- Wrong: `fix` ends in "wireframe `targeted` for that unit". Targeted is one bounded edit and halts when the objective needs re-planning or rebuilding. A re-read page needs new evidence and a new brief.
- Cited: `.claude/skills/_shared/subroutines/targeted/apply-change.md`. `.claude/workflow/orchestrator/parallel.md` § Selected-page rewrite.
- Repair: use the existing selected-unit rerun, `batch-lane.ts rewrite --units` then `sync --units`, with prep for those units. Same path for a page added through IA `targeted`.

### F8. Parse cap can make the punish test never conclusive, and the thin default is unproven (evidence Q1 and Q3, stops-locks-trust Q1)

- Wrong: one cap per read, applied in rank order, can fill on page 1 and leave page 2 under the 5-page floor. The test then returns `inconclusive` on every read. Thin = 5 usable marked competitors in 1-10 reuses the punish floor. Local top-10s hold directories and blocked parses, so most local pages may stop.
- Cited: the `## Taken` texts. No count exists for either number.
- Repair: cap per side, and the defaults check asserts cap per side ≥ floor. Thin gets its own key. The door sets its value from a free count over the committed Buffalo reads before the leaf starts.

### F9. "Record service list" is not a named record (evidence Q3)

- Wrong: `not_offered` is "a competitor topic for a service absent from the record service list". No file has that name. `facts/services.yaml` holds only `always_page`, `never_page` and `aliases`. Services come from the raw business folders.
- Cited: `.claude/skills/_shared/business-data-discovery.md` (hard facts rule). business-facts-records design, `facts/services.yaml` keys.
- Repair: name the source in the pick. Smallest option: the IA tree's service pages plus `never_page`. Anything else is a new key in business-facts-records.

### F10. IA marks for positions 11-20 are assumed (evidence Q1)

- Wrong: the pick parses marked competitors in 1-20 and "reads the landed shape". ia-revamp's `detection/competitors` output shape is "Open for the plan", and all five ia-revamp leaves sit at `plan.synthesis`. If marks cover 1-10 only, page 2 has no usable pages and F8's test cannot run.
- Cited: `issues/chart/ia-revamp/` leaf state and the `detection/competitors` shape note.
- Repair: the door adds one requirement to ia-skill-revamp's plan input: a machine-readable mark for every saved position 1-20, per read.

## Low

### F11. "The producer lands first safely" has two exceptions (readers-seo Q3)

- Wrong: new split stems that share a `template_type` hit old write-content Step 2.6, which keys by template type and keeps the last. The homepage list move out of `core-homepage.md` edits a reader file inside the producer leaf.
- Cited: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6. `.claude/skills/write-content/subroutines/units/core-homepage.md`.
- Repair: the `core-homepage.md` edit moves to readers-move. The skill leaf states that downstream correctness is first claimed by the e2e leaf.
