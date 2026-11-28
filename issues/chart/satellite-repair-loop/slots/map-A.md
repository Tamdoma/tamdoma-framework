# Opening map, slot A: satellite-repair-loop

Main at d568b9e2e0, read 2026-11-28. Tier: better-than-training (inspected repo code) unless marked.

## Per report

- #914: fixed on main. `git merge-base --is-ancestor 2c8ca105bf HEAD` true; commit "Scope rendered-review batch IDs to the network" touches prepare-rendered-review.ts and rendered-review-prep.md. Close naming the commit.
- #915/#916 (one cause): photo-gate.ts:523-525 writes `<networkRoot>/photo-request.md` from the scoped `plans` (targets = `input.site_ids ?? affectedSites`, :411). No program reads the file: grep finds it only in photo-gate.ts, photo-gate.md and quickref.md. photo-gate.md step 3 says "Relay the printed message to the operator"; the printed stdout is the relay source. Smallest change: delete the file write and its doc lines; the message stays printed. Removes the class (no network-wide file to truncate). The preview + favicon half of #915 is documented output for every affected site (photo-gate.md step 2 and `## Output`; placement agent opens `06-images/preview/<slug>.html`, photo-gate.md `## Placement agent instructions`), so the scoped site getting them is by design, not a defect. Record only.
- #917: rule 1.1.0 text exists (rendered-satellite-review.md:97, photo-gate.md placement rule). Nothing tells the reviewer how closely to look; photos are up to 1600px long side, page captures 360-1440. #869's fix added clause text only; its proof could not show the reviewer sees digits. Carry (photo-carry.json, input_key holds rule text and version) keeps a 1.1.0 pass on unchanged bytes forever. Candidate: rule text requires judging anatomy on full-resolution crops of each visible hand, foot and face (reviewer makes them), and a version bump to 1.2.0 so every carried 1.1.0 verdict is re-judged on new walks (requirementsFingerprint hashes the rule, prepare-rendered-review.ts:250-292). Recorded model-facing text changes: signposts 7a allows re-record.
- #918: variety unit has `carry_path: null` (prepare-rendered-review.ts:340-352), so every round re-judges every pair. Verify already binds findings to per-site capture hashes (verify-rendered-review.ts ~1059). Photo changes alter captures, so a capture-hash carry would not have helped in #918 (photo replacements happened between rounds). The pair's design identity is the site package hash (pooled sites: variant assignment). Fork: carry pair verdicts by design identity, or hand the prior findings to the worker as evidence, or leave as model judgment.
- #919: on a new phase entry design-prep rewrites the manifest to the owed set (design-prep.ts:944-962), so zero owed units give `units: []` and advance-phase's zero-unit escape (advance-phase.ts:724) would close. The reporter's manifest kept the old `phase_entered_at`, so prep saw "same entry" and kept the stale pending site-1. Open: why the effective phase snapshot did not change across rewind -> photo-gate -> homepage-design (readEffectivePhaseSnapshot / rewind-phase.ts). SKILL.md step 7 documents the enter-blueprint bypass for zero handoffs; one gated close path would delete that branch.
- #923: refresh idea kind exists (update-cycle.ts:6), appendCycleIdeas (update-cycle.ts:216), republish.ts writes `ideas: []` (:96). Smallest change: republish.ts takes optional repeated `--refresh <slug>` with angle text, building refresh ideas (source_body_sha256 from the current body) into the same entry; runbook Rework row. Open: whether a refresh unit pulls new facts or only rewrites with existing ones.
- #924: prep's peer recapture rule (peerCaptureCurrent, :304-330, includes measurement_hash) differs from verify's peer freshness (reviewFreshness, satellite-review-records.ts:1019, capture manifest hash). Units cover only affectedSites (:481, :629). Smallest change: after capture, prep emits a review_only site unit for every peer whose reviewFreshness is not fresh (one rule shared with verify). #404's proof covered P2 peer hashes after a repair round, not a recapture from measurement identity.

## Forks

- F1 #918: carry by design identity vs prior verdicts as worker evidence vs none.
- F2 #917: crop requirement in rule text (model) vs script-made crops/tiles in prep.
- F3 #919: fix the entry identity so prep's own rewrite gives `units: []`, vs advance-phase admitting zero-handoff prep output, vs keep enter-blueprint route.
- F4 #923: producer only vs producer plus scoped facts refresh.

## Split (draft)

1. photo-request-scope (#915 #916): delete the write.
2. peer-review-units (#924): prep emits units for stale peers.
3. anatomy-crops (#917): rule 1.2.0.
4. variety-carry (#918): per F1.
5. homepage-zero-close (#919): per F3.
6. operator-refresh (#923): per F4.
No real dependency between them; 2, 3, 4 share prepare-rendered-review.ts but are independently checkable.

## Pitfalls

- Rule bump re-judges every live network's photos at next walk (cost, signposts 4a): accepted, it is the point.
- Variety carry could hide a real regression when a design changed without a hash change: key on the package hash the build uses.
- Deleting photo-request.md breaks any consumer habit of opening the file: printed message stays; docs updated.
