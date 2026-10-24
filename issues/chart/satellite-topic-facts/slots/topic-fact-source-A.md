# Blind notes A: topic-fact-source

## Q1 where facts are gathered and proven

Pick: research step. A new finalize step in `arch-discover-providers`, after the pools build and before `dilutor-fit`, runs a script that fetches each frozen citation once and saves a normalized text snapshot (`00-network/sources/<sha>.txt`, sha of the text). The session reads the snapshot and records topic facts `{id, claim, excerpt, source_url, publisher, observed_at, snapshot_sha256}`, where `excerpt` is copied verbatim from the snapshot and `claim` is a short restatement that keeps the excerpt's qualifiers. A build script freezes `topic-facts.json` only when every excerpt occurs in its snapshot under the same normalize function the snapshot writer used, and binds the file to `citations.json`. Reason: it mirrors the provider-fact pattern (`providers.json` facts + `claim_bindings` + `resolveBinding`), keeps writers offline, checks evidence once per source instead of once per page, and gives the reviewer the exact source words. Cost: one fetch plus one reading per source (about 40 for the reporter's network) in the research session, new snapshot files, and context load when sources are long.

Rejected:
- Claim plus URL only, no excerpt: cheaper, but a reachable page is not support for a sentence (source laundering, R380.1); nothing mechanical ties the claim to the page.
- Writer fetches sources at write time: breaks the zero-browse batch lane (`write-satellite-batch/SKILL.md` Work), repeats fetches per page, unfrozen evidence.
- Writer uses model knowledge with a citation link: reopens #187 invented science.

Evidence: better-than-training · `arch-discover-providers/scripts/probe-source.ts` `main` (already fetches HTML) · `build-pools.ts` `citationRejection`/`buildFiles` (reachability only) · `content-weaver-contract.ts` `resolveBinding` (provider fact claim is the binding key, source_url and observed_at must match) · read 2026-10-23.

Pitfalls and removal:
- Bot-check or JS-only pages yield empty snapshots: the snapshot script refuses a text below a floor and the source then carries no facts (visible count, not silent).
- Excerpt drift from whitespace or entities: one shared normalize function for snapshot and check.
- Snapshot invalidation: `topic-facts.json` binds `citations_sha256` and each snapshot sha; a changed citation set makes the file stale, same rule as `dilutor-fit --check`.
- Long sources inflate one session: the plan decides batching; the contract only fixes the inputs and outputs.

## Q2 which sources

Pick: frozen `citations.json` only for this chart. Reason: these are already link-checked and judged per page by dilutor-fit, so a fact's source is already tied to page relevance; no new search pass, no change to the dilutor pool or its binding. Cost: coverage limited to what about 40 general sources say; a page whose question none answers falls to fact-use Q3.

Rejected:
- Targeted per-subject searches adding sources: better coverage, but each new source changes `citations.json`, which re-stales `dilutor-eligibility.json` and enlarges the dilutor pool, and adds one search per page group. Worth revisiting only if measured coverage on a real network is poor.

Pitfalls:
- Hidden thinness: a per-network coverage count (pages with at least one eligible-source fact) printed by the build, so the operator sees the gap before writing.

## Question the fork does not ask

Should the citation search template (`authoritative <industry> sources`) widen toward the network's QA groups so the existing pool covers more page questions? This is a cheap prompt change inside the same session and may make Q2's rejected option unnecessary.
