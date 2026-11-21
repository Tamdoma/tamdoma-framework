# Final-shape check: path-resolution, slot B

Evidence: main read 2026-11-19. Paths are under `.claude/`.

## [C1] ok

Buildable as text. All four blueprints carry `mockups-prep` and `mockups-content-verify` phases (`workspaces/website/blueprints/local-business-website.md:91,106`, `national-brand-website.md:90,105`, `ecommerce-website.md:90,105`, `workspaces/landing-pages/blueprints/advertising-landing-page.md:64,79`).

## [C2] defect: two consumers of the changed state are missed

- `skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md:20` documents the old rule: "The producer handoff may also carry `inputs.assignments_path` and `inputs.state_path`; when present they override".
- `runCoverage` has a second entry mode with no gate handoff. `coverage-core.ts:19-22` takes the producer handoff directly when the argument is not a test-verify handoff. Live callers: `skills/design-create-mockup/subroutines/build/page-builder.md:215` and `subroutines/finalize/page-assembler.md:165` (`--handoff <master_handoff_path>`). The final shape must state what direct mode does. Both callers are page mode, and the active set is read only for `variant-fan-out` (`coverage-core.ts:29`), so the consistent rule is: direct mode uses `readActiveSet`'s default derivation. Without this stated, a worker keeps the producer read as a fallback for direct mode.
- The type guards carry the old shape: `coverage-core.ts:97` and `lib/types.ts:95` hold `assignments_path` on the producer type. `isTestVerifyHandoff` (`:82-86`) needs the two optional fields.

## [C3] defect: the message must be scoped to gate mode

The halt lives in `readDesignMockupHandoff` (`coverage-core.ts:76-80`), which both modes share. In direct mode the argument is a master handoff passed by `page-builder.md:215`, so a message naming "the mockups-prep handoff" is wrong there. Name the prep handoff only on the gate branch (`:21-22`). A finalize handoff already fails the guard for lack of `inputs.content_path`.

## [C4] defect: duplicates an existing field, and misses three branches

- The manifest already has this concept. `hooks/types/contracts.ts:2` defines `MANIFEST_PATH_CLASSES = ['workspace-artifact-root', 'write-destination']`. `skills/write-draft-pitch-copy/SKILL.md:26-28` declares `output_path` with `path_class: write-destination`. `hooks/validation/validate-producer-consumer-bindings.ts:405` already classes such an entry as `output-destination`, and `hooks/validation/validate-handoff-schema.ts:395-400` validates the value. A new `role: output` field would be a second name for the same fact. Use `path_class: write-destination` on the three producers' `output_path`. None of the three has a `path_class` today, so no value collides.
- `checkOverlayEntryPath` is not the only place that asks for pre-spawn verification. `requiresVerification` (`hooks/infrastructure/handoff-resolver.ts:145-147`) feeds four more: existing handoff (`:921-923`, `:946-948`), blueprint binding (`:935-937`), canonical path (`:962-964`). A producer `output_path` that arrives by a blueprint binding still gets "must be verified before spawn" on a directory that does not exist. Fix at the one source: `requiresVerification` returns false for a `write-destination` entry, and `:826` skips the existence check for it. Path security at `:821-825` is untouched.

## Leaves

ok. No blocked-by is right.
