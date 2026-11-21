# Design: resolver-keeps-output-path

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Path resolution, Q3 (#741) (forks/path-resolution.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/path-resolution-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q3 (#741) 3a, using the existing manifest field. Each producer's own-output path input (design-create-mockup, design-create-design-system, design-create-components `output_path`) is declared `path_class: write-destination`, the value contracts.ts `MANIFEST_PATH_CLASSES` already defines and write-draft-pitch-copy already uses. handoff-resolver.ts `requiresVerification` returns false for a write-destination entry (covers overlay, existing-handoff, blueprint-binding and canonical branches), and `checkOverlayEntryPath` skips the on-disk existence check for it. Path security stays. The plan confirms validate-handoff-schema.ts's write-destination value check accepts the three producers' values. Reason: removing over adding (B: a new `role: output` field would name the same fact twice). Rejected: 3b derivation (incomplete: design-create-design-system has no spec_path_pattern or produces), 3c key name, a new `role` field (C's proposal, superseded by the existing field), mkdir or containment rules (no observed failure; pretool-skill.ts creates outputs.deliverable_dir, equal to output_path in producers).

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

Excluded here: the other leaves' fork answers: path-resolution Q1 and Q2 (one-mockup-layout), checks-and-proofs Q1 (motion-document-alias), checks-and-proofs Q2 and Q5 (fable-design-pins), checks-and-proofs Q3 (underscore-deliverable-names), checks-and-proofs Q4 (impeccable-html-captures). #741 has no seed decision

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the resolver decision has one right answer, so resolver tests prove it, red first (charting-proofs P4: the key is dropped on main). No model stage.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/handoff-resolver.ts` (`requiresVerification`, `checkOverlayEntryPath`), the input manifests of design-create-mockup, design-create-design-system and design-create-components (`output_path` gains `path_class: write-destination`), the leaf's resolver tests, and `.claude/hooks/tests/orchestrator-wrapper.test.ts` (`checkProducerOutputPathEntry` forbids `workspace-artifact-root` on design-create-design-system's `output_path` and permits `write-destination`; its reason, a client-brand location outside the active workspace root, applies only to `workspace-artifact-root`, the one class `validatePathInput` in validate-handoff-schema.ts restricts to the workspace).

Interfaces: `MANIFEST_PATH_CLASSES` in `.claude/hooks/types/contracts.ts` already holds `write-destination`; `validateManifestEntryPathClass` in `validate-handoff-schema.ts` accepts it on `type: path` only. No new field.

Exclusions: dropping `inputs.output_path` for `outputs.deliverable_dir`; the AMBIGUOUS draft written without the key; validateSpecPath at draft time (all recorded Off route); directory creation (pretool-skill.ts creates `outputs.deliverable_dir`, which equals `output_path` in producers).

State changes and consumers: a write-destination entry is no longer verified before spawn on any branch (overlay, existing handoff, blueprint binding, canonical path). `validate-producer-consumer-bindings.ts` classes such a key `output-destination` instead of its current class. The existing write-destination entries also stop being verified before spawn, which is intended: write-draft-pitch-copy `output_path`, dev-build-redirects `phases/propose-map.md`, `review-and-freeze.md`, `emit-map.md`, test-audit-technical-seo `prep/redirect-inventory.md`, test-verify `verify/redirect-continuity.md` (B). Scope is the three named producers; `design_system_path` is a consumed input of design-create-mockup, not a write location (C). Open for the plan: committed expectations of the bindings classification.
