# Rebuttal B: satellite-repair-loop

Tiers: **read** = read on main at the cited line. **inferred** = follows from read code, not run. Paths are relative to `.claude/` unless they start with `issues/`.

## R1. F2, line "2a ... A's draft. No added state check: a peer capture missing a newly required state already fails VARIETY_COVERAGE_MISSING loudly."

Counter: the safety claim is false, so 2a ships with an unguarded hole.
- `varietyCoverageComplete` compares the pair keys in the findings file with the sitemap kinds. It never opens a capture (`skills/_shared/libraries/satellite-review-records.ts:1372-1408`, read). A judge that writes a verdict for a pair whose peer capture lacks the state passes coverage.
- The judge reads peer captures by width and state (`skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` Step 2, lines 48-53, read). After a measurement change the affected sites carry new-format captures and the peers old-format ones. Nothing detects the mix.
- If a halt did fire, 2a gives it no route. The peer cannot be recaptured without a build, dist or package drift, so the operator is back at the #924 workaround (republish the peer, redeploy).
- 2a also flips a committed proof: `skills/test-audit-satellite-network/test/run-fixtures.ts:6452-6530` asserts every peer is recaptured after a measurement-source change (read).

Ask: take 2b, or take 2a only with a stated done-criterion for the mixed-capture case. The cost A names for 2b ("two freshness rules plus the status twin") is one predicate with the site's role passed in, used by `reviewFreshness` and `reviewFreshnessSync` (`satellite-review-records.ts:1019,1073`, read). 2b keeps captures current and keeps the verdict bound to the build that was reviewed.

## R2. Leaves, line "Order: 2 first ... 3 and 4 ... blocked-by 2 only"

Counter: under A's 2a pick, leaf 2 itself edits `prepare-rendered-review.ts` (`peerCaptureCurrent` is at `:304-331`, read). The block still holds, but the reason changes: 2a makes later prep edits harmless only because peers stop recapturing. Under 2b leaf 2 does not touch prep at all. Either way the order line is right. The gap is the next clause:
- "no dependency between 3 and 4" is true for outcomes and false for merge. Both edit `prepare-rendered-review.ts` and `satellite-review-records.ts`, and both extend the same carry write block (`prepare-rendered-review.ts:653-680`, read). Two parallel leaves on that block conflict at merge. Ask: 4 blocked-by 3, or one leaf owns the shared carry plumbing.

## R3. F4, line "a tile at native pixels is the view a crop would give"

Counter: the arithmetic in the same line refutes it.
- 1.7 MP down to 1.15 MP is a linear factor of about 0.82. A native-pixel tile is 1.22 times closer than the whole image. That is not the difference between seeing three fingers and four (inferred from A's own numbers).
- My map said "enlarged tiles". The merge changed it to "native-pixel". The tile must be upscaled, or the grid must be fine enough that one tile fills the model's input. Neither is fixed by the draft.
- The line also rests on "the #917 reviewer ... judged from page captures". The intake marks that unverified: "Not inspected: the review transcripts for r1-r4 (whether the reviewer opened the asset files at all and at what size)" (`issues/chart/satellite-repair-loop/INTAKE.md`, #917 section, read). If the reviewer never opened the asset, the fix that works is naming the files in the carry, and tile scale is secondary.

## R4. F4, line "catch rate stays unproven ... making one needs an outside image call ... A drops it"

Counter: an outside image call is allowed. The session hard limits say "paid calls only as charting probes under the standing 3b answer" (`issues/chart/satellite-repair-loop/forks/signposts.md`, Hard limits line, read). The framework owns the caller: `photo-generate.ts` (`skills/dev-render-satellite/subroutines/phases/photo-gate.md:42`, read).
- Dropping the probe repeats the exact gap that made #917 a recurrence of #869 (agreed fact, merged map line 13). Signpost 6a requires the leaf to fix why the earlier proof missed it.
- Ask: one probe at charting. Generate a few hand close-ups, pick one with a wrong digit count by eye, judge it whole and tiled. It decides tile scale (R3) and gives the leaf a real fixture.

## R5. F4, line "rule 1.2.0 adds a full-resolution sentence so every 1.1.0 carry expires with no key code"

Counter: the rule text is shared verbatim with the placement lane, which has no tiles (`skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts:14-23`, `skills/dev-render-satellite/subroutines/phases/photo-gate.md:55`, read). A sentence that names tiles is false there. Accept the bump only if the sentence is view-neutral (digits judged at a size where they can be counted) and the tile pointer stays in the Photos paragraph.

## R6. F6, line "Add content-prep to entry_phases (C). A's draft: yes, no declared entry reaches prepare-briefs."

Counter: the premise is wrong. Entry with no `--at` lands on the first phase and walks through `content-prep`. That is the documented route for every cadence cycle: "No `--at`: entry lands on the blueprint's first phase" (`skills/admin-satellite-publish-cadence/SKILL.md:52-54`, read). Cadence refresh ideas reach `prepare-briefs.ts` this way today.
- Ask: no blueprint edit. The runbook row uses the same command cadence prints. A new entry phase adds an untested mid-walk entry for a route that already works.

## R7. F5, line "C's sameEntry guard is the named candidate"

Counter: `null === null` does not fit the report. The reported manifest holds `phase_entered_at: 1795561132493` (`INTAKE.md`, #919 section, read), and `sameEntry` compares that number with the live entry time (`skills/design-satellite-homepage/scripts/design-prep.ts:944`, read). A null live value gives `false` and a rewrite. Keep the red-first fixture and name no candidate in the leaf, or the plan will anchor on it.

## R8. F3, line "Pooled sites (no package): always judged"

Minor. Say why in the leaf: the judge reads each site's favicon from dist (`rendered-satellite-variety.md:53`, read). A package site's favicon comes from the package mark, so the package hash covers it. A pooled site's favicon does not. That is the reason C's favicon leg is unnecessary for package sites and the reason pooled sites cannot carry on the package key.
