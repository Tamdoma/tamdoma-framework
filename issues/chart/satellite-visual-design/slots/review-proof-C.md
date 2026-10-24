# Fork notes C: review-proof

Blind, main 042d4644d, 2026-10-21. Tiers: T1 code or standing design read directly at main; T2 chart records (taken forks, carries).

## Q1. Phone chrome rules made to bite

Pick: 1a, rubric plus deterministic cross-check in `verify-rendered-review.ts`.
- Reason: these two rules are fully measured after the phone-chrome Taken (clipped brand fields, overflow px, toggle on-screen, menu closed and focus after tap close). A fully measured implication should not depend on the review model applying prose correctly on every future network. Standing design puts writer and checker on one rule definition; the cross-check is that checker, and the D9 precedent shows verify already polices review completeness this way (T1 below).
- Cost: verify learns to parse the capture manifest and measured JSON for `header` and `menu-open` states; today it only hashes the manifest for currency (T1 below). The rule then exists in TS and in rubric prose, which needs an agreement test over shared cases. The cross-check can only halt, never write the finding: a halt forces a re-review session, which is the intended loud failure, but it is a real session cost when the model slips.

Rejected:
- 1b rubric only: it proves, once, that the model applied the rule in a recorded passing and failing case. That proof decays on every rubric change and says nothing about the next network, while the failure it guards against is silent: #344's network passed this exact review shape with the defects in plain sight. Paying a grant-bound re-record forever to keep proving a deterministic implication is machinery spent on the wrong layer.

Evidence:
- T1 `verify-rendered-review.ts:186-194`: D9 cross-check halts `REVIEW_MENU_EVIDENCE_MISSING` when an affected review lacks a menu-open P1 entry, with unit and fixture tests. It checks entry existence only; 1a extends it to entry result versus measured values.
- T1 `verify-rendered-review.ts:180-184`: verify currently reads the manifest only as bytes to hash. Measured-value parsing is new work, bounded to two states.
- T1 standing design, "Standing design lines": writer and checker share one rule definition, a model writer's instructions state the checker's rule, and a kept second copy has an agreement test. This is the line 1a's rubric text must satisfy.
- T2 phone-chrome Taken Q1 and Q2: the capture proof already extends `captureMenuOpen` (tap close, assert closed and focus, JS-off cycle) and adds the phone `header` state with named fail fields. The measured inputs 1a needs are therefore produced by that leaf, not by this one.

Pitfalls:
- Legacy captures lack the new measured fields, and a naive cross-check either bricks old networks at verify or silently skips them. Removed by gating on field presence with a halt that names recapture as the fix, never a silent skip. Which legacy manifests may still reach verify is a leaf input, not an assumption.
- Match key drift: the model writes a fail entry at the wrong width or state and both sides look right alone. Removed by matching on the exact (url_path, width, state) tuple and naming the tuple in the halt.
- The TS rule and rubric prose drift apart on an edge (for example, what counts as clipped when the brand wraps into the toggle's row). Removed by shared fixture cases run against the checker and cited in the rubric, per the standing agreement-test line.
- Ordering: verify cross-check merged before the phone capture fields exist would halt every review. The phone-chrome leaf's capture fields land first; this cross-check is a later leaf or the same leaf's last step.

Unasked:
- Direction: 1a as stated runs one way (measured fail must appear as a P1 fail). Should a model P1 fail where measured passes also halt? My answer if asked: no. The model may see a clip in the PNG that the measured fields miss; halting that direction would strip the review of its value over the checker.

## Q2. Proving the judged pair rule

Pick: 2a, prerequisite recorder extension plus two committed real-capture pair cases recorded under an operator grant.
- Reason: this is the standing design's exact pattern for a model-judged group check: one known-acceptable and one known-unacceptable case at target size, a fresh call only because a model-facing input (the rubric) changed, under a covering grant, smallest interaction that proves the property. Stub 1x1 PNGs cannot exercise a visual judgment, so real captures are not gold-plating; they are the minimum input the rule reads (T1 below).
- Cost: a prerequisite leaf builds recorder machinery (seeding from a case directory), kept out of the review-teeth leaf per the carries line that no leaf builds its own proof machinery. Committed cases add real PNG and dist bytes to the repo, and they go stale as model-facing inputs change, so later rubric changes inherit a grant-bound recapture, following the writer-recordings pattern (T2).

Rejected:
- 2b whole-run live replay: it drives research, planning, content sessions, build, and review on a fixture network (T1 below) to exercise one review rule. Standing design requires the smallest fresh interaction and a clean full run only when the criterion names whole-run behaviour; this criterion names one judgment. The forced-alike run is also confounded: forcing alike fights the assignment spreader upstream, so a green run may prove the forcing worked, not that the reviewer judged.
- 2c no real-call proof: ships a blocking judgment whose first test is a paying network at the human gate. False passes repeat #344, and false fails burn repair rounds. Standing design lets a model-judged check state what stays unproven after testing both case directions, not instead of testing them.

Evidence:
- T1 `run-unit-outcome-proof.ts:72,468-680`: the rendered-review kind seeds a stub 1x1 PNG per site, byte-appended for the peer, and computes seeded capture hashes and a prior review bound to them. Real captures need the seeding source changed, nothing about the replay shape.
- T1 `run-satellite-live-replay.ts` header: one run drives the whole blueprint with real sessions per phase and writes no receipt on any phase failure. Wrong blast radius for one review rule.
- T1 standing design, "Standing design lines": recorded-output rule with fresh calls only for changed model-facing inputs under grant; model-judged group checks test one acceptable and one unacceptable case at target size and state what stays unproven; committing a recording is test input, building replay support is machinery.
- T2 satellite-page-structure `writer-recordings` Taken: grant bounds pattern with at most 2 attempts per capture, a 6-session ceiling, named pins, and stop conditions. This fork's grant should state its own numbers in that shape.
- T2 review-teeth Taken layer 3: the judged fail names page, region, and both capture paths, and the spreader picks the replacement. The two cases must therefore carry peer captures per page kind, not single-site captures.

Pitfalls:
- Hash coherence: a committed case whose stored capture or build hashes do not match its files makes the review stale before judgment runs. Removed by the recorder computing manifest, build, and dist hashes from the case files at seed time, as the stub seeder does today, never trusting stored hash values.
- Building the look-alike case by forcing assignments upstream lets the spreader's occupancy pass re-spread it during build. Removed by constructing the case at review-input level: two real sites rendered alike under recorded assignments the spreader protects, captured once, committed as review inputs.
- Borderline pairs flip between sessions, so one recorded pass and fail can overclaim. Removed by choosing unambiguous cases (clearly distinct profiles, and a same-profile same-modules pair) and stating in the leaf report that borderline pairs stay unproven, per standing design.
- Case size: full captures at four widths for many pages bloat the repo. Removed by bounding each case to the page kinds the judgment reads (home plus one shared kind, both regions), with the peer set at real network scale only where P2 coverage requires it.

Unasked:
- Grant numbers: attempts per case, session ceiling, and expiry are not stated in the fork. Copy the writer-recordings bounds, or set new ones? A judgment that fails its unacceptable case on attempt one because of session variance needs the same one-recovery logic.
- Case refresh ownership: committed captures stay valid recordings while the renderer moves on, but they stop representing current output. Who refreshes them, and on what trigger, once a later frozen renderer renders visibly different pages?
