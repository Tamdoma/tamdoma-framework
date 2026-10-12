# Competitor evidence: blind notes, Slot B

Read 2026-10-12 on main, revision `c4d58d025807cae12dd0ca661ef2abcf6907c00f`. Only Question/Carries and related Taken were read. No A notes or merged notes were read. No provider calls or client-file changes were made.

Paths below use `S = .claude/skills/test-audit-backlink-portfolio` in `/home/ivan/Work/infra/tamdoma/framework`.

## Q1. Competitor brand tokens from explicit operator or sidecar input, retained SERP title evidence, or both with provenance?

### 1. Pick, reason, cost

**D1. Both, with one resolved vocabulary per competitor in the existing run manifest.** Retain the evidence, distinguish it from the tokens accepted for classification, and make the shared normalizer consume that resolved vocabulary. Do not derive brands inside the deterministic classifier.

Explicit operator/sidecar aliases are authoritative. For SERP-discovered competitors, the analyst can resolve actual brand phrases from retained titles and record the source and decision. A title such as `AC Repair Raleigh | Air Experts` supports `Air Experts`, not `AC Repair Raleigh`. An ambiguous or absent brand needs operator clarification before benchmarking. A missing title is valid when explicit aliases resolve the brand. No silent domain-label substitute or fabricated zero branded share.

Record the discovered host and slug under the already settled identity contract, the accepted aliases, and their source. For title evidence retain the ranking URL, original nullable title, keyword, country, rank, provider update date, and retrieval time. Preserve multiple observations when discovery deduplicates a competitor. Sidecar/operator input is imported once with its source path or attribution, then the manifest is the replay authority. Explicit aliases override title suggestions rather than being silently expanded by them.

Reason: this fixes spaced names and aliases in both API and CSV mode, preserves why a token was chosen, and permits replay from raw CSVs plus manifest without another query. The target already follows the authored-vocabulary model. Domain identity and commercial brand identity are different facts.

Cost: extend the discovery response and manifest schemas, resolve a small vocabulary for each selected competitor, and update the declared writers/readers and production proofs. Retaining titles can reuse the existing SERP calls, but the changed request and cost projection need verification. Ambiguous brands require an operator answer. Do not add a separate registry, crawler, brand API, or paid extraction service.

### 2. Rejected options and reasons

- **O1. Explicit operator/sidecar input only.** It is a workable minimum fix and the required CSV route when no title evidence exists. Rejected as the complete design because API discovery already has a suitable evidence surface, and discarding it creates repeated manual research and leaves token decisions less inspectable.
- **O2. SERP-title extraction only.** Rejected because titles are nullable, service pages may lead with service/location phrases, and declared competitors bypass SERP. A title is page evidence, not a canonical brand field. The current “first salient noun phrase” wording does not settle what becomes a brand or handle aliases reliably.
- **O3. Domain-label fallback, word splitting, or unconditional union of all suggestions.** Rejected because `yourairexperts` does not establish `Air Experts`, `lovingairinc` does not establish `Loving Air`, and blindly admitting generic title phrases inflates branded share. Retain domain forms as domain evidence. Accept a domain-label brand alias only when it is actually resolved as one.

### 3. Evidence: tier, source, date

**F1. Operator evidence, intake #228 item 6, read 2026-10-12.** `issues/chart/backlink-audit-run/INTAKE.md:98` names the Loving Air/domain-label defect. The operator's 2026-10-12 correction asks for the biggest impact first. That supports fixing vocabulary ownership and replay together, rather than adding another title heuristic.

