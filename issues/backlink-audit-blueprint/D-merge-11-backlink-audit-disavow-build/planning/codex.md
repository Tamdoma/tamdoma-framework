# Position

Codex supports this sub-issue, but the implementation contract should be tightened before approval because the disavow builder is a user-facing risk surface: a bad file can remove useful link signals, and a malformed file may fail at Google Search Console upload time.

The core direction is right:

- Keep all disavow outputs in the raw run folder only.
- Make `raw/toxic-links.csv` from [16] the primary disavow source.
- Treat [15]'s `LinkGradeFinding[]` and [08]'s `patent-source-topicality` as augmenters, not competing primary classifiers.
- Emit a cumulative file because Google replaces the prior disavow list when a new list is uploaded.
- Preserve a caveat banner when `manifest.disavow_justification.status` is not `justified`.

The brief should also record four planning corrections before it becomes an implementation contract.

First, Google Search Console is the format authority. Google documents URL lines, `domain:<domain-or-subdomain>` lines, UTF-8 or 7-bit ASCII, `.txt`, 2,048-character URL limit, 100,000-line limit, 2 MB file limit, comment lines starting with `#`, URL-prefix property scope, and replacement semantics for re-uploads. Those constraints should be copied into `kit/disavow-rules/rules-adopted.md` as non-negotiable output rules and verified by fixtures. Source: https://support.google.com/webmasters/answer/2648487

Second, the TLD-aggressive variant needs a stronger gate. Google's official help page does not document whole-TLD disavow syntax. A March 9, 2026 Search Engine Land report attributes to John Mueller that whole-TLD disavow can work with `domain:abc`, and also frames it as undocumented and deliberately not recommended by Google. The current plan's `domain:.<tld>` syntax is therefore too confident. The planning decision should either make the TLD file reviewer-only and not call it GSC-compatible, or require upload-format validation proving the exact syntax before implementation adopts it. Source: https://searchengineland.com/googles-undocumented-method-to-disavow-a-whole-tld-471112

Third, the Ahrefs signal contract should not say "Ahrefs Spam Score" unless [15] independently resolves the source mismatch. Ahrefs' current official help page says Ahrefs does not provide a predefined backlink spam score and recommends filters such as DR, organic traffic, and outgoing external links instead. That does not kill [15], but it means [11] should consume [15]'s normalized `LinkGradeFinding` output, not hard-code an assumed Ahrefs `SS-critical` field as if it were a vendor-native universal metric. Source: https://help.ahrefs.com/en/articles/2139339-does-ahrefs-have-a-spam-score-or-something-similar

Fourth, the subroutine should separate "candidate generation" from "submission recommendation." Google says most sites do not need the disavow tool and recommends disavow only when there are many spammy/artificial/low-quality links and a manual action has happened or is likely. The builder can still emit files, but the header and manifest summary must make clear whether the file is justified, unjustified-with-override, or unevaluated. Source: https://support.google.com/webmasters/answer/2648487

Local repo context supports a blueprint-first plan. In this worktree, the live `kit/`, `subroutines/`, and `seo/` trees do not exist yet, so this issue is currently defining contracts rather than patching an existing implementation. Adjacent plans confirm the ownership split: [16] owns `raw/toxic-links.csv`, [15] owns normalized link-grade findings, [14] owns promotion exclusion, and [11] owns the final disavow artifacts.

# Recommended Direction

Approve the issue after tightening the planning brief around source authority, output contracts, and validation gates.

Recommended planning decisions:

1. Make `kit/disavow-rules/` the authority for both inclusion rules and file-format rules.
2. Store source admissibility in `sources-considered.md` using explicit verdicts: `primary-tool-authority`, `primary-data-authority`, `patent-kit-authority`, `case-study-backed`, and `rejected-opinion`.
3. Treat Google Search Console as the only authority for upload format and replacement behavior.
4. Treat Ahrefs as an authority for its own exported data and product semantics, but do not rely on an Ahrefs "spam score" unless [15]'s research proves that field exists in the export shape being consumed.
5. Keep the three-file output shape, with a stricter definition:
   - `disavow.txt`: current-run, per-domain/per-URL candidates only.
   - `disavow-cumulative.txt`: current-run candidates unioned with the prior disavow list and clearly marked as the upload candidate when a prior disavow exists.
   - `disavow-tld-aggressive.txt`: reviewer-only aggressive alternative unless exact whole-TLD syntax is validated against the current GSC uploader contract.
