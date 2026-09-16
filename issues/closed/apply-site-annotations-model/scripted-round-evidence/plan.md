# Plan: scripted-round-evidence

Debate off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1: Extend `apply-site-annotations.md` in place. Add a `### Scripted rounds` subsection at the end of Step 5 (before `## Return`), where the manifest contract lives. No new manifest shape, no new entry or round fields.
- D2: Worked example 1 — global content correction. One `applied_content` entry: `applied_text` is the corrected literal; `edit_evidence.paths` lists every Astro source file the script rewrote for that literal (each a member of the round's `touched_files`); `present` carries `applied_text`; `absent` carries the pre-edit literal captured before mutation.
- D3: Worked example 2 — image replacement. One `applied_design` entry on the owning file: `present` carries the new `src` literal, `absent` the old `src` literal. The two literals are distinct strings so neither subsumes the other (parse refuses a subsumed `absent`).
- D4: The subsection states the scripted-round conditions, each already in the contract: the script may produce the round when the producer appends it atomically (temp file plus rename, Step 5); `absent` literals are captured before mutation (Step 3); the build gate passes before append (Step 4); `touched_files` stays bounded to the Astro root. Files outside the Astro root are outside the round and are named as such.
- D5: The subsection states verifier semantics in substance: each `present` literal must occur in at least one listed path, each `absent` literal in none. Consequence made explicit: `paths` enumerates every source file rewritten for that literal, not a sample — the `absent` check covers only listed paths.
- D6: Tests go in `integrations/tests/lens-closure-proof.test.ts` in a new `describe` block. Positive fixture: one round with two entries — the content correction across three source files (`src/pages/index.astro`, `src/pages/about.astro`, `src/content/site.md` shape) and the image swap on its owner — parsed by `parseAppliedAnnotationsManifest` and authorized by `authorizeClosure` against `observedMap` fixtures. No live resolve call, no fetch mock.
- D7: Negative tests on the same surface (`parseAppliedAnnotationsManifest` + `authorizeClosure`, asserting `LensClosureProofError.code`): a content entry whose `present` literal occurs in none of its `paths` fails `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT`; an entry whose `absent` literal survives in one path fails `LENS_CLOSURE_EVIDENCE_ABSENT_PRESENT`.
- D8: Fixture fingerprints are real digests computed inline via `annotationFingerprint` over the same-named snapshot annotation, matching the file's stated convention; no new fingerprint constants.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — file under edit; Steps 3–5 hold the evidence and append rules the examples cite.
- `integrations/lens/closure-proof.ts` — `EditEvidence` (:37-41), `parseEditEvidence` (path membership, `applied_text` verbatim, non-empty `absent`, substring rule), `assertContentPathCoverage` (E4), `verifyEditEvidence` (:396-405).
- `integrations/tests/lens-closure-proof.test.ts` — reuse `singleEntryManifest`, `manifestText`, `observedMap`, `authorizationContext`, `FINGERPRINT_*` constants.
- `shared/annotation-fingerprint/index.ts` — digest recipe for D8.
- `learnings/LESSONS.md` — `bun test` needs a `./` path prefix; leaf artifacts live in the authoritative checkout, not the worktree.

## Interfaces

None new. `EditEvidence { paths, present, absent }` and the `applied-annotations-v1` manifest are unchanged; `applied_content` keeps `applied_text`.

## Notes for review

- E4 (`assertContentPathCoverage`) only forces rendered `.html` members of `touched_files` into `paths` plus one non-rendered surface. An Astro scripted round touches `.astro`/`.md` sources, so the rule reduces to the non-rendered requirement and is satisfied by construction — the doc example does not need a rendered surface.
- Open limitation (preserved, not fixed): the `absent` check covers only listed `paths`. A scripted correction that leaves the old literal in a file the producer omitted from `paths` is not detected; evidence completeness is the producer's responsibility. The doc states this via D5 rather than implying whole-tree coverage.

## Checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` | Add `### Scripted rounds` subsection with both JSON entry examples and the D4/D5 statements | 1 |
| 2 | `integrations/tests/lens-closure-proof.test.ts` | New `describe` block; positive two-entry fixture round authorized per D6 | 2 |
| 3 | `integrations/tests/lens-closure-proof.test.ts` | Two negative tests per D7 | 3 |
| 4 | — | `bun test ./integrations/tests/lens-closure-proof.test.ts` green | 2, 3 |
| 5 | — | `bun run hooks:parity && bun run contracts:verify` exit 0 | 4 |

## Verification

1. `grep -c "edit_evidence" .claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` increases versus base; JSON examples introduce no key outside `id`, `fingerprint`, `disposition`, `applied_text`, `edit_evidence` (`paths`, `present`, `absent`).
2. `bun test ./integrations/tests/lens-closure-proof.test.ts` — new positive and negative cases pass alongside the existing 52.
3. `bun run hooks:parity && bun run contracts:verify` — exit 0 (baseline confirmed green: parity 13/13, contracts ok).
