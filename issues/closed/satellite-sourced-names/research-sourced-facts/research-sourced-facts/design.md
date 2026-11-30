# Design: research-sourced-facts

## Binding decisions, verbatim

### Publisher source (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/publisher-source.md, `## Taken`)

A's pick under full autopilot, not operator words: **1a** (B,C; A after rebuttal).

Reason: signposts 1a (remove the cause, one home per fact) and 6a (fix why the earlier proof missed it). Rejected 1b (two homes, B,C), 1c (standing design: a script decides only one-right-answer values), a hostname-shape check on the value (no source for the rule, B,C). Dissent: none.

Binding decisions:
- `publisher` required and nonblank on citation entries in `pool-observations.schema.json`; `citations.schema.json` stays optional.
- `search-pools-citations.md` citations line drops "optional" and says the publisher is the organization's name as the source page prints it, never a host.
- The hostname tail in buildTopicFactsFile is deleted; no name halts `TOPIC_FACTS_INVALID` naming page, URL and remedy (`--capture --url <url> --publisher <name>`); finalize/topic-facts.md states it.
- The hostname-fallback test becomes the fail-first halt test; every synthetic citation literal and `test/fixtures/observations-*.json` citation gains `publisher`; the stale `citations.json` fixture is repaired by the smaller of dropping the overwrite or regenerating (plan picks, naming the bound tests whose `citations_sha256` moves).
- `readCitationPublishers` is deleted when `FitInput.citations` already carries publisher (plan checks).

### Comparison facts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/comparison-facts.md, `## Taken`)

A's pick under full autopilot, not operator words: **1a** (B,C; A after rebuttal).

Reason: signposts 1a and 6a; the page kind's titles are product comparisons in the framework's own data. Rejected 1b (uncheckable, contradicts seeds), 1c (two changes for one outcome). Dissent: none.

Binding decisions:
- `'comparison'` joins `TOPIC_PAGE_KINDS`; finalize/topic-facts.md Purpose and the `topic-facts.ts` kind comment follow.
- `topic-facts.schema.json` `page_kind` becomes a plain string; the constant is the one list.
- `page-kind-comparison.md`: `topic_facts[]` in Inputs to splice plus one duty to compare the subject's named options in prose from the facts; the provider table stays; facts are not required in the table; the fact rule is not restated.
- The fixture network gets hand-written judgments (and captures where missing) for site-2's two comparison pages. The plan lists every test, baseline and recording that reads those two briefs; a writer recording they invalidate is re-recorded with `record-fixture-weave.ts --units site-2/<slug>` under the standing 3b answer, never hand-patched.
- One pilot-trials snapshot re-record (`run-satellite-live-replay.ts trial --record-snapshot`) covers this fork and publisher-source; `topic-facts-snapshot.test.ts` follows the re-recorded state.

### Split (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/split.md, `## Taken`)

A's pick under full autopilot, not operator words: **1a**. Binding decisions: epic `satellite-sourced-names`, issue `research-sourced-facts` (leaf `research-sourced-facts`, sources #921 #925), issue `excerpt-allowlist-names` (leaf `excerpt-allowlist-names`, source #922); no blocked-by; the leaves share no owned source or test file (fixture-network briefs may overlap, see Overlap).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sourced-names/forks/signposts.md, `## Taken`, items that apply)

- 4a: framework fixes reach new walks; live lily-oak and medspa-810 pages and old frozen networks are consumer work. 6a: #921 recurs after #635; the missing-name case is now a criterion. 7a: changed recorded research text is re-recorded under the standing 3b answer, never cut for cost. 8a: no client files.

Excluded: excerpt-names (owned by excerpt-allowlist-names); this leaf does not edit `content-weaver-contract.ts`, `page-brief.ts`, `assemble-page.ts`, `verify-network.ts` or `prepare-briefs-live-plan.test.ts`'s allowlist assertion.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: schema requirement, the freeze halt and the kind list have one right answer and are tested fail-first. Which string is a publisher's natural name, and which excerpt answers a comparison title, are the research model's choices: no script checks their wording, the reviewing seat reads the re-recorded snapshot. The re-record is needed because `search-pools-citations.md`, finalize/topic-facts.md and the kind list are inputs the recorded research session reads and the change reaches its output (fresh-call trigger). Existing recorders only, no new machinery. Fixture judgments for the two comparison pages are hand-written test inputs.

## Leaf architecture

- Owned: `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json` (citationEntry `publisher`), `schemas/topic-facts.schema.json` (`page_kind`), `scripts/topic-facts.ts` (`TOPIC_PAGE_KINDS`, buildTopicFactsFile publisher, `readCitationPublishers`, kind comment), `scripts/build-pools.ts` publisher copy only if the required field changes it, `subroutines/discovery/search-pools-citations.md` (citations line), `subroutines/finalize/topic-facts.md` (Purpose, step 2 or 5 naming the `--publisher` re-capture remedy so instruction and halt agree, step 3 kinds line, step 4, halts) (A,B), `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`, tests `test/topic-facts.test.ts`, `test/build-pools.test.ts`, `test/pool-parity.test.ts`, `test/topic-facts-snapshot.test.ts`, `test/fixtures/observations-*.json`, `write-satellite-content/test/prepare-briefs.test.ts` (comparison brief case) and `test/page-brief-baseline-fixture.ts` (one comparison page with a fact, guide-01 untouched) (A,B), `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/` (`citations.json`, `topic-facts-judgments.json`, captures), `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` (re-recorded), and `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/` when the plan finds a recording there bound to the two comparison briefs (A,C).
- Consumers: `content-weaver-contract.ts` buildPageProperNounAllowlist reads `citation.publisher` for dilutors (unchanged, now filled); `page-brief.ts` emits `topic_facts` for any page with a facts entry (unchanged); `run-fixture-network.ts` `execTopicFacts` freezes the fixture network (needs the two comparison judgments).
- `citations.schema.json` stays optional so `build-pools.ts` recorded check loads old frozen files.
- Open for the plan: whether `FitInput.citations` (`_shared/scripts/site-draws.ts`) keeps `publisher` so `readCitationPublishers` can go; whether dropping the `citations.json` overwrite in `topic-facts.test.ts` or regenerating the fixture is smaller, and which tests' `citations_sha256` move; which snapshot consumers and site-2 comparison brief readers must run (B and C list `topic-facts-snapshot.test.ts`, `satellite-trial.test.ts`, `satellite-trial-ledger.test.ts`, `arch-plan-satellite-network/test/*`, `id-bearing-manifests/weave-manifest.site-2.json`, `fixture-network/sites/site-2/04-content/`); what `satellite-replay-consumer.ts`'s `finalize/topic-facts` exemption covers before the re-record.
- Stated cost: every comparison page now needs one answering excerpt, so research reads more sources per review site; an old network halts at its next topic-facts refreeze until re-captured with `--publisher`.
- Overlap: excerpt-allowlist-names may regenerate other fixture-network briefs whose excerpts gain allowlist entries; if it touches a site-2 comparison brief, the second leaf to merge rebases onto the first's brief. File overlap only, no dependency (A,B).
