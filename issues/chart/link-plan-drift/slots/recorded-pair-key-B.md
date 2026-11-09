# recorded-pair-key: blind notes B

## Pick, reason, cost

D1. Use the semantic result of the existing allocation as the reuse key: derive the prospective pair from current authoritative inputs, remove only both files' `generated_at` and each dilutor entry's `verified_at`, then compare both complete documents with canonical object serialization. Keep array order. Compare before the recorded-reuse branch can bypass allocation. No new persisted fingerprint, schema field, or second allocator is needed.

The allocator is deterministic enough for this. Counts use a slug/seed digest, URL ordering uses SHA-256 with an explicit lexical tie-break, and allocation receives `now`. Placement and anchor assignment are deterministic too. Re-derive in the existing config order with the same peer anchor totals and evolving site-cap tally as a fresh run. Do not derive the comparison with a tally already populated from the affected site's old pair. The key must come from an independent prospective allocation, never by injecting the recorded dilutors into that allocation.

Inputs include the final drawn sitemap projection the planner will emit, including page order, kinds and anchor-relevant titles/niche; effective per-site client target and client name; placement and selected rank/home slug; anchor assignment; site seed and dilutor range; current citations and fresh per-page eligibility; and carrier-cap availability from peers, earlier sites and pending reservations. A global phase `input_hash` is too coarse and does not validate the recorded pair itself.

D2. On a semantic match, keep the recorded pair byte-identical, including its timestamps. A changed input that still produces the same valid pair need not rewrite that pair. For example, adding an unused eligible citation does not force replacement if the independent draw still picks the same URLs. Eligibility freshness must still pass its existing binding checks.

On a mismatch, replace both files together only for a site without written content or snapshot protection, using the derived pair. Stage every affected site and complete all checks before any final-path rename. An allocation error or stale/missing eligibility halts with site, page or differing axis and the existing producer step needed to fix it. Never turn that failure into reuse of the old pair or a completed network-plan entry.

D3. If written page artifacts already depend on a mismatching pair, halt before replacing final sitemap or plan files. Name the site and changed pages/fields, and require reconciliation through the existing content-prep/writing flow in a checked repair. For already-corrupt consumer networks, signpost 4a permits a checked one-off repair using existing tools. This fork adds no repair command or waiver. Publication snapshots protect deployed content, but absence of a snapshot does not prove that draft content is unwritten. Use actual saved content artifacts as the evidence.

Never delete, rename, rewrite or silently rebind written content on a plan rerun. Replacing a plan does not repair prose already written against another plan, and leaving prose bytes untouched alone does not establish consistency.

Cost: one local allocation and comparison per affected recorded site, plus a check for existing written artifacts when the pair differs. No new paid judgment on matching inputs. Genuine page changes may require the existing dilutor-fit and content work. Written-content mismatches deliberately stop automatic replanning until reconciled.

## Rejected options

O1. Slug equality alone, including the reporter's measured patch. It repairs the reported provider-slug replacement but accepts the same slugs with a different client URL, placement, selected rank page, anchor type/text, eligible citations or page kind. Both arrays agreeing with the sitemap is necessary but insufficient.

O2. A manually maintained semantic-input hash stored beside or inside the pair. It can work, but adds a persistence contract, legacy migration and a second list of allocation dependencies that can drift from the allocator. A hash also cannot establish that the recorded files still equal the allocation it purports to identify. Direct derivation uses the existing authority and catches malformed or manually changed records.

O3. Raw full-document equality, or always overwriting with the newly derived pair. Timestamp differences alone would defeat reuse or restamp identical content. Ignore exactly the allocator's stamping fields for comparison, then preserve the recorded bytes on a match.

O4. Always reuse once any plan completed, or warn and continue on mismatch. Both allow a successful run to ship a sitemap and pair that disagree. Schema loaders validate document structure, not agreement with current inputs.

O5. Automatically rebuild the pair underneath written pages, or automatically rewrite those pages here. The first hides content drift and the second expands network-plan into a writing/repair owner. Halt and use the existing checked repair route.

## Evidence

All observations below were read on 2026-11-08. Tests were inspected, not executed. No other seat's notes or findings were read.

F1. Tier `operator`: `issues/chart/link-plan-drift/INTAKE.md`, source #574. The report records changed review slugs, unchanged pairs, a successful plan entry and later `VERIFY_PLANNED_PAGES_MISSING`. Its local slug patch rebuilt sites 5–7 while preserving the others. This supports mismatch handling but does not demonstrate validity for unchanged slugs with changed semantics.

