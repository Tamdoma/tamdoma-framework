# Leaf review, slot B (2026-11-19)

Code read at framework HEAD b510c9faa, 2026-11-19. Disagreements only. `attested-dilutor-sources` and `mockup-content-closes`: no defects.

## X1 mockup-content-syncs-every-string, design.md "Leaf architecture" and decision 7: three consumers of the single pair are missing

Evidence:
- `integrations/lens/closure-proof.ts:26-28` requires `applied_text` for every `applied_content` entry, and `:234` requires `present` to hold it. The built-site producer writes that same field: `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md:66,94`.
- `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md:36` ("Refine sync") replaces `replaced_text` with `applied_text`. The landing blueprint runs the same refine (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:92-95`).
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:42,107,165,218,293` reads `applied_text` on every round entry.

The design names only the write-content `apply-change` route, "the refine manifest parser" and `closure-proof.ts`.

Consequence:
- Decision 7 says "the old single-pair shape fails loud". If `closure-proof.ts` enforces that, every built-site content closure halts, because `apply-site-annotations.md` still writes one `applied_text`. The leaf must say the refusal applies to the refine manifest only, or add `apply-site-annotations.md` to owned surfaces.
- A landing-page refine round writes `replacements`, and the landing `apply-change` still looks for `replaced_text`. The copy file is not synced. Add this file to owned surfaces. It has no recording (`fixtures/apply-change-routes/recordings/` holds only `compositions` and `write-content`), so it needs no grant.
- `verify-refine-fixtures.ts` and the `refine-fixtures/two-round-baseline` manifest must move to the new shape, or that script fails.

## X2 mockup-content-syncs-every-string, brief.md criterion 2 and readiness.yaml grant: the repair recording carries the old shape

Evidence: `.claude/hooks/tests/fixtures/client-voice-spine/website/repair/artifacts/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` holds `replaced_text`. The grant targets list only the refine recording and the apply-change write-content recording.

Consequence: after the refine re-record, the committed repair stage still holds a single-pair manifest. If any replay or parser reads it, it fails loud, and the grant does not cover a repair re-record. The leaf needs the same rule #716 uses: re-record it, or show that no replay reads that file. If it must be re-recorded, the grant needs a third operation.

## X3 homepage-photo-subjects-vary, design.md "State changes and consumers": two readers are not named, and one swallows the refusal

Evidence:
- `.claude/skills/_shared/scripts/unit-outcomes.ts:300-312` calls `parseVarietyFindings` inside a bare `catch` that returns empty findings.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:1148` parses the findings of the fixture network.

Consequence:
- Decision 1 says "a missing block fails loud". At the unit-outcome check a missing block or an old 1.0.0 file is read as "no findings", not as an error. Brief criterion 1 ("the parser refuses a missing block") passes while this caller hides the refusal. The leaf must say what the unit-outcome check does with an unparseable variety file, and prove it.
- `run-fixture-network.ts` and the three `homepage-chain/review/*/variety-findings.json` fixtures must carry the block, or the homepage chain suites go red. The design names only "hand fixtures".

## X4 office-coordinates-reach-schema and mockup-content-syncs-every-string, design.md decision 1 and Interpretation: "waits for grant approval" contradicts the readiness

Evidence: #716 design decision 1 says "it waits for the operator's grant approval". #708 design decision 1 says L2 "waits for operator grant approval", and both Interpretation paragraphs repeat it. Both readiness files carry `grants[].approved` dated 2026-11-19 from need N1 (`forks/signposts.md` "## Needs" N1, status supplied). The review brief says "All six hand off now".

Consequence: an implementer reading the design alone stops and waits for an approval that already exists. The Interpretation lines should say the grant is approved under N1. The review brief also says "the last two" leaves carry the grant. The files show leaves 4 and 6 (#708 replacements and #716) carry it, and #715 carries none.

## X5 office-coordinates-reach-schema, readiness.yaml grant operation 4 and brief.md criterion 4: stage 9 has no recording

Evidence: `.claude/hooks/tests/fixtures/ia-spine/README.md` "## Stage 9: joined run" says "No recordings of its own", and the joined cases rerun $0 scripts on the stage 6 to 8 inputs and recordings.

Consequence: the grant operation "each stage 9 joined-run recording made on stage 7 output" names nothing that can be recorded, and it uses one of the four allowed invocations. Criterion 4's clause "every recording made on stage 7 output is re-recorded or shown byte-identical" has no object. Replace both with a script proof: the joined-run cases in `ia-spine.test.ts` pass on the re-recorded `seo-planning/buffalo`. Set the bound to the three real operations.

## X6 timed-out-case-keeps-its-root, brief.md criterion 4 and readiness.yaml proofs: no baseline for `framework:verify`

Evidence: the readiness proof records only `temp-project-root.test.ts` and `test:satellite-update-discard` (2 pass, 52 pass). `forks/charting-proofs.md` has no `framework:verify` line.

Consequence: criterion 4 is the only proof that none of the about 105 self-binding files relies on env carried between cases. Without a recorded green run at b510c9faa, the implementer cannot tell a failure this leaf caused from one already there. Record one baseline run, or word the criterion as "no failure that is absent on the base commit".

## Cross-leaf

- No blocked-by is missing. The two #708 leaves both edit `closure-proof.ts`, which is file overlap only.
- X1 is the one place where one leaf breaks another flow: the replacements shape reaches the landing-page and built-site routes that share the same closure code.
