# Design: pagespeed-lab-samples

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### pagespeed-samples (forks/pagespeed-samples.md `## Taken`; A's pick under full autopilot, not operator words)

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a, reshaped by both final-shape checks so no recorded or model-facing shape changes.

- `collect` takes up to 5 lab samples per slot (count from the Google Lighthouse variability guide), in rounds across all slots. Samples live in a new sidecar `pagespeed-samples.json` in the run folder; `pagespeed.json` keeps today's shape and holds the representative sample, so `rank-pagespeed.ts`, `findings.json`, triage input and the committed `recorded-run` fixture stay as they are (D C5, E1, B F6).
- Representative sample: counted samples sorted by LCP ascending, index floor((n-1)/2); every metric and the LCP diagnosis come from that one run (B R7).
- A slot closes after 5 attempts plus at most 2 extra calls spent on duplicates (same `fetchTime` as an earlier sample of the slot, not counted). It is measured when at least one sample is counted; it keeps today's `page_error` when none is. A quota stop leaves held samples in the sidecar with the slot retriable; a rerun adds attempts only up to the bound (D C6, E3, B F4). A run folder collected before the change has no sidecar; its measured slots stay final, today's contract.
- Cost: five times the PSI calls. Basis for the review line: the recorded run `2026-10-14T01-59-22Z-91825afd` (`integrations/tests/fixtures/pagespeed/recorded-run/`) took 14 min 47 s for 54 PSI calls plus CrUX, about 16 s per call serial (D E2), so about 3 hours for the seed's 66 URLs. `collect` already persists per slot and resumes, so a cut session continues on rerun.
- PSI proof: the request does not change (PSI v5 has no multi-run parameter); the real recorded run above is the proof record of the call, with limits: it does not show repeat-call caching or spread. Needs row N4 is not consumed by this leaf (D C7).

Reason: signposts 4a (fix the producer of the single draw), 5a (recordings stay tied to their inputs), 6a (no old-shape read). Rejected: 1b sample count (always 1, changes triage input); a per-metric median (mixes runs); a comparison rule (no home, no sourced threshold); field data only (`no_data` on small sites). Off route: a before/after comparison step. Standing dissent: B, the spread reaches no comparing consumer and a reader can still call a regression inside it (B F5).

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F6 to F9, F12; D G9): #789 is a partial match (its expected behavior is a comparison that ignores run-to-run spread, and no comparing consumer exists), so the leaf does not carry it in `sources` and it stays open. The sidecar is the source of truth, written first; `pagespeed.json` is rebuilt from it on rerun. An attempt is one `runPsiSlot` result written to the sidecar; `quota_exhausted` and `api_error` are not attempts and keep today's handling; a slot of only `page_error` attempts is `page_error`. After a quota stop a slot with counted samples is written measured and stays open in the sidecar. A sample with no `fetchTime` counts and is never a duplicate. In an old run folder each measured slot stays final and each retriable slot is sampled from zero. The timing figure is an average upper bound and an estimate, not a per-request measurement.

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: the outside stage (PSI) replays recorded responses with derived copies through the real collect, rank and parse code; no live call; process bounds (attempts, duplicate extras) are one-right-answer checks.

## Leaf architecture

- Owned: `integrations/pagespeed/commands/collect.ts` (`labPass`, `runPsiSlot`, `persist`, `refreshSummary`), `integrations/pagespeed/shared.ts` types and a boundary parser for the sidecar (collect is its only reader, on rerun) (D G9), and the leaf's cases in `integrations/tests/pagespeed.test.ts`.
- The PSI v5 request is unchanged (no multi-run parameter); the leaf makes no live call. The committed recorded run `2026-10-14T01-59-22Z-91825afd` is the real observation of that call.
- Consumers left unchanged: `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` `rankPagespeed`, the `pagespeed` emitter in `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts`, triage. They read `pagespeed.json` only.
- Cost for the review line, an estimate: the recorded run's collection interval was 14 min 47 s for 54 measured PSI slots plus CrUX, an average upper bound of about 16 s per slot with no per-request timing; extrapolated, 5 samples for the seed's 66 URLs is about 3 hours of C3 (B F12). `collect` persists and resumes.
- Stated unproven: real repeat-call caching and spread on live PSI; a before/after comparison step (none exists, Off route).
- `processed` is false while any sidecar slot is open; `full_lab_coverage` keeps its meaning over `pagespeed.json` slot statuses.
