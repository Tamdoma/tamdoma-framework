# research-sourced-facts — implementation report

Base: `26fe92195e` (origin/main at implement start; refresh rebased cleanly, no conflicts, no surface overlap with the leaf). Head: `43b3f04abe`. Serial-solo run (every wave one unit): A implemented with no workers.

## What changed and why

- `schemas/pool-observations.schema.json` — `publisher` joins the citation entry's `required` (`minLength: 1` already there), matching the `title`/`url` nonblank convention.
- `schemas/citations.schema.json` — unchanged on purpose: old frozen files load (done criterion 1's leg).
- `schemas/topic-facts.schema.json` — the second copy of the kind list becomes `{"type": "string"}` (design D1).
- `scripts/topic-facts.ts` — `TOPIC_PAGE_KINDS` gains `'comparison'`; the hostname fallback in `buildTopicFactsFile` is deleted: a fact whose source has neither citation nor capture publisher halts `HALT: TOPIC_FACTS_INVALID` naming `site/slug`, the source URL and the remedy `--capture --url <url> --publisher <name>`, before any write. `readCitationPublishers` stays — plan decision V1: `FitInput.citations` does not carry publisher (`readPlanCitations` drops it), so the raw-read helper is the only path.
- `subroutines/discovery/search-pools-citations.md` — citations line: publisher is the organization's name exactly as the source page prints it, never a host; "optional" framing deleted.
- `subroutines/finalize/topic-facts.md` — kinds line gains `comparison`; freeze step names the unnamed-source `TOPIC_FACTS_INVALID` with its `--capture --publisher` remedy.
- `subroutines/targeted/page-kind-comparison.md` — `topic_facts[]` in Inputs to splice plus one duty to compare the subject's named options in prose from the facts; the fact rule is not restated (quickref owns it once).
- Test inputs (committed before product code, red-first): publisher requirement cases in `build-pools.test.ts`, halt/credit case in `topic-facts.test.ts`, publisherless-citations compatibility fence in `pool-parity.test.ts`, comparison coverage case (real chain executors), fixture-network comparison judgments + two hand-written captures, `observations-pools.json` publishers, page-brief baseline fixture comparison page + brief-proof case.
- Test-input corrections under the implement exceptions (each with `Test-Change` trailer): `fit-helpers.ts` seed capture gains a publisher (harness input, no expectation); C4 shared-source capture gains a publisher input; comparison case drives the real chain executors because the hand-assembled sandbox drew different pages.
- Recordings: the two site-2 comparison weave units re-recorded (`cc2a7f0234`); the pilot-trials snapshot re-recorded (`9cfeb514b8`); snapshot README restored with re-record provenance; plumbing plan baseline re-recorded (sitemaps/personas byte-identical, only research inputs moved); `about-titles-stage` drops the snapshot's now-present frozen titles so the stage semantics hold; F1 missing-contact-pool leg tolerates the absent file; readable-outbound-links fixture citation gains publisher.

## Proof results per done-criterion

Commands ran through `akrogon run-check`; logs under this folder. All runs below on the final head or the pre-refresh head whose diff the final rebase replayed byte-identically (main did not move during the pass, so no proof was invalidated by the refresh).

1. **Publisher required/blank halts; names freeze; old files load** — `impl-u1-build-pools` exit 0 (48 pass: missing/blank halt `POOLS_SCHEMA_INVALID`, observed names freeze carrying the publisher). `impl-u1-pool-parity` exit 0 (25 pass incl. the publisherless-citations recorded-network fence passing `--check` and `topic-facts --check`).
2. **Hostname fallback deleted; unnamed halts; named credits** — `impl-u12-topic-facts` exit 0 (11 pass: citation publisher wins over capture publisher, capture-only source carries the capture publisher, unnamed source refuses exit 1 naming `site-1/...`, the URL and `--capture --url <url> --publisher <name>`, writes nothing, no host written).
3. **Comparison previews, halts uncovered, freezes, reaches briefs** — same run (11 pass: preview lists exactly `site-2/acoustic-vs-infrared-leak-detection` + `site-2/standard-vs-high-efficiency-heaters`, stripped judgments halt `TOPIC_FACTS_UNCOVERED` naming both slugs+titles, committed judgments freeze facts with publishers). `impl-u3-prepare-briefs` exit 0: comparison fact reaches `site-3/tankless-vs-tank` brief `topic_facts` byte-for-byte; the byte baseline regenerated with only the comparison brief added and site-3 `routes` rows — `site-1/guide-01.json` and all site-1/site-2 files byte-untouched. `impl-live-plan-unedited` exit 0 (sibling-owned file, unedited: `git diff` shows zero changes to `prepare-briefs-live-plan.test.ts`).
4. **Snapshot re-recorded; consumers pass** — `record-snapshot` exit 0 (208 files). `impl-topic-facts-snapshot` exit 0 (3 pass, direct `--check` OK). Snapshot consumers: `impl-sweep-plan-side` 309 pass (incl. `site-draws-preview` byte baseline), `impl-sweep-snapshot-consumers`/`impl-topic-ownership-fixtures` green incl. `satellite-trial`, `satellite-trial-ledger`, `dilutor-site-cap`, `topic-ownership-fixtures`. Weave recording re-recorded (never hand-patched): `fixture-weave-rerecord` exit 0 — both briefs carry `topic_facts`, both evidence files record `topic_bindings` naming the frozen fact ids (sample: `93900c6e202de645` heaters, `53b55d723d7e7ec5` acoustic).
5. **Model-choice reading** — the reviewing seat reads the re-recorded artifacts; no script checks naturalness. The replay rebuilt the frozen citations from existing observations, preserving all 219 publisher labels. The old and new snapshot manifests list identical hashes for both `pool-observations.json` and `citations.json`. The kept execution log confirms the finalize route skipped pool discovery, so the recording leaves the updated publisher-writing instruction untested. The fresh comparison facts credit `Consumer Reports`, `Energy.gov`, `Infraspection Institute`, `Teledyne FLIR`. Unproven and stated: 8 citations carry the publisher literal `Energy.gov` — arguably the printed masthead, arguably a host-like name; no source pins the rule either way, these labels came from the seeded observations, and whether the organization prints that label as its name remains unproven. Whether the comparison facts answer their titles is likewise the model's choice, unproven beyond verbatim-presence checks.

## Paid runs (grants)

- **grants[3] (fixture weave)**: `fixture-weave-rerecord` exit 0, 4 sessions of `--max-sessions 8` budgeted (2 creates + copy judgment + repair headroom; history: about-identity-title green run 10.6 min for 8 units), wall time 699s ≈ 11.7 min. Within bounds: 1 invocation, ≤ 8 sessions.
- **grants[2] (snapshot)**: `record-snapshot` exit 0, one research session as the grant covers, wall time inside the run's 90-minute timeout — the recorder printed snapshot 208 files, evidence under `.temp/pilot-trials/a815b4292da0-snapshot-20261128T235848446Z-7930b4`. The `.temp` evidence tree is the recorder's own evidence output and stays for review.

## Sweep runs

- `impl-sweep-producer` exit 0 — 209 pass (`arch-discover-providers` whole suite).
- `impl-sweep-plan-side` exit 0 — 309 pass (`arch-plan-satellite-network` whole suite).
- `impl-sweep-satellite-content` exit 0 — 969 pass across 42 files.
- `impl-sweep-satellite-network` exit 0 — 213 pass (workspace suite incl. the fixture chain facts tests).
- `impl-sweep-drip-cadence` exit 0 — 37 pass (publish-cadence incl. `run-real-inputs` over the snapshot).
- `impl-verify-network` exit 0 — 204 pass.
- `akrogon verify` on head `43b3f04abe`: **green** (setup + cheap incl. `test:satellite-fixture-network`).

## Wall times for minute-scale commands

`fixture-weave-rerecord` 699s; `record-snapshot` ~20 min inside one foreground invocation; plan-side sweep ~5 min; satellite-content sweep 36s; satellite-network sweep ~7 min.

## Known limitations and unverified criteria

- `Energy.gov` host-like publisher literals (8 of 219) — carried over from the seeded observations. The model’s publisher choices under the updated discovery instruction remain unproven.
- Old live networks (lily-oak and friends) halt at their next facts refreeze until sources are re-captured with `--publisher` — the designed cost, out of this leaf's scope per signpost 4a (consumer work).
- The SITEMAP-vs-plan-draw mismatch I initially misread as a fixture flaw was my own replication artifact: the chain's draw is exactly the two sitemap pages, and the corrected test drives the real executors.
- The pool-parity test proves recorded checks accept publisherless frozen citations. The old pilot-trials snapshot already had publisher labels on all 219 citations.
