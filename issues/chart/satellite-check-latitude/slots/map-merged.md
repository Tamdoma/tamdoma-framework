# Merged opening map (A, B, C)

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md. Tags name the seats whose map holds the line.

## Delivered on the active leaf branch (not re-done here)

- C1 margin, C2 audit pair table, C3 unresolved halt to `unmeasured`, C7 primary-family compare: removed by `90c106296` and `a36b9b21e` on `homepage-chain-recording`; reach main at its merge. (A,B,C)
- #387 is resolved there by C3 (audit side), #388 by C2; neither seed's asked-for rule ships. (A,B,C)
- Ownership options: pending step that closes #387/#388 after the leaf lands (A); door reconciles closure after merge (B); edit the running leaf's sources and done-criteria (C). Shapes forbids editing emitted contracts ("a later contract change becomes new intake"), so A proposes the pending step.

## Declared-colour layer

- C16 `contrast-core.ts` `validateSchemeContrast` via `parseScheme`/`readContrastTokenModel`: every surface x role >= 4.5 at audit parse, still on the leaf. Remove the ratio throw; keep shape, reference, colour-parse and opaque-surface checks. (A,B,C; found by B,C)
- C5 `dev-render-satellite/scripts/tokens-css.ts` `assertSemanticCarrierPair` from `templates/styles.ts` `schemeDecls`: all surface x role pairs, used or not. Remove the halt; keep CSS generation and reference failures. (A,B,C)
- C5 lives in frozen `renderers/<v>/render.js`; ship it as a new renderer version through the normal release path, never edit old bundles. (A,B,C)
- C4 `validateStaticSemanticCarrier`/`assertStaticContrastCarrier` class vocabulary: remove (A,B); keep, as the only guard on unsampled pages and no halt attributed to it (C). A notes: once C16 and C5 lose their ratio checks, C4 proves class presence only, not contrast.
- C6 hex-only: keep, it mirrors `satellite-tokens.schema.json` `$defs/hexColor` `^#[0-9A-Fa-f]{6}$` (A,B); normalize `#rgb` (C). A checked the schema pattern: `#rgb` already fails upstream schema validation.
- Generator self-check `generate-satellite-tokens.ts`: keep, deterministic (A,B,C). Restore margin in the shared `checkSatellitePairs` after the leaf (C); leave as the leaf ships it, the solver and the sweep check keep their own margin (B).
- R1 hover/focus no longer measured after C2: accept as a recorded gap (A,B); add a narrow token check for hover-link, focus-ring, onAccent at WCAG minimums (C). Operator G8 words: "resolved ... by removing brittle checks, not by adding rules".
- Spacing/radius exact strings in `measuredProfileFailures`: deterministic producer, leave (A implied, B); numeric compare (C).

## Content and network checks

- C8 BODY_H1_PRESENT: keep; repair path exists and G3 was a stale fixture (C); remove across renderer, assembly and verify (B); remove renderer halt, low confidence (A).
- C9 display lines > 3: remove (B,C); A adds: `display-copy.md` states the cap and is a model-facing input of the leaf's recorded S1 stage, so changing it invalidates that recording and forces a paid re-record.
- C10 meta > 180 in `assemble-page.ts` and `verify-network.ts` plus repair instruction text: remove upper bound, keep non-empty. (A,B,C)
- C11 disclaimer: remove the one-sentence cap, keep verbatim `includes` and body hash. (A,B,C)
- C12 nav label 22 chars: remove the char cap, keep non-blank; overflow is measured by `measuredStateFailures`; also the `verify-network.ts` repair brief limit. (B,C; A low confidence)
- C13 one body-link sentinel: keep. (A,B,C)
- C14 design_system_uniqueness 0: keep, binary identity is the network's product rule (A,C); remove, the payload slug is a tokens hash, not a design label (B).
- C15 instruction "exactly/verbatim": keep machine and evidence literals; change only text tied to removed caps. (A,B,C)
- C17 `unknownProperNoun` capitalization heuristic: remove as a hard gate (B). A checked: it is the only automated guard against invented entity names, its result is a repair finding, and one caller is `home-display.ts` (S1). A proposes keep.

## Tests

- Each leaf re-pins only the tests of checks it changes to function (code, field, kind); exact strings only for codes, hashes and commands. Keep wrong-family, corrupt-evidence and measured-below-AA failures. (A,B,C)

## Lifetime pitfalls

- Recorded spine stages: model-facing instruction edits invalidate recordings (standing design). C9 and C17 touch S1 inputs. (A; C as R6)
- Duplicate enforcement surviving a removal (four contrast layers, meta 180 twice). Removed by a criterion that accounts for every copy. (B,C)
- `unmeasured` growing silent; a malformed foreground colour also lands in `unresolvedReason` on the leaf shape and would pass. (C)

## Proposed split

- One issue, #389 in every leaf's `sources`, closing when all land. (A,B,C)
- Leaf `audit-declared-contrast` (C16, C4 if removed), leaf `renderer-token-gate` (C5, new renderer version), leaf `content-form-caps` (C10, C11 count, C12). (A,B,C; B adds C8, C9, C14, C17 removals)
- No external operation or paid run. (A,B,C)
