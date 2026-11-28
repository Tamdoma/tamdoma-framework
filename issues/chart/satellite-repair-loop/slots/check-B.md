# Check B: satellite-repair-loop leaf drafts

Tiers: **read** = read on main at the cited line. **inferred** = follows from read code, not run. Paths are relative to `.claude/` unless they start with `issues/`. Nothing was run except greps.

## Task 1. Disagreements

### peer-capture-freshness

- D1. Criterion 2 recreates the #924 dead end for the one case it adds. A peer recaptured for a missing state gets new manifest bytes, and verify then halts `PEER_REVIEW_STALE` (`skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:934-941`, read). Verify is excluded from the leaf and no criterion runs verify after that recapture. The leaf must state the route for this case (the peer joins the cycle, or prep halts naming it) and prove it, or the same proof gap as #404 returns.
- D2. Owned list misses `skills/_shared/libraries/satellite-site-capture.test.ts`. Lines 98-108 compute the expected identity over three files including prep (read). Criterion 4 turns it red.
- D3. Owned says "recordings under `*/recording/` (re-derived bindings only)". Committed `measurement_hash` values also sit in the case dirs: `git grep -l measurement_hash` lists 32 files under `distinct-15` across `case/sites/*/08-review/capture` and `recording/`, 5 under `nav-wrap`, 7 under `photo-carry`, 2 under `stub` (read). The case manifests are outside ownership as written.

### variety-pair-carry

- D4. Owned list misses `skills/_shared/libraries/variety-findings.schema.json`. It has `additionalProperties: false` at the top level (line 6, read), and `writeVarietyFindings` validates against it (`satellite-review-records.ts:1416-1436`, read). Storing a design key per site cannot pass without editing it.
- D5. Owned list misses `skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`. Step 3 (line 50) is the text that describes units and their `carry_path` (read). It goes stale.
- D6. Missing consumer: the frontmatter of `rendered-satellite-review.md` says `carry_path` is "null for variety units" (lines 19-21, read). After this leaf that is false, and the file is the pinned rubric, so fixing it changes `rubric_blob`. The design's 7a exclusion ("re-records nothing") holds only if the stale sentence stays. Decide: leave it and say so, or hand the one-line fix to photo-anatomy-crop, which re-records anyway.

### photo-anatomy-crop

- D7. Design, Owned: "written through `check-photo-relevance-rule.ts`'s sync, never by hand". The script has no write mode. Its only writes are stdout and stderr lines (`skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts:28,124,128`, read), and the package script calls it with `--check-subroutines` (`package.json:37`, read). The two copies are edited by hand and the checker confirms them.
- D8. Missing blocked-by: peer-capture-freshness. Both leaves rewrite the same four recording dirs. The peer leaf re-derives `measurement_hash` and `input_revision` in them. This leaf replaces them with paid re-records. In either order without a block the second leaf conflicts with the first, and a re-record made before the peer leaf lands is bound to the old three-file identity and needs a second re-derivation. See Task 2.
- D9. Missing proof for something the contract relies on: the rule now requires a crop, and where a worker writes one is left "open for the plan". Both lanes have Bash (`skills/meta-batch-slot-1/SKILL.md:9`, `skills/dev-render-satellite/SKILL.md:13`, read). Whether the write guards let a forked batch worker write and read a scratch image was not observed. If they do not, criteria 3 and 4 cannot produce a crop inside ownership. One dry probe at charting settles it.
- D10. Same file, same section as photo-gate-scoped-run. The rule copy is at `skills/dev-render-satellite/subroutines/phases/photo-gate.md:55`, inside `## Placement agent instructions`, which the other leaf rewrites. Name the overlap in both designs or block one on the other.
- D11. Brief, Why: "the judge looked at downscaled page captures" is written as fact. The intake marks it not inspected (`issues/chart/satellite-repair-loop/INTAKE.md`, #917, "Not inspected: the review transcripts"). The leaf's fix assumes the reviewer lacked a close view. If the reviewer never opened the asset, a sentence in the rule changes nothing. State it as unverified.

### homepage-zero-close

- D12. Criterion 1 requires the reported sequence to be "red on today's code". Main's code predicts green: a new entry gives `sameEntry` false and prep rewrites the manifest to the owed set, which is `units: []` (`skills/design-satellite-homepage/scripts/design-prep.ts:944-963`, read; design-prep.ts unchanged since the reported release, `git log c0a508e2..HEAD`). If the reproduction is green the criterion cannot pass and the leaf has no exit. Either run the reproduction at charting, or add the branch: green reproduction keeps the test, ships the step 7 text, and reports the cause as not reproduced.

### photo-gate-scoped-run, republish-refresh-ideas

No disagreement beyond the standing dissent already recorded for 2c.

## Task 2. Final-shape check: prep out of MEASUREMENT_SOURCE_FILES

- After the removal nothing binds recordings or live captures to prep's bytes. The only byte reference is the list entry itself (`skills/_shared/libraries/satellite-site-capture.ts:99`, read). `measurement_hash` has one writer and no other reader in scripts (`satellite-site-capture.ts:602`, grep, read). The rubric pin covers `rendered-satellite-review.md` only (`workflow/scripts/lib/rendered-review-case.ts:45-46`, read). `source_revision` in `evidence.json` is provenance, not a check (`workflow/scripts/check-unit-outcome-proof.test.ts:390`, read). The replay and recording drivers call prep as a script, so they bind its behavior, not its bytes (`workflow/scripts/record-homepage-chain.ts:82`, `run-satellite-live-replay.ts:132`, `run-satellite-update-replay.ts:168`, read).
- So A's correction is right on its stated ground: photo-anatomy-crop does not wait on prep edits.
- It still needs a block for a different reason: D8. The removal itself changes the identity once, and that one change lands in the same recording files this leaf re-records. Set photo-anatomy-crop blocked-by peer-capture-freshness. The paid runs then record under the final identity once.
- variety-pair-carry blocked-by peer-capture-freshness is still right. Landed first, its prep edit changes the identity, recaptures every peer on consumer networks and triggers #924, and forces a recording re-derivation the peer leaf then repeats.
- One side effect to state in the peer leaf: the removal changes the identity for every consumer once. Each network's next prep starts a new request and recaptures its affected sites. Peers are untouched because their leg is gone (inferred from `prepare-rendered-review.ts:288-296,304-331`).
