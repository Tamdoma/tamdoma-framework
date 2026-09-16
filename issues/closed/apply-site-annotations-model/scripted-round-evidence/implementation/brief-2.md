# Brief 2: scripted-round verifier tests in lens-closure-proof.test.ts

## 1. Goal

Add fixture tests proving a scripted round — a content correction across three source files plus an image swap — passes the closure verifier, and that the two evidence failure modes refuse. Plan decisions D6–D8.

## 2. Acceptance criteria

1. A new `describe` block in `integrations/tests/lens-closure-proof.test.ts` holds the new tests.
2. Positive: one fixture round with two entries — an `applied_content` entry whose `edit_evidence.paths` span three source files (e.g. `src/pages/index.astro`, `src/pages/about.astro`, `src/content/site.md`) and an `applied_design` image-swap entry on its owning file — parses via `parseAppliedAnnotationsManifest` and authorizes via `authorizeClosure` against `observedMap` fixtures. No live resolve call, no fetch mock.
3. Negative: a content entry whose `present` literal occurs in none of its `paths` fails with `code === 'LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT'`; an entry whose `absent` literal survives in one path fails with `code === 'LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT'`. Assert through `parseAppliedAnnotationsManifest` + `authorizeClosure` (the same verifier surface as the positive test), catching `LensClosureProofError`.
4. Fixture fingerprints are real digests computed inline via `annotationFingerprint` over the same-named snapshot annotation (existing convention, see the file header comment); no new fingerprint constants.
5. `bun test ./integrations/tests/lens-closure-proof.test.ts` passes with the new tests included.

## 3. Read-first

- `integrations/tests/lens-closure-proof.test.ts` — reuse `singleEntryManifest`, `manifestText`, `observedMap`, `authorizationContext`, `FINGERPRINT_*` constants, `LensClosureProofError` import. Copy the existing `authorizeClosure` test style.
- `integrations/lens/closure-proof.ts` — `parseEditEvidence` (path membership in `touched_files`, `applied_text` verbatim in `present`, non-empty `absent`, substring refusal), `assertContentPathCoverage` (E4), `verifyEditEvidence`.
- `shared/annotation-fingerprint/index.ts` — `annotationFingerprint` signature for inline digests.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `integrations/tests/lens-closure-proof.test.ts`. Add one `describe` block. Needed: `singleEntryManifest(entry, touchedFiles)` builds a one-round manifest; for the two-entry positive case, build the manifest inline or extend locally — do not change existing helpers' signatures. `authorizeClosure(manifest, annotationId, { appliedAnnotationsPath, observedContent })` returns `AuthorizedClosureProof` or throws `LensClosureProofError` with `.code`.

E4 note: `applied_content` evidence must include every `.html` member of `touched_files` plus one non-rendered path. The fixture's `touched_files` are `.astro`/`.md` sources, so listing the three source paths satisfies it.

## 5. Do-not, reasons and exceptions

- Do not modify `closure-proof.ts` or any other source — the design excludes verifier changes; tests only.
- Do not add a live resolve/fetch path — the design says no live resolve call; `authorizeClosure` is the surface.
- Do not weaken an assertion to make a test pass; a contract surprise is a mismatch returned with evidence, not a workaround. The exception is a revised brief from B.
- Do not edit any other file.

Restated: tests only, no verifier or helper signature changes, no fetch; conflicts return as mismatches.

## 6. Ordered steps

1. Write the new `describe` block with the positive two-entry test first; run it red (before code there is nothing to make red — the tests are the artifact, so write then run green).
2. Add the two negative tests reusing `singleEntryManifest` (criteria 3).
3. Run the command in section 7; paste results.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun test ./integrations/tests/lens-closure-proof.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`.

## 8. Done-when, evidence and report

All criteria met; `bun test` output pasted showing new tests passing; parity/contracts exit 0. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
