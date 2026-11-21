# Merged notes: path-resolution (A, B, C), 2026-11-19

Q1 layout
- 1a one layout mockups/[project]/ (A,B,C): flat rows exist only in the four blueprint artifact tables (local-business-website.md, national-brand-website.md, ecommerce-website.md, advertising-landing-page.md); lookups already use the project form (active-set.ts `resolveAssignmentsPath`, select-mockup.ts `findPlanFile`, variant-planner.md). Cost: blueprint rows, flat handoff-schema.md examples, one flat-dir halt per lookup naming the expected path; a consumer project already flat moves its files (signpost 6a).
- 1b both layouts (rejected A,B,C): flat dir cannot derive the project; two projects collide.
- 1c explicit assignments path on every consumer (rejected A,B,C).
- Pitfalls: stale handoff-schema.md examples (same diff, B,C); silent empty active set (typed loud halt, B,C); two lookups drift (one case per lookup, B).
- Open: C asks for a dispatch-time refusal of a flat output_path (a new gate; signpost 3a says none unless a decision names it). B: Lens halt code on main is REVIEW_EVIDENCE_STALE, not _MISSING (check-review-evidence.ts); reproduce on a fixture first.

Q2 content-verify handoff
- Fact (B,C): nothing wires `phase_handoff_path` (no resolver binding, no skill-dependencies entry); orchestrators pass the preceding mockups-finalize handoff, which coverage-core.ts `readDesignMockupHandoff` rejects. The framework's own proof wires the prep handoff (run-variant-count-proofs.ts sets phase_handoff_path to prepRel for mockups-content-verify) (B).
- 2a (B, A): the gate reads the mockups-prep handoff; the subroutine input description and the blueprint phase text say so; coverage-core.ts keeps one source; its halt message names the mockups-prep handoff. Cost: text only.
- 2b (C): coverage-core.ts follows a finalize handoff's master_handoff_path (one hop) and honors the gate's own assignments_path/state_path, which mockup-content-coverage.md declares but coverage-core ignores. Cost: about 15 lines plus tests.
- Differ: B/A say 2b adds second sources for one fact; C says 2a leaves declared inputs dead and keeps failing when the preceding handoff is passed.

Q3 produced output path
- 3a explicit flag on the manifest input entry (B,C; A moved from 3b after B's and C's evidence that derivation is incomplete: design-create-design-system has neither spec_path_pattern nor produces, components' produces is a literal template). Branch in handoff-resolver.ts `checkOverlayEntryPath`; flagged entries skip the existence check and the pre-spawn glob verification (C), keep path security (C).
- 3b derive (rejected), 3c key name (rejected: hides consumed output_path of another skill; STRATEGY_PATH_KEYS precedent of drifting name lists, C).
- Directory creation (B,C): pretool-skill.ts creates only outputs.deliverable_dir and the log dir; in producers output_path equals deliverable_dir (B, variant-planner.md), and Write creates parents; C would also mkdir directory-typed destination inputs or require output_path under deliverable_dir.
- Pitfalls: a typo in a flagged path passes the resolver (validate-spec-path refuses the write, B); a new producer forgets the flag (fix_overlay message names the flag, B).
- Recorded only: drop inputs.output_path in favor of outputs.deliverable_dir (B N3, needs re-records); AMBIGUOUS draft still written without the key (B N4); validateSpecPath at draft time (C).
