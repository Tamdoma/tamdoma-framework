# Final-shape check: satellite-truth, slot C

Date 2026-12-02. Evidence tier is better-than-training (code read today) for every point. One line breaks a caller (F1). Three lines need a detail added to work as written (F2, F3, F4). One is a check for the leaf (F5). Everything else holds.

## F1 · Q1 line 6: do not delete the contract's `urlHost`

It breaks a caller. `content-weaver-contract.ts` `sentenceCredit` calls `urlHost(entry.binding.source_url)` to credit a provider claim that names its source host in text. That use is unrelated to the veto.

Smallest change: line 6 deletes `PROVIDER_WEBSITE_LINKED`, `providerByWebsiteHost` and the `provider_website_linked` finding record. `urlHost` stays.

Side effect to carry: the deleted finding record's remedy text ("cite the provider's website host in plain text, no link") is the only writer guidance for this case. Move that sentence to the `OUTBOUND_LINK_UNPLANNED` remedy or it is lost.

## F2 · Q1 line 4: the drop must remove three things, not one

`citationsPoolFile` writes each citation's URL into `citations`, into `sources`, and as a key in `item_sources`. `mergedCitations` unions all three. A filter on `citations` alone leaves the provider URL in `sources` and `item_sources` of the rewritten file.

Smallest change: line 4 says the drop removes the URL from `citations`, `sources` and `item_sources` together.

Edge the plan must name: if the drop empties the list, `checkPoolFile` halts with "sources array is empty". Line 3 says "drop, never halt". The halt is right, but its message should follow the drop lines so the cause is readable.

## F3 · Q1 lines 4 and 5: "rerun the build" needs the observations file

The build path reads `--observations`, validates it and runs `checkObservationsNonEmpty` before it reaches `runRecordedBuild`. A rebuild with no observations file, or an empty one, halts before the drop runs.

Smallest change: the line 5 remedy says to rerun the build with the network's existing `pool-observations.json`. Its citations are already frozen, so the fresh list is empty and the drop still runs. The plan confirms a recorded network keeps that file in its output dir.

## F4 · Q1 line 3: `probe.final_url` exists only on fresh observations

Frozen citation items hold `url`, `title`, `publisher`, `source_url`, `observed_at` (`citations.schema.json`, `additionalProperties: false`). They have no probe. So the line 4 drop over the frozen list and the line 5 `--check` can test `url` only.

Smallest change: line 3 says `probe.final_url` is tested for fresh observations, and `url` for both fresh and frozen entries. No schema change.

## F5 · Q3 line 4: test stubs carry a non-empty fake flag

Line 4 refuses a run with no armed line "when `trap_preload_flag` is set". Three test consumers set a fake flag with a real log path: `hooks/tests/phase-capture.test.ts` (`--preload=nope`), `hooks/tests/capture-local-staging.test.ts` (`--preload=none`), `hooks/tests/capture-failure-layouts.test.ts` (`--preload=nope`). I did not trace whether any of them reaches a runner's hit read.

Smallest change: none to the shape. The leaf's "confirm each runner" step also greps these three stubs, and gives any that reach a hit read an armed line.

## Checked and fine

- Q1 line 1: `build-providers.ts` guards its CLI with `import.meta.main`, so the export is safe to import.
- Q1 line 2: the finalize order and the recorded refresh both run with `providers.json` already written.
- Q3 lines 2 and 3: the parser throws and `checkTrap` reports `shape-invalid`, so `checkTrap` wraps the call. The checker already uses that pattern.
- Q2: `satelliteConfigSchemaDefault` walks nested properties, so the nested field resolves.
