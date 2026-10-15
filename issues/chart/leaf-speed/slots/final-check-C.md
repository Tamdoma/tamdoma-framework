# Final check C

## Disagreements

- D1, chained-units 1a: “every unit depends on the previous one” is not the live wave rule. Waves also serialize units for shared owned paths or shared test resources (`skills/plan-issue/SKILL.md:59`; `skills/implement-issue/worker-protocol.md:11`). Recording must say whether the trigger is a prerequisite chain or every wave having one unit. Those populations differ.
- D2, test-changed-breadth 2a: the present ownership schema cannot by itself keep an entry from silently hiding a test. Entries are folders only (`run-test-changed.ts:68-72`), and any changed path under any owned folder counts as known (`:104-125`). Mapping a shared-helper folder to today's consumers also makes sibling helpers and tomorrow's consumer look known. The recorded mechanism needs file-level mapping, or a checker that recomputes actual references for every script. Folder entries plus a one-time check do not provide the stated guarantee.

## Extra task C: flaky count since 2026-10-10 12:00Z

Strict count: **16 red runs** with an explicit timeout or written same-head/unit retry-pass evidence. Only **1 was a merge ejection**: fail-fast. The other 7 ejected/red merge attempts in `merge-attempts.jsonl` were attributed real defects. I found **0 failures attributed to a SIGTERM stall**; SIGTERM hits in check logs are passing root-state-guard test names.

Runs grouped by failing unit: `deploy-core` “pinned Wrangler bundles…” 5s timeout, 3 (selected-check, dist-capture-disk, fail-fast merge); playback-probe pause/CDP timeout, 5 (parallel-selftest, motion-probe-lane ×2, step-commit-baseline merge, skip-advances-phase); capture/driver/session-trace and checkout-guard retry-pass runs, 5 (probe-waits `gitCommitOnly`, parallel-selftest `capture-review`, step-commit selftest, promotion-without-git, skip-advances-phase selftest); `schema-spine` astro-build timeout, 1 (source-fields); `batch-size-fit` disjoint-roots child timeout, 1 (check-scratch); `test:mpa-navigation` browser-launch failure, 1 (formspark-build-wiring replay).

Excluded as not strict: playback-to-core (head and TMPDIR changed before retry), checkout-sensor plan-phase inconsistent list (no retry record), step-commit mpa-navigation (head and retry scope changed), selected-check size-fit full runs (standalone pass only). `red-records.jsonl` added no flaky event: its two Oct 11 units are the known-red capture-stage-4-pitch fixture failures.

`hooks:selftest` gained `--timeout=30000` in a9253998a, authored 2026-10-10 13:25Z (`git log -S`), and reached main when spawn-deadlines merged at 18:20Z. **Yes, events happened after it landed:** 13 of the strict 16, including source-fields' `schema-spine` test timing out at 30000 ms on Oct 11 and check-scratch's spawned child timing out at the child's own 5000 ms default. The three deploy-core timeouts ran on pre-a9253998a bases, so they do not test the floor.
