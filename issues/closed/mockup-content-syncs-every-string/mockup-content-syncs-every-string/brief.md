# Brief: mockup-content-syncs-every-string

## What

A mockup refine round records every replacement an annotation makes: `replacements: [{replaced_text, applied_text}]` per `applied_content` annotation, each literal in its edit evidence, and the write-content and landing-copy `apply-change` refine sync applies each one to the writer page. The mockup manifest's old single-pair shape fails loud. The built-site manifest keeps its single pair (leaf review 2026-11-19) (A,B,C). The refine text says the writer path is relative to `content_path` and tells refine to pick literals with no markup.

## Why

The mockup refine manifest holds one `applied_text`/`replaced_text` per annotation, so an annotation that changes 11 headings syncs one of them to the writer file and closes with one literal checked (Tamdoma/tamdoma-framework#708, the multi-string part; the closure part is owned by mockup-content-closes).

## Done-criteria

1. On an 11-string hand manifest, `parseAppliedAnnotationsManifest` (`integrations/lens/closure-proof.ts`) accepts a mockup `replacements` list and refuses the mockup single-pair shape, a built-site single-pair entry still parses, and resolve requires every listed literal in evidence. `test:mockup-refine` passes on its fixtures moved to the new shape. Proof: the leaf's own cases in `bun test ./integrations/tests/lens-closure-proof.test.ts` and `bun run test:mockup-refine`, red first (leaf review 2026-11-19) (A,B,C,D).
2. The refine case input (`client-voice-spine/website/inputs/refine/annotations.json`) gains one text annotation whose change spans several strings. The client-voice-spine website `refine` and `repair` stages and the `apply-change-routes` write-content recordings are re-recorded from one real run each under the leaf grant, never hand-patched. The recorded refine round lists every replacement of that annotation, the recorded refine-sync writer page holds every applied string and none of the replaced ones, and the closure accepts the round. Proof: the re-recorded fixtures replayed by `client-voice-spine.test.ts` and `apply-change-routes.test.ts` (leaf review 2026-11-19) (A,B,C,D).
3. The landing `apply-change` refine sync (`write-draft-landing-copy/subroutines/targeted/apply-change.md`) applies each replacement; no recording carries it. Read by the reviewing seat (leaf review 2026-11-19) (A,B,C).
