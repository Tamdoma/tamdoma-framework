# Pilot, merged notes (A, B, C), 2026-10-16

Sources: [A](pilot-A.md), [B](pilot-B.md), [C](pilot-C.md), all blind, at main 1f2201dea. Tags name the slots whose notes hold the line. "Door" lines are A's checks made while merging.

## Agreed
### Q1 Which cost first
- Repair rounds first (A,B,C). Pair the count with escaped defects, so a weaker review cannot look like progress (A,B,C).
- The cause of a repair round is not recorded today, so the pilot must record one per round (A,B,C).
- Wall minutes are not first: the recorded delays are mostly environment, red on base and merge machinery, which handoff rules do not touch (A,B,C).
- Model spend is measured, never targeted or gated in this chart: no price exists in the records, and cutting spend first invites cutting the review that catches defects (B,C; A rejects it as first target).
- Stops that need the operator for a real approval or credential are reported apart, never counted as waste (B; C ranks stops third; A counts only stops "without a real defect").
- If most pilot rounds turn out to be real defects, the pilot reports that and does not manufacture friction to show a gain (B,C).

### Q2 Which workflow
- A satellite network workflow, cut off before photos, build, domain and deploy, with no production change (A,B,C).
- Rejected: the deploy chain first (A,B,C), the whole blueprint (B,C), recorded model output alone as an agent trial (B; C "fixture-only proves mechanisms, not the cost change").

### Q3 Measures and rule
- An outcome set from real failures that asserts outcomes, never wording: the #184 wrong shape, zero items when items were expected, a missing outside input, a valid alternative plan, a missing output, a false completion claim (A,B,C).
- Criteria and baseline are frozen before candidate results are seen (B,C).
- No composite score (C; B rejects pooled averages and excluding broken trials).
- Later ordinary uses are counted too, because measured agents behave differently (B "prospective observation period", C Hawthorne).
- Three exits: widen one step, change the candidate, stop and restore (B D1-D3, C; A has widen and stop).

## Differ
1. Q2 scope.
   - A,C: the link-plan chain. `arch-plan-satellite-network` and `write-network-link-plan` write `link-plan.json` and `dilutors.json`, `write-satellite-content` changes `dilutors.json`, `test-audit-satellite-network` reads both. Migrate those two files first (C: `persona.json` only after).
   - B: the content segment `content-prep` to `content-verify` (write-satellite-content prep, write-satellite-batch, finalize, write-review-copy satellite, verify) on fixed synthetic inputs, plus one small #184 writer-to-reader regression.
2. Q3 method.
   - B: a paired trial, 3 tasks x 3 trials x 2 arms = 18 agent runs, same inputs, frozen settings, a small run ledger.
   - C: observe real work against a trailing baseline (last about 100 merged slugs, frozen at pilot start), over at least 10 pilot-touching leaves or 2 live network runs.
   - A: before and after on the pilot from today's records, plus the cause tag and a 20-50 case outcome set.
3. Which runs are counted.
   - C counts leaf repair rounds in `issues/log.jsonl`.
   - B counts rejections inside workflow skill runs: "Existing issue phase counters are useful context, not a substitute for recording actual skill runs."
   - A mixes both.
4. How the pilot switches on.
   - C: a named pilot skill set in the validator that skips the old rules, with its own removal date.
   - A: the pilot change deletes the old checks for the files it moves, in the same change, with no flag.
   - B: both arms run the same supported lane, so the baseline is the old revision.
5. Cause words: A real defect / judgment finding / format-only / environment, B real defect / valid result rejected / infrastructure / missing authority or input / unknown, C defect / form / environment. Who labels: B a named reviewer for disputes, C asks (door by hand or the checking slots), A asks.
6. Outcome set size: A 20-50 (Anthropic), C the 5 from the map, B 6 regression kinds plus one held-out variant.

## Door findings (A, inspected 2026-10-16)
- #184 is OPEN ("check-dilutor-liveness never probes a URL ... reads dilutors.urls, producer writes pages[].dilutors[]"). Its fix belongs to chart `satellite-deploy-truth`, whose fork "Dilutor audit" is untaken and whose Route is "pending handoff review". Bug charts keep their own fixes (shared-contracts Destination), so a pilot that moves `dilutors.json` overlaps that fork.
- Item 3 changes what a result means. `issues/log.jsonl` records how framework changes are built and reviewed. A skill dispatch blocked by the handoff validator or a hook during a real workflow run is not in it, and no central record of those was found. The destination asks for both ("blocked runs, repair rounds").
- Writers: `network-plan.ts:287,1141-1142` writes both files. `finalize-network.ts:420-426` rewrites only `dilutors.json` ("the plan file stays byte-identical"). `write-network-link-plan/process.md:13-17` writes both (C). Two `link-plan.schema.json` copies exist (`write-network-link-plan/`, `arch-plan-satellite-network/schemas/`).
- B's segment is confirmed at `.claude/workspaces/seo/blueprints/satellite-network-v2.md:25-47`, with `repairs_with: write-satellite-batch` on content-verify.
- Numbers: "84 of 129 merged" (C) is the merged share, not a first-try rate. B read 130 attempts, 85 merged, later the same day. B: pin the baseline to a snapshot.

## Count (A's Explore, 2026-10-16, spot-checked 8 slugs, all match; details in [A](pilot-A.md) "Count")
- Repair rounds (`to: check.fix`) by skill, leaves mapped by the skill folder their brief and design mention most (low confidence on ties): dev-build-astro 43 over 30 leaves (no production write), test-audit-backlink-portfolio 27, dev-cf-workers-deploy 23, dev-build-emdash 22, test-audit-design-impeccable 12, admin-emdash-fleet 11 (one leaf), write-satellite-content 11.
- The link-plan chain is low: write-satellite-content 11, arch-plan-satellite-network 3, write-satellite-batch 1, test-audit-satellite-network about 2, write-network-link-plan 0.
- 240 of 434 leaves, holding 174 of 406 repair rounds, name no skill folder: framework machinery (hooks, orchestrator, tests, lanes).
- dev-build-astro writes files other skills read (`offers.yaml`, `.build-published.json`, `record.json`, `analytics-config.yaml`; readers dev-cf-workers-deploy, dev-build-emdash, admin-emdash-fleet).
- Door reading: the link-plan chain holds the known silent escape but little repair history, so a leaf-round measure there has too few cases to show a change (relevant to Differ items 1-3).

## Missing questions
1. Who labels each repair round's cause (A,B,C).
2. The baseline window (A asks; C trailing about 100 slugs; B a pinned snapshot, history as context only).
3. Budget: 18 agent runs (B), or whether a real network run is expected inside the window (C).
4. The smallest gain worth the migration cost, set after the baseline and before candidate results (B). A rejects a number fixed before the baseline exists, which this respects.
5. Whether a complete content-segment fixture runs on the baseline revision (B).

## Practitioner evidence
- Anthropic, "Demystifying evals for AI agents" (2026-01-09, read 2026-10-16) (A,B): grade the outcome, not the path; "20-50 simple tasks drawn from real failures is a great start"; repeated trials.
- Anthropic, "Building effective agents" (2024-12-19, read 2026-10-16) (B): simple workflows for predictable steps.
- Fowler, "Strangler Fig" (2024-08-22, read 2026-10-16) (A): gradual replacement, transitional code removed when done.
- DORA metrics guide, dora.dev/guides/dora-metrics (read 2026-10-16) (C): read speed against change-fail rate, never speed alone; one value stream.
