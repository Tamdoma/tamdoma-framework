# Merged notes: topic-fact-source

## Q1 where facts are gathered and proven

Options:
- Research step captures each source's text once, records facts with a verbatim excerpt bound to the capture by hash, and a build script freezes the file only when each excerpt occurs in its capture under one shared normalize function (A,B). Writers stay offline and receive accepted facts in briefs (A,B). Cost: one fetch and one reading per source, capture files, a new frozen artifact with invalidation (A,B).
  - Placement A: a new finalize step in `arch-discover-providers`, after the pools build, using the same page-draw preview `dilutor-fit.ts --preview` already reproduces and the same binding style (config, pages, citations hashes), in the existing WebSearch session (A).
  - Placement B: a separate research operation after network-plan fixes page subjects and before content-prep (B).
  - Fact record: A carries a `claim` restatement beside the excerpt; B carries a bounded claim with qualifications plus a pre-writer semantic judgment that the excerpt supports the claim (B).
- Claim plus URL only, trusting existing claim bindings: rejected, `resolveBinding` checks identity and source/date equality, not source meaning (A,B).
- Treat citation probes or dilutor eligibility as verification: rejected, both read metadata only (title, URL, status) (B; A agrees in substance).
- Writer researches at write time: rejected, breaks the batch writer's no-browse lock and repeats work (A,B).
- Model knowledge with a citation link: rejected, reopens #187 (A).

Evidence (better-than-training, read 2026-10-23): `probe-source.ts` `main` fetches HTML, prints metadata only (A,B); `build-pools.ts` `citationRejection`, `buildFiles` freeze URL/title/publisher/probe only (A,B); `citations.schema.json` `$defs.citation` forbids extra properties (B); `content-weaver-contract.ts` `resolveBinding`, `assertClaimBindings` (A,B); `dilutor-fit.md` fit rule judges title and URL (A,B); `write-satellite-batch/SKILL.md` Work (A,B); `write-satellite-content/SKILL.md` tools omit WebSearch (B); `client-voice-writing/INTAKE.md` R13, R21 ("oceanfront" unsupported despite a logged source) (B).

Pitfalls:
- A real excerpt supports a narrower claim than the writer receives (B). Removal differs: B adds a semantic judgment before writers; A keeps the claim close to the excerpt and leaves the support judgment to content review.
- Source changes or new page questions reuse stale evidence (A,B): bind the frozen file to its inputs and each capture hash; stale on any change (A,B).
- Research skipped on resume because the existing pool preflight passes (B): A's placement removes it by extending the existing `build-pools.ts --check` exit 4 resume rule to the facts artifact; B's placement removes it by a prep-time prerequisite.
- Bot-check or JS-only pages give empty text (A): the capture script refuses text below a floor, the source then carries no facts, visible in the build's count.
- Long sources overload one session (A): batching is the plan's choice; the contract fixes inputs and outputs.

## Q2 which sources

Options:
- Frozen citations only (A): no new search, no dilutor re-fit. Cost: coverage capped at what about 40 general sources say.
- Frozen citations plus new sources found for planned page subjects, kept in the fact pool and out of `citations.json` (B): better coverage, no dilutor re-fit. Cost: subject searches and more captures.
- New sources inserted into `citations.json`: rejected, re-stales `dilutor-eligibility.json` and changes link allocation (A,B).
- Search results or snippets as facts without reading the source: rejected (B).

Pitfalls:
- Hidden thinness (A): the build prints a coverage count of pages with at least one accepted fact.
- "Authoritative" copied from a search query (B): the research judgment states why the publisher fits the claim.
- Wider search repeated per writer (B): one shared pass, deduplicated by source and subject.

## Open questions

- What invalidates accepted evidence on resume, and who refreshes (B): A answers with input hashes and the existing `--check` stale rule; time-based refresh is out of scope.
- Who owns source suitability and conflicting sources (B): B recommends the research judgment, with unresolved conflicts withheld.
- Should the citation search template widen toward QA groups (A): may make new-source search unnecessary.

## Differences

1. Placement: inside `arch-discover-providers` beside dilutor-fit (A) vs a separate operation after network-plan (B).
2. Pre-writer semantic judgment of excerpt-to-claim support (B) vs none, relying on content review (A).
3. Sources: citations only (A) vs citations plus page-subject searches kept out of `citations.json` (B).
