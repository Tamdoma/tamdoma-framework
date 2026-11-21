# Map A: repair-loop-closure (2026-11-20)

All evidence better-than-training: framework main at 0fcd620852 and the Buffalo Exterminators working tree (commit f772a0b07 plus uncommitted lock hunks), read 2026-11-20.

## The loop as a system

Inflow: render-verify gate findings (render, image, nav, meta, contrast, finished-site-review) → `gate-repairs.ts emit` → `repairs.json`. Drains inside `development-render-verify`: dev-assemble-batch (`repairs_with`) for page-file causes; dev-build-astro `apply-change` kind `component` for shared-file causes (#778); `operator_dispositions` for upstream producers (#779). Exit: gate rerun with `repairs: []` → `advance-phase.ts --gate-handoff`. Stocks that stuck: unmappable template findings (no repairs file at all, #777); per-route workaround branches (#778); unadmitted write-batch entries (#779); failed repair records that no later run supersedes (#792); proven checker false positives (#772).

## F1 #777 lands as written (prose)

Main `render-coverage.md` page-unit derivation still derives slugs; five pointers say "slug from ...". Buffalo diff is exactly the lock (render-coverage.md one paragraph; image, nav, meta, text-contrast one word each; finished-site-review.md `dev-assemble-batch` mapping line). `.page-map.json` entries carry `sources` with the `src/pages/` file (`kit/pattern-page-map-writer.cjs` `pageSources`), so the lookup has its input on every blueprint. No script (lock Not in scope).

## F2 #778 lands as written (prose)

`failing-checks.md` gains one paragraph after step 3. `REPAIR_OWNERS.component` is already `dev-build-astro`/`apply-change` on main. Buffalo also added `composition: design-create-compositions apply-change` to `REPAIR_OWNERS`; no lock names it, so it is not ported here (recorded only, it belongs to whichever seed introduced it).

## F3 #779 prose lands; its "never emits" needs a proof form (fork)

Main `mapFindings` already routes `producer: operator` + kind `rendered_review` at `development-render-verify` to `operator_dispositions`; only `finished-site-review.md` prose changes. Lock done-test: "render-verify never emits a `repairs[]` entry whose producer the phase cannot dispatch." Prose alone cannot prove "never". Producer admissibility has one right answer (the blueprint phase's `repairs_with`), so an emit-side refusal is a script check with a named source. Options: (a) emit fails loud (`UNMAPPABLE_FINDING`-style) on a `development-render-verify` repair whose `producer` is not the phase's `repairs_with`; the prose states the same rule (writer and checker share one rule). (b) prose only; the reviewing seat reads a re-recorded run.

## F4 The finished-site-review recording family is stale after #777 and #779 (fork)

`hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable` (captured 2026-10-16, revision 763adfa2) recorded `repairs.json` with `write-batch` and `design-compose-batch` entries; `finished-site-review.test.ts` asserts those producers and replays them through real emit and per-producer batch-lane repair. Its transcript loaded `render-coverage.md` page-unit derivation. #777 D3 and #779 D2 change that model-facing input, and #793 (browser-gate-cost chart) changes the same file (capture_id/reused hunks seen in Buffalo's copy). Under option F3(a) the replay of the old findings refuses, so the #779 leaf cannot merge green without a re-record. Signposts 5a: one paid re-record per family, batched behind the leaves that change its inputs, under an operator grant (needs row N1).

## F5 #792 ports with adaptation to main's `HandoffView`

Buffalo's `repairAcceptedByGateRerun` reads `entry.handoff.*`; main's `recordSuperseded` uses `viewOf(entry)` and `isRepairRecord(view)` with a cached `view.repairs_envelope`. `HandoffView` and `WorkIdentity` carry no `scope`; scope comes from the parsed handoff (`PhaseRecord.handoff`, null when unparsed → no match, fails closed). `boundGateRepairs` extraction: main's inline lookup in `checkGateRule` is the same loop. `triageRefusals` builds `replaced` from `recordSuperseded`, so one call site covers both readers.
#792 Not verified 1: main's session-ended close (`hook-state-tracking.ts`, the `completed_at = now` after proofs) rejects a record whose `completed_at` changed since the proofs ran and does not rely on `finalizeDispatch` restamping. Only `skill-completion.ts finalizeDispatchRecord` calls `finalizeDispatch`, always passing an outcome. Not a finding.
#792 Not verified 2: test-verify has no route-subset input for render-verify (census of `.build-origin.json` routes), so scope + route match suffices on main. Not a finding.

## F6 #772: the exit already exists; only text is missing

test-verify SKILL.md Step 3 applies the sanctions register (`_shared/schemas/sanctions.md`): an operator-written `sanctions.yaml` entry (`rule_id`, exact `scope` or `*`) downgrades a finding to WARN before emit, so the rerun writes `repairs: []`, and #792 supersedes the failed repair records. The reporter searched for a residue path and missed it. Pick (signposts 4a): no new acceptance path; `checkGateRule`'s "lists N repair unit(s)" refusal and parallel.md Repair Lane name the two exits (fix the producer or checker and rerun; or an operator sanction entry, then rerun). Cost: one refusal string change; tests matching the old string keep the prefix.

## F7 Split

- L1 #777 + #779 prose + #778 prose (all agent-applied render-verify repair prose): deterministic, no grant.
- L2 #792 code (advance-phase + finalizeDispatch + tests from Buffalo adapted): deterministic.
- L3 #772 text (refusal string + parallel.md): deterministic; could ride with L2 (same file, same reader) but is an independent outcome.
- Re-record of the finished-site-review family: paid, after L1 (and #793 if batched).
No real dependency between L1, L2, L3. The #792 done-test ("a #778 shared-file repair round ... closes") is proven by the Buffalo-shaped synthetic test in `failure-path-close.test.ts` plus `close-attempt-records.test.ts`, not a live run.

## Pitfalls

- P1 Porting Buffalo's whole `finished-site-review.md` drags #793's capture_id/reused hunks in. Removed by porting only lock hunks (signposts 2a).
- P2 Context-size tests (`context-delivery.test.ts`) measure real injected bytes; the #778 paragraph grows the dev-assemble-batch repair context. Removed by `hooks:verify` in the leaf.
- P3 A page-map entry with zero `src/pages/` sources (or more than one) has no single unit; the lock text says "one", and the existing unmappable path stays the loud stop. Korvat shape unverifiable (N8 pending).
- P4 A sanction scoped `*` on `RENDER_PARAGRAPH_MISSING` also hides real misses. The #772 text names per-scope entries as the default.