**F2. Practitioner evidence, Joshua Hardwick, updated 2020-04-03, checked 2026-10-12.** [Anchor Text: A Data-Driven Guide](https://ahrefs.com/blog/anchor-text/) draws on a study of 384,614 pages. Hardwick is a link-building practitioner and former Ahrefs Head of Content. He distinguishes a brand-name anchor from a naked URL and advises against manipulating anchor ratios to match competitors. This supports recognizing actual names and keeping the benchmark descriptive. It does not establish an alias-extraction algorithm or a universal ideal percentage.

**F3. Better-than-training evidence, official Ahrefs endpoint documentation, checked 2026-10-12.** [SERP Overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview) documents selectable nullable `title`, ranking `url`, and `update_date`. No canonical brand-name field is documented there. [Backlinks](https://docs.ahrefs.com/en/api/reference/site-explorer/get-all-backlinks) has `title` for the referring page, while `name_target` means the target domain including subdomains, not its brand. [Anchors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-anchors) and [Refdomains](https://docs.ahrefs.com/en/api/reference/site-explorer/get-refdomains) provide no documented page-title or canonical-brand field. Anchors' `refdomains` counts domains per anchor. The SERP title is the relevant existing discovery surface. These are current documentation checks, not live response proof.

**F4. Better-than-training evidence, inspected production code and contracts, read 2026-10-12.** Three separate losses must be fixed:

1. `S/scripts/libraries/ahrefs-pull.ts:142` requests only `position,url,type`, so the current request does not ask for title evidence.
2. Its response extractor at `:30-46` returns only position and URL. Adding `title` to `select` alone still loses it.
3. `S/scripts/run-ahrefs.ts:53-79` has no title or brand fields in discovered/declared competitor types. Discovery at `:555-598` retains host, rank and cluster provenance, but loses the ranking page URL and cannot persist title evidence or explicit aliases.

`S/subroutines/data/csv-normalise.md:151-165` promises API domain-label plus a SERP noun phrase “when enabled,” and CSV sidecar aliases with a label fallback. The inspected discovery code cannot supply that title branch. Neither client run below has competitor sidecar manifests. This is a contract/code gap, not evidence that an existing title extractor merely needs enabling.

**F5. Better-than-training evidence, real client raw CSVs and saved outputs, produced 2026-06-08, read 2026-10-12.** Two completed analysis runs were inspected read-only:

- `C = /home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z`
- `R = /home/ivan/Work/mutual/United Comfort Group/Robert B Payne/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z`

Concrete anchor text absent from the concatenated domain label:

| Case | Raw CSV relative to run | Anchor, line, refdomains | Saved competitor branded anchor-row count |
|---|---|---|---:|
| C1 | C/raw/competitors/yourairexperts-com/anchors.csv | `Air Experts`, line 247, 24 | 5 |
| C2 | C/raw/competitors/comfortmonster-com/anchors.csv | `Comfort Monster Heating & Air`, line 28, 20. `Comfort Monster`, line 292, 19 | 4 |
| C3 | C/raw/competitors/michaelandson-com/anchors.csv | `Michael and Son`, line 490, 24. `Michael and Son Services`, line 395, 20. `Air Conditioning Repair \| Michael & Son Services`, line 466, 18 | 22 |
| C4 | R/raw/competitors/precisionheatingoil-com/anchors.csv | `Precision Heating Oil`, line 26, 1. `Log In - Precision Heating Oil`, line 8, 2. `Precision Heating Oil – Local Discount Heating Oil Delivery`, line 38, 3 | 1 |

C1-C4 raw rows all have `is_spam=false`. R's `rhinehartoil-com/anchors.csv:289` also has `Rhinehart Oil` with 15 refdomains and `is_spam=true`. A recognized brand is not proof of a good link.

These literal phrases cannot match only `yourairexperts`, `comfortmonster`, `michaelandson`, or `precisionheatingoil`. C1 alone carries 24 refdomain weights that the label cannot recognize. C2's two examples carry 39, C3's three carry 62, and C4's three carry 6. These sums are per-anchor weights, not deduplicated domains across anchors, and are not a recomputed benchmark. No persisted per-competitor classification rows were found, so I cannot identify each example's historical bucket. The saved counts and raw text establish a material matching gap without claiming an exact corrected share.

C's `analysis/competitor-benchmark.json:162` reports target 31.75% and competitor median 1.99%. R's `analysis/competitor-benchmark.json:79` reports target 24% and competitor median 0.86%. Competitor bucket totals equal raw anchor-row counts, not summed refdomains. These outputs are evidence of the prior behavior, not proof of the newly settled production writers. C's manifest also records analyst-supplied discovery after the original bad cohort was discarded, so C does not prove the current discovery API response.

No `Loving Air` or `lovingair` anchor was found in the client `anchors.csv` files inspected under United Comfort Group. That exact example remains intake evidence. The spaced-brand failure is directly supported by C1-C4. Bullseye's third manifest has authored target aliases but no completed competitor analysis to compare.

**F6. Better-than-training evidence, target and downstream contracts, read 2026-10-12.** `S/subroutines/prep/target-resolution.md:53-58` derives domain tokens mechanically but requires nonempty analyst-authored brand tokens, halting for missing vocabulary. C's manifest at `:16` includes `comfort first` and naming variants. R's includes `robert b. payne`, `robert b payne` and `rbp`. Their findings classify `Comfort First Heating & Cooling` and `Robert B Payne` as branded. The target therefore lacks the competitor's domain-only structural default, although incomplete target aliases can still miss brands.

`S/subroutines/analysis/anchor-classification.md:44-64` sends recognized brand-plus-service anchors to branded, after naked URLs and before generic/service/spam rules. Missing aliases move that weight into exact-match or other-spam, depending on service text. `S/subroutines/analysis/competitor-benchmark.md:110-121` reuses this classification and emits branded-share comparisons in JSON and CSV. Underestimated competitors can make the target appear unusually strong and distort service-cluster comparisons too.

`S/libraries/run-diff-contract.md:17-39` defines target bucket deltas and one `brand_share`. A competitor-only vocabulary correction does not directly change that target share. It changes the benchmark read by the next audit and the reports. A target vocabulary correction can change the target buckets and diff without any new backlinks.

R demonstrates a separate calculation mismatch: benchmark target share is `120/500 = 0.24`, while `analysis/diff.json` uses `120/(120+50+181+5) = 0.33707865168539325`. C's benchmark uses the latter denominator style, `87/(87+88+93+6) = 0.3175`. `S/subroutines/analysis/patent-branded-share.md:58-65` prescribes anchor-row counts and excludes other-spam from its denominator. Pull-handoff Taken already changes the counting unit to refdomains, but does not by itself settle this denominator.

### 4. Pitfalls and what removes each

- **R1. Generic SEO titles become brand aliases.** Keep raw title evidence and resolved aliases separate. Analyst judgment selects brand phrases, explicit input wins, and unresolved identity requires clarification. Proof includes a title beginning with service/location text, mixed brand-plus-service anchors, and a null title with explicit aliases.
- **R2. Replay invents competitor brands or reads changing sidecars.** Import resolved aliases and provenance into the run manifest once. Normalize from that manifest plus raw CSVs. Pair discovery/setup writers with normalizer/classifier/benchmark readers on the shared schema. Test both API and CSV routes and multiple SERP observations for one host. Keep target tokens out of competitor brand vocabulary.
- **R3. A token fix is mistaken for backlink growth or better link quality.** Preserve token provenance and distinguish vocabulary changes in report interpretation. Branded buckets remain independent from toxicity and the settled protected-host rules. Resolve Q2-Q3 below before claiming comparable brand-share deltas. Keep the four prior reads and nine promoted artifacts.
- **R4. Old client output or a synthetic SERP fixture is claimed as production proof.** Use the anonymized Comfort First recording for normalization/classification as locked. It cannot prove a title-select request. Before handoff, the chart door must make and record a small real SERP call with the leaf's identity and chosen select fields, observe nullable-title handling and quota cost, and retain a response for the pinned fake. Status: pending, not run because this brief prohibits provider calls. Owning implementation proofs must call production functions and cover the clean spaced-brand examples, ampersand variants, naked URLs, unrelated service anchors, explicit precedence, and unresolved vocabulary refusal.

### 5. Additional questions

- **Q2. Is brand share branded refdomain weight divided by all bucket weights, or by the four non-other-spam bucket weights?** Recommend all weights for a plainly named profile share, used consistently by benchmark, branded-share finding and diff. The present “legitimate” denominator is especially misleading because recognized brand anchors precede the explicit-spam rule. If the existing four-bucket metric is retained, name it as such and apply it everywhere. This needs a decision, not an implementation guess.
- **Q3. How does the first corrected audit handle a prior pack produced with old counting or vocabulary rules?** Recommend an explicit comparison baseline when the old calculation is incompatible, and disclosure when only aliases changed. Do not label reclassification as newly earned links. Settle how the comparison knows its calculation basis using the existing promoted artifacts, without adding a fifth read or tenth artifact.
- **Q4. Who resolves an ambiguous competitor alias, and at what point does the audit stop for an answer?** Recommend the analyst resolves clear title evidence and the operator supplies missing/ambiguous identity before benchmarking. Persist that resolution so later analysis never makes the same guess again. This is distinct from requiring operator approval for every obvious title phrase.