6. Normalize all disavow entries through one formatter before writing any file. The formatter owns lowercase hostnames, protocol stripping for `domain:` entries, comment preservation, dedupe keys, line limits, file-size limits, and URL length limits.
7. Define one deterministic candidate model before rendering:

```typescript
type DisavowCandidate = {
  entry_type: "domain" | "url" | "tld";
  entry: string;
  source_ids: string[];
  rule_ids: string[];
  confidence: "high" | "review-required";
  section: "tier-3" | "tier-1" | "tier-2" | "link-grade-critical" | "topicality-corroborated" | "tld-collapse";
};
```

This is not a request to add TypeScript implementation now. It is the planning shape the implementation plan should carry so the subroutine does not render strings directly from three unrelated detector outputs.

8. Put topicality behind corroboration exactly as the brief says. Topicality alone is not enough for disavow inclusion once [16] supplies the primary tiering signal.
9. Keep the cumulative file raw-folder only. It is an upload convenience, not a promoted canonical artifact.

# Risks

Highest risk: the current TLD-aggressive format may be invalid or at least undocumented. Calling `domain:.<tld>` GSC-compatible without validation creates a file that may fail upload or mislead the analyst. The safer contract is reviewer-only unless the exact syntax is verified.

Second risk: the plan inherits an Ahrefs "SS" vocabulary from [15] that conflicts with current official Ahrefs help. If [15] later proves the export includes a different field such as `Is spam`, [11] should consume [15]'s normalized finding layer without knowing the raw vendor column name. If [15] cannot prove a vendor spam metric exists, [11]'s SS-based rule should be rewritten as "critical normalized link-grade finding," with [15] owning its provenance.

Third risk: cumulative behavior can accidentally imply promotion. The cumulative file is necessary because GSC replacement semantics are real, but the canonical pack must still not receive any disavow file. [14]'s promotion exclusion should name all three files, not only `disavow.txt`.

Fourth risk: over-disavow. Google explicitly warns that the tool can harm search performance when used incorrectly. The implementation must not turn every suspicious link into a candidate. Tier 1 and Tier 2 should retain corroboration or pattern-count requirements, sponsored/UGC low-risk overrides from [15] should survive, and headers should state the justification status.

Fifth risk: root-domain parsing is easy to get wrong. The brief's hand-written public-suffix subset is acceptable for a scoped blueprint if tests cover it, but the implementation plan should either document the limitation plainly or use an existing parser if the repo already has one by implementation time.

Sixth risk: generated comments can become fake evidence. Comments in the file should cite rule IDs, detector IDs, and counts, not unsupported prose. The richer explanation belongs in `rules-adopted.md`, `sources-considered.md`, and the team report.

# Simpler Alternative

The simpler safe alternative is to ship only `disavow.txt` and `disavow-cumulative.txt`, and defer `disavow-tld-aggressive.txt` until whole-TLD upload syntax is verified. This still satisfies the user's explicit disavow deliverable, the raw-folder-only rule, the cumulative upload requirement, and the research-derived rules kit.

If the project keeps the TLD file in this issue, it should be labeled aggressive and reviewer-only in the filename header, with a fixture that proves the selected syntax is exactly the one the implementation intends.

# Checklist

