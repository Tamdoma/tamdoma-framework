# Second final-shape check, fork review-facts, slot D

Checked the [corr2] lines against HEAD 07d7438ba6 on 2026-11-12. Paths are under `.claude/`. Lines 7, 8, 9, 10, 23 and 31: no defects.

## Line 21, one defect and two guesses

- D1, wrong for `render-sites.ts`: "Each per-site entry carries ... only its own site's `deliverables`." The `network-build` completion has no per-site deliverable today. Its one deliverable is the network report (`dev-render-satellite/scripts/render-sites.ts:1029`, `[reportPath]`, the file `reports/<network>-render-sites.md`). Per-site outputs are already logged by the per-site `site-render` completion (`appendSiteRenderEntry`, :862-869, with the site's `output_hash` and build record). State what a per-site `network-build` entry carries: the shared report path, or an empty list. I would use the report path, since it is the build's real deliverable for every covered site. The sentence is right for `network-plan`, whose `result.deliverables` are per site.
- D2, guess, `output_hash` and `input_hash` for `network-build`: the run's hash is `sha256Hex(receipts.map((r) => r.distHash).join("|"))` over all targets, and `input_hash` is over `{sites: targets, version}` (:1022-1027). The shape says "the run's `output_hash`", which works. Say the same for `input_hash`, so every per-site entry of one run carries the same pair and stays recognisable as one run.
- D3, guess, where the per-site completions are written: the append at :1016-1031 writes one entry and derives `site_id` from `networkBuildFailed?.siteId ?? null` for both outcomes. The shape changes only the `completed` branch. Say that the `failed` branch stays one entry (site id when the halt has one, else null), so an implementer does not also fan out failures. The append is skipped when `devSource` is set (:1015), and that stays.

## Confirmed for the new mechanism

- No production reader depends on the null `network-build` completion. The only non-test mentions outside the writer are the phase-name constant in `_shared/libraries/build-record.ts:17` (no importer uses it for log reads) and the blueprint phase list in `workflow/scripts/check-satellite-live-replay.ts:76-91`, which lists phases, not log entries.
- No test pins a null `network-build` completion (grep of `*.test.ts` for the phase with `site_id`, `toBeNull` or `.length` found none). One recorded ledger holds old-shape entries: `workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/control`. It is a seed, so the null-completion reading on line 19 covers it without a refresh.
- `init.ts`: no `affectedSites` or `siteIds` in the file I could find by grep (both candidate paths returned nothing), so I could not confirm or refute a subset path. The Open item on line 21 stands.
