# Gallery brand: merged notes (A, B)

Sources: A research 2026-10-26 (this file), B blind notes `slots/gallery-brand-B.md`.

## Q1 · Which paths

- 1a Both: every publish requires a resolved presentation, plus a restyle of the current completed round. (A,B) Requirement removes the silent default for new rounds; restyle repairs korvat's already published round 1 and later brand corrections. Cost: handoff wiring in the three website blueprints plus one new connector subroutine.
- 1b Requirement only. Rejected (A,B): korvat round 1 stays generic, #401's title (cannot be restyled) stays true.
- 1c Restyle only. Rejected (A,B): the omission repeats on every new project.
- Pitfall: "new round means new link" is wrong; `integrations/lens/commands/ensure-review-link.ts` reuses an active matching start URL. (A,B)

## Q2 · Resolved presentation

- 2a The handoff writer maps the project's `tokens.yaml` to concrete gallery values by judgment and logs the source token paths; `generate-gallery.ts` refuses a missing or partial set and its silent defaults are deleted. (A,B) Surface names are design-declared (`canvas`, `paper`, `ink`, `hero` in `.claude/hooks/tests/fixtures/declared-surfaces/recordings/design-system/output/tokens.yaml`), so no fixed key mapping exists. Cost: blueprint Input lines in ecommerce, local-business and national-brand.
- 2b A mapping script from `tokens.yaml`. Rejected (A,B): it would invent `surface.canvas`/`raised` and light-only invariants the producer does not guarantee, and cannot fill an empty font role.
- Required fields: accent, background, surface, text, font_family (A,B), plus on_accent for the chip text that is hard-coded `color:white` today (B). A adopts on_accent: a hard-coded white is the same silent-default class (a pale brand accent makes white chip numbers unreadable).
- Font: `font_family.body` may be empty upstream (`design-create-design-system/subroutines/tokens/typography-scale.md`). The writer chooses the stack explicitly. (A,B)
  - A: the gallery loads no web fonts; the stack must end in a CSS generic family so a missing brand family falls back visibly to a chosen stack. Gallery font loading is off route.
  - B: a named non-system family must ship its loading resources under the existing font-delivery gate, extending `_shared/scripts/check-font-delivery.ts` (which skips `index.html` today) to the gallery.
- Persist the effective presentation in `publish.json`: B yes; A no, no consumer reads it and every publish and restyle handoff carries a fresh complete presentation.
- Logo, brand name, intro, guidance, display names, preview stay optional. (A,B)

## Q3 · Restyle

- 3a New route `restyle: [connectors/restyle]`, a same-phase handoff override like `pull`, legal while the Lens review checkpoint is pending. (A,B) `contracts-verify.ts` `checkMockupPublicationRoute` checks only the blueprint's declared route, so an override route needs no validator change.
- 3b A flag on `connectors/publish`. Rejected (A,B): two state transitions behind one flag.
- Target: only `session.active_round`, with its `publish.json` present and no newer round folder, complete or not. (A,B)
- Source bytes: the exact uploaded set, every path and hash checked against the round's `publish.json`; never today's selection or plan, since a recorded pick after round 1 would drop variants and the mirror upload would prune them remotely. (A,B) A: read from `_lens-publish/round-NNN/`; B: any saved published set, refuse and name missing paths when original bytes are gone.
- Gallery links come from the round's published HTML in its published order; the generator needs an explicit file-list input (plan question). (A,B)
- Replace only `index.html` and gallery-only assets; keep reviewed bytes and the review record. (A,B)
- Upload the full set with the existing `bun run integration lens upload`; do not run `ensure-review-link`, reuse the recorded link so a create can never replace it. (B; A adopts)
- Identity round-trip also checks the new style declarations, not only title and links. (B; A adopts)
- After verified upload, rewrite that round's `publish.json` atomically (index hash, staged hashes); session and `review-link.latest.json` stay. (A,B)
- Operation proof: the existing recorded call `issues/closed/bash-capabilities/bash-guard-removal/readiness.yaml` (2026-10-07, Lens 84f6433, same keys) ran upload twice (second upload overwrote `index.html` and pruned) and `ensure-review-link` twice (reused id). Korvat's 2026-10-26 round-1 publish is a live upload on current Lens. Lens main a61f6bb still overwrites keys (`lens/workers/api/src/handlers/mockups.ts`). (A)

## Where slots differ

- D1 font: A generic-fallback rule, no gallery font loading; B font-delivery gate extended to the gallery.
- D2 persisting the presentation in `publish.json`: B yes, A no.
- D3 restyle byte source: A `_lens-publish/round-NNN/` only; B any saved published set.
