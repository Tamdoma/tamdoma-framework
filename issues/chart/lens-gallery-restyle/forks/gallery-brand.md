# Gallery brand

## Question

### Q1 · Which supported paths does the fix add?

A pre-upload requirement that every publish carries a fully resolved gallery presentation, an in-place restyle of the current published round (same round number, same reviewed files, same review link), or both.

### Q2 · What counts as a resolved presentation, and who resolves it?

Which values must be present (accent, background, surface, text, font), where they come from (the project's design system `tokens.yaml`, whose surface names are design-declared and whose font roles may be empty), whether the generator's silent defaults stay, and whether the mapping is a script or the handoff writer's judgment checked mechanically.

### Q3 · How does a restyle run?

Its trigger (route, flag or other), which round it targets, what it re-stages and re-checks, which state it rewrites (`publish.json` hashes, session), and when it refuses.

### Carries

- Map K5 and B rebuttal R2, R3: `issues/chart/satellite-slugs/slots/map-merged.md`, `map-rebuttal-B.md`.
- Operator instruction, scope every chart this session: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Operator instruction, scope the handed list: "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."
- Lens app needs no change (INTAKE.md Agent findings).

## Findings

Merged A,B notes: [slots/gallery-brand-merged.md](../slots/gallery-brand-merged.md). B blind notes [gallery-brand-B](../slots/gallery-brand-B.md), rebuttal [gallery-brand-rebuttal-B](../slots/gallery-brand-rebuttal-B.md), final checks [1](../slots/gallery-brand-final-check-B.md), [2](../slots/gallery-brand-final-check-2-B.md).

- better-than-training · `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Steps 1-6, read 2026-10-26 · publish always allocates highest+1; Step 6 writes publish.json after upload and identity check · a rerun cannot restyle; restyle needs its own route.
- better-than-training · `dev-lens-connector/scripts/generate-gallery.ts` `cssTokenLines`, read 2026-10-26 · each of five tokens defaults independently; chip text hard-coded `color:white` · defaults and hard-coded white are one silent-default class; on_accent added.
- better-than-training · `dev-lens-connector/scripts/check-review-evidence.ts`, read 2026-10-26 · `index.html` and gallery-only assets are exempt from reviewed-byte equality · restyle's source check reuses that exemption (C2).
- better-than-training · `dev-lens-connector/scripts/stage-publish-set.ts` `intendedHtmlFiles`, read 2026-10-26 · round-1 membership follows the mutable selection · restyle builds from the uploaded set, never the current selection.
- better-than-training · `.claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/tokens.yaml` and `design-create-design-system/subroutines/tokens/typography-scale.md`, read 2026-10-26 · surface names are design-declared, font roles may be empty · mapping is the handoff writer's judgment, completeness is the generator's check.
- better-than-training · `.claude/workflow/scripts/contracts-verify.ts` `checkMockupPublicationRoute`, read 2026-10-26 · checks only the blueprint's declared route · a handoff override route needs no validator change.
- better-than-training · `integrations/lens/commands/ensure-review-link.ts` (intake Agent findings) · reuses a matching active link · restyle skips it and reuses the recorded link.
- Operation proof (A): `bun run integration lens upload` overwrite-and-prune is recorded in `issues/closed/bash-capabilities/bash-guard-removal/readiness.yaml` proofs (2026-10-07, production Lens 84f6433, LENS_PROJECT_API_KEY_PROD from the framework .env): upload 2 rewrote `index.html` and pruned `a.html`, served bytes matched, cleanup read-back empty. Korvat's 2026-10-26 round-1 publish (#401) is a live upload on current production. Lens main a61f6bb still overwrites object keys (`lens/workers/api/src/handlers/mockups.ts`). Restyle adds no new external operation and no new property beyond what every loop-round publish already relies on (overwriting `index.html`).

## Taken

A's pick under autopilot, 2026-10-26: `1a 2a 3a` with corrections C (B notes and rebuttal R1) and C2 (final check R1).

1. Both paths. Reason: the requirement removes the silent default for new rounds; restyle repairs korvat's live round 1 and later corrections. Rejected 1b (korvat stays generic, #401 stays true), 1c (omission repeats every project).
2. The handoff writer maps the project's `tokens.yaml` by judgment to six required gallery values (accent, on_accent, background, surface, text, font_family) and logs the source token paths. `generate-gallery.ts` refuses a missing or partial set; its defaults and hard-coded white chip text are deleted. A non-system font family loads in the gallery from its recorded resources without script tags, and the staged gallery passes the Step 2.9 font-delivery gate, extended to `index.html`; an explicit system stack is valid when no client font supplies the role. Required on every publish (round 1 and loop rounds) and on restyle; the ecommerce, local-business and national-brand blueprints name it in the Lens phase Input, sourced from the design system. Not persisted in `publish.json` (B's note; no consumer reads it). Rejected 2b mapping script (invents surface/light invariants, cannot fill an empty font role); rejected generic-fallback font rule (A's own; B R1: declares a brand family that never renders).
3. Route `restyle: [connectors/restyle]`, a same-phase override like `pull`. Targets only `session.active_round` with its `publish.json`; refused when any newer round folder exists. Source check (C2): every reviewed path in `publish.json` (all but `index.html` and gallery-only assets) equal in path and hash in `_lens-publish/round-NNN/`; missing or changed bytes refuse and name the paths. Gallery links come from the round's published HTML in published order. Restyle writes the new `index.html` and gallery-only assets into that round directory in place, each file replaced atomically, removing gallery-only assets the new index no longer references; then uploads the full set with the existing upload command, skips `ensure-review-link` and reuses the recorded link, runs the identity round-trip checking title, links and the new style declarations, then rewrites `publish.json` atomically. Session and `review-link.latest.json` stay. Any interruption leaves reviewed bytes unchanged, so a rerun converges. Rejected 3b publish flag (two state transitions behind one switch); rejected separate replacement directory (B R2, superseded by C2 after B final check R1 showed its retry gap).

Standing consultant dissent: none (B final check 2: no disagreements).
