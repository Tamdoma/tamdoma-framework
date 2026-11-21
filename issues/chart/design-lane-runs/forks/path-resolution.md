# Path resolution for design producers (#733, #741)

## Question

Q1 (#733). Which mockup layout does the framework declare? 1a one layout `deliverables/design/mockups/[project]/`: the four blueprint artifact-table rows (local-business-website.md, national-brand-website.md, ecommerce-website.md, advertising-landing-page.md) are corrected and the flat handoff-schema.md examples follow; lookups (active-set.ts `resolveAssignmentsPath`, select-mockup.ts) stay one-layout and a flat variants dir with no plan halts naming the expected path. 1b every lookup supports both layouts. 1c every consumer (Lens publish scripts, coverage-core.ts) takes an explicit assignments path.

Q2 (#733, third halt). mockups-content-verify: coverage-core.ts reads the plan only from the producer handoff reached through `phase_handoff_path` and rejects a finalize handoff (no `inputs.content_path`). 2a the gate is wired to the mockups-prep handoff (the one producer that holds content_path, output_path, deliverable_dir) and coverage-core.ts keeps one source; 2b coverage-core.ts also honors the test-verify handoff's own `assignments_path` and follows a finalize handoff's master handoff. Which handoff does the resolver wire today?

Q3 (#741). How does handoff-resolver.ts know a `type: path` input names the skill's own output location? 3a an explicit flag on the manifest input entry, set on each producer's output_path; 3b derive from `spec_path_pattern` / `produces` / `outputs.deliverable_dir`; 3c exempt by key name. And does anything create that directory before the skill writes (pretool-skill.ts creates `outputs.deliverable_dir` and the log dir only)?

### Carries

- Locks: forks/seed-decision-734.md, seed-decision-735.md, seed-decision-736.md (seed-decision-735's done-test names "under deliverables/design/mockups/").
- Signposts: forks/signposts.md Taken (3a fix where the wrong state is created; 6a consumer repos read only; 5a one leaf per checkable outcome).
- Maps: slots/map-A.md, map-B.md, map-C.md.

## Findings

Map (A,B,C): all six seeds reproduce on main. Q1: one layout (A,B,C pick 1a); flat rows sit only in the four blueprint artifact tables (B R0). Q3: B picks a flag (derivation incomplete: only design-create-mockup has spec_path_pattern, only components has produces, design-system has neither); A's map picked derivation; C offers flag or derivation; B: pretool-skill.ts:516-529 creates only outputs.deliverable_dir and the log dir.

## Taken

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/path-resolution-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q1 (#733) 1a, one layout `deliverables/design/mockups/[project]/`. Signpost 3a (fix where the wrong state is created): the flat value comes from the four blueprint artifact-table rows and the flat handoff-schema.md examples, which are corrected. active-set.ts `resolveAssignmentsPath` and select-mockup.ts `findPlanFile` stay one-layout; a variants dir with no plan halts with a typed error naming the expected `mockups/[project]/` path. Narrowed 2026-11-19 after the leaf review (slots/leaf-review-{B,C}.md), A's: the halt fires only when no explicit path is given, the directory is the flat `deliverables/design/mockups` itself and it holds no plan; plan-less project directories (page mode) keep today's empty set; no consumer catches the halt. A consumer project already flat moves its files (signpost 6a). The Lens halt is reproduced on a fixture before the change. Rejected: 1b both layouts (flat dir cannot name the project), 1c explicit path everywhere, C's dispatch-time refusal of a flat output_path (a new gate no decision names; signpost 3a).

Q2 (#733) Gate takes the mockups-prep handoff; gate inputs read from the gate handoff.
- mockup-content-coverage.md's `phase_handoff_path` description and the four blueprints' mockups-content-verify phase text name the mockups-prep handoff.
- coverage-core.ts reads `assignments_path` and `state_path` from the test-verify handoff, where mockup-content-coverage.md declares them, and not from the producer handoff. The producer handoff supplies content_path, output_path and deliverable_dir only. `isTestVerifyHandoff` and lib/types.ts `TestVerifyHandoff` gain the two optional fields; the producer type drops them.
- Direct mode (no gate handoff; page-builder.md and page-assembler.md pass a master handoff, page mode) uses readActiveSet's default derivation.
- The halt naming the mockups-prep handoff is on the gate branch only.
- Same diff: mockup-paragraph-coverage INDEX.md contract; verify-fixtures.test.ts `writeHandoffs` moves state_path to the gate handoff; run-variant-count-proofs.ts's assignments_path placement checked and moved to the gate handoff where it feeds coverage.
- Reason: one source per fact (removing over adding) and no dead declared input. Rejected: 2b following master_handoff_path one hop (two valid handoff shapes for one input). C's standing point that 2a alone left dead inputs is adopted above.

Q3 (#741) 3a, using the existing manifest field. Each producer's own-output path input (design-create-mockup, design-create-design-system, design-create-components `output_path`) is declared `path_class: write-destination`, the value contracts.ts `MANIFEST_PATH_CLASSES` already defines and write-draft-pitch-copy already uses. handoff-resolver.ts `requiresVerification` returns false for a write-destination entry (covers overlay, existing-handoff, blueprint-binding and canonical branches), and `checkOverlayEntryPath` skips the on-disk existence check for it. Path security stays. The plan confirms validate-handoff-schema.ts's write-destination value check accepts the three producers' values. Reason: removing over adding (B: a new `role: output` field would name the same fact twice). Rejected: 3b derivation (incomplete: design-create-design-system has no spec_path_pattern or produces), 3c key name, a new `role` field (C's proposal, superseded by the existing field), mkdir or containment rules (no observed failure; pretool-skill.ts creates outputs.deliverable_dir, equal to output_path in producers).

Recorded only: drop inputs.output_path in favour of outputs.deliverable_dir (B); AMBIGUOUS draft written without the key (B); validateSpecPath at draft time (C); orchestrator wiring of phase_handoff_path from walk history (B).
