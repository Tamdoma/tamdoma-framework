# Implementation report: scripted-round-evidence

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — added `### Scripted rounds` subsection at end of Step 5: two worked entries (scripted `applied_content` correction across three source owners, `applied_design` image swap on its owner), the scripted-round conditions (atomic append, pre-mutation `absent` capture, build gate, Astro-root-bounded `touched_files`, outside-root files named as outside the round), and verifier semantics with the every-rewritten-file consequence for `paths`. No new fields.
- `integrations/tests/lens-closure-proof.test.ts` — new `describe('Lens closure scripted round')`: one positive two-entry round authorized via `parseAppliedAnnotationsManifest` + `authorizeClosure` against `observedMap` fixtures, plus negative tests for `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT` and `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`. Inline `annotationFingerprint` digests; no fetch mock, no verifier changes.

## Commands run

- `bun test ./integrations/tests/lens-closure-proof.test.ts` — 55 pass, 0 fail (3 new tests).
- `bun run test:integrations` — 269 pass, 0 fail across 12 files.
- `bun run hooks:verify` — all stages pass (typecheck, selftest, parity 13/13, libraries, mojibake, image-prop-wiring).
- `bun run contracts:verify` — contracts: ok (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `bun run hooks:parity` — 13 pass, 0 fail.
- `grep -c "edit_evidence" apply-site-annotations.md` — 4 → 7; JSON examples use only existing keys.

## Commits

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- Head: `bf140b325` — "Document scripted round evidence in apply-site-annotations and pin it in closure-proof tests"

## Worker returns

- brief-1 (doc subsection): landed; grep 4→7; parity/contracts exit 0; no limitations.
- brief-2 (tests): landed; 55 pass; parity/contracts exit 0; no limitations.

## Known limitations

- The `absent` check covers only listed `paths`; a scripted correction leaving the old literal in a file omitted from `paths` is not detected. Documented in the subsection (plan D5); preserved per design, not fixed.

## Unverified criteria

None. All four done-criteria verified: doc examples with existing fields only (1), positive fixture round authorized (2), both negative codes asserted (3), parity + contracts exit 0 (4).
