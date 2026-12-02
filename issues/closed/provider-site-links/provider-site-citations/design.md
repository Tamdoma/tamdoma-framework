# Design: provider-site-citations

## Binding decisions, verbatim

From issues/chart/satellite-truth/forks/satellite-truth.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q1 a, with the assembly veto deleted. One host-or-subdomain predicate exported from `build-providers.ts` (`new URL().hostname`, lowercase, leading `www.` and trailing dot stripped), used by `matchField`. `build-pools.ts` builds the provider set from every provider website in every geography of `<output dir>/providers.json` plus `providers.client.website` (and config `client.primary_site` when present), and halts when `providers.json` is absent on a citation build, an append, or a `--check` that finds citations; `--about-titles` and an `EMPTY` check are unaffected. A citation is dropped, never halted on, when its `url` (fresh and frozen) or its `probe.final_url` (fresh only) matches, removing the URL from `citations`, `sources` and `item_sources`, with one printed line per drop naming the URL and the provider. The drop runs at fresh build and over the merged frozen-plus-fresh list before the "unchanged" return, and the provider-site refusal never runs on the raw frozen list inside `mergedCitations`. `--check` refuses a frozen `citations.json` holding a provider-site URL, naming the URL, the provider and the remedy in order: rerun the build with the network's existing `pool-observations.json`, rerun the fit refit (`dilutor-fit`, `topic-facts`), then `predeploy-dilutor-swap.ts <network_id> <url>` for pages that cite it. `PROVIDER_WEBSITE_LINKED`, `providerByWebsiteHost` and the `provider_website_linked` finding record are deleted; `urlHost` stays for `sentenceCredit`; the record's remedy sentence ("cite the provider's website host in plain text, no link") moves to the `OUTBOUND_LINK_UNPLANNED` remedy. One sentence in `discovery/search-pools-citations.md` says pages on a ranked provider's or the client's site are not collected. Open for the plan: which existing step refuses or redraws a planned dilutor that is no longer a frozen citation; the plan names the smallest route, never a restored assembly veto. Rejected: b (every citation reader would need its own filter), c (late halt after pages are written), platform-host rule and excluded-provider domains (no report, signpost 1a), folding the other client-host matchers (no report, 1a). Standing dissent: B, read `providers.json` when present instead of halting (A follows C: absence must not read as pass, and the finalize order always builds providers first).
- Q4 a. Three standalone issues, parallel, no blocked-by: `provider-site-links` (#998, #999), `audit-ttl-default` (#990), `armed-fetch-trap` (#994). Rejected: b. Dissent: none.

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code." 2a: "Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes."

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: the TTL reader (#990) and the fetch trap (#994) belong to the sibling issues `audit-ttl-default` and `armed-fetch-trap`; this leaf touches neither `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts` nor `workflow/scripts/`.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Each criterion is proven at the real CLI boundary (`build-pools.ts`, assembly through the content-weaver contract) with scratch network folders inside the test, which are not machinery. No model or outside call runs.
- Criterion 2's `--check` refusal is a bug fix and shows red on the base first. Criterion 1 is new behavior and shows one deliberate break (predicate returning false) turning its test red.
- Moved tests are not deleted expectations: each old `PROVIDER_WEBSITE_LINKED` case keeps a test naming the code that now refuses it.
- No test keeps a hand-copied list of provider hosts or citation readers; fixtures build their own providers and observations.
- Writer and checker share one rule: the research subroutine sentence and the build drop state the same rule, and the predicate is the one definition.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (export the predicate; `matchField` calls it)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` (one sentence)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `finding-records.ts`
- every test and fixture helper that runs `build-pools.ts` without staging `providers.json` (found by grep at plan time; on 2026-12-02 under `arch-discover-providers/test/`, `arch-plan-satellite-network/test/`, `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`, `arch-define-entity/test/editorial-identity-e2e.fixtures.ts` and `write-satellite-content/test/`), and the content-weaver contract tests (A,B)

Predicate. `build-providers.ts` guards its CLI with `import.meta.main`, so `build-pools.ts` imports it with no side effect. Hosts come from `new URL(value).hostname`, never the contract's regex `urlHost`. An unparsable citation URL is not a provider-site match.

Provider set (consumer: `build-pools.ts` build, append and `--check`). Every `geographies[].providers[].website.value` plus `client.website` from `providers.json` (schema-required), plus config `client.primary_site` when present; build-pools tests' configs do not set it. A `providers.json` with `active: false` and no geographies still yields the client host.

Drop sites, all in `build-pools.ts`:

- Fresh build: before `citationsPoolFile` writes. `citationsPoolFile` writes each URL into `citations`, `sources` and `item_sources`, so the drop removes the entry before that builder runs.
- Append, two callers of `mergedCitations`: `runRecordedBuild` (recorded route) and `runProspectiveBuild` (a recorded, not-live network run with `--pages plan`, the #998 network's state). `runProspectiveBuild` skips `mergedCitations` when the observations hold no citations, returns before any write without `--ownership`, and writes `citations.json` only on a non-null merge. Open for the plan: the smallest change that makes a drop-only result write on this route, and the exact rebuild command the `--check` remedy prints for each route. `mergedCitations` today checks the frozen file with `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` before merging. The provider-site refusal is not part of that frozen check; the drop runs over frozen plus fresh, and `runRecordedBuild` writes the cleaned file when any frozen URL was dropped even if no observation is new. (A,C)
- `--check` (`runCheck`, `runRecordedCheck`): a dedicated helper refuses a frozen provider-site citation. Frozen items carry no `probe`, so only `url` is tested there.
- A drop that empties the list reaches the existing empty-`sources` halt; the drop lines print before it.
- `main` runs `checkObservationsNonEmpty` before `runRecordedBuild`, so the repair rebuild uses the network's existing `pool-observations.json`. Open for the plan: confirm a recorded network keeps that file in its output dir; if not, the remedy text names what the operator passes.

Changed state and its consumers. A rewritten `citations.json` changes `citations_sha256`, so `dilutor-fit.ts --check` and `topic-facts.ts --check` read `STALE citations` and route to the existing refit. `topic-facts.ts` `buildTopicFactsFile` takes a fact's publisher from the citation with the same URL, else from its capture, and halts `TOPIC_FACTS_INVALID` when both are missing, so a frozen fact sourced from a dropped citation can halt the refit; its existing remedy is `--capture --url <url> --publisher <name>`. Open for the plan: whether a topic fact may keep a provider-site source at all. `predeploy-dilutor-swap.ts` runs `assertFitCurrent` through `dilutor-opener.ts` `loadSwapContext`, which is why the remedy runs the refit before the swap. Open for the plan: which existing step refuses or redraws a planned dilutor (in `dilutors.json` or briefs) that is no longer a frozen citation after the refit; the plan names the smallest route, never a restored assembly veto. (A,C: topic-facts reader)

Assembly. Delete `providerByWebsiteHost` (built in `assertClaimBindings`, passed to `assertPageLinks`), the `PROVIDER_WEBSITE_LINKED` throw and code-list entry, and `provider_website_linked` in `finding-records.ts`. Keep `urlHost` for `sentenceCredit`. Move the remedy sentence to `outbound_link_unplanned`. Tests that expected the old code: provider-named anchors in `content-weaver-contract.test.ts` expect `PROVIDER_LINK_WRONG_TARGET`; `readable-outbound-links-e2e.test.ts` AC5.2 expects `outbound_link_unplanned`; add one non-provider-anchor subdomain case on an empty-geography page for criterion 4.

Accepted limits: a provider whose website is itself a subdomain does not match the bare parent domain, and a vendor-hosted provider page does not match; closing these needs a public-suffix list. A `facebook.com` provider website over-drops `facebook.com` citations, in the safe direction.

Related report outside this leaf: Tamdoma/tamdoma-framework#1003 (seen at the destination check 2026-12-02, not imported under autopilot). A `predeploy-dilutor-swap.ts` withdrawal with no fitting replacement is rejected `NO_REPLACEMENT_CHOSEN` and the link stays, so the remedy's last step can hit it. This leaf does not fix it. (A)