- [ ] Update the planning synthesis to state that Google Search Console owns file format, limits, property-scope constraints, upload replacement behavior, and manual-action caution.
- [ ] Update `kit/disavow-rules/sources-considered.md` contract to record source URL, retrieval date, authority tier, admissibility verdict, and which adopted/rejected rules it affects.
- [ ] Update `kit/disavow-rules/rules-adopted.md` contract to include file-format rules as well as candidate-inclusion rules.
- [ ] Add a research decision for the Ahrefs mismatch: [11] consumes [15]'s normalized `LinkGradeFinding grade=critical`, while [15] owns whether its raw source is a real vendor spam field, `Is spam`, Best Links filters, DR/traffic/outgoing-link signals, or some other documented Ahrefs export signal.
- [ ] Rename the SS-based rule in [11] to `link-grade-critical-disavow` so [11] is insulated from raw Ahrefs field naming.
- [ ] Require [15]'s `LinkGradeFinding` records to carry `citation_chain` so [11] can render source IDs without re-researching [15]'s vendor rules.
- [ ] Preserve [16] as the primary input: only `raw/toxic-links.csv` rows with Tier 1, Tier 2, or Tier 3 enter the candidate builder.
- [ ] Preserve the Tier 3 sufficient rule.
- [ ] Preserve Tier 1 and Tier 2 corroboration requirements unless the final synthesis decides patent-kit support is enough on its own.
- [ ] Preserve topicality as corroboration-required, not standalone.
- [ ] Preserve sponsored/UGC low-risk override from [15] so legitimate sponsored links do not enter the disavow set on anchor pattern alone.
- [ ] Define a normalized `DisavowCandidate` intermediate shape before any text rendering.
- [ ] Define dedupe keys by normalized entry type and normalized entry value.
- [ ] Define domain normalization: lowercase hostname, strip protocol/path/query/fragment, no subpath disavow for `domain:` entries.
- [ ] Define URL normalization separately and preserve full URL only for URL-level disavow entries.
- [ ] Define cumulative merge normalization for prior disavow files, including preservation of valid prior lines and omission or quarantining of invalid prior lines.
- [ ] Define section sort order for all three files.
- [ ] Define maximum line-count, file-size, and URL-length validation as blocking for candidate files that exceed GSC limits.
- [ ] Define empty-toxic-tail behavior as header-only files with no candidate lines and a non-blocking manifest summary.
- [ ] Define no-prior-disavow behavior as cumulative equals current-run per-domain file with an explicit baseline header.
- [ ] Define prior-disavow-not-found behavior carefully: continue only when the run is known to be baseline or when the prior canonical pack truly has no disavow file; otherwise block so the cumulative file does not accidentally replace a real prior upload with an incomplete list.
- [ ] Decide whether `disavow-tld-aggressive.txt` is GSC-compatible or reviewer-only.
- [ ] If TLD output remains GSC-compatible, verify the exact syntax (`domain:abc` vs `domain:.abc`) before implementation.
- [ ] If TLD output is reviewer-only, make that explicit in the file header and acceptance criteria.
- [ ] Keep all three disavow files under `seo/<site-slug>/backlink-pulls/<timestamp>/` or its run-folder equivalent.
- [ ] Cross-check [14]'s promotion plan to exclude `disavow.txt`, `disavow-cumulative.txt`, and `disavow-tld-aggressive.txt`.
- [ ] Require manifest update `disavow_summary` with per-domain count, URL count, TLD-aggressive count, cumulative count, file paths, rule breakdown, and justification status.
- [ ] Require caveat banner when `manifest.disavow_justification.status != "justified"`.
- [ ] Add fixtures for Google documented format limits.
- [ ] Add fixture for malformed prior disavow line handling.
- [ ] Add fixture for first-run cumulative equals current-run.
- [ ] Add fixture for second-run cumulative union with prior list.
- [ ] Add fixture proving promotion excludes all disavow files.
- [ ] Add fixture proving topicality-only links do not enter the file.
- [ ] Add fixture proving [15] critical findings can enter even when absent from [16], but only through normalized `LinkGradeFinding`.
- [ ] Add fixture proving sponsored/UGC low-risk links are excluded.
- [ ] Add fixture proving TLD collapse either uses validated syntax or is clearly reviewer-only.

## Rebuttal Addendum

Claude's position is directionally strong and mostly converges with mine: the issue should keep the research kit, conservative-by-default inclusion rules, raw-folder-only disavow outputs, three-file output shape, [16]'s toxic-links CSV as the primary source, [15]/[08] as augmenters, topicality corroboration, cumulative-file semantics, and [14]'s explicit non-promotion exclusion for all disavow files.

