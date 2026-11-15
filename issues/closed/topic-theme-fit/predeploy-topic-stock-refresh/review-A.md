# Review A: predeploy-topic-stock-refresh

Base: 25067ae595254ea1b3bd5c7bddaf7d204270800c. Reviewed head: a17a703e0600e419d08af7717a95f517265a1da8.
Verdict: fix

## Verification evidence

- `akrogon verify` on a17a703e06 is green (implementation/report.md).
- Criterion proofs ran on a17a703e06, after the last test commits (577bd0e008, c9d27c6c59). pool-parity whole file: 23 pass (c1, c2, both c3, c5). network-plan `-t 'replan'`: 27 pass (includes stock c4). topic-ownership-plan whole file: 9 pass. I reran nothing because no code changed since those runs.
- Each condition break turned its case red (report, Condition reds).

## Fixes

- F1. The research instructions give no way to collect themed topical entries on a planned network.
  - Trace: the planner refusal (`site-draws.ts`) and the runbook send the operator to `arch-discover-providers` `discovery/topic-ownership` with `build-pools.ts --pages plan`. That step needs new topical entries in `pool-observations.json`. The only search step, `discovery/search-pools-citations.md` `## Recorded network`, says a recorded network collects "only the `citations` array" and writes every other array empty. `SKILL.md` (whole-skill route line 111, `## Process` line 123, step 4 line 128) routes every recorded network to that citations-only refresh.
  - Realistic source: an operator runs `arch-discover-providers` on the #583 network, which is planned and never deployed.
  - Consequence today: the preflight exits 4 `MISSING topic-ownership.json` and resumes at `discovery/topic-ownership`. The plain build sees no new entries and prints `keep` lines only. The judgment can only split the existing off-theme stock, so no themed stock is added.
  - Criterion or gap: brief What bullet 4 ("the research and replan instructions name this route") and the design's owned surfaces ("research check and themed search").
  - Repair: in `search-pools-citations.md` `## Recorded network` and in `SKILL.md`'s recorded-network routing, state that a planned (recorded, not-live) network gathering themed stock collects `page_records`, `qa_topics` and `qa_questions` entries plus citations, appends them at the end of the observation arrays with existing entries kept byte-identical, and continues with `discovery/topic-ownership` using `--pages plan`. A live network keeps the citations-only path.

## Nits

- N1. The stock c4 correction (c9d27c6c59) drops the content-prep "finished pages stay finished" assertion. The cited source is real: `requestIdFor` hashes every unit, and base walk c4 re-emits 18 pages. The "keep" half of criterion 4 is now shown only by the site-2 build staying accepted and by the forecast matching the run. It is deferred because the design reuses the walk proof path, which accepts these re-emits. It becomes a Fix if the reviewer reads "inputs" in criterion 4 as per-page brief inputs rather than the existing check's request identity.
- N2. The replan preview needs `04-content/editorial-direction.json` for each changed site (report L2). It is deferred because it is preview behavior outside this leaf, and nothing shows yet that the #583 network lacks the file. It becomes a Fix with evidence that a planned network paused before `content-prep` has no editorial direction.
- N3. A new QA topic is matched to existing ones only case-insensitively, so `Water-Softening` next to `Water Softening` would append and give two topics with one emitted slug. The fresh build has the same rule, and there is no realistic source. It becomes a Fix with real research output that carries such a pair.

## Docs

The changed behavior is described in `finalize/build-pools-file.md`, `discovery/topic-ownership.md`, `finalize/dilutor-fit.md`, `finalize/topic-facts.md`, `SKILL.md` (finalize row) and the runbook `## Rework`. Apart from F1 their claims match the code. The diff touches no `AREA.md`.
