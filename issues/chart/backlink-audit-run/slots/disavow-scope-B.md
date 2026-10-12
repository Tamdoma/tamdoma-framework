# Disavow scope: blind notes, Slot B

2026-10-12. Read-only investigation on main at `c4d58d025807cae12dd0ca661ef2abcf6907c00f`. No A notes or merged file read. No model/provider calls, client edits or workflow writes. Official documentation and the named practitioner's own article were read as requested.

Local references below are relative to `.claude/skills/test-audit-backlink-portfolio/` unless stated otherwise. All were inspected today. Client paths are evidence, not targets for changes. The supplied locks remain binding: nine promoted files, four prior-pack diff reads, disavow files stay in the run folder, production functions own deterministic work, and report pass 2 becomes advisory review.

## Q1. Spam-anchor evidence and corroboration

### 1. Pick, reason and cost

**D1. Expand narrowly sourced anchor-pattern evidence and retain the existing two-family gate.** Eligible families remain anchor toxicity, Ahrefs vendor signals and source topicality. A surge is timing evidence, not a toxicity vote. Distinct families here mean different evidence mechanisms, not proven statistical independence. Several Ahrefs fields or rule hits still contribute one vendor family.

Add the missed SEO-sales pattern from real anchor evidence, with its source run/date and explicit match boundaries. The inspected Robert anchor advertises an SEO provider, “SEO packages”, improved rankings and first-page results. A concrete candidate rule is a bounded `seo packages` phrase combined with `rankings improved` or `first page` in the same anchor. This needs negative examples for ordinary SEO discussion and legitimate branded links before adoption. Do not add a provider-name blacklist or match every occurrence of “SEO”. Apply direct anchor-pattern rules before stripping, as the current Tier 3 order requires. A target URL inside a promotional testimonial must not automatically erase that direct pattern.

Cost: kit vocabulary/predicates, production tiering integration, provenance and positive/negative cases. Retain target-only inputs, withheld single-family candidates and the stricter sponsored/UGC rule. The result is a reviewer-facing candidate, not a finding that Google requires disavowal.

### 2. Rejected options

- **O1. Count Ahrefs `is_spam` again inside toxicity-tiering.** This manufactures a second family from the same vendor observation.
- **O2. Add surge as sufficient corroboration.** Legitimate publicity can produce a surge. This detector expressly does not decide toxicity.
- **O3. Allow one high/critical vendor flag to render alone.** It weakens the guard without evidence that vendor flags identify manipulative links accurately enough.
- **O4. Expand a broad SEO/domain-name denylist.** It fits the observed example cheaply but creates false positives and recurring vocabulary maintenance.

### 3. Evidence, tier, source and date

