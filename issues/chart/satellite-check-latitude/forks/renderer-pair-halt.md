# Renderer all-pairs halt

## Question

Q1. C5 `dev-render-satellite/scripts/tokens-css.ts` `assertSemanticCarrierPair`, looped over every surface x role in `templates/styles.ts` `schemeDecls`, halts `SEMANTIC_CONTRAST` on unused pairs. It lives in frozen `renderers/<v>/render.js`. Remove it, and how does it ship?
Q2. C6 `hexString` accepts only `#rrggbb`. Keep, or normalize `#rgb`?

### Carries

- Same operator words as declared-contrast.
- `scripts/freeze-renderer.ts` freezes `RENDERER_VERSION` into `renderers/<v>/` and re-records expectations; it refuses to overwrite a complete freeze.

## Findings

- Q1 remove the halt, keep CSS generation and reference failures, ship as a new renderer version through `freeze-renderer.ts`; never edit old bundles. (A,B,C)
- Q2 keep: `satellite-tokens.schema.json` `$defs/hexColor` is `^#[0-9A-Fa-f]{6}$`, so `#rgb` already fails schema validation upstream. (A,B) Normalize (C, schema not inspected then).
- Pitfall: the active leaf and the fixture spine pin 1.11.0; a new version reaches a site only through its pin. (A,B,C)

## Taken

A's picks under autopilot, 2026-10-24:
- Q1: remove the halt in a new renderer version frozen by `freeze-renderer.ts`. Reason: a source-only edit changes no pinned site. Rejected: edit frozen bundles (breaks recorded expectations), keep (same false halt as C16).
- Q2: keep hex-only. Reason: it mirrors the schema boundary. Rejected: normalize (conflicts with the schema). C's map lacked the schema read; no standing dissent recorded in C's rebuttal.