F2. Tier `operator`: `forks/signposts.md`, choices 4a, 5a and 6a, and the shared opening map's link-plan-drift/systemic sections. They bind fix-forward recovery, reuse keyed to inputs, named halts and no new repair commands or waiver flags.

F3. Tier `better-than-training`: `scripts/link-allocator.ts`, `hashOrder`, `digestMod`, `allocateEligibleDilutors`, `allocateSiteLinks` and `anchorText`. These establish deterministic allocation, its contextual cap input, stamping fields and non-slug dependencies. `test/link-allocator.test.ts` contains a same-input determinism test. `scripts/link-plan-contract.ts` supplies schema validation, without a cross-file/current-input agreement check.

F4. Tier `better-than-training`: `scripts/network-plan.ts`, `planSites`. The recorded branch loads both files without deriving a candidate. The surrounding code already computes placements, anchor types, the final drawn-title projection, eligibility and the cap tally. Phase B renames only after every site stages and passes checks. These are the reuse-key owner and existing all-site preflight boundary.

F5. Tier `better-than-training`: `_shared/scripts/site-draws.ts`, `isPlanRecorded`, `recordedFitSites`, `fitPageSelection`; `network-plan.ts`'s fit gate. Any completed phase marks the network recorded even after later failed phases. Fit selection and the rerun gate currently bind recorded sitemaps, not necessarily the prospective draw. Rebuilding the pair alone therefore leaves an eligibility bootstrap problem.

F6. Tier `better-than-training`: `network-plan.ts`, `runPlan`, `planSites`, `checkDrift`; network-plan tests for snapshot drift and second-site drift leaving every final path unchanged. `updateRun` actually means any cycle history exists, not merely that a cycle is open. Update planning preserves live drawn-page dilutors, adds emitted pages and applies recorded swaps. Snapshot checks protect recorded page entries and compare dilutors modulo verification stamps and authorized swaps. They do not establish protection for unsnapshotted written drafts.

F7. Tier `better-than-training`: `issues/closed/recorded-plan-fit/recorded-fit-pages/brief.md`, Done-criteria, and `plan.md`, Limitations kept. Recorded fit selection intentionally supports consumers even when today's pools cannot redraw the old network. Replacing recorded selection globally would break that solved case.

## Pitfalls and what removes them

R1. Refitting the old recorded pages can never provide eligibility for newly drawn pages. Remove this circular dependency by making replan's prospective page selection available to the existing fit producer, with the same final home/kept-title projection that replan validates. If its fit is stale, stop before final writes and name that producer step. Keep recorded-page fit selection for existing-content consumers such as swaps and topic-facts. No new blanket requirement to redraw old networks for every consumer.

R2. Full re-derivation can become self-confirming if it reuses recorded dilutors, or unstable if run against a differently populated tally. Remove both by deriving through the ordinary fresh-allocation path and admitting only the selected final pair once, in config order. Missing/invalid recorded files retain the existing typed loader failures, rather than becoming an excuse to regenerate underneath content.

R3. Applying this key as a global baseline redraw during updates would reject intentional appends/swaps and reallocate established dilutors. Limit the new reuse decision to the cycle-free recorded-plan branch. Leave update preservation, recorded append fits, swaps and `checkDrift` authoritative. A cycle-history ledger with no affected sites remains the existing phase-entry-only case. Key equality never authorizes bypassing a snapshot drift failure.

R4. A late mismatch could leave earlier sites partially rewritten. Use the existing all-sites stage/check boundary. Failure may record a failed phase entry, but no final plan/sitemap/content artifact changes and no completed entry. Preserve the existing snapshot checks rather than adding a second deployed-content policy.

R5. Comparing only derived output cannot certify all written prose or all provider facts. This key establishes validity of the pair only. Existing content verification remains necessary, and an already-written mismatch requires the checked repair in D3 rather than a claim that allocation repaired content.

## Question missing from the fork

Q1. Which existing content artifact is the authoritative proof that a site has been written, and which existing checked workflow reconciles those artifacts with a changed plan? The draft case needs an explicit answer before implementation. A completed network-plan marker or a missing deployed snapshot cannot answer it.

Q2. How does the existing dilutor-fit workflow select prospective replan pages without changing the recorded-page contract relied on by swaps and topic-facts? This is part of making mismatch recovery work, not an optional follow-up.
