# Review A: theme-owned-research-plan (check.review, 2026-11-14)

- Base: f3bd730ecc. Reviewed head: b0d54ebbe6 (a2b76dfbaa plus two citation-only empty commits).
- Verdict: nits.

## Evidence

- Done-criteria run on a2b76dfbaa: `implementation/check-criteria-final-1794611432927-468368.log`, 23 pass, 1 skip, 0 fail. No content change since.
- `akrogon verify` green on a2b76dfbaa (report). No rerun: no code change since, no specific concern.
- Grant audit: report count lines show 2 of 2 invocations, USD 1.57 of 8. This matches the two `check-record-topic-ownership*-*.log` files and the two `record-topic-ownership*` run pairs in `issues/timings.jsonl` (exit 0 at 133 s, exit 1 at 138 s). Both receipts show `consumer_absent` and `trust_entry_absent` true. The remaining `record-opus55-medium` trust key in `~/.claude.json` belongs to another leaf.
- Real workflow order: `satellite-network-v2.md` runs init (line 14) before research (line 19). So the research plain build binds to the ledger seed hash (`drawSeedHash`) that the plan reads. The ownership record stays valid through init on a real network.

## Diff read against the plan

- D1 `site-draws.ts`: the not-live load runs once, after the pool-path and peer checks, and only for a site with no independent failure. The live path never reads the file. The remedy names the finalize route, or predeploy-topic-stock-refresh for a recorded plan. Matches D1 and D2.
- D3 `topic-ownership.ts`: one `frozenStockBinding` and one `loadBoundOwnership`. Preview, the plain-build binding line and `--check` all use them. No second binding computation.
- D4 and D5 `build-pools.ts`: the plain build skips the gate and prints the binding. `--ownership` binds to the seed hash and gates. `--check` turns `TopicOwnershipStop` into exit 4 with the verdict and binding line, and other modes rethrow.
- `network-plan.ts`: on a live network a present record is schema-loaded with no binding check, per the dated implementation note (PLAN_DRIFT already refuses changed pools). Absent, the live path is today's.
- D6 subroutine `discovery/topic-ownership.md`: carries B1 (C1 to C3), B5, B8 (C4, C5) and B9, with one top-up per (site, pair), append-only observations and a verbatim halt on a repeat shortfall. Both routes list it before `finalize/build-pools-file`. `search-pools-citations.md` is unchanged in the diff.
- D12 recorder: refuses usage before any consumer, runs one session with the pinned argv, and cleans up in `finally` on every path. It writes the receipt every run and copies it into `recording/` only on completion.
- Test upkeep: the edited expectations trace to D6 (route list) and D9 (live path for the absent-record case). New ownership setups go through `ownership-helpers.ts`. I found no weakened assertion.
- Docs: SKILL.md route table and dispatch step 2, `build-pools-file.md` exit 4 and `--ownership`, quickref, and the three READMEs all describe the changed behavior. The diff touches no `AREA.md`.

## Criterion 4 (operator decision)

The criterion 4 replay case is skipped in a2b76dfbaa, with the reason in the test and a `Test-Change:` trailer. This follows the operator decision of 2026-11-14 (hc t6): no new grant, the paid re-record is deferred, and the operator checks it live. `implementation/report.md` records criterion 4 as UNVERIFIED with its cause:

1. Invocation 1 met the map but is bound to the config before 6c95d9205d.
2. Invocation 2 stopped at `site-3 article need 10 have 9` after its one top-up.

The setup case (short theme stays short under the group fill test) and the theme-blind break case still run green. I do not raise this as a Fix, because the operator has accepted this criterion as unproven for this leaf. Without that decision it would block.

## Fixes

None.

## Nits

- N1. `three-theme-network/README.md` "Short theme" says site-3 "needs 2 topic hubs and 9 articles". After the config fix (6c95d9205d) the gate asks for 10 articles: invocation 2's transcript shows `site-3: PAGE_RECORD_POOL_TOO_SMALL page_kind article need 10 have 9`. Deferred because the setup test checks shortness mechanically, so nothing breaks today. It becomes a Fix if the operator's deferred re-record is planned from the README figure.
- N2. `three-theme-network/README.md` "Recording" does not say that the committed recording is bound to the pre-fix config and that the criterion 4 replay is skipped. Deferred because the test comment and the report both say it. It becomes a Fix if a later leaf treats `recording/` as replayable.
- N3. `record-topic-ownership.ts` `recordSession` writes `appended-observations.json`, the judgments, the transcript and `meta.json` into `recording/` before the replay decides pass or fail. A failed invocation therefore overwrites a committed recording in the working tree. That happened in invocation 2, and the committed files were restored from `implementation/recording-1/`. Deferred because the grant is spent and no run is pending. It becomes a Fix if a new grant re-runs the recorder over a committed recording.
- N4. The recorder imports `createTempProjectRoot` from `.claude/hooks/tests/harness/`, a test harness, into a workflow script. It works today. Deferred because it is style only, with no failure.