The remaining synthesis work should focus on five concrete forks.

First, Claude treats the TLD-collapse rule as structurally adopted and continues to specify `domain:.<tld>` as GSC-compatible. I do not think the planning brief can safely bless that exact syntax yet. Google's official disavow documentation only documents URL lines and `domain:<domain-or-subdomain>` lines. The March 9, 2026 Search Engine Land report on John Mueller's statement says whole-TLD disavow is undocumented, not recommended as documentation, and uses `domain:abc`, not `domain:.abc`, in the quoted example. That does not mean the TLD-aggressive file must be dropped. It means synthesis should mark it reviewer-only unless implementation can validate the exact upload syntax. The minimum safe merge is: keep the TLD-collapse computation, keep the aggressive file, but do not call it GSC-compatible until syntax is verified.

Second, Claude's `ss-critical` rule still assumes an Ahrefs Spam Score source shape. My position is narrower: [11] should not know whether [15]'s critical finding came from an Ahrefs field named Spam Score, `Is spam`, Best Links filters, DR/traffic/outgoing-link rules, or another documented vendor signal. Ahrefs' current official help says it does not provide a generic backlink spam score. The synthesis should therefore rename this rule to `link-grade-critical-disavow` and make [15] own the vendor provenance. [11] should consume only normalized `LinkGradeFinding { grade: "critical", citation_chain: [...] }` records.

Third, Claude proposes that the planning phase should not exit P-draft until the three `kit/disavow-rules/` files have substantive content. I agree with the intent, but the synthesis should make the workflow boundary explicit. If this issue's planning phase is expected to create `sources-considered.md`, `rules-adopted.md`, and `rules-rejected.md` now, then those files are planning-phase outputs and the plan should say so directly. If the actual files are implementation deliverables, then P-draft should not be gated on their existence; it should be gated on the consultants agreeing the exact research contract and source requirements. The current brief mixes those two ideas. The merged plan should remove the ambiguity.

Fourth, Claude adds a `per-url-on-isolated-page` rule. I support the concept only if it is explicitly research-adopted, not pre-adopted. Google documents URL-level disavow format, but that is not the same as saying this project should automatically add a new inclusion rule. The safer synthesis is to move this rule into "candidate rule pending research" unless the planning research finds direct support for the isolated-page pattern. Otherwise, it risks becoming a plausible-sounding expansion beyond the seed's explicit toxic-tail/tier/critical/topicality/TLD scope.

Fifth, Claude mentions a future `disavow_aggressiveness: aggressive` manifest override and alternate `kit/disavow-rules/aggressive/` path while calling it out of scope. I would drop that from the planning contract. The user asked for a conservative, research-derived disavow builder, and the current issue already has an aggressive output file for analyst review. Adding a named future override path creates an implementation-shaped branch without a current requirement.

I also want to correct one cumulative-file ownership detail. Claude's pseudocode reads prior disavow from `.spec/shared/deliverables/.../disavow.txt`, while the current [14] plan explicitly excludes disavow files from the promoted canonical pack. The [11] synthesis must reconcile that path. Either a prior submitted disavow file is recorded outside the promoted canonical pack as raw-run history, or the cumulative feature must accept an explicit prior disavow input. It cannot depend on a promoted `disavow.txt` that [14] forbids. This is the most important cross-issue mismatch in Claude's position.

Recommended merged answer:

- Adopt Claude's high-level three-file, conservative, research-kit shape.
- Adopt Codex's source-authority tightening for Google format and Ahrefs normalized findings.
- Keep TLD collapse as computed reviewer output, but require syntax validation before calling it GSC-compatible.
- Resolve the prior-disavow source path before implementation planning.
- Keep per-URL disavow as an adopted rule only if research explicitly supports the isolated-clean-domain pattern.
- Remove the future aggressiveness override from this issue.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-03: Codex initial independent planning position written from `planning/plan.md`, adjacent planning contracts, live repo shape, and primary-source research. Did not read `planning/claude.md`.
- 2026-05-03: Codex rebuttal addendum written against Claude's independent planning position only. Did not read or answer Claude's rebuttal addendum.
