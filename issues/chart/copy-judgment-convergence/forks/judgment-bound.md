# Judgment bound

## Question

Q1. What ends the content-verify copy-judgment repair loop? Today every repair stales the verdict (bound to a hash over every page body), the verify session re-judges the whole network with no memory of earlier verdicts, every finding is a blocking `paragraphs` repair, and the only stop is the prose HALT Protocol bound (2 rounds per check per artifact) that no code counts. Candidate directions: (a) the first judged pass fixes the blocking finding set and later passes only recheck those findings, with a bounded end handing residual findings to the operator; (b) the judgment becomes advisory and only the deterministic floor (`cross_site_sentence_repeat`, `cross_site_heading_repeat`) blocks; (c) keep fresh whole-network judgment and add a counted round bound ending in an operator decision; or another shape.

Q2. Who rewrites the passages of one cross-site finding? Today `routeCopyVerdict` gives each affected page its own `paragraphs` repair, repairs group by `site_id`, and parallel per-site writers see the colliding peer passage but not each other's replacements, so independent rewrites can land on a new shared shape. Candidate directions: per-site writers as today, or one owner per finding that sees every page of the collision group.

### Carries

- Destination: CHART.md section "Destination".
- Shared opening map: ../../capture-settle-order/slots/map-merged.md (section "Forks carried into charts", copy-judgment-convergence).
- Related handed-off chart: ../../archetype-templates/forks/heading-repeats.md moved identical heading text to the deterministic floor and left convergence to #505.
- Lessons: learnings/history/2026-10-29-cross-site-repeat-fix-layer.md; learnings/history/2026-10-29-veto-recovery-illegal-after-advance.md.
- No operator corrections yet. Autopilot: A picks.

## Findings

Full notes: slots/judgment-bound-A.md, -B.md, -C.md; merged slots/judgment-bound-merged.md; rebuttals slots/judgment-bound-rebuttal-B.md, -C.md; final-shape checks slots/judgment-bound-final-check-{B,C}.md (round 1: B F12, F13; C F1-F5), -2-{B,C}.md (B none; C R2-F1, R2-F2), -3-{B,C}.md (none, none).

- Mechanism (A,B,C, better-than-training, HEAD be6bb957cf, 2026-10-30): `verify-network.ts` collectCopyEvidence hashes every page's evidence into `evidence_sha256`; the main copy gate throws `COPY_VERDICT_STALE` on any change, which verify.md step 1 turns into a fresh whole-network judgment; loadCopyVerdict/routeCopyVerdict carry no round, prior verdict or finding identity; every finding becomes a blocking `cross_site_copy_review` repair.
- Bound (A,B,C): `_shared/common-boilerplate.md` HALT Protocol, 2 rounds per check per artifact, identical returning finding ends early, exhaustion never acceptance; no code counts it. b6c428d8e6 removed the per-page lifetime `COPY_REPAIR_LIMIT` for #465 (A).
- Disposition carriers (A,B,C): `gate-repairs.ts` mapFindings emits `operator_dispositions` only for development-render-verify rendered_review; `repairs-envelope.ts` and `batch-lane.ts` carry and print `{unit_id, judgment}`; `advance-phase.ts` checkGateRule rejects a non-empty repairs list (B).
- Practitioner (A): Shankar et al., "Who Validates the Validators?", UIST 2024, https://arxiv.org/abs/2404.12272, read 2026-10-30: criteria drift, criteria depend on the outputs seen. Changed: supports not re-judging unchanged copy.
- Repair grouping (A,B,C): findings carry `group: bucket.site_id`; batch-lane enforces unique membership and chunks per group; per-site writers see peer originals, not peer replacements. Cause (2) is a supported hypothesis, not measured (C).
- Dissent kept: B prefers fresh whole-network judgment with a counted cycle budget (F8: any scope limit narrows the rule); B prefers exact replacement passages over directions (F9). C: is one model pin writing every site's repairs (plan question).

