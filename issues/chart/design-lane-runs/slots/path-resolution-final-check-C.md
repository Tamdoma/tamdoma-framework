# Final-Shape Check: path-resolution — Slot C

- **[C1] ok.** Buildable on `main`; no conflict with locks (`seed-decision-73{4,5,6}.md`) or signposts; no test asserts verbatim wording of `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` or the four blueprints' `mockups-content-verify` phase text.

- **[C2] Defect — misses existing consumers and contract types:**
  1. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` (`TestVerifyHandoff`) and `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`isTestVerifyHandoff`) do not yet type or validate optional `assignments_path` and `state_path` on the gate handoff—both must be updated.
  2. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (`writeHandoffs`) writes `state_path` (and `expected.producer_inputs`) onto `producerHandoff.inputs`, not `testVerifyHandoff.inputs`; moving reads exclusively off `producerHandoff` breaks those fixtures unless `writeHandoffs` is updated in the same leaf.
  3. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` (Contract) explicitly documents direct `--handoff <producer-handoff>` invocation (`testVerifyHandoff === undefined` in `runCoverage`) and says the producer handoff may carry `inputs.assignments_path` and `inputs.state_path`. Removing producer-handoff reads requires updating `INDEX.md` (or preserving producer reads when `testVerifyHandoff === undefined`).
  4. Note on the plan note: `.claude/workflow/scripts/run-variant-count-proofs.ts` puts `assignments_path` on the finalize handoff (not the prep handoff passed to `coverage`), so verify before assuming a move there.

- **[C3] ok.** Buildable in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (`readDesignMockupHandoff`); no lock or signpost conflict.

- **[C4] Defect — misses `requiresVerification` call sites and manifest schema validation:**
  1. Changing only `.claude/hooks/infrastructure/handoff-resolver.ts` (`checkOverlayEntryPath`) is insufficient: `requiresVerification(entry)` is also called by `resolveOverlayEntry` (sets `verification_required: true` on the `RESOLVED` field) and `resolveImmediateEntry` (emits `addVerification` `glob` for `existing_handoff`, `blueprint_binding`, and `blueprint_phase`). Put `entry.role !== 'output'` in `requiresVerification(entry)` in addition to skipping `fileExists` in `checkOverlayEntryPath`.
  2. `.claude/hooks/validation/validate-handoff-schema.ts` (`validateManifestEntry`) validates every other `ManifestEntry` field (`path_class`, `source`, `minimum`, `default`, `nonempty`, `max_items_from`). Add `validateManifestEntryRole` (only `'output'`, only on `type: 'path'`) plus `role?: 'output'` on `ManifestEntry` in `.claude/hooks/types/contracts.ts`, otherwise misspelled or non-path `role` fields pass silently.
