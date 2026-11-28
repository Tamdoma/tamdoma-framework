# Review A: peer-capture-freshness

Initial blind review, slot A. Base `b7b3010176`, reviewed head `85251aa84d` (two commits: tests `2d24d7f9b9`, product+docs `85251aa84d`). Diff: 5 files, +202/−51.

## Verification evidence

A's own kept evidence (implementation/report.md, checked against the kept logs):

- `akrogon verify` on `85251aa84d`: green, setup exit 0 (0.8 s), cheap exit 0 (20.9 s).
- c1 `--only measurement` exit 0 (`check-c1-measurement-drift-1795892929953-1002982.log`), c2 `--only variety-read` exit 0, c3 full run-fixtures exit 0 (50.7 s) on the committed head, c4 identity 8 pass + replay 41 pass.
- Red-first evidence in plan.md with kept logs: c1 red reproduces #924 verbatim (`HALT: PEER_REVIEW_STALE: site=site-3: peer review stale` thrown from verify), c2 red is the criterion's before-state (verify passing silently), c4 red is the two/three-source hash mismatch, K2c temporary-edit red (`control peer recaptured over a non-variety state`) with the violation reverted before the test commit.
- Test-commit trailers verified: `git log --format='%(trailers:key=Test-Change,valueonly,unfold)' 2d24d7f9b9` emits one single-line citation per touched test file.

The c1/c2/c4 green runs executed between the rebase and the product commit on tree content byte-identical to the committed head: `git diff` at commit time contained exactly the product+docs hunks the proofs exercised, so the evidence chain holds. The implement-end full run (c3) ran on the committed head itself. I reran nothing: no code changed since, no missing evidence, no specific concern beyond the checks I performed by inspection below.

## Per-criterion judgment

- **C1**: The flipped case exercises the real boundary — measurement-only mutation through the copy seam, prep, verify — and asserts affected recapture, peer byte-identity (manifest bytes and whole trees), verify acceptance, and the resume leg. Placing verify before the byte assertions makes the red world fail at the criterion's own observable (#924), confirmed in the kept red log. Sound.
- **C2**: The strip edits manifest entries only, matching the decision boundary (the manifest is the only surface `peerCaptureCurrent` reads). Reviews/findings rebind to mutated bytes, so the pre-fix world is internally consistent and verify genuinely passes silently there — confirmed red. Green-side the halt names `PEER_REVIEW_STALE` and `site-3`, and the nav-groups control peer pins the negative space. The control's byte assertion is not vacuous under stub determinism: a wrong recapture re-adds the stripped nav-groups entries, changing the bytes — and this exact failure fired in the K2c temporary-edit red.
- **C3**: Full-file green covers the dist-drift recapture case and the manifest-byte-change halt case. Package-drift on a peer has no dedicated case, but the criterion's declared proof is "existing cases stay green" and the package-hash leg is untouched by the diff (records-layer coverage exists in all-kind-review.test.ts). As declared, so proven.
- **C4**: Identity expectation computed independently over the two files; sensitive both directions. Replay 41 pass; no path under `.claude/hooks/tests/fixtures/unit-outcome/` in the diff, so recordings byte-untouched.
- **Design compliance**: 1a implemented exactly; verify untouched (`git diff` confirms); prep out of `MEASUREMENT_SOURCE_FILES`; recaptured peers never join the round's units; exclusions respected. The open question (state names from the capture library rather than a second hand-kept list) is resolved by housing the check in the library beside the layout it checks, with `MENU_OPEN_CAPTURE` single-sourced into the capture job.

## Merge-safety checks beyond leaf scope

`measurement_hash` is now write-only (schema-required stamp, never compared) — confirmed by grep across `.claude/`; this matches the design's consumer list, which keeps `captureSite` as a stamper.

`satellite-review-spine.test.ts` runs only in the merge-time suite (`hooks:selftest`), not in leaf `checks`: its seeded peer captures must satisfy the new completeness rule or the land run breaks. I enumerated every committed case manifest under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/case/**/capture/manifest.json` (distinct-15 ×15, nav-wrap, photo-carry, stub): **all carry `menu-open@390`, `header@1024`, `header@1440` — 0 missing**. Seeded peers reuse, no spine breakage.

Loop-stability: a recaptured peer's manifest is complete by construction (captureSite emits every required state unconditionally) and the test asserts the required entries reappear; a later prep's fingerprint covers the new manifest hash, so no capture loop. Subroutine-edit hole considered and dismissed: any leaf extending the variety lattice must extend the completeness check, which lives in a measurement-hashed file, so the lattice and the check cannot drift apart without a fresh request re-running the peer check.

Docs: `rendered-review-prep.md` step 3/4 claims match the implementation (verified line-by-line). Grep for other measurement-source or peer-recapture claims surfaces only test internals and historical recording READMEs — no stale live doc. No AREA.md in the diff. Recording READMEs narrate historical events; correctly untouched.

Model-choice scan: no check, gate or test in the diff decides pass/fail on model-written text or a sourceless count/similarity. No paid operations, no grants, no env names.

## Findings

### Nits

- **N-A1 — completeness check is presence-only over the states it names.** A page whose default captures vanished entirely, or a whole manifest page missing while the kind survives elsewhere, still reads complete, because the rule keys on states the variety unit reads, not full manifest integrity. Reproduction requires hand-editing or migrating a manifest into that shape — the realistic-source chain is thin (corruption or a future careless migration), the consequence is variety judgment on degraded evidence rather than the halt the leaf intends, and today's byte-completeness is otherwise guaranteed by the build/dist/package legs. Deferred because no realistic producer writes such a manifest today and the brief's criterion scopes the check to missing states, not general integrity. Promotion evidence: a real migration or edit path that drops entries or pages while keeping the manifest parseable.

## Verdict

`nits` — no Fix found. Every done-criterion has a test that would catch its failure at the real boundary, red-first evidence is recorded with kept logs, the merge-time spine consumers are safe by enumeration, and the design's binding decisions are implemented verbatim.