## Taken

A's autopilot pick 2026-10-30: 1a 2a, as corrected by the final-shape checks (slots/judgment-bound-final-shape-3.md, checked none by B and C).

Q1 (1a):
- The first judged verdict of a cycle is a full whole-network judgment, as today.
- Recorded findings of the latest judged verdict stay stateable and routable on all their original affected pages whether or not those pages changed; a recheck keeps or closes each recorded finding (B F12, C F1).
- A recheck verdict references each kept recorded finding by its position in the stored latest verdict; a kept recorded finding names a subset of that finding's original pages. A finding without such a reference, or naming a page outside the referenced subset, is new. An identical returning finding is the same reference with the same pages and passages, which feeds the HALT Protocol early end (C R2-F1).
- "Changed" is measured against the evidence of the latest judged verdict, the baseline advancing on every judged pass (C F2), per page over the page's judged evidence entry (headings, opening_paragraph, client_mentions, heading_sequence, exempt_sentences: the serialized entry without body_sha256), not the body hash; a page absent from the baseline counts as changed (B F13, C F3).
- A new finding in a recheck must name at least one changed page, else COPY_VERDICT_INVALID; it routes repairs to its changed affected pages only.
- A valid finding that routes to no affected page is a residual for the operator decision, never a silent drop or pass (C F4).
- The script counts copy repair rounds in stored cycle state, bound 2 (HALT Protocol). At the bound with findings left, the gate writes no copy repairs and stops for an explicit operator decision per residual finding; exhaustion is never acceptance. Floor findings (`cross_site_sentence_repeat`, `cross_site_heading_repeat`) stay fresh and blocking every run.

Q2 (2a):
- One writer per page as today. The verdict carries a direction per routed page: a concrete structure to use and the shapes to avoid, rewritten each round against current passages. Direction presence is checked only over repairs actually routed in that run; residual and bound-stopped findings require none (C F5, R2-F2). Quality shown with recorded known-acceptable and known-unacceptable cases; the script checks presence only.

Reason: removes both named causes at the lowest price. Unchanged, already-judged copy is never re-read under a stricter lens (criteria drift), new collisions a rewrite creates are still caught, the bound is counted in code, and writers get distinct targets without giving up page ownership, site voice or evidence binding.

Rejected: 1b frozen set only (misses rewrite-created collisions, B F8); 1c fresh judgment with a counted budget (keeps drift; the operator gets the largest, mostly unrepaired list, A,C); 1d advisory judge (drops the framing rule, A,B,C); per-page cap or prose bound only (B,C); 2b exact replacement passages (judge lacks bodies and bindings and would write the copy it rechecks, C); 2c one owner per finding (conflicts with page units and batch fit, B,C); per-site writers unchanged (A,B,C).

Standing dissent: B on Q1 (fresh judgment, F8) and Q2 (exact replacements, F9).

Proof direction (binding for the leaf): verify-network.ts driven by recorded verdict and evidence files through its existing tests: an unrepaired recorded finding kept by reference stays routed, also as a page subset; a reference naming a page outside its recorded pages is treated as new; a new recheck finding naming only unchanged pages fails; a new finding on a changed page routes only to that page; a body-only change outside the judged fields does not open a page; the third repair round yields the operator stop instead of repairs.

Open, next forks: what marks a cycle and where its state lives (cycle-boundary); the operator decision route through the real gate (residual-decision).

Correction 2026-10-30 (A's autopilot pick, from leaf review B F26): the Q2 proof is direction presence and propagation with hand-written verdicts; the quality of real judge directions stays unproven and is stated in the implementation report. Reason: recorded known-acceptable and known-unacceptable cases need a paid judge launch under an operator-approved grant, which would park the chart for a proof of one model sample; standing design's model-judged rule names group-size-dependent checks, which this is not. Supersedes only the sentence "Quality shown with recorded known-acceptable and known-unacceptable cases" in Q2.
