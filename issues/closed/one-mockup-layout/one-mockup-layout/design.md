# Design: one-mockup-layout

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Path resolution, Q1 (#733) (forks/path-resolution.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/path-resolution-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q1 (#733) 1a, one layout `deliverables/design/mockups/[project]/`. Signpost 3a (fix where the wrong state is created): the flat value comes from the four blueprint artifact-table rows and the flat handoff-schema.md examples, which are corrected. active-set.ts `resolveAssignmentsPath` and select-mockup.ts `findPlanFile` stay one-layout; a variants dir with no plan halts with a typed error naming the expected `mockups/[project]/` path. Narrowed 2026-11-19 after the leaf review (slots/leaf-review-{B,C}.md), A's: the halt fires only when no explicit path is given, the directory is the flat `deliverables/design/mockups` itself and it holds no plan; plan-less project directories (page mode) keep today's empty set; no consumer catches the halt. A consumer project already flat moves its files (signpost 6a). The Lens halt is reproduced on a fixture before the change. Rejected: 1b both layouts (flat dir cannot name the project), 1c explicit path everywhere, C's dispatch-time refusal of a flat output_path (a new gate no decision names; signpost 3a).

### Path resolution, Q2 (#733) (forks/path-resolution.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/path-resolution-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q2 (#733) Gate takes the mockups-prep handoff; gate inputs read from the gate handoff.
- mockup-content-coverage.md's `phase_handoff_path` description and the four blueprints' mockups-content-verify phase text name the mockups-prep handoff.
- coverage-core.ts reads `assignments_path` and `state_path` from the test-verify handoff, where mockup-content-coverage.md declares them, and not from the producer handoff. The producer handoff supplies content_path, output_path and deliverable_dir only. `isTestVerifyHandoff` and lib/types.ts `TestVerifyHandoff` gain the two optional fields; the producer type drops them.
- Direct mode (no gate handoff; page-builder.md and page-assembler.md pass a master handoff, page mode) uses readActiveSet's default derivation.
- The halt naming the mockups-prep handoff is on the gate branch only.
- Same diff: mockup-paragraph-coverage INDEX.md contract; verify-fixtures.test.ts `writeHandoffs` moves state_path to the gate handoff; run-variant-count-proofs.ts's assignments_path placement checked and moved to the gate handoff where it feeds coverage.
- Reason: one source per fact (removing over adding) and no dead declared input. Rejected: 2b following master_handoff_path one hop (two valid handoff shapes for one input). C's standing point that 2a alone left dead inputs is adopted above.

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

Options as asked (forks/signposts.md, Question):

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped.
- 3a at the point the wrong state is created (the declaring skill, the producer); no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf.
- 6a consumer repos are read as evidence and never edited; a producer that adds a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated.

- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: the other leaves' fork answers: path-resolution Q3 (resolver-keeps-output-path), checks-and-proofs Q1 (motion-document-alias), checks-and-proofs Q2 and Q5 (fable-design-pins), checks-and-proofs Q3 (underscore-deliverable-names), checks-and-proofs Q4 (impeccable-html-captures). #733 has no seed decision

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: path resolution and the gate's input reads have one right answer, so the leaf's own tests and the coverage library's fixture verification prove them, red first (charting-proofs P3: a flat directory returns an empty active set with no error). The Lens halt is reproduced on a flat fixture before the change; on main an empty active set gives `REVIEW_EVIDENCE_STALE` in `check-review-evidence.ts`, not the reported `REVIEW_EVIDENCE_MISSING` (B). No model stage.

## Held disagreements

- not a decision, the decision stands. Against forks/path-resolution.md Taken Q2 (rejected 2b). C: coverage-core.ts could follow a finalize handoff's `master_handoff_path` one hop, so the preceding handoff works as passed (slots/path-resolution-rebuttal-C.md). State: settled by A's pick; C's point on dead declared inputs was adopted.

## Leaf architecture

Owned surfaces: the four blueprint artifact-table rows naming `deliverables/design/mockups/` (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) and their mockups-content-verify phase text; `.claude/workflow/orchestrator/handoff-schema.md` flat examples; `.claude/skills/_shared/scripts/active-set.ts` (`resolveAssignmentsPath`, `readActiveSet`); `.claude/workflow/scripts/select-mockup.ts` (`findPlanFile`); `.claude/skills/_shared/libraries/mockup-paragraph-coverage/` (`scripts/lib/coverage-core.ts` `runCoverage`, `readDesignMockupHandoff`, `isTestVerifyHandoff`; `scripts/lib/types.ts`; `INDEX.md` contract; `scripts/verify-fixtures.test.ts` `writeHandoffs`); `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`; `.claude/workflow/scripts/run-variant-count-proofs.ts`; the leaf's tests, including one under dev-lens-connector's tests at `publishPages` (dev-lens-connector scripts themselves unchanged).

Interfaces: the halt fires in `resolveAssignmentsPath` only when no explicit path is given, the variants directory is itself `deliverables/design/mockups` (no project segment), and it holds no in-directory plan; every other directory keeps today's behaviour, including plan-less project directories in page mode (B, C). The typed halt names the expected `deliverables/design/mockups/<project>/` path. The gate handoff carries optional `assignments_path` and `state_path`; the producer handoff type drops them. The MISSING_INPUT message naming the mockups-prep handoff is on the gate branch only.

Exclusions: migrating a consumer project already in a flat directory (signpost 6a; the halt tells the operator where files belong); the consumer's generated `.spec/schema.md` (regenerated from the blueprints by the consumer); resolver wiring of `phase_handoff_path` (Off route).

State changes and consumers: the active set of a flat directory becomes a halt instead of empty. Consumers: `coverage-core.ts`, `dev-lens-connector/scripts/check-review-evidence.ts`, `dev-lens-connector/scripts/stage-publish-set.ts`, `test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `select-mockup.ts`. Direct coverage mode (`page-builder.md`, `page-assembler.md` pass a master handoff; page mode) uses readActiveSet's default derivation. No consumer catches the halt: each lets it propagate as its own run's failure (decision, A, from the reviews: the halt only fires in the flat directory, where every consumer today silently does nothing; charting-proofs P3, P3b, P3c). Open for the plan: where `run-variant-count-proofs.ts` puts `assignments_path` (C: on the finalize handoff) and moving it to the gate handoff that feeds coverage.