- **Operator-placed intake:** `issues/chart/backlink-audit-run/INTAKE.md:94` reports 13 `.shop` sources, Tier 0 and zero lines. This is the reported October case, not the June client artifact inspected below.
- **Primary local contracts:** `subroutines/analysis/toxicity-tiering.md:117-125` evaluates direct patterns, long anchors with sentinel evidence, competitor tokens, residual concatenation and service terms. Its long-anchor rule excludes anchors containing target-owned evidence. `kit/spam-signals/spam-vendor-tokens.md:15` has a small literal vocabulary, including `link building packages` but not the observed `SEO packages` testimonial. `subroutines/analysis/disavow-tail-build.md:141-184` excludes Tier 0, admits only high/critical vendor findings, and counts the three named families. Surge is absent. `subroutines/analysis/patent-surge-detection.md:27` explicitly distinguishes timing from toxicity. `subroutines/analysis/ahrefs-spam-signals.md:116-126` makes `is_spam` high or critical without supplying another family.
- **Primary client artifact:** `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/raw/toxic-links.csv:4` begins the observed `.shop` evidence. Read-only CSV parsing found 59 rows from 32 `.shop` domains sharing the promotional anchor, all Tier 0. Its manifest has zero rendered/cumulative entries and 112 withheld candidates. Its findings have four surge findings and no topicality findings. This corroborates the failure mechanism, not the intake's exact counts or the current production classifier. The manifest's dotted site_slug also disagrees with its folder, so it is not a current resolver-valid end-to-end proof.
- **Named practitioner:** [Marie Haynes, 2022-03-01](https://www.mariehaynes.com/disavow-blacklist-tool/), checked 2026-10-12, recommends reviewing links for actual ranking manipulation and warns against deciding from toxic-link tools. Her experience distinguishes intentionally built SEO links from ordinary incoming spam. She does not prescribe two detector families.
- **Primary outside policy:** [Google's disavow help](https://support.google.com/webmasters/answer/2648487?hl=en), checked 2026-10-12, limits use to substantial problematic links plus an actual or likely manual action. It does not endorse our numeric corroboration rule. The gate is a local conservative candidate policy.

### 4. Pitfalls and removals

- **R1. Renaming one vendor signal creates false corroboration.** Anchor toxicity must depend on anchor content, never on Ahrefs flags or ratings. Preserve each family's evidence in candidate provenance.
- **R2. More candidates are presented as proof of harm.** Keep the justification caveat and operator review. Test detection and candidate inclusion without claiming ranking benefit.
- **R3. Hand-authored expected files masquerade as classifier proof.** Existing `scripts/verify-disavow-tail-build-fixtures.py:46-70` checks expected declarations rather than executing a builder. New cases must exercise the production builder on recorded raw shapes and verify both inclusion and withholding.

### 5. Additional question

**Q5. Should a coordinated negative-SEO surge alone set `status: justified`?** Recommend no claim that it establishes Google's disavow threshold. `subroutines/prep/justification-gate.md:45-49` currently does so, while Google's policy and Haynes's experience do not establish that inference. Resolve this policy explicitly rather than treating a second detector as upload authorization.

## Q2. Domain scope and protected domains

### 1. Pick, reason and cost

**D2. Use an explicit exact-source-host policy for grouping and automatic domain entries. Remove root-domain collapse from the disavow route.** Parse the referring page URL once, normalize its hostname, and preserve its labels, including `www`. Corroboration must apply to that same host. Render `domain:bad.pages.dev`, never derive `domain:pages.dev`. Different tenants cannot contribute each other's second detector. Two sibling subdomains also cannot manufacture corroboration by being collapsed together.

`prep/justification-gate` owns a structured `manifest.disavow_justification.protected_domains` list. Each entry has a normalized host, scope (`host` or `host-and-subdomains`) and reason. Automatically include the resolved target host and require the operator to confirm related owned/partner domains at preflight. Brand/domain stripping tokens are not an ownership list. This is an authoritative list, not free-text notes interpreted by the analysis agent.

Exclude new candidates whose rendered domain/URL intersects protected scope, with recorded reasons. Check prior domain lines too: a parent entry can cover a protected child. A conflicting prior line must stop cumulative construction for an explicit operator correction, not be silently retained or removed. Apply protection before output writes. Existing TLD-review lines need the same scope check and must remain isolated from the two ordinary files.

Cost: one shared host/protection operation in the production candidate builder and formatter, a preflight field and reader declarations, and scoped tests. No PSL dependency or live list downloads are required for the default host rule. Tradeoff: fewer cross-subdomain matches and potentially more lines. Exact-host domain entries still include that host's descendants, so this is narrower scope, not a guarantee about every hosting ownership arrangement.

### 2. Rejected options

- **O5. Collapse to registrable domains using ICANN plus PRIVATE PSL.** Far better than the current suffix heuristic and fixes the named examples, but still infers a broad treatment scope from a registration/cookie boundary. Exact host removes the need to infer a parent for this route. PSL is appropriate if broad grouping is expressly wanted, with a pinned parser/list and updates owned by the framework.
- **O6. Maintain hand-written exceptions for platforms and suffixes.** It repeats the current incomplete-list failure as providers change.
- **O7. Require an operator-approved allowlist of every exact source host.** It is defensible for actual submissions but imposes large review/input work on candidate generation. Use mandatory final review and the protected list rather than another per-host admission list.
- **O8. Parse “never disavow” instructions from notes or reuse target token arrays.** Notes lack match semantics. Vocabulary tokens do not prove ownership or protection scope.

### 3. Evidence, tier, source and date

- **Operator-placed intake:** the owned-domain gap appears at `INTAKE.md:35` under #226, despite this brief calling it #227. The shared-platform risk is #228 at line 97.
- **Primary local contracts:** `subroutines/analysis/disavow-tail-build.md:106,125,178-180` collapses by root and has six special suffixes. `libraries/url-normalisation.md` uses a last-two-label approximation for registrable domains and explicitly acknowledges its limits. Do not change unrelated target identity or competitor normalization in this repair. `subroutines/prep/justification-gate.md:43-52` writes only status, evidence, notes and recorded_at. No structured protected list was found.
- **Primary outside documentation:** [Google's disavow help](https://support.google.com/webmasters/answer/2648487?hl=en), checked 2026-10-12, explicitly allows domain **or subdomain** entries and individual URLs, and disallows entire subpaths. It does not require root collapse.
- **Primary outside data:** [PSL explanation](https://publicsuffix.org/learn/), [maintenance instructions](https://publicsuffix.org/list/) and [current list](https://publicsuffix.org/list/public_suffix_list.dat), checked 2026-10-12. The list describes registrant boundaries and is updated daily. All four reported names, `pages.dev`, `firebaseapp.com`, `yolasite.com` and `za.com`, occur in its PRIVATE section. Ignoring PRIVATE entries would miss precisely these cases. The list is not a complete declaration of tenant ownership or Google's disavow semantics.

### 4. Pitfalls and removals

- **R4. Grouping is narrow but the formatter widens the result.** Use the same exact-host value through grouping, dedup and rendering. Test both stages with two tenants under each reported platform.
- **R5. Protection disappears at cumulative union.** Validate the coverage of both newly rendered entries and supplied prior entries, including ancestor-domain and URL cases. Preserve an explained refusal for prior conflicts.
- **R6. Owned domains remain an implementer guess.** Human prerequisite, pending: the operator confirms the protected list at preflight. The leaf declares the field and completion requirement before dispatch. Non-interactive callers supply the same structured data.

### 5. Additional question

**Q6. Should the reviewer-only TLD file contain blanket `domain:com`-style lines at all?** Recommend comment-only review suggestions rather than broadly uploadable tokens. The current adopted kit explicitly enables TLD collapse, so this deserves an explicit scope decision. Google documents domain/subdomain syntax but the inspected help does not establish a whole-suffix inclusion policy. Never mix these lines into normal or cumulative output.

## Q3. Prior-run discovery and cumulative order

### 1. Pick, reason and cost

**D3. Remove automatic folder discovery. Require an explicit prior disavow file or an explicitly confirmed first-run baseline.** Use the existing `prior_disavow` route for the complete authoritative prior list. The operator supplies the last submitted list when preparing an upload replacement. For a draft-only audit chain, supply the preceding reviewed cumulative file and label that provenance as reviewed draft, not submitted.

This eliminates folder-name parsing, timestamp ties and guessed submission state together. No chronology is inferred from a random suffix, directory modification time or report generation time. Cumulative output unions that complete prior list with this run's candidates. Do not select the last per-run `disavow.txt`, because it lacks entries accumulated before that run.

Cost: an explicit file/baseline choice at preflight, passed to analysis and recorded in the summary. Retain existing file-format/size checks, normalized dedup and first-seen line preservation. No new run registry, timestamp field, discovery fallback or promoted file is needed.

### 2. Rejected options

- **O9. Parse folder timestamps after stripping the random suffix.** It makes storage names another data contract, still cannot establish submission/review state and needs legacy parsing too.
- **O10. Order manifests by timestamps.** Better than names if discovery is retained, but setup has no `timestamp`/`created_at` field today. Adding one still cannot distinguish a generated candidate file from the actual submitted list.
- **O11. Union every prior run's per-run file.** This can restore deliberately removed entries and include unapproved drafts. It also enlarges history reads unnecessarily.
- **O12. Choose the latest readable per-run file.** It loses older cumulative entries on the third audit even if ordering is correct.

### 3. Evidence, tier, source and date

- **Primary local code/contracts:** `scripts/resolve-run-identity.ts:109-112` mints hyphenated time plus `Z-<random>`. `subroutines/analysis/disavow-tail-build.md:211-218` calls folder names ISO-8601, ignores unparseable names and chooses `disavow.txt`. Lines 224-228 define that file as this-run only. Lines 202-207 already implement the explicit-input contract. `scripts/init-run-manifest.ts:75-98` writes no ordering timestamp, despite the disavow input table requesting `timestamp`.
- **Primary real folders:** under `/home/ivan/Work/mutual/United Comfort Group/`, Comfort First's `seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/`, Robert's `seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/` and Bullseye's `seo/callbullseye.com/backlink-pulls/2026-06-08T12-32-55Z/` all lack `timestamp`/`created_at`. They record `target_resolved_at`. No suffix-bearing client run was found in the inspected inventory. A read-only Node `Date.parse` check returned NaN for both the old hyphenated name and a new suffixed example. A custom parser could support them, but the contract does not declare one.
- **Primary fixture limitation:** `kit/fixtures/disavow-tail-build/03-cumulative-dedup/fixture.json` has one prior per-run file and cannot reveal three-run loss. `scripts/verify-disavow-tail-build-fixtures.py:86-92` checks expected strings rather than discovery or union execution.
- **Primary outside policy:** [Google's disavow help](https://support.google.com/webmasters/answer/2648487?hl=en), checked 2026-10-12, says each new upload replaces the property's existing list. Generated audit files are therefore insufficient evidence of the authoritative prior submission.

### 4. Pitfalls and removals

- **R7. A missing input silently produces a baseline.** Require a closed file-or-confirmed-baseline choice. An unreadable selected file fails. Never fall back to directory discovery.
- **R8. The third run drops first-run entries.** Production proof chains A, then A+B, then A+B+C using complete prior cumulative files, while preserving dedup, protection and limits.
- **R9. A draft is presented as a submitted list.** Human prerequisite, pending: operator provides the property-matching prior file or confirms no prior submission. Record the file's provenance without claiming an upload occurred. This work generates files and does not upload them.

### 5. Additional question

**Q7. Does “cumulative” mean the upload replacement list or a reviewed audit-history union?** Recommend the former when an actual submission is intended. Otherwise explicitly label the latter as a draft. The current purpose says “prior submitted entries” but discovery has no submission record.

## Q4. Domain set for the diff's toxic tail

### 1. Pick, reason and cost

**D4. Define it as the sorted unique exact source hosts of target, in-window Tier 1/2/3 toxicity rows. Persist this set as `ToxicLinkSummary.flagged_hosts`.** Tier 0 and competitor rows contribute nothing. This measures audit flags, not consensus disavow entries or alleged Google penalties. Protection changes disavow eligibility, not the underlying analytical observation.

The toxicity writer derives counts and this host set from the same rows once. It writes the same summary to raw JSON, manifest and the findings input. `findings.json.toxicity_summary.flagged_hosts` becomes the prior reader's sole toxic-tail source. The current diff receives the already-produced summary before consolidation, preserving the settled order. Set difference/intersection yields new, no-longer-flagged and persistent hosts. The existing output field names can remain.

Cost: one summary field, a required findings summary for this route, a shared writer/reader schema revision and corrected fixtures. Keep the nine-file pack and exactly four prior reads. Incompatible existing findings fail explicitly. Do not infer empty evidence from an absent field or fall back to the unrelated topicality fixture.

### 2. Rejected options

- **O13. Keep count-only summary as the domain source.** Counts cannot reconstruct identities or intersections.
- **O14. Preserve the fixture's topicality-only set.** It omits the anchor-toxicity population the current prose names and uses another detector as a substitute.
- **O15. Diff rendered disavow entries.** This measures corroboration, protection and prior-list decisions. It also introduces an order dependency on a later build stage and confuses flags with recommendations.
- **O16. Read prior raw CSVs or add another promoted artifact/read.** Both violate the settled prior-store/read contract. The findings file can carry the needed set.

### 3. Evidence, tier, source and date

- **Primary writer:** `subroutines/analysis/toxicity-tiering.md:92-99,117-140` defines count-only summary data and aggregates target/window-filtered rows. It emits an explicit empty-window summary.
- **Primary reader mismatch:** `subroutines/analysis/diff-vs-prior-run.md:58,74` pins raw summary; `libraries/run-diff-contract.md:41-45` requires three domain arrays. `scripts/verify-diff-fixture.py:80-85,194-195` instead extracts `flagged_referring_domains` from topicality findings. The `07-toxic-tail-changes` fixture encodes that substitute.
- **Primary persistence:** `subroutines/analysis/findings-consolidate.md` currently embeds optional `toxicity_summary` as a nullable object and writes detector arrays without transforming them. Real Comfort First and Robert findings contain count-only summaries, confirming the identity gap in saved artifacts. The pull-handoff Taken lock puts the prior source in findings among four reads, and gives current values to diff before findings consolidation.

### 4. Pitfalls and removals

- **R10. Old packs report every host as newly flagged.** Reject incompatible/missing host-set schema. Resolve a legacy pack explicitly before a comparison, not with an empty-array fallback.
- **R11. Current and prior use different domain normalization.** Share the exact-host operation with D2 and document the set semantics in the single diff contract.
- **R12. A fixture passes while the writer and reader disagree.** Use the production toxicity summary, findings writer, promotion script and second audit reader together. Exercise new, persistent, no-longer-flagged, Tier 0, competitor and empty-window cases. The owning proof must use writer-produced packs, not a second fixture implementation.

### 5. Additional question

**Q8. Does “no longer flagged” mean absent from this audit window or proven clean?** Recommend the former. The detector filters by first-seen window, so a host can disappear simply by aging out or falling outside the pull. Reports must not describe that set difference as confirmed remediation or automatically remove it from an authoritative prior disavow list.
